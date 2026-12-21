import { NextResponse } from "next/server";
import type { Order } from "@/types";

export async function GET(request: Request) {
  try {
    const { verifyAdmin } = await import(
      "@/lib/admin-auth"
    );

    const admin = await verifyAdmin(request);

    if (!admin) {
      return NextResponse.json(
        { message: "Unauthorised access." },
        { status: 401 }
      );
    }

    const { adminDb } = await import(
      "@/lib/firebase-admin"
    );

    const snapshot = await adminDb
      .collection("orders")
      .orderBy("createdAt", "desc")
      .limit(50)
      .get();

    const orders = snapshot.docs.map((doc) => {
      const data = doc.data() as Order;

      return {
        id: doc.id,
        reference: data.reference,
        fullName: data.fullName,
        subtotal: data.subtotal,
        status: data.status,
        paymentStatus: data.paymentStatus,
        fulfilment: data.fulfilment,
        createdAt: data.createdAt,
      };
    });

    return NextResponse.json(
      {
        status: "success",
        orders,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[Admin Orders]", error);

    return NextResponse.json(
      {
        message: "Unable to retrieve orders.",
      },
      { status: 500 }
    );
  }
}