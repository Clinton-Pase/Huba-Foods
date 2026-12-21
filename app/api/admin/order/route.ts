import { NextResponse } from "next/server";
import { z } from "zod";

import type { Order } from "@/types";

const actionSchema = z.object({
  orderId: z.uuid(),

  action: z.enum([
    "confirm_order",
    "verify_payment",
    "start_preparing",
    "dispatch",
    "complete",
    "cancel",
  ]),

  deliveryFee: z.number().int().min(0).max(1000000).optional(),
});

class ManagementError extends Error {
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

// Retrieve an individual order

export async function GET(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");

    if (!(await verifyAdmin(request))) {
      return respond({ message: "Unauthorised access." }, 401);
    }

    const orderId = new URL(request.url).searchParams.get("id");

    if (!z.uuid().safeParse(orderId).success || !orderId) {
      return respond({ message: "Invalid order ID." }, 400);
    }

    const { adminDb } = await import("@/lib/firebase-admin");

    const snapshot = await adminDb
      .collection("orders")
      .doc(orderId)
      .get();

    if (!snapshot.exists) {
      return respond({ message: "Order not found." }, 404);
    }

    return respond({
      status: "success",
      order: {
        ...snapshot.data(),
        id: snapshot.id,
      },
    });

  } catch (error) {
    console.error("[Admin Order]", error);

    return respond(
      { message: "Unable to retrieve order." },
      500
    );
  }
}

// Update an order

export async function PATCH(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");

    const admin = await verifyAdmin(request);

    if (!admin) {
      return respond({ message: "Unauthorised access." }, 401);
    }

    const body = await request.json().catch(() => null);
    const result = actionSchema.safeParse(body);

    if (!result.success) {
      return respond({ message: "Invalid order action." }, 400);
    }

    const { orderId, action, deliveryFee } = result.data;

    const { adminDb } = await import("@/lib/firebase-admin");

    const orderRef = adminDb.collection("orders").doc(orderId);

    const updatedOrder = await adminDb.runTransaction(
      async (transaction) => {

        const snapshot = await transaction.get(orderRef);

        if (!snapshot.exists) {
          throw new ManagementError("Order not found.", 404);
        }

        const order = {
          ...snapshot.data(),
          id: snapshot.id,
        } as Order;

        const updates: Partial<Order> = {
          updatedAt: new Date().toISOString(),
          updatedBy: admin.uid,
        };

        switch (action) {

          case "confirm_order": {
            if (
              order.status !== "awaiting_confirmation" ||
              order.paymentStatus !== "unpaid"
            ) {
              throw new ManagementError(
                "This order cannot be confirmed.", 409
              );
            }

            if (
              order.fulfilment === "delivery" &&
              deliveryFee === undefined
            ) {
              throw new ManagementError(
                "Please enter the delivery fee."
              );
            }

            const fee = order.fulfilment === "pickup"
              ? 0
              : deliveryFee!;

            updates.deliveryFee = fee;
            updates.totalPayable = order.subtotal + fee;
            updates.requiresConfirmation = false;
            updates.status = "awaiting_payment";

            break;
          }

          case "verify_payment": {
            if (
              order.status !== "payment_under_review" ||
              order.paymentStatus !== "pending_verification"
            ) {
              throw new ManagementError(
                "This order has no payment awaiting verification.",
                409
              );
            }

            updates.paymentStatus = "paid";
            updates.status = "confirmed";
            updates.paymentVerifiedAt = new Date().toISOString();

            break;
          }

          case "start_preparing": {
            if (
              order.status !== "confirmed" ||
              order.paymentStatus !== "paid"
            ) {
              throw new ManagementError(
                "Payment must be verified before preparation.",
                409
              );
            }

            updates.status = "preparing";

            break;
          }

          case "dispatch": {
            if (
              order.status !== "preparing" ||
              order.paymentStatus !== "paid"
            ) {
              throw new ManagementError(
                "This order is not ready for fulfilment.",
                409
              );
            }

            updates.status =
              order.fulfilment === "delivery"
                ? "out_for_delivery"
                : "ready_for_pickup";

            break;
          }

          case "complete": {
            if (
              order.paymentStatus !== "paid" ||
              !["out_for_delivery", "ready_for_pickup"].includes(
                order.status
              )
            ) {
              throw new ManagementError(
                "This order cannot be completed yet.",
                409
              );
            }

            updates.status = "completed";

            break;
          }

          case "cancel": {
            if (
              order.paymentStatus !== "unpaid" ||
              !["awaiting_confirmation", "awaiting_payment"].includes(
                order.status
              )
            ) {
              throw new ManagementError(
                "Only unpaid orders awaiting confirmation or payment can be cancelled here.",
                409
              );
            }

            updates.status = "cancelled";

            break;
          }
        }

        transaction.update(orderRef, updates);

        return {
          ...order,
          ...updates,
        };
      }
    );

    return respond({
      status: "success",
      order: updatedOrder,
    });

  } catch (error) {
    if (error instanceof ManagementError) {
      return respond(
        { message: error.message },
        error.statusCode
      );
    }

    console.error("[Admin Order Update]", error);

    return respond(
      { message: "Unable to update order." },
      500
    );
  }
}