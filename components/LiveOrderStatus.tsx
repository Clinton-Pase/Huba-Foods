"use client";

import { useOrderTracking } from "@/hooks/useOrderTracking";

import {
  orderStatusLabels,
  orderStatusDescriptions,
  orderStatusColors,
} from "@/lib/order-status";

import type { Order } from "@/types";

type LiveOrderStatusProps = {
  orderId: string;
  initialStatus: Order["status"];
};

export default function LiveOrderStatus({
  orderId,
  initialStatus,
}: LiveOrderStatusProps) {
  const { order, loading, error } =
    useOrderTracking(orderId);

  const status = order?.status ?? initialStatus;

  const isFinished =
    status === "completed" ||
    status === "cancelled";

  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5">

      {/* Status indicator */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${orderStatusColors[status]}`}
        >
          {orderStatusLabels[status]}
        </span>

        {order && !error && !isFinished && (
          <div className="flex items-center gap-2">

            <span className="relative flex h-2 w-2">

              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />

              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />

            </span>

            <span className="text-xs text-black/50">
              Live updates
            </span>

          </div>
        )}

      </div>

      {/* Status description */}

      <h3 className="mt-5 text-xl font-bold tracking-tight">
        {orderStatusLabels[status]}
      </h3>

      <p className="mt-2 text-sm leading-relaxed text-black/60">
        {orderStatusDescriptions[status]}
      </p>

      {loading && (
        <p className="mt-4 text-xs text-black/40">
          Checking latest status...
        </p>
      )}

      {error && (
        <p className="mt-4 text-xs text-amber-700">
          Unable to refresh status. Showing last known update.
        </p>
      )}

    </div>
  );
}