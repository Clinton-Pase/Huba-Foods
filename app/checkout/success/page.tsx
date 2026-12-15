"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  CheckCircle2,
  ArrowRight,
  Clock3,
} from "lucide-react";

import Header from "@/components/Header";
import { useCart } from "@/context/CartContext";
import { getOrderById } from "@/lib/orders";

import type { Order } from "@/types";

export default function SuccessPage() {
  const { cartCount, setCartOpen } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = sessionStorage.getItem(
      "koba-krave-latest-order"
    );

    if (id) {
      setOrder(getOrderById(id) ?? null);
    }

    setLoading(false);
  }, []);

  return (
    <>
      <Header
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
      />

      <main className="mx-auto max-w-xl px-6 pb-16 pt-12 text-center sm:pt-20">

        {loading ? (
          <p className="text-sm text-black/50">
            Loading order...
          </p>
        ) : !order ? (
          <>
            <h1 className="text-3xl font-bold">
              No recent order found.
            </h1>

            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-primary px-8 py-4 font-semibold"
            >
              Back to menu
            </Link>
          </>
        ) : (
          <>

            {/* SUCCESS ICON */}

            <div className="mx-auto flex size-28 items-center justify-center rounded-full bg-primary/20">
              <CheckCircle2
                size={58}
                strokeWidth={1.4}
              />
            </div>

            {/* TITLE */}

            <h1 className="mt-8 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Order received!
            </h1>

            <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-black/55">
              Thank you, {order.fullName.split(" ")[0]}.
              Something delicious is on its way
              once your order is confirmed.
            </p>

            {/* ORDER REFERENCE */}

            <section className="mt-8 rounded-2xl border border-black/10 bg-white p-6">

              <p className="text-xs uppercase tracking-widest text-black/45">
                Order reference
              </p>

              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                {order.reference}
              </h2>

              <div className="my-5 border-t border-black/10" />

              <div className="flex items-center justify-center gap-2 text-sm font-medium">
                <Clock3 size={17} />

                {order.requiresConfirmation
                  ? "Awaiting order confirmation"
                  : "Awaiting payment verification"}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-black/50">
                {order.requiresConfirmation
                  ? "Your final order details must be confirmed before payment."
                  : "Your transfer must be verified before your meal is prepared."}
              </p>

            </section>

            {/* ACTIONS */}

            <Link
              href="/order"
              className="mt-8 flex w-full items-center justify-between rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent active:scale-[0.98]"
            >
              View my orders
              <ArrowRight size={20} />
            </Link>

            <Link
              href="/"
              className="mt-3 block w-full rounded-full border border-black/15 py-4 text-sm font-semibold transition hover:bg-primary active:scale-[0.98]"
            >
              Back to menu
            </Link>

          </>
        )}

      </main>
    </>
  );
}