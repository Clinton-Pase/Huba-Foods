"use client";

import { useEffect } from "react";

import {
  ArrowLeft,
  Check,
  Clock3,
  Circle,
  XCircle,
  MapPin,
  CalendarDays,
} from "lucide-react";

import type { Order, OrderStatus } from "@/types";

import LiveOrderStatus from "@/components/LiveOrderStatus";
import OrderPayment from "@/components/OrderPayment";

interface OrderDetailsProps {
  order: Order;
  onClose: () => void;
  onUpdated: (order: Order) => void;
}

const statusProgress: Record<OrderStatus, number> = {
  awaiting_confirmation: 0,
  awaiting_payment: 1,
  payment_under_review: 1,
  confirmed: 2,
  preparing: 3,
  ready_for_pickup: 4,
  out_for_delivery: 4,
  completed: 5,
  cancelled: -1,
};

export default function OrderDetails({
  order,
  onClose,
  onUpdated,
}: OrderDetailsProps) {

  const currentStep = statusProgress[order.status];

  const steps = [
    {
      title: "Order received",
      description: "Your order has been recorded.",
    },
    {
      title: "Order and payment review",
      description:
        order.status === "awaiting_payment"
          ? "Your order is awaiting payment."
          : "Order details and payment are being reviewed.",
    },
    {
      title: "Order confirmed",
      description: "Your order is confirmed.",
    },
    {
      title: "Preparing your food",
      description: "Your meals are being prepared.",
    },
    {
      title:
        order.fulfilment === "delivery"
          ? "Out for delivery"
          : "Ready for pickup",

      description:
        order.fulfilment === "delivery"
          ? "Your order is on its way."
          : "Your order is ready for collection.",
    },
    {
      title: "Completed",
      description: "Enjoy your delicious meal!",
    },
  ];

  useEffect(() => {
    const previous = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.body.style.overflow = previous;

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order details"
      className="fixed inset-0 z-[80] overflow-y-auto bg-background"
    >

      <main className="mx-auto max-w-xl px-5 pb-16 pt-6">

        {/* Back button */}

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 py-2 text-sm font-medium transition hover:text-accent"
        >
          <ArrowLeft size={21} />
          Back to orders
        </button>

        <h1 className="mt-6 text-4xl font-bold tracking-tight">
          Order details
        </h1>

        {/* Order reference */}

        <section className="mt-7 rounded-2xl bg-primary p-6">

          <p className="text-xs uppercase tracking-widest text-black/60">
            Order reference
          </p>

          <h2 className="mt-2 break-words text-3xl font-extrabold">
            {order.reference}
          </h2>

        </section>

        {/* Live status */}

        <section className="mt-4">
          <LiveOrderStatus status={order.status} />
        </section>

        {/* Customer payment */}

        {order.status === "awaiting_payment" && (
          <OrderPayment
            key={order.id}
            order={order}
            onUpdated={onUpdated}
          />
        )}

        {/* Order progress */}

        <section className="mt-9">

          <h2 className="mb-6 text-xl font-bold">
            Order progress
          </h2>

          {order.status === "cancelled" ? (

            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-red-700">

              <XCircle size={24} />

              <p className="text-sm font-medium">
                This order has been cancelled.
              </p>

            </div>

          ) : (

            <div>
              {steps.map((step, index) => {

                const completed =
                  index < currentStep ||
                  order.status === "completed";

                const active =
                  index === currentStep &&
                  order.status !== "completed";

                return (
                  <div
                    key={step.title}
                    className="relative flex gap-4 pb-7"
                  >

                    {index !== steps.length - 1 && (
                      <span
                        className={`absolute left-[17px] top-9 h-[calc(100%-36px)] w-px ${
                          completed
                            ? "bg-green-600"
                            : "bg-black/10"
                        }`}
                      />
                    )}

                    <div
                      className={`relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ${
                        completed
                          ? "bg-green-600 text-white"
                          : active
                            ? "bg-primary text-black"
                            : "bg-muted text-black/25"
                      }`}
                    >

                      {completed ? (
                        <Check size={19} />
                      ) : active ? (
                        <Clock3 size={18} />
                      ) : (
                        <Circle size={13} />
                      )}

                    </div>

                    <div className="pt-1">

                      <p
                        className={`text-sm font-semibold ${
                          !completed && !active
                            ? "text-black/35"
                            : ""
                        }`}
                      >
                        {step.title}
                      </p>

                      {(completed || active) && (
                        <p className="mt-1 text-xs leading-relaxed text-black/50">
                          {step.description}
                        </p>
                      )}

                    </div>

                  </div>
                );
              })}
            </div>

          )}

        </section>

        {/* Ordered meals */}

        <section className="mt-5 border-t border-black/10 pt-7">

          <h2 className="mb-4 text-xl font-bold">
            Your meals
          </h2>

          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex justify-between gap-4 border-b border-black/10 py-4 text-sm"
            >

              <div>
                <p className="font-semibold">
                  {item.name}
                </p>

                <p className="mt-1 text-xs text-black/50">
                  {item.quantity} × {item.unit}
                </p>
              </div>

              <p className="shrink-0 font-medium">
                ₦{(
                  item.quantity * item.price
                ).toLocaleString("en-NG")}
              </p>

            </div>
          ))}

          <div className="mt-5 flex justify-between font-semibold">

            <span>Food subtotal</span>

            <span>
              ₦{order.subtotal.toLocaleString("en-NG")}
            </span>

          </div>

          {order.totalPayable != null && (
            <div className="mt-4 space-y-3 border-t border-black/10 pt-4">

              <div className="flex justify-between text-sm">

                <span>Delivery fee</span>

                <span>
                  ₦{(order.deliveryFee ?? 0).toLocaleString("en-NG")}
                </span>

              </div>

              <div className="flex justify-between text-xl font-bold">

                <span>Total payable</span>

                <span>
                  ₦{order.totalPayable.toLocaleString("en-NG")}
                </span>

              </div>

            </div>
          )}

        </section>

        {/* Payment information */}

        <section className="mt-8 rounded-xl border border-black/10 bg-white p-5">

          <h2 className="mb-4 text-lg font-bold">
            Payment information
          </h2>

          <div className="flex items-center justify-between gap-3 text-sm">

            <span className="text-black/50">
              Payment status
            </span>

            <span
              className={`font-semibold ${
                order.paymentStatus === "paid"
                  ? "text-green-700"
                  : "text-black/75"
              }`}
            >
              {order.paymentStatus === "paid"
                ? "Paid"
                : order.paymentStatus === "pending_verification"
                  ? "Under verification"
                  : "Unpaid"}
            </span>

          </div>

          <p className="mt-3 text-xs text-black/45">
            Payment method: Bank transfer
          </p>

          {order.senderName && (
            <p className="mt-2 text-xs text-black/45">
              Sender: {order.senderName}
            </p>
          )}

          {order.requiresConfirmation && (
            <p className="mt-3 text-xs leading-relaxed text-black/50">
              The final payable amount is subject to
              order confirmation and applicable delivery charges.
            </p>
          )}

        </section>

        {/* Fulfilment details */}

        <section className="mt-8 space-y-5">

          <h2 className="text-xl font-bold">
            Fulfilment details
          </h2>

          <div className="flex items-start gap-3">

            <CalendarDays size={21} />

            <div>
              <p className="text-sm font-semibold">
                Scheduled date
              </p>

              <p className="mt-1 text-sm text-black/50">
                {order.deliveryDate}
              </p>
            </div>

          </div>

          <div className="flex items-start gap-3">

            <MapPin size={21} className="shrink-0" />

            <div>
              <p className="text-sm font-semibold capitalize">
                {order.fulfilment}
              </p>

              <p className="mt-1 text-sm text-black/50">
                {order.fulfilment === "delivery"
                  ? order.address
                  : "Pickup instructions will be provided."}
              </p>
            </div>

          </div>

          {order.notes && (
            <div className="rounded-xl bg-muted p-4">

              <p className="text-sm font-semibold">
                Order notes
              </p>

              <p className="mt-2 text-sm text-black/60">
                {order.notes}
              </p>

            </div>
          )}

        </section>

        <button
          type="button"
          onClick={onClose}
          className="mt-9 w-full rounded-full bg-black py-4 font-semibold text-white transition hover:bg-accent active:scale-[0.98]"
        >
          Back to orders
        </button>

      </main>

    </div>
  );
}