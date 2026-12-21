"use client";

import {
  orderStatusLabels,
  orderStatusDescriptions,
  orderStatusColors,
} from "@/lib/order-status";

import type { Order } from "@/types";

interface LiveOrderStatusProps {
  status: Order["status"];
}

export default function LiveOrderStatus({
  status,
}: LiveOrderStatusProps) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5">

      <span
        className={`inline-block rounded-full px-3 py-1.5 text-xs font-semibold ${orderStatusColors[status]}`}
      >
        {orderStatusLabels[status]}
      </span>

      <p className="mt-4 text-sm leading-relaxed text-black/60">
        {orderStatusDescriptions[status]}
      </p>

    </div>
  );
}