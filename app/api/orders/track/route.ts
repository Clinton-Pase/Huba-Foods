import { NextResponse } from "next/server";
import { z } from "zod";

const trackingSchema = z.object({
  orderId: z.uuid(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    const result = trackingSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid tracking request.",
        },
        { status: 400 }
      );
    }

    const { adminDb } = await import(
      "@/lib/firebase-admin"
    );

    const snapshot = await adminDb
      .collection("orders")
      .doc(result.data.orderId)
      .get();

    if (!snapshot.exists) {
      return NextResponse.json(
        {
          status: "error",
          message: "Order not found.",
        },
        { status: 404 }
      );
    }

    const order = snapshot.data()!;

    return NextResponse.json(
      {
        status: "success",

        order: {
          id: snapshot.id,
          reference: order.reference,
          status: order.status,
          paymentStatus: order.paymentStatus,
          subtotal: order.subtotal,
          fulfilment: order.fulfilment,
          deliveryDate: order.deliveryDate,
          requiresConfirmation: order.requiresConfirmation,
          createdAt: order.createdAt,

          deliveryFee: order.deliveryFee ?? null,
          totalPayable: order.totalPayable ?? null,
          updatedAt: order.updatedAt ?? order.createdAt,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("[Tracking]", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Unable to retrieve order status.",
      },
      { status: 500 }
    );
  }
}