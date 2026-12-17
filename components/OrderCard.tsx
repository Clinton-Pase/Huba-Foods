"use client";

import { ArrowRight, CalendarDays } from "lucide-react";
import type { Order, OrderStatus } from "@/types";

export const statusLabels: Record<OrderStatus, string> = {
  awaiting_confirmation: "Awaiting confirmation",
  awaiting_payment: "Awaiting payment",
  payment_under_review: "Verifying payment",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready_for_pickup: "Ready for pickup",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function getStatusStyle(status: OrderStatus) {
  switch (status) {
    case "completed":
    case "confirmed":
      return "bg-green-50 text-green-700";

    case "cancelled":
      return "bg-red-50 text-red-700";

    case "preparing":
    case "ready_for_pickup":
    case "out_for_delivery":
      return "bg-blue-50 text-blue-700";

    default:
      return "bg-primary/15 text-black/75";
  }
}

interface OrderCardProps {
  order: Order;
  onSelect: (order: Order) => void;
}

export default function OrderCard({
  order,
  onSelect,
}: OrderCardProps) {
  const itemCount = order.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <article className="rounded-2xl border border-black/10 bg-white p-5 transition hover:border-black/25 sm:p-6">

      {/* Order reference and status */}

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div>
          <h3 className="font-bold tracking-tight">
            {order.reference}
          </h3>

          <p className="mt-1 text-xs text-black/45">
            {new Date(order.createdAt).toLocaleDateString(
              "en-NG",
              {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Africa/Lagos",
              }
            )}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-[11px] font-medium ${getStatusStyle(
            order.status
          )}`}
        >
          {statusLabels[order.status]}
        </span>

      </div>

      {/* Ordered meals */}

      <div className="my-5 space-y-3 border-y border-black/10 py-5">

        {order.items.slice(0, 2).map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-4"
          >

            <div>
              <p className="text-sm font-semibold">
                {item.name}
              </p>

              <p className="mt-1 text-xs text-black/45">
                {item.quantity} × {item.unit}
              </p>
            </div>

            <p className="shrink-0 text-sm font-medium">
              ₦{(
                item.price * item.quantity
              ).toLocaleString("en-NG")}
            </p>

          </div>
        ))}

        {order.items.length > 2 && (
          <p className="text-xs text-black/45">
            + {order.items.length - 2} other meal selections
          </p>
        )}

      </div>

      {/* Fulfilment */}

      <div className="flex items-center gap-2 text-xs text-black/50">
        <CalendarDays size={16} />

        <span className="capitalize">
          {order.fulfilment}
        </span>

        <span>·</span>

        <span>{order.deliveryDate}</span>
      </div>

      {/* Total */}

      <div className="mt-5 flex items-end justify-between">

        <div>
          <p className="text-xs text-black/45">
            Food subtotal · {itemCount} selected
          </p>

          <p className="mt-1 text-2xl font-bold">
            ₦{order.subtotal.toLocaleString("en-NG")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelect(order)}
          aria-label={`View order ${order.reference}`}
          className="flex size-11 items-center justify-center rounded-full bg-primary transition hover:bg-black hover:text-white active:scale-95"
        >
          <ArrowRight size={21} />
        </button>

      </div>

    </article>
  );
}