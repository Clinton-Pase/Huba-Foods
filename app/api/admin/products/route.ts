import { NextResponse } from "next/server";
import { z } from "zod";

const productSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(100).optional(),

  name: z.string().trim().min(2).max(100),

  description: z.string().trim().min(2).max(500),

  price: z.number().int().positive().max(10000000),

  category: z.enum(["daily", "bulk"]),

  cuisine: z.enum(["local", "oriental"]),

  tags: z.array(
    z.enum(["rice", "oriental", "soups"])
  ).max(3),

  unit: z.string().trim().min(1).max(30),

  image: z.string().regex(
    /^(?:\/images\/[a-zA-Z0-9_.-]+\.(?:png|jpg|jpeg|webp)|)$/i
  ),

  available: z.boolean(),
});

function respond(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// Retrieve products

export async function GET(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");

    if (!(await verifyAdmin(request))) {
      return respond(
        { message: "Unauthorised access." },
        401
      );
    }

    const { adminDb } = await import("@/lib/firebase-admin");

    const snapshot = await adminDb
      .collection("products")
      .orderBy("name", "asc")
      .get();

    const products = snapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));

    return respond({
      status: "success",
      products,
    });

  } catch (error) {
    console.error("[Admin Products]", error);

    return respond(
      { message: "Unable to load products." },
      500
    );
  }
}

// Create or update a product

export async function POST(request: Request) {
  try {
    const { verifyAdmin } = await import("@/lib/admin-auth");

    const admin = await verifyAdmin(request);

    if (!admin) {
      return respond(
        { message: "Unauthorised access." },
        401
      );
    }

    const body = await request.json().catch(() => null);

    const result = productSchema.safeParse(body);

    if (!result.success) {
      return respond(
        {
          message:
            result.error.issues[0]?.message ??
            "Please check your product details.",
        },
        400
      );
    }

    const { id, ...product } = result.data;

    const { adminDb } = await import("@/lib/firebase-admin");

    const collection = adminDb.collection("products");

    const productRef = id
      ? collection.doc(id)
      : collection.doc();

    const now = new Date().toISOString();

    const productData = {
      ...product,
      id: productRef.id,
      updatedAt: now,
      updatedBy: admin.uid,
    };

    if (id) {
      const snapshot = await productRef.get();

      if (!snapshot.exists) {
        return respond(
          { message: "Product not found." },
          404
        );
      }

      await productRef.update(productData);

    } else {

      await productRef.create({
        ...productData,
        createdAt: now,
      });
    }

    return respond({
      status: "success",
      product: productData,
    }, id ? 200 : 201);

  } catch (error) {
    console.error("[Admin Products Save]", error);

    return respond(
      { message: "Unable to save product." },
      500
    );
  }
}