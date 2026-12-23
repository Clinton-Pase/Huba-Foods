"use client";

import { useEffect, useState } from "react";

import {
  X,
  Phone,
  MapPin,
  CalendarDays,
  ArrowRight,
  MessageCircle,
} from "lucide-react";

import { auth } from "@/lib/firebase";

import {
  orderStatusLabels,
  orderStatusColors,
} from "@/lib/order-status";

import type { Order } from "@/types";

interface AdminOrderDetailsProps {
  orderId: string;
  onClose: () => void;
  onUpdated: () => void;
}

type Action =
  | "confirm_order"
  | "verify_payment"
  | "start_preparing"
  | "dispatch"
  | "complete"
  | "cancel";

function formatMoney(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}


function getWhatsAppUrl(order: Order) {
  const phone = order.phone.replace(/\D/g, "");

  const internationalPhone = phone.startsWith("0")
    ? `234${phone.slice(1)}`
    : phone;

  const message = [
    `Hello ${order.fullName},`,
    `This is Koba Krave regarding your order ${order.reference}.`,
    `Current order status: ${orderStatusLabels[order.status]}.`,
    "Please let us know if you have any questions.",
  ].join("\n\n");

  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(message)}`;
}


export default function AdminOrderDetails({
  orderId,
  onClose,
  onUpdated,
}: AdminOrderDetailsProps) {

  const [order, setOrder] = useState<Order | null>(null);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrder() {
      setLoading(true);
      setError("");

      try {
        const user = auth.currentUser;

        if (!user) {
          throw new Error("Please sign in again.");
        }

        const token = await user.getIdToken();

        const response = await fetch(
          `/api/admin/order?id=${encodeURIComponent(orderId)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message);
        }

        if (controller.signal.aborted) return;

        setOrder(data.order);

        setDeliveryFee(
          data.order.deliveryFee !== undefined
            ? String(data.order.deliveryFee)
            : ""
        );

      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load order."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadOrder();

    return () => controller.abort();

  }, [orderId]);

  const fee = Number(deliveryFee || 0);

  const validFee =
    deliveryFee.trim() !== "" &&
    Number.isInteger(fee) &&
    fee >= 0 &&
    fee <= 1000000;

  async function updateOrder(action: Action) {
    if (updating || !order) return;

    if (
      action === "confirm_order" &&
      order.fulfilment === "delivery" &&
      !validFee
    ) {
      setError("Please enter a valid delivery fee.");
      return;
    }

    if (action === "verify_payment") {
      const confirmed = window.confirm(
        "Have you checked your bank account and verified receipt of the full payment?"
      );

      if (!confirmed) return;
    }

    if (action === "cancel") {
      if (!window.confirm("Cancel this unpaid order?")) {
        return;
      }
    }

    setUpdating(true);
    setError("");

    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("Please sign in again.");
      }

      const token = await user.getIdToken();

      const response = await fetch("/api/admin/order", {
        method: "PATCH",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify({
          orderId,
          action,

          ...(action === "confirm_order"
            ? {
                deliveryFee:
                  order.fulfilment === "pickup" ? 0 : fee,
              }
            : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setOrder(data.order);
      onUpdated();

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update order."
      );

    } finally {
      setUpdating(false);
    }
  }

  const actionButtonClass =
    "flex w-full items-center justify-between rounded-full bg-black px-6 py-4 text-sm font-semibold text-white transition hover:bg-accent disabled:opacity-40";

  const total = order
    ? order.totalPayable ??
      (
        order.subtotal +
        (
          order.fulfilment === "delivery" &&
          validFee
            ? fee
            : 0
        )
      )
    : 0;

  return (
    <div className="fixed inset-0 z-[100]">

      {/* Overlay */}

      <button
        type="button"
        aria-label="Close order details"
        disabled={updating}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Manage order"
        className="absolute right-0 top-0 h-dvh w-full max-w-xl overflow-y-auto bg-background shadow-2xl"
      >

        {/* Header */}

        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-background p-5">

          <h2 className="text-xl font-bold">
            Order details
          </h2>

          <button
            type="button"
            disabled={updating}
            aria-label="Close order details"
            onClick={onClose}
            className="p-2"
          >
            <X size={24} />
          </button>

        </header>

        <main className="space-y-6 p-5 sm:p-7">

          {loading && (
            <p className="py-16 text-center text-sm text-black/50">
              Loading order...
            </p>
          )}

          {order && !loading && (
            <>

              {/* Reference */}

              <section className="rounded-2xl bg-primary p-5">

                <p className="text-sm text-black/60">
                  Order reference
                </p>

                <h2 className="mt-2 break-words text-2xl font-bold">
                  {order.reference}
                </h2>

                <span
                  className={`mt-4 inline-block rounded-full px-3 py-1.5 text-xs font-semibold ${orderStatusColors[order.status]}`}
                >
                  {orderStatusLabels[order.status]}
                </span>

              </section>

              {/* Customer */}

              <section className="space-y-3 rounded-xl border border-black/10 bg-white p-5">

                <h3 className="text-lg font-bold">
                  Customer information
                </h3>

                <p className="font-semibold">
                  {order.fullName}
                </p>

                

                <a
                  href={`tel:${order.phone}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <Phone size={17} />
                  {order.phone}
                </a>

                <a
  href={getWhatsAppUrl(order)}
  target="_blank"
  rel="noopener noreferrer"
  className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-700 transition hover:bg-green-100"
>
  <MessageCircle size={17} />
  WhatsApp customer
</a>

                <div className="flex items-start gap-3 text-sm">
                  <MapPin size={17} className="shrink-0" />

                  {order.fulfilment === "delivery"
                    ? order.address
                    : "Customer pickup"}
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <CalendarDays size={17} />
                  {order.deliveryDate}
                </div>

                {order.notes && (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <p className="mb-1 font-semibold">
                      Order notes
                    </p>

                    {order.notes}
                  </div>
                )}

              </section>

              {/* Meals and prices */}

              <section className="rounded-xl border border-black/10 bg-white p-5">

                <h3 className="mb-3 text-lg font-bold">
                  Ordered meals
                </h3>

                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-3 border-b border-black/10 py-4 text-sm"
                  >

                    <div>
                      <p className="font-semibold">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs text-black/50">
                        {item.quantity} × {item.unit}
                      </p>
                    </div>

                    <span className="font-medium">
                      {formatMoney(item.price * item.quantity)}
                    </span>

                  </div>
                ))}

                <div className="mt-5 flex justify-between text-sm">
                  <span>Food subtotal</span>
                  <span>{formatMoney(order.subtotal)}</span>
                </div>

                {order.status === "awaiting_confirmation" &&
                  order.fulfilment === "delivery" && (

                    <div className="mt-5">

                      <label
                        htmlFor="deliveryFee"
                        className="mb-2 block text-sm font-semibold"
                      >
                        Delivery fee (₦)
                      </label>

                      <input
                        id="deliveryFee"
                        type="number"
                        min={0}
                        step={1}
                        value={deliveryFee}
                        disabled={updating}
                        onChange={(event) =>
                          setDeliveryFee(event.target.value)
                        }
                        placeholder="Enter delivery fee"
                        className="w-full rounded-xl border border-black/15 px-4 py-3 outline-none focus:border-primary"
                      />

                    </div>
                  )}

                {order.deliveryFee !== undefined && (
                  <div className="mt-3 flex justify-between text-sm">
                    <span>Delivery fee</span>
                    <span>{formatMoney(order.deliveryFee)}</span>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between border-t border-black/10 pt-5">

                  <span className="font-semibold">
                    {order.status === "awaiting_confirmation"
                      ? "Proposed total"
                      : "Total payable"}
                  </span>

                  <span className="text-2xl font-bold">
                    {formatMoney(total)}
                  </span>

                </div>

              </section>

              {/* Payment information */}

              <section className="space-y-3 rounded-xl border border-black/10 bg-white p-5">

                <h3 className="text-lg font-bold">
                  Payment information
                </h3>

                <div className="flex justify-between gap-3 text-sm">

                  <span className="text-black/50">
                    Status
                  </span>

                  <span className="font-semibold">
                    {order.paymentStatus === "paid"
                      ? "Paid"
                      : order.paymentStatus === "pending_verification"
                        ? "Awaiting verification"
                        : "Unpaid"}
                  </span>

                </div>

                {order.senderName && (
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-black/50">
                      Sender
                    </span>

                    <span className="font-medium">
                      {order.senderName}
                    </span>
                  </div>
                )}

              </section>

              {/* Order actions */}

              <section className="space-y-3">

                {order.status === "awaiting_confirmation" && (
                  <button
                    type="button"
                    disabled={
                      updating ||
                      (
                        order.fulfilment === "delivery" &&
                        !validFee
                      )
                    }
                    onClick={() => updateOrder("confirm_order")}
                    className={actionButtonClass}
                  >
                    Confirm order & request payment
                    <ArrowRight size={18} />
                  </button>
                )}

                {order.status === "awaiting_payment" && (
                  <div className="rounded-xl bg-primary/15 p-4 text-sm">
                    Waiting for the customer to make payment.
                  </div>
                )}

                {order.status === "payment_under_review" && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => updateOrder("verify_payment")}
                    className={actionButtonClass}
                  >
                    Verify payment
                    <ArrowRight size={18} />
                  </button>
                )}

                {order.status === "confirmed" && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => updateOrder("start_preparing")}
                    className={actionButtonClass}
                  >
                    Start preparing
                    <ArrowRight size={18} />
                  </button>
                )}

                {order.status === "preparing" && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => updateOrder("dispatch")}
                    className={actionButtonClass}
                  >
                    {order.fulfilment === "delivery"
                      ? "Mark as out for delivery"
                      : "Mark as ready for pickup"}

                    <ArrowRight size={18} />
                  </button>
                )}

                {["out_for_delivery", "ready_for_pickup"].includes(
                  order.status
                ) && (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => updateOrder("complete")}
                    className={actionButtonClass}
                  >
                    Complete order
                    <ArrowRight size={18} />
                  </button>
                )}

                {order.status === "completed" && (
                  <div className="rounded-xl bg-green-50 p-4 text-sm font-medium text-green-700">
                    This order has been completed.
                  </div>
                )}

                {order.status === "cancelled" && (
                  <div className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700">
                    This order has been cancelled.
                  </div>
                )}

                {order.paymentStatus === "unpaid" &&
                  ["awaiting_confirmation", "awaiting_payment"].includes(
                    order.status
                  ) && (

                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => updateOrder("cancel")}
                      className="w-full rounded-full border border-red-200 px-6 py-4 text-sm font-semibold text-accent disabled:opacity-40"
                    >
                      Cancel order
                    </button>
                  )}

                {updating && (
                  <p className="text-center text-xs text-black/50">
                    Updating order...
                  </p>
                )}

              </section>

            </>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </p>
          )}

        </main>

      </aside>

    </div>
  );
}