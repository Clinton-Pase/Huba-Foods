"use client";

import { useEffect, useState } from "react";
import type { Order } from "@/types";

export type TrackedOrder = Pick<
  Order,
  | "id"
  | "reference"
  | "status"
  | "paymentStatus"
  | "subtotal"
  | "fulfilment"
  | "deliveryDate"
  | "requiresConfirmation"
  | "createdAt"
>;

export function useOrderTracking(
  orderId: string | null
) {
  const [order, setOrder] =
    useState<TrackedOrder | null>(null);

  const [loading, setLoading] = useState(
    Boolean(orderId)
  );

  const [error, setError] = useState("");

  useEffect(() => {
    setOrder(null);
    setError("");
    setLoading(Boolean(orderId));

    if (!orderId) return;

    let active = true;

    let timer: ReturnType<typeof setTimeout>;

    const controller = new AbortController();

    async function refreshOrder() {
      try {
        const response = await fetch(
          "/api/orders/track",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
            },

            body: JSON.stringify({ orderId }),

            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to track order."
          );
        }

        if (!active) return;

        setOrder(data.order);
        setError("");

        if (
          data.order.status === "completed" ||
          data.order.status === "cancelled"
        ) {
          return;
        }

      } catch (error) {
        if (!active) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to track order."
        );

      } finally {
        if (active) {
          setLoading(false);
        }
      }

      if (active) {
        timer = setTimeout(refreshOrder, 30000);
      }
    }

    refreshOrder();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };

  }, [orderId]);

  return {
    order,
    loading,
    error,
  };
}