"use client";

import { useState } from "react";

import {
  Landmark,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";

import { useBusinessSettings } from "@/hooks/useBusinessSettings";

import type { Order } from "@/types";

interface OrderPaymentProps {
  order: Order;
  onUpdated: (order: Order) => void;
}


export default function OrderPayment({
  order,
  onUpdated,
}: OrderPaymentProps) {

  const [senderName, setSenderName] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { settings } = useBusinessSettings();

const bankConfigured = Boolean(
  settings.bank.bankName &&
  settings.bank.accountName &&
  /^\d{10}$/.test(settings.bank.accountNumber)
);
  const total = order.totalPayable;

  const amountReady =
    typeof total === "number" &&
    Number.isSafeInteger(total) &&
    total > 0;

  if (
    order.status !== "awaiting_payment" ||
    order.paymentStatus !== "unpaid"
  ) {
    return null;
  }

  async function copyAccountNumber() {
    try {
      await navigator.clipboard.writeText(
        settings.bank.accountNumber
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);

    } catch {
      setError("Please copy the account number manually.");
    }
  }

  async function submitPayment() {
    if (
      submitting ||
      senderName.trim().length < 2 ||
      !bankConfigured ||
      !amountReady
    ) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/orders/payment", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          orderId: order.id,
          senderName: senderName.trim(),
          expectedTotal: total,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit payment."
        );
      }

      onUpdated({
        ...order,
        ...data.order,
      });

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to submit payment."
      );

    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-8 space-y-5 rounded-2xl border border-black/10 bg-white p-5 sm:p-6">

      <div className="flex items-center gap-3">
        <Landmark size={24} />

        <h2 className="text-xl font-bold">
          Complete your payment
        </h2>
      </div>

      {!amountReady ? (
        <p className="rounded-xl bg-muted p-4 text-sm">
          Waiting for your final order amount.
          Please check again shortly.
        </p>
      ) : (
        <>

          {/* Payment breakdown */}

          <div className="space-y-3 rounded-xl bg-primary/10 p-4">

            <div className="flex justify-between text-sm">

              <span>Food subtotal</span>

              <span>
                ₦{order.subtotal.toLocaleString("en-NG")}
              </span>

            </div>

            <div className="flex justify-between text-sm">

              <span>Delivery fee</span>

              <span>
                ₦{(order.deliveryFee ?? 0).toLocaleString("en-NG")}
              </span>

            </div>

            <div className="flex items-center justify-between border-t border-black/10 pt-4">

              <span className="font-semibold">
                Total payable
              </span>

              <span className="text-2xl font-bold">
                ₦{total.toLocaleString("en-NG")}
              </span>

            </div>

          </div>

          {bankConfigured ? (
            <>

              {/* Account details */}

              <div className="space-y-5 rounded-xl border border-black/10 p-4">

                <div>
                  <p className="text-xs text-black/50">
                    Bank name
                  </p>

                  <p className="mt-1 font-semibold">
                    {settings.bank.bankName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-black/50">
                    Account name
                  </p>

                  <p className="mt-1 font-semibold">
                    {settings.bank.accountName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-black/50">
                    Account number
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-3">

                    <p className="text-xl font-bold tracking-wide">
                      {settings.bank.accountNumber}
                    </p>

                    <button
                      type="button"
                      onClick={copyAccountNumber}
                      className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm font-medium"
                    >
                      {copied
                        ? <Check size={16} />
                        : <Copy size={16} />}

                      {copied ? "Copied" : "Copy"}

                    </button>

                  </div>
                </div>

              </div>

              {/* Sender details */}

              <div>

                <label
                  htmlFor="paymentSender"
                  className="mb-2 block text-sm font-semibold"
                >
                  Name on sender&apos;s account
                </label>

                <input
                  id="paymentSender"
                  value={senderName}
                  disabled={submitting}
                  onChange={(event) => {
                    setSenderName(event.target.value);
                    setError("");
                  }}
                  placeholder="Enter account name"
                  className="w-full rounded-xl border border-black/15 px-4 py-4 outline-none focus:border-primary"
                />

              </div>

              <button
                type="button"
                disabled={
                  submitting ||
                  senderName.trim().length < 2
                }
                onClick={submitPayment}
                className="flex w-full items-center justify-between rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent disabled:opacity-40"
              >
                {submitting
                  ? "Submitting..."
                  : "I've made payment"}

                <ArrowRight size={19} />
              </button>

              <p className="text-center text-xs text-black/50">
                Your payment will be verified before preparation.
              </p>

            </>
          ) : (
            <p className="rounded-xl bg-muted p-4 text-sm">
              Bank details have not been configured.
              Payment is currently unavailable.
            </p>
          )}

        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-accent">
          {error}
        </p>
      )}

    </section>
  );
}