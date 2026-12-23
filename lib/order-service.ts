import { createHash } from "node:crypto";
import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { adminDb } from "@/lib/firebase-admin";
import { business } from "@/data/business";
import type {
  Order,
  CartItem,
  FoodItem,
} from "@/types";

export const orderSchema = z.object({
  orderingToken: z.string().min(40).max(100),
  requestId: z.uuid(),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^(?:\+234|234|0)[789][01]\d{8}$/),
  fulfilment: z.enum(["delivery", "pickup"]),
  address: z.string().trim().max(500),
  deliveryDate: z.iso.date(),
  notes: z.string().trim().max(500),
  senderName: z.string().trim().max(100).default(""),
  items: z.array(
    z.object({
      id: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(100),
      quantity: z.number().int().min(1).max(50),
      price: z.number().int().min(1),
    })
  ).min(1).max(30),
});

export type OrderInput = z.infer<typeof orderSchema>;

export class OrderError extends Error {
  constructor(
    message: string,
    public statusCode = 400
  ) {
    super(message);
    this.name = "OrderError";
  }
}

function getLagosDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getTomorrow() {
  const date = new Date(`${getLagosDate()}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function isPastClosingTime(closingTime: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const hour = Number(
    parts.find((part) => part.type === "hour")?.value
  );

  const minute = Number(
    parts.find((part) => part.type === "minute")?.value
  );

  const [closingHour, closingMinute] = closingTime
    .split(":")
    .map(Number);

  return (
    hour * 60 + minute >=
    closingHour * 60 + closingMinute
  );
}

export async function createOrder(input: OrderInput): Promise<Order> {
  if (input.fulfilment === "delivery" && !input.address) {
    throw new OrderError("Please provide a delivery address.");
  }



  const ids = input.items.map((item) => item.id);

  if (new Set(ids).size !== ids.length) {
    throw new OrderError("Duplicate food selections.");
  }

  const orderRef = adminDb
    .collection("orders")
    .doc(input.requestId);

  return adminDb.runTransaction(async (transaction) => {
    // Prevent duplicate submissions and duplicate capacity counting.
    const existingOrder = await transaction.get(orderRef);

    if (existingOrder.exists) {
      return existingOrder.data() as Order;
    }

    // Respect the admin's ordering availability setting.

const settingsRef = adminDb
  .collection("settings")
  .doc("business");

const settingsSnapshot = await transaction.get(settingsRef);

const orderingEnabled =
  settingsSnapshot.data()?.orderingEnabled ?? true;

if (orderingEnabled !== true) {
  throw new OrderError(
    "Online ordering is currently closed. Please check back later.",
    503
  );
}

const orderingLinkRef = adminDb
  .collection("settings")
  .doc("orderingLink");

const orderingLinkSnapshot = await transaction.get(orderingLinkRef);
const orderingLink = orderingLinkSnapshot.data();

const submittedTokenHash = createHash("sha256")
  .update(input.orderingToken)
  .digest("hex");

if (
  orderingLink?.active !== true ||
  typeof orderingLink.tokenHash !== "string" ||
  submittedTokenHash !== orderingLink.tokenHash
) {
  throw new OrderError(
    "This ordering link is invalid or has expired.",
    403
  );
}

    // Retrieve authoritative product information.
    const productRefs = input.items.map((item) =>
      adminDb.collection("products").doc(item.id)
    );

    const snapshots = await transaction.getAll(...productRefs);

    const items: CartItem[] = [];

    for (let index = 0; index < snapshots.length; index++) {
      const snapshot = snapshots[index];
      const requested = input.items[index];

      if (!snapshot.exists) {
        throw new OrderError(
          "One of your selected meals is no longer available.",
          409
        );
      }

      const product = {
        ...snapshot.data(),
        id: snapshot.id,
      } as FoodItem;

      if (product.available !== true) {
        throw new OrderError(
          `${product.name} is currently unavailable.`,
          409
        );
      }

      if (
        !Number.isSafeInteger(product.price) ||
        product.price <= 0
      ) {
        throw new OrderError(
          "A product has an invalid price.",
          409
        );
      }

      if (product.price !== requested.price) {
        throw new OrderError(
          `The price of ${product.name} has changed. Please review your bag.`,
          409
        );
      }

      items.push({
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        category: product.category,
        tags: product.tags ?? [],
        cuisine: product.cuisine,
        image: product.image ?? "",
        unit: product.unit,
        available: product.available,
        quantity: requested.quantity,
      });
    }

    const hasDaily = items.some(
      (item) => item.category === "daily"
    );

    const hasBulk = items.some(
      (item) => item.category === "bulk"
    );

    if (hasDaily && hasBulk) {
      throw new OrderError(
        "Please place daily meals and bulk orders separately."
      );
    }

    const tomorrow = getTomorrow();

    if (input.deliveryDate < tomorrow) {
      throw new OrderError(
        "Please select a valid fulfilment date."
      );
    }

    if (hasDaily && input.deliveryDate !== tomorrow) {
      throw new OrderError(
        "Daily meals are available for tomorrow's menu only."
      );
    }

    // Validate and reserve daily-menu portions transactionally.
    let menuRef:
      | FirebaseFirestore.DocumentReference
      | null = null;

    let updatedOrderedQuantity = 0;

    if (hasDaily) {
      menuRef = adminDb
        .collection("dailyMenus")
        .doc(tomorrow);

      const menuSnapshot = await transaction.get(menuRef);

      if (!menuSnapshot.exists) {
        throw new OrderError(
          "Tomorrow's daily menu is not available.",
          409
        );
      }

      const menu = menuSnapshot.data();

      if (menu?.published !== true) {
        throw new OrderError(
          "Tomorrow's daily menu has not been published.",
          409
        );
      }

      if (menu.closed === true) {
        throw new OrderError(
          "Orders for tomorrow's menu are closed.",
          409
        );
      }

      if (
        typeof menu.closingTime !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(menu.closingTime)
      ) {
        throw new OrderError(
          "The daily menu ordering time is not configured.",
          409
        );
      }

      if (isPastClosingTime(menu.closingTime)) {
        throw new OrderError(
          "The closing time for tomorrow's menu has passed.",
          409
        );
      }

      const menuProductIds: string[] = Array.isArray(
        menu.productIds
      )
        ? menu.productIds
        : [];

      const selectedDailyIds = items
        .filter((item) => item.category === "daily")
        .map((item) => item.id);

      if (
        selectedDailyIds.some(
          (id) => !menuProductIds.includes(id)
        )
      ) {
        throw new OrderError(
          "One of your selected meals is no longer on tomorrow's menu.",
          409
        );
      }

      const capacity = menu.capacity;
      const orderedQuantity = menu.orderedQuantity ?? 0;

      if (
        !Number.isSafeInteger(capacity) ||
        capacity < 1 ||
        !Number.isSafeInteger(orderedQuantity) ||
        orderedQuantity < 0
      ) {
        throw new OrderError(
          "The daily menu capacity is not configured correctly.",
          409
        );
      }

      const requestedQuantity = items.reduce(
        (total, item) => total + item.quantity,
        0
      );

      updatedOrderedQuantity =
        orderedQuantity + requestedQuantity;

      if (updatedOrderedQuantity > capacity) {
        throw new OrderError(
          `Only ${Math.max(0, capacity - orderedQuantity)} portions remain for tomorrow.`,
          409
        );
      }
    }

    const subtotal = items.reduce(
      (total, item) =>
        total + item.price * item.quantity,
      0
    );

    const requiresConfirmation =
      input.fulfilment === "delivery" || hasBulk;

    if (!requiresConfirmation) {
      const bankConfigured = Boolean(
        business.bank.bankName &&
        business.bank.accountName &&
        /^\d{10}$/.test(business.bank.accountNumber)
      );

      if (!bankConfigured) {
        throw new OrderError(
          "Payment is currently unavailable."
        );
      }

      if (!input.senderName) {
        throw new OrderError(
          "Please provide the sender's account name."
        );
      }
    }

    const order: Order = {
      id: input.requestId,
      reference: `KK-${randomUUID()
        .replaceAll("-", "")
        .slice(0, 12)
        .toUpperCase()}`,
      fullName: input.fullName,
      phone: input.phone,
      fulfilment: input.fulfilment,
      address:
        input.fulfilment === "delivery"
          ? input.address
          : "",
      deliveryDate: input.deliveryDate,
      notes: input.notes,
      items,
      subtotal,
      requiresConfirmation,
      senderName: requiresConfirmation
        ? ""
        : input.senderName,
      paymentStatus: requiresConfirmation
        ? "unpaid"
        : "pending_verification",
      status: requiresConfirmation
        ? "awaiting_confirmation"
        : "payment_under_review",
      createdAt: new Date().toISOString(),
    };

    // All transaction reads are complete before writes.
    transaction.create(orderRef, order);

    if (menuRef) {
      transaction.update(menuRef, {
        orderedQuantity: updatedOrderedQuantity,
        updatedAt: new Date().toISOString(),
      });
    }

    return order;
  });
}
