import { NextResponse } from "next/server";
import { z } from "zod";

import { business } from "@/data/business";
import type { Order } from "@/types";

const paymentSchema = z.object({
  orderId: z.uuid(),
  senderName: z.string().trim().min(2).max(100),
  expectedTotal: z.number().int().positive(),
});

class PaymentError extends Error {
  constructor(
    message: string,
    public statusCode = 400
  ) {
    super(message);
  }
}

function respond(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    const result = paymentSchema.safeParse(body);

    if (!result.success) {
      return respond(
        { message: "Please check your payment details." },
        400
      );
    }

    const { orderId, senderName, expectedTotal } =
      result.data;

    const bankConfigured = Boolean(
      business.bank.bankName &&
      business.bank.accountName &&
      /^\d{10}$/.test(business.bank.accountNumber)
    );

    if (!bankConfigured) {
      return respond(
        { message: "Payment is currently unavailable." },
        503
      );
    }

    const { adminDb } = await import("@/lib/firebase-admin");

    const orderRef = adminDb
      .collection("orders")
      .doc(orderId);

    const updatedOrder = await adminDb.runTransaction(
      async (transaction) => {

        const snapshot = await transaction.get(orderRef);

        if (!snapshot.exists) {
          throw new PaymentError("Order not found.", 404);
        }

        const order = snapshot.data() as Order;

        const total = order.totalPayable;

        if (
          typeof total !== "number" ||
          !Number.isSafeInteger(total) ||
          total <= 0
        ) {
          throw new PaymentError(
            "Your final order amount has not been confirmed.",
            409
          );
        }

        if (expectedTotal !== total) {
          throw new PaymentError(
            "Your order amount has changed. Please refresh your order details.",
            409
          );
        }

        // Handle a repeated submission safely.

        if (
          order.status === "payment_under_review" &&
          order.paymentStatus === "pending_verification" &&
          order.senderName === senderName
        ) {
          return {
            id: snapshot.id,
            status: order.status,
            paymentStatus: order.paymentStatus,
            senderName: order.senderName,
            updatedAt: order.updatedAt,
            totalPayable: total,
          };
        }

        if (
          order.status !== "awaiting_payment" ||
          order.paymentStatus !== "unpaid"
        ) {
          throw new PaymentError(
            "This order is not awaiting payment.",
            409
          );
        }

        const updates = {
          senderName,
          paymentStatus: "pending_verification" as const,
          status: "payment_under_review" as const,
          updatedAt: new Date().toISOString(),
        };

        transaction.update(orderRef, updates);

        return {
          id: snapshot.id,
          totalPayable: total,
          ...updates,
        };
      }
    );

    return respond({
      status: "success",
      order: updatedOrder,
    });

  } catch (error) {
    if (error instanceof PaymentError) {
      return respond(
        { message: error.message },
        error.statusCode
      );
    }

    console.error("[Order Payment]", error);

    return respond(
      { message: "Unable to submit payment declaration." },
      500
    );
  }
}