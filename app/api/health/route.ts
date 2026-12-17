import { NextResponse } from "next/server";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const { adminDb } = await import(
      "@/lib/firebase-admin"
    );

    await adminDb.collection("system").doc("health").get();

    return NextResponse.json({
      status: "success",
      message: "Firebase connected successfully",
      version: 2,
    });
  } catch (error) {
    console.error("FIREBASE ERROR:", error);

    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error
          ? error.message
          : String(error),
        version: 2,
      },
      { status: 500 }
    );
  }
}