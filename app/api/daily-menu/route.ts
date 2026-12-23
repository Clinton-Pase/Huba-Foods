
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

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

function isPastClosingTime(closingTime: string) {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);

  const [closingHour, closingMinute] = closingTime.split(":").map(Number);

  return hour * 60 + minute >= closingHour * 60 + closingMinute;
}

export async function GET() {
  try {
    const date = getTomorrowDate();

    const [menuSnapshot, bulkSnapshot] = await Promise.all([
      adminDb.collection("dailyMenus").doc(date).get(),
      adminDb.collection("products")
        .where("category", "==", "bulk")
        .where("available", "==", true)
        .get(),
    ]);

    const bulkProducts = bulkSnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));

    if (!menuSnapshot.exists) {
      return NextResponse.json({
        status: "success",
        products: bulkProducts,
        dailyMenu: null,
      }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const menu = menuSnapshot.data();

    if (!menu?.published) {
      return NextResponse.json({
        status: "success",
        products: bulkProducts,
        dailyMenu: null,
      }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const productIds: string[] = Array.isArray(menu.productIds)
      ? menu.productIds
      : [];

    const productRefs = productIds.map((id) =>
      adminDb.collection("products").doc(id)
    );

    const dailySnapshots = productRefs.length
      ? await adminDb.getAll(...productRefs)
      : [];

    const dailyProducts = dailySnapshots
      .filter((doc) => doc.exists && doc.data()?.available === true)
      .map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }));

    const cutoffPassed =
      typeof menu.closingTime === "string" &&
      isPastClosingTime(menu.closingTime);

    const orderable = menu.closed !== true && !cutoffPassed;

    return NextResponse.json({
      status: "success",
      products: [...(orderable ? dailyProducts : []), ...bulkProducts],
      dailyMenu: {
        date,
        published: true,
        closed: menu.closed === true,
        cutoffPassed,
        closingTime: menu.closingTime,
        capacity: menu.capacity,
        orderedQuantity: menu.orderedQuantity ?? 0,
        remainingQuantity: Math.max(
          0,
          (menu.capacity ?? 0) - (menu.orderedQuantity ?? 0)
        ),
      },
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[Daily Menu] Public GET failed:", error);

    return NextResponse.json({
      status: "error",
      message: "Unable to load the menu.",
      products: [],
      dailyMenu: null,
    }, { status: 500 });
  }
}
