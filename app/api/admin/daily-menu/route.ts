
import { NextResponse } from "next/server";
import { z } from "zod";

import { adminDb } from "@/lib/firebase-admin";
import { verifyAdmin } from "@/lib/admin-auth";

const menuSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  productIds: z.array(
    z.string().regex(/^[a-zA-Z0-9_-]+$/).max(100)
  ).min(1).max(50),
  closingTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  capacity: z.number().int().min(1).max(10000),
  published: z.boolean().default(false),
  closed: z.boolean().default(false),
});

function getTomorrowDate() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);

  return date.toISOString().slice(0, 10);
}

function response(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  try {
    const admin = await verifyAdmin(request);

    if (!admin) {
      return response({ status: "error", message: "Unauthorized." }, 401);
    }

    const date = getTomorrowDate();

    const [menuSnapshot, productsSnapshot] = await Promise.all([
      adminDb.collection("dailyMenus").doc(date).get(),
      adminDb.collection("products")
        .where("category", "==", "daily")
        .where("available", "==", true)
        .get(),
    ]);

    return response({
      status: "success",
      date,
      menu: menuSnapshot.exists ? menuSnapshot.data() ?? null : null,
      products: productsSnapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      })),
    });
  } catch (error) {
    console.error("[Daily Menu] GET failed:", error);

    return response({
      status: "error",
      message: "Unable to load the daily menu.",
    }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await verifyAdmin(request);

    if (!admin) {
      return response({ status: "error", message: "Unauthorized." }, 401);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return response({ status: "error", message: "Invalid request." }, 400);
    }

    const parsed = menuSchema.safeParse(body);

    if (!parsed.success) {
      return response({
        status: "error",
        message: "Please check the menu details.",
      }, 400);
    }

    const data = parsed.data;

    if (data.date !== getTomorrowDate()) {
      return response({
        status: "error",
        message: "You can only manage tomorrow's daily menu here.",
      }, 400);
    }

    if (new Set(data.productIds).size !== data.productIds.length) {
      return response({
        status: "error",
        message: "Duplicate meals are not allowed.",
      }, 400);
    }

    const menuRef = adminDb.collection("dailyMenus").doc(data.date);

    const productRefs = data.productIds.map((id) =>
      adminDb.collection("products").doc(id)
    );

    const result = await adminDb.runTransaction(async (transaction) => {
      const existingMenu = await transaction.get(menuRef);
      const productSnapshots = await transaction.getAll(...productRefs);

      for (const product of productSnapshots) {
        if (!product.exists) {
          throw new Error("One of the selected meals no longer exists.");
        }

        const productData = product.data();

        if (
          productData?.category !== "daily" ||
          productData?.available !== true
        ) {
          throw new Error(
            `${productData?.name ?? "A selected meal"} is not an available daily meal.`
          );
        }
      }

      const previous = existingMenu.exists
        ? existingMenu.data()
        : undefined;

      const orderedQuantity = previous?.orderedQuantity ?? 0;

      if (data.capacity < orderedQuantity) {
        throw new Error(
          `Capacity cannot be lower than the ${orderedQuantity} portions already ordered.`
        );
      }

      const now = new Date().toISOString();

      const menu = {
        date: data.date,
        productIds: data.productIds,
        closingTime: data.closingTime,
        capacity: data.capacity,
        orderedQuantity,
        published: data.published,
        closed: data.closed,
        updatedAt: now,
        updatedBy: admin.uid,
        publishedAt: data.published
          ? previous?.publishedAt ?? now
          : null,
      };

      transaction.set(menuRef, menu);

      return menu;
    });

    return response({
      status: "success",
      message: "Daily menu saved successfully.",
      menu: result,
    });
  } catch (error) {
    console.error("[Daily Menu] POST failed:", error);

    return response({
      status: "error",
      message: error instanceof Error
        ? error.message
        : "Unable to save the daily menu.",
    }, 400);
  }
}
