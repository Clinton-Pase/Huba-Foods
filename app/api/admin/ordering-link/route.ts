import { NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase-admin";
import { verifyAdmin } from "@/lib/admin-auth";

const linkRef = adminDb.collection("settings").doc("orderingLink");

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function GET(request: Request) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { message: "Unauthorised." },
      { status: 401 }
    );
  }

  try {
    const snapshot = await linkRef.get();
    const data = snapshot.data();

    return NextResponse.json(
      {
        active: data?.active === true,
        token: data?.active === true ? data.token : null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { message: "Unable to load link." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { message: "Unauthorised." },
      { status: 401 }
    );
  }

  try {
    const token = randomBytes(32).toString("base64url");

    await linkRef.set({
      token,
      tokenHash: hashToken(token),
      active: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json(
      { status: "success", token },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { message: "Unable to generate link." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const admin = await verifyAdmin(request);

  if (!admin) {
    return NextResponse.json(
      { message: "Unauthorised." },
      { status: 401 }
    );
  }

  try {
    await linkRef.set(
      {
        active: false,
        token: null,
        tokenHash: null,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return NextResponse.json({ status: "success" });
  } catch {
    return NextResponse.json(
      { message: "Unable to deactivate link." },
      { status: 500 }
    );
  }
}