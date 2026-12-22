"use client";

import { useState } from "react";
import {
  Search,
  ReceiptText,
  ArrowRight,
} from "lucide-react";

import AdminOrderDetails from "@/components/admin/AdminOrderDetails";

import {
  orderStatusLabels,
  orderStatusColors,
} from "@/lib/order-status";

import type { Order } from "@/types";

export type AdminOrder = Pick<
  Order,
  | "id"
  | "reference"
  | "fullName"
  | "subtotal"
  | "status"
  | "paymentStatus"
  | "fulfilment"
  | "createdAt"
>;

interface RecentOrdersProps {
  orders: AdminOrder[];
  onUpdated: () => void;
}

export default function RecentOrders({
  orders,
  onUpdated,
}: RecentOrdersProps) {

  const [search, setSearch] = useState("");

  const [selectedOrderId, setSelectedOrderId] =
    useState<string | null>(null);

  const filteredOrders = orders.filter((order) => {
    const query = search.trim().toLowerCase();

    return (
      order.reference.toLowerCase().includes(query) ||
      order.fullName.toLowerCase().includes(query)
    );
  });

  return (
    <>

      <section className="overflow-hidden rounded-2xl border border-black/10 bg-white">

        {/* Header */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 p-5">

          <div>

            <h2 className="text-xl font-bold">
              Recent orders
            </h2>

            <p className="mt-1 text-xs text-black/50">
              {filteredOrders.length} of {orders.length} orders
            </p>

          </div>

          {/* Search */}

          <div className="relative w-full sm:w-64">

            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-black/40"
            />

            <input
              type="search"
              aria-label="Search orders"
              placeholder="Search orders"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-full border border-black/10 py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
            />

          </div>

        </div>

        {/* Empty state */}

        {filteredOrders.length === 0 ? (

          <div className="py-20 text-center">

            <ReceiptText
              size={40}
              strokeWidth={1.2}
              className="mx-auto text-black/30"
            />

            <p className="mt-4 font-semibold">
              No orders found.
            </p>

          </div>

        ) : (

          /* Orders table */

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1000px] text-left text-sm">

              {/* Table headings */}

              <thead className="bg-muted text-xs text-black/60">

                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Fulfilment</th>
                  <th className="px-5 py-4">Food subtotal</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>

              </thead>

              {/* Table rows */}

              <tbody className="divide-y divide-black/5">

                {filteredOrders.map((order) => (

                  <tr
                    key={order.id}
                    className="transition hover:bg-muted/40"
                  >

                    {/* Reference */}

                    <td className="px-5 py-5">

                      <p className="font-semibold">
                        {order.reference}
                      </p>

                      <p className="mt-1 text-xs text-black/45">
                        {new Date(
                          order.createdAt
                        ).toLocaleDateString("en-NG", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "Africa/Lagos",
                        })}
                      </p>

                    </td>

                    {/* Customer */}

                    <td className="px-5 py-5 font-medium">
                      {order.fullName}
                    </td>

                    {/* Fulfilment */}

                    <td className="px-5 py-5 capitalize">
                      {order.fulfilment}
                    </td>

                    {/* Amount */}

                    <td className="px-5 py-5 font-semibold">
                      ₦{order.subtotal.toLocaleString("en-NG")}
                    </td>

                    {/* Payment status */}

                    <td className="px-5 py-5">

                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
                          order.paymentStatus === "paid"
                            ? "bg-green-100 text-green-700"
                            : order.paymentStatus === "pending_verification"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >

                        {order.paymentStatus === "paid"
                          ? "Paid"
                          : order.paymentStatus === "pending_verification"
                            ? "Under review"
                            : "Unpaid"}

                      </span>

                    </td>

                    {/* Order status */}

                    <td className="px-5 py-5">

                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
                          orderStatusColors[order.status]
                        }`}
                      >
                        {orderStatusLabels[order.status]}
                      </span>

                    </td>

                    {/* View order */}

                    <td className="px-5 py-5">

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrderId(order.id)
                        }
                        className="flex items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 py-2.5 text-xs font-semibold transition hover:bg-black hover:text-white"
                      >

                        View order

                        <ArrowRight size={15} />

                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* Order management drawer */}

      {selectedOrderId && (
        <AdminOrderDetails
          key={selectedOrderId}
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onUpdated={onUpdated}
        />
      )}

    </>
  );
}