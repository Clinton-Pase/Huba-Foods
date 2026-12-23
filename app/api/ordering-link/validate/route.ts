import { NextResponse } from "next/server";
import { createHash } from "node:crypto";

import { adminDb } from "@/lib/firebase-admin";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token || token.length > 100) {
    return NextResponse.json(
      { valid: false },
      {
        status: 400,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }

  try {
    const snapshot = await adminDb
      .collection("settings")
      .doc("orderingLink")
      .get();

    const data = snapshot.data();

    const valid =
      data?.active === true &&
      typeof data.tokenHash === "string" &&
      hashToken(token) === data.tokenHash;

    return NextResponse.json(
      { valid },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { valid: false },
      { status: 500 }
    );
  }
}