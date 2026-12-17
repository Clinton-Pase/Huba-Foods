import { NextResponse } from "next/server";

export async function GET() {
  console.log("[Products] Request received");

  try {
    console.log("[Products] Connecting to Firebase");

    const { adminDb } = await import(
      "@/lib/firebase-admin"
    );

    console.log("[Products] Firebase imported");

    const snapshot = await adminDb
      .collection("products")
      .get();

    console.log(
      "[Products] Documents found:",
      snapshot.size
    );

    const products = snapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));

    return NextResponse.json(
      {
        status: "success",
        products,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[Products] ERROR:", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Unable to fetch products",
      },
      { status: 500 }
    );
  }
}