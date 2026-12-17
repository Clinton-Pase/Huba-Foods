import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const {
      createOrder,
      orderSchema,
      OrderError,
    } = await import("@/lib/order-service");

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          status: "error",
          message: "Invalid request.",
        },
        { status: 400 }
      );
    }

    const result = orderSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          status: "error",
          message: "Please check your order details.",
        },
        { status: 400 }
      );
    }

    try {
      const order = await createOrder(result.data);

      return NextResponse.json(
        {
          status: "success",
          order,
        },
        {
          status: 201,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    } catch (error) {
      if (error instanceof OrderError) {
        return NextResponse.json(
          {
            status: "error",
            message: error.message,
          },
          { status: error.statusCode }
        );
      }

      throw error;
    }
  } catch (error) {
    console.error("[Orders] Submission failed:", error);

    return NextResponse.json(
      {
        status: "error",
        message:
          "Unable to submit your order. Please try again.",
      },
      { status: 500 }
    );
  }
}