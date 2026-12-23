import { NextResponse } from "next/server";

import { business } from "@/data/business";

export async function GET() {
  try {
    const { adminDb } = await import("@/lib/firebase-admin");

    const snapshot = await adminDb
      .collection("settings")
      .doc("business")
      .get();

    const saved = snapshot.exists ? snapshot.data() : null;

    const settings = {
      bank: {
        bankName:
          saved?.bank?.bankName ?? business.bank.bankName,
        accountName:
          saved?.bank?.accountName ?? business.bank.accountName,
        accountNumber:
          saved?.bank?.accountNumber ?? business.bank.accountNumber,
      },
      whatsapp: saved?.whatsapp ?? business.whatsapp,
      location: saved?.location ?? business.location,
      pickupInstructions: saved?.pickupInstructions ?? "",
      orderingEnabled: saved?.orderingEnabled ?? true,
    };

    return NextResponse.json(
      { status: "success", settings },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[Business Settings]", error);

    return NextResponse.json(
      { message: "Unable to load business settings." },
      { status: 500 }
    );
  }
}