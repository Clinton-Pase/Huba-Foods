"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Bike,
  ShoppingBag,
  CalendarDays,
} from "lucide-react";

import Header from "@/components/Header";
import { useCart } from "@/context/CartContext";
import type { CheckoutDetails } from "@/types";

function getDateAfter(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export default function CheckoutPage() {
  const router = useRouter();

  const {
    cart,
    cartCount,
    cartTotal,
    setCartOpen,
  } = useCart();

  const [details, setDetails] =
    useState<CheckoutDetails>({
      fullName: "",
      phone: "",
      fulfilment: "delivery",
      address: "",
      deliveryDate: "",
      notes: "",
    });

  const [error, setError] = useState("");

  const hasDaily = cart.some(
    (item) => item.category === "daily"
  );

  const hasBulk = cart.some(
    (item) => item.category === "bulk"
  );

  const mixedOrder = hasDaily && hasBulk;
const [tomorrow, setTomorrow] = useState("");

useEffect(() => {
  setTomorrow(getDateAfter(1));
}, []);

  function updateDetails<K extends keyof CheckoutDetails>(
    key: K,
    value: CheckoutDetails[K]
  ) {
    setDetails((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!cart.length) {
      setError("Your shopping bag is empty.");
      return;
    }

    if (mixedOrder) {
      setError(
        "Please place daily meals and bulk orders separately."
      );
      return;
    }

    const phone = details.phone.replace(/[\s-]/g, "");

    if (!/^(?:\+234|234|0)[789][01]\d{8}$/.test(phone)) {
      setError("Please enter a valid Nigerian phone number.");
      return;
    }

    if (
      details.fulfilment === "delivery" &&
      !details.address.trim()
    ) {
      setError("Please enter your delivery address.");
      return;
    }

    if (!tomorrow) {
  setError("Please wait while checkout loads.");
  return;
}

    const selectedDate = hasDaily
      ? tomorrow
      : details.deliveryDate;

    if (!selectedDate || selectedDate < tomorrow) {
      setError("Please select a valid fulfilment date.");
      return;
    }

    const orderingToken = sessionStorage.getItem(
  "koba-krave-ordering-token"
);

if (!orderingToken) {
  setError("Please open Koba Krave using the ordering link shared with you.");
  return;
}

    const checkoutData = {
      ...details,
      fullName: details.fullName.trim(),
      phone,
      deliveryDate: selectedDate,
      address:
        details.fulfilment === "pickup"
          ? ""
          : details.address.trim(),
      items: cart,
      subtotal: cartTotal,
      requiresConfirmation:
        details.fulfilment === "delivery" || hasBulk,
        orderingToken,
    };

    try {
      sessionStorage.setItem(
        "koba-krave-checkout",
        JSON.stringify(checkoutData)
      );

      router.push("/checkout/payment");
    } catch {
      setError("Unable to continue. Please try again.");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-black/15 bg-white px-4 py-3.5 text-base outline-none transition placeholder:text-black/35 focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <>
      <Header
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
      />

      <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-6 lg:px-12">

        {/* BACK NAVIGATION */}

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium transition hover:text-accent active:opacity-60"
        >
          <ArrowLeft size={19} />
          Back to menu
        </Link>

        {/* TITLE */}

        <div className="mt-7">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Checkout
          </h1>

          <p className="mt-2 text-sm text-black/50">
            Good food is only a few steps away.
          </p>
        </div>

        {/* PROGRESS INDICATOR */}

        <div className="my-8 flex max-w-md items-center gap-3 text-xs sm:text-sm">

          <span className="font-bold">
            01 Details
          </span>

          <span className="h-0.5 flex-1 bg-primary" />

          <span className="text-black/40">
            02 Payment
          </span>

          <span className="h-0.5 flex-1 bg-black/10" />

          <span className="text-black/40">
            03 Done
          </span>

        </div>

        {cart.length === 0 ? (
          <section className="py-20 text-center">
            <ShoppingBag
              size={50}
              strokeWidth={1.2}
              className="mx-auto text-black/30"
            />

            <h2 className="mt-5 text-2xl font-bold">
              Your bag is empty.
            </h2>

            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-primary px-8 py-4 font-semibold"
            >
              Explore menu
            </Link>
          </section>
        ) : (

          <form
            onSubmit={handleSubmit}
            className="grid gap-10 lg:grid-cols-[1.3fr_1fr]"
          >

            {/* CUSTOMER DETAILS */}

            <div className="space-y-8">

              <section className="space-y-4">
                <h2 className="text-xl font-bold">
                  Your details
                </h2>

                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-medium"
                  >
                    Full name
                  </label>

                  <input
                    id="fullName"
                    autoComplete="name"
                    required
                    value={details.fullName}
                    onChange={(event) =>
                      updateDetails(
                        "fullName",
                        event.target.value
                      )
                    }
                    placeholder="Enter your full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-medium"
                  >
                    Phone number
                  </label>

                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={details.phone}
                    onChange={(event) =>
                      updateDetails(
                        "phone",
                        event.target.value
                      )
                    }
                    placeholder="080 0000 0000"
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-black/45">
                    We'll contact you regarding your order.
                  </p>
                </div>

              </section>

              {/* FULFILMENT METHOD */}

              <section>
                <h2 className="mb-4 text-xl font-bold">
                  Delivery or pickup?
                </h2>

                <div className="grid grid-cols-2 gap-3">

                  <button
                    type="button"
                    aria-pressed={
                      details.fulfilment === "delivery"
                    }
                    onClick={() =>
                      updateDetails("fulfilment", "delivery")
                    }
                    className={`flex flex-col items-center gap-3 rounded-xl border p-5 transition active:scale-[0.98] ${
                      details.fulfilment === "delivery"
                        ? "border-primary bg-primary"
                        : "border-black/15 bg-white hover:border-primary"
                    }`}
                  >
                    <Bike size={29} strokeWidth={1.5} />

                    <span className="font-semibold">
                      Delivery
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={
                      details.fulfilment === "pickup"
                    }
                    onClick={() =>
                      updateDetails("fulfilment", "pickup")
                    }
                    className={`flex flex-col items-center gap-3 rounded-xl border p-5 transition active:scale-[0.98] ${
                      details.fulfilment === "pickup"
                        ? "border-primary bg-primary"
                        : "border-black/15 bg-white hover:border-primary"
                    }`}
                  >
                    <ShoppingBag
                      size={29}
                      strokeWidth={1.5}
                    />

                    <span className="font-semibold">
                      Pickup
                    </span>
                  </button>

                </div>

                {details.fulfilment === "delivery" ? (
                  <div className="mt-5">

                    <label
                      htmlFor="address"
                      className="mb-2 block text-sm font-medium"
                    >
                      Delivery address
                    </label>

                    <textarea
                      id="address"
                      required
                      autoComplete="street-address"
                      rows={3}
                      value={details.address}
                      onChange={(event) =>
                        updateDetails(
                          "address",
                          event.target.value
                        )
                      }
                      placeholder="House number, street, area and landmark"
                      className={`${inputClass} resize-none`}
                    />

                  </div>
                ) : (
                  <div className="mt-4 rounded-xl bg-muted p-4 text-sm text-black/65">
                    Pickup instructions will be provided
                    when your order is confirmed.
                  </div>
                )}

              </section>

              {/* FULFILMENT DATE */}

              <section>
                <h2 className="mb-4 text-xl font-bold">
                  When do you need it?
                </h2>

                {hasDaily ? (
                  <div className="flex items-center gap-3 rounded-xl bg-muted p-4">

                    <CalendarDays size={23} />

                    <div>
                      <p className="font-semibold">
                        Tomorrow's menu
                      </p>

                      <p className="mt-1 text-sm text-black/50">
                        {new Date(
                          `${tomorrow}T12:00:00+01:00`
                        ).toLocaleDateString("en-NG", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          timeZone: "Africa/Lagos",
                        })}
                      </p>
                    </div>

                  </div>
                ) : (
                  <input
                    type="date"
                    aria-label="Preferred fulfilment date"
                    required
                    min={tomorrow}
                    value={details.deliveryDate}
                    onChange={(event) =>
                      updateDetails(
                        "deliveryDate",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  />
                )}

                {hasBulk && !hasDaily && (
                  <p className="mt-2 text-xs text-black/50">
                    Your preferred date is subject to
                    kitchen availability.
                  </p>
                )}

              </section>

              {/* NOTES */}

              <section>
                <label
                  htmlFor="notes"
                  className="mb-3 block text-xl font-bold"
                >
                  Order notes
                  <span className="ml-2 text-xs font-normal text-black/40">
                    Optional
                  </span>
                </label>

                <textarea
                  id="notes"
                  rows={3}
                  value={details.notes}
                  onChange={(event) =>
                    updateDetails(
                      "notes",
                      event.target.value
                    )
                  }
                  placeholder="Any special requests?"
                  className={`${inputClass} resize-none`}
                />
              </section>

            </div>

            {/* ORDER SUMMARY */}

            <div>
              <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 lg:sticky lg:top-28">

                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">
                    Order summary
                  </h2>

                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="text-sm font-medium text-accent underline underline-offset-4"
                  >
                    Edit bag
                  </button>
                </div>

                <div className="mt-5">

                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between gap-4 border-b border-black/10 py-4"
                    >
                      <div>
                        <p className="text-sm font-semibold">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-black/50">
                          {item.quantity} × ₦
                          {item.price.toLocaleString("en-NG")}
                          {" / "}
                          {item.unit}
                        </p>
                      </div>

                      <span className="shrink-0 text-sm font-semibold">
                        ₦{(
                          item.price * item.quantity
                        ).toLocaleString("en-NG")}
                      </span>
                    </div>
                  ))}

                </div>

                <div className="mt-6 space-y-3 text-sm">

                  <div className="flex justify-between">
                    <span className="text-black/60">
                      Subtotal
                    </span>

                    <span className="font-semibold">
                      ₦{cartTotal.toLocaleString("en-NG")}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-black/60">
                      Delivery
                    </span>

                    <span className="font-medium">
                      {details.fulfilment === "pickup"
                        ? "Free"
                        : "To be confirmed"}
                    </span>
                  </div>

                </div>

                <div className="mt-5 flex items-center justify-between border-t border-black/10 pt-5">

                  <span className="font-semibold">
                    {details.fulfilment === "pickup"
                      ? "Total"
                      : "Food total"}
                  </span>

                  <span className="text-2xl font-bold">
                    ₦{cartTotal.toLocaleString("en-NG")}
                  </span>

                </div>

                {/* DELIVERY NOTICE */}

                {(details.fulfilment === "delivery" ||
                  hasBulk) && (
                  <p className="mt-4 rounded-lg bg-muted p-3 text-xs leading-relaxed text-black/65">
                    Your final order amount and fulfilment
                    availability will be confirmed before payment.
                  </p>
                )}

                {mixedOrder && (
                  <p className="mt-4 text-sm text-accent">
                    Daily meals and bulk orders have different
                    preparation schedules. Please order them separately.
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="mt-4 text-sm text-accent"
                  >
                    {error}
                  </p>
                )}

             <button
  type="submit"
  disabled={mixedOrder}
  className="mt-6 flex w-full items-center justify-between rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent active:scale-[0.98] disabled:opacity-40"
>
  Proceed
  <ArrowRight size={20} />
</button>

                <p className="mt-4 text-center text-xs text-black/40">
                  No account required.
                </p>

              </section>
            </div>

          </form>
        )}

      </main>
    </>
  );
}