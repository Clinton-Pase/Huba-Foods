import type { Order } from "@/types";

const STORAGE_KEY = "koba-krave-orders";

export function getOrders(): Order[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrder(order: Order) {
  const orders = getOrders();

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([
      order,
      ...orders.filter((item) => item.id !== order.id),
    ])
  );
}

export function getOrderById(id: string) {
  return getOrders().find((order) => order.id === id);
}

export function generateOrderReference(id: string) {
  return `KK-${id.replaceAll("-", "").slice(0, 8).toUpperCase()}`;
}