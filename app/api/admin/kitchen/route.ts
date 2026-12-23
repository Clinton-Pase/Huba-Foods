import { NextResponse } from "next/server";
import { z } from "zod";

import type { Order } from "@/types";

const dateSchema = z.iso.date();

export async function GET(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");
    const admin = await verifyAdmin(request);

    if (!admin) {
      return NextResponse.json(
        { message: "Unauthorised access." },
        { status: 401 }
      );
    }

    const date = new URL(request.url).searchParams.get("date");

    if (!dateSchema.safeParse(date).success) {
      return NextResponse.json(
        { message: "Please provide a valid fulfilment date." },
        { status: 400 }
      );
    }

    const { adminDb } = await import("@/lib/firebase-admin");

    const snapshot = await adminDb
      .collection("orders")
      .where("deliveryDate", "==", date)
      .get();

    const orders = snapshot.docs
      .map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }) as Order)
     .filter((order) =>
  order.paymentStatus === "paid" &&
  [
    "confirmed",
    "preparing",
    "ready_for_pickup",
    "out_for_delivery",
  ].includes(order.status)
)
      .sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      );

    return NextResponse.json(
      {
        status: "success",
        date,
        orders,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[Kitchen Queue]", error);

    return NextResponse.json(
      { message: "Unable to retrieve kitchen orders." },
      { status: 500 }
    );
  }
}