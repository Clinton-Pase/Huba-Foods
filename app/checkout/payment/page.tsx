"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  CheckCircle2,
  Clock3,
  Landmark,
} from "lucide-react";

import Header from "@/components/Header";
import { useCart } from "@/context/CartContext";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";

import { saveOrder } from "@/lib/orders";

import type {
  CheckoutSession,
  Order,
} from "@/types";

export default function PaymentPage() {
  const router = useRouter();

  const {
    cartCount,
    setCartOpen,
    clearCart,
  } = useCart();

const [checkout, setCheckout] = useState<
  (CheckoutSession & { orderingToken: string }) | null
>(null);

  const [loading, setLoading] = useState(true);
  const [senderName, setSenderName] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submissionLock = useRef(false);
  const { settings } = useBusinessSettings();

const bankConfigured = Boolean(
  settings.bank.bankName &&
  settings.bank.accountName &&
  /^\d{10}$/.test(settings.bank.accountNumber)
);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(
        "koba-krave-checkout"
      );

      if (stored) {
        const parsed = JSON.parse(stored);

        if (Array.isArray(parsed.items) && parsed.items.length) {
          setCheckout(parsed);
        }
      }
    } catch {
      setError("Unable to retrieve checkout details.");
    } finally {
      setLoading(false);
    }
  }, []);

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

async function submitOrder() {
  if (!checkout || submissionLock.current) return;

  if (
    !checkout.requiresConfirmation &&
    (!senderName.trim() || !bankConfigured)
  ) {
    setError("Please complete the payment details.");
    return;
  }

  submissionLock.current = true;
  setSubmitting(true);
  setError("");

  try {
    let requestId = sessionStorage.getItem(
      "koba-krave-request-id"
    );

    if (!requestId) {
      requestId = crypto.randomUUID();

      sessionStorage.setItem(
        "koba-krave-request-id",
        requestId
      );
    }

    const response = await fetch("/api/orders", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        requestId,

        fullName: checkout.fullName,
        phone: checkout.phone,
        fulfilment: checkout.fulfilment,
        address: checkout.address,
        deliveryDate: checkout.deliveryDate,
        notes: checkout.notes,
        orderingToken: checkout.orderingToken,

        senderName: checkout.requiresConfirmation
          ? ""
          : senderName.trim(),

        items: checkout.items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
          price: item.price,
        })),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to submit order."
      );
    }

    const order: Order = data.order;

    // Keep a local copy for our existing history interface.

    saveOrder(order);

    sessionStorage.setItem(
      "koba-krave-latest-order",
      order.id
    );

    sessionStorage.removeItem(
      "koba-krave-checkout"
    );

    sessionStorage.removeItem(
      "koba-krave-request-id"
    );

    clearCart();
    setCartOpen(false);

    router.replace("/checkout/success");

  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Unable to submit your order."
    );

    submissionLock.current = false;
    setSubmitting(false);
  }
}

  return (
    <>
      <Header
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
      />

      <main className="mx-auto max-w-xl px-5 pb-16 pt-6 sm:px-8">

        {/* BACK BUTTON */}

        <Link
          href="/checkout"
          className="inline-flex items-center gap-2 text-sm font-medium transition hover:text-accent active:opacity-60"
        >
          <ArrowLeft size={19} />
          Back to checkout
        </Link>

        {/* PAGE TITLE */}

        <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-5xl">
          {checkout?.requiresConfirmation
            ? "Confirm order"
            : "Payment"}
        </h1>

        <p className="mt-2 text-sm text-black/50">
          You&apos;re almost there.
        </p>

        {/* PROGRESS */}

        <div className="my-8 flex items-center gap-3 text-xs sm:text-sm">

          <span className="flex items-center gap-1 text-black/60">
            <CheckCircle2 size={15} />
            Details
          </span>

          <span className="h-0.5 flex-1 bg-primary" />

          <span className="font-bold">
            02 {checkout?.requiresConfirmation
              ? "Confirm"
              : "Payment"}
          </span>

          <span className="h-0.5 flex-1 bg-black/10" />

          <span className="text-black/40">
            03 Done
          </span>

        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-black/50">
            Loading your order...
          </p>
        ) : !checkout ? (
          <section className="py-16 text-center">

            <h2 className="text-2xl font-semibold">
              No checkout details found.
            </h2>

            <Link
              href="/checkout"
              className="mt-6 inline-block rounded-full bg-primary px-8 py-4 font-semibold"
            >
              Return to checkout
            </Link>

          </section>
        ) : (
          <div className="space-y-7">

            {/* AMOUNT */}

            <section className="rounded-2xl bg-primary p-7 text-center">

              <p className="text-sm font-medium">
                {checkout.requiresConfirmation
                  ? "Food subtotal"
                  : "Total payable"}
              </p>

              <h2 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                ₦{checkout.subtotal.toLocaleString("en-NG")}
              </h2>

            </section>

            {/* ORDER REQUEST */}

            {checkout.requiresConfirmation ? (
              <section className="rounded-xl border border-black/10 bg-white p-5">

                <Clock3
                  size={28}
                  strokeWidth={1.5}
                />

                <h2 className="mt-4 text-xl font-bold">
                  One last thing.
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-black/60">
                  We&apos;ll confirm your order,
                  availability and any applicable
                  delivery charges before you pay.
                </p>

                <p className="mt-3 text-sm font-medium">
                  No payment is required yet.
                </p>

              </section>
            ) : (
              <>

                {/* BANK TRANSFER */}

                <section>

                  <div className="flex items-center gap-3">
                    <Landmark size={23} />

                    <h2 className="text-xl font-bold">
                      Bank transfer
                    </h2>
                  </div>

                  <p className="mt-2 text-sm text-black/50">
                    Transfer the total amount to the
                    account below.
                  </p>

                  {bankConfigured ? (
                    <div className="mt-5 space-y-5 rounded-xl border border-black/10 bg-white p-5">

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

                          <p className="text-2xl font-bold tracking-wider">
                            {settings.bank.accountNumber}
                          </p>

                          <button
                            type="button"
                            onClick={copyAccountNumber}
                            className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm font-medium transition hover:bg-primary active:scale-95"
                          >
                            {copied ? (
                              <Check size={16} />
                            ) : (
                              <Copy size={16} />
                            )}

                            {copied ? "Copied" : "Copy"}
                          </button>

                        </div>
                      </div>

                    </div>
                  ) : (
                    <p className="mt-5 rounded-xl bg-muted p-4 text-sm">
                      Bank details have not been configured.
                      Payment is currently unavailable.
                    </p>
                  )}

                </section>

                {/* PAYMENT DECLARATION */}

                <section>
                  <label
                    htmlFor="senderName"
                    className="mb-3 block text-base font-semibold"
                  >
                    Name on sender&apos;s account
                  </label>

                  <input
                    id="senderName"
                    value={senderName}
                    onChange={(event) => {
                      setSenderName(event.target.value);
                      setError("");
                    }}
                    placeholder="Enter account name"
                    className="w-full rounded-xl border border-black/15 bg-white px-4 py-4 text-base outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />

                  <p className="mt-2 text-xs leading-relaxed text-black/45">
                    This helps us identify your transfer
                    and confirm your order.
                  </p>
                </section>

              </>
            )}

            {/* CUSTOMER SUMMARY */}

            <section className="space-y-3 border-t border-black/10 pt-6">

              <h2 className="text-lg font-bold">
                Order details
              </h2>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-black/50">
                  Customer
                </span>

                <span className="text-right font-medium">
                  {checkout.fullName}
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-black/50">
                  Phone
                </span>

                <span className="font-medium">
                  {checkout.phone}
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-black/50">
                  Fulfilment
                </span>

                <span className="font-medium capitalize">
                  {checkout.fulfilment}
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-black/50">
                  Date
                </span>

                <span className="font-medium">
                  {checkout.deliveryDate}
                </span>
              </div>

            </section>

            {error && (
              <p
                role="alert"
                className="text-sm text-accent"
              >
                {error}
              </p>
            )}

            {/* SUBMIT */}

            <button
              type="button"
              disabled={
                submitting ||
                (!checkout.requiresConfirmation &&
                  (!senderName.trim() || !bankConfigured))
              }
              onClick={submitOrder}
              className="flex w-full items-center justify-between rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting
                ? "Submitting..."
                : checkout.requiresConfirmation
                  ? "Place order"
                  : "I've made payment"}

              <ArrowRight size={20} />
            </button>

            <p className="text-center text-xs leading-relaxed text-black/40">
              {checkout.requiresConfirmation
                ? "Your order is subject to confirmation."
                : "Your payment will be verified before preparation."}
            </p>

          </div>
        )}

      </main>
    </>
  );
}