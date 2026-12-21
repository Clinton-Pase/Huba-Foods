import { NextResponse } from "next/server";

export async function GET(request: Request) {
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

  return NextResponse.json(
    {
      status: "success",
      user: {
        uid: admin.uid,
        email: admin.email,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}