import { NextResponse } from "next/server";
import { z } from "zod";

const settingsSchema = z.object({
  bank: z.object({
    bankName: z.string().trim().max(100),
    accountName: z.string().trim().max(100),
    accountNumber: z.string().trim().regex(/^\d{0,10}$/),
  }),
  whatsapp: z.string().trim().max(20),
  location: z.string().trim().max(200),
  pickupInstructions: z.string().trim().max(500),
  orderingEnabled: z.boolean(),
});

export async function GET(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");

    if (!(await verifyAdmin(request))) {
      return NextResponse.json(
        { message: "Unauthorised access." },
        { status: 401 }
      );
    }

    const { adminDb } = await import("@/lib/firebase-admin");

    const snapshot = await adminDb
      .collection("settings")
      .doc("business")
      .get();

    return NextResponse.json({
      status: "success",
      settings: snapshot.exists ? snapshot.data() : null,
    });
  } catch (error) {
    console.error("[Admin Settings GET]", error);

    return NextResponse.json(
      { message: "Unable to load business settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");
    const admin = await verifyAdmin(request);

    if (!admin) {
      return NextResponse.json(
        { message: "Unauthorised access." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = settingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Please check the settings and try again." },
        { status: 400 }
      );
    }

    const { adminDb } = await import("@/lib/firebase-admin");

    const settings = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
      updatedBy: admin.uid,
    };

    await adminDb
      .collection("settings")
      .doc("business")
      .set(settings, { merge: true });

    return NextResponse.json({
      status: "success",
      settings,
    });
  } catch (error) {
    console.error("[Admin Settings PUT]", error);

    return NextResponse.json(
      { message: "Unable to save business settings." },
      { status: 500 }
    );
  }
}