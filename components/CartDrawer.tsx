"use client";

import { useEffect } from "react";
import {
  X,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowRight,
} from "lucide-react";

import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";

export default function CartDrawer() {
  const router = useRouter();

  const {
    cart,
    cartCount,
    cartTotal,
    cartOpen,
    setCartOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();

  useEffect(() => {
    if (!cartOpen) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCartOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-[100]">

      {/* Overlay */}
      <button
        type="button"
        aria-label="Close shopping bag"
        onClick={() => setCartOpen(false)}
        className="absolute inset-0 bg-black/40"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className="absolute right-0 top-0 flex h-dvh w-full max-w-md flex-col bg-background shadow-2xl"
      >

        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/10 p-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Your bag
            </h2>

            <p className="mt-1 text-xs text-black/50">
              {cartCount} selected
            </p>
          </div>

          <button
            type="button"
            aria-label="Close shopping bag"
            onClick={() => setCartOpen(false)}
            className="p-2"
          >
            <X size={24} />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-6">

          {cart.length === 0 && (
            <div className="flex flex-col items-center py-24 text-center">
              <div className="flex size-24 items-center justify-center rounded-full bg-primary/15">
                <ShoppingBag
                  size={42}
                  strokeWidth={1.2}
                />
              </div>

              <h3 className="mt-6 text-2xl font-semibold">
                Your bag is empty.
              </h3>

              <p className="mt-2 text-sm text-black/50">
                Something delicious is waiting for you.
              </p>

              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  router.push("/");
                }}
                className="mt-6 rounded-full bg-primary px-6 py-3 text-sm font-semibold"
              >
                Explore menu
              </button>
            </div>
          )}

          {cart.map((item) => (
            <article
              key={item.id}
              className="border-b border-black/10 py-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">
                    {item.name}
                  </h3>

                  <p className="mt-1 text-sm text-black/50">
                    ₦{item.price.toLocaleString("en-NG")} / {item.unit}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeFromCart(item.id)}
                  className="p-2 text-black/40 hover:text-accent"
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-4 rounded-full border border-black/15 px-2 py-1">

                  <button
                    type="button"
                    aria-label={`Decrease ${item.name}`}
                    onClick={() =>
                      updateQuantity(item.id, -1)
                    }
                    className="p-2"
                  >
                    <Minus size={16} />
                  </button>

                  <span className="min-w-4 text-center font-medium">
                    {item.quantity}
                  </span>

                  <button
                    type="button"
                    aria-label={`Increase ${item.name}`}
                    onClick={() =>
                      updateQuantity(item.id, 1)
                    }
                    className="p-2"
                  >
                    <Plus size={16} />
                  </button>

                </div>

                <span className="font-bold">
                  ₦{(
                    item.price * item.quantity
                  ).toLocaleString("en-NG")}
                </span>
              </div>
            </article>
          ))}

        </div>

        {/* Order summary */}
        {cart.length > 0 && (
          <div className="border-t border-black/10 p-6 pb-[calc(24px+env(safe-area-inset-bottom))]">

            <div className="mb-2 flex justify-between text-xl font-bold">
              <span>Subtotal</span>

              <span>
                ₦{cartTotal.toLocaleString("en-NG")}
              </span>
            </div>

            <p className="mb-6 text-xs text-black/50">
              Delivery charges are not included.
            </p>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                router.push("/checkout");
              }}
              className="flex w-full items-center justify-between rounded-full bg-black px-6 py-4 font-semibold text-white"
            >
              Proceed to checkout
              <ArrowRight size={20} />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="mt-3 w-full py-3 text-sm font-medium"
            >
              Continue shopping
            </button>

          </div>
        )}

      </aside>
    </div>
  );
}