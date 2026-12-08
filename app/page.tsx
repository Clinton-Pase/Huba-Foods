"use client";

import { useEffect, useState } from "react";
import {
  X,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";

import BottomNav, {
  type NavItem,
} from "@/components/BottomNav";

import { useRouter } from "next/navigation";

import Header from "@/components/Header";
import CategoryNav, {
  type Category,
} from "@/components/CategoryNav";
import FoodCard from "@/components/FoodCard";
import FoodDetails from "@/components/FoodDetails";

import { menu } from "@/data/menu";
import type { FoodItem, CartItem } from "@/types";

type Filter = "all" | "local" | "oriental";

const categoryTitles: Record<Category, string> = {
  daily: "Tomorrow's menu",
  rice: "Rice dishes",
  oriental: "Oriental dishes",
  soups: "Our soups",
  bulk: "Bulk orders",
};

export default function Home() {
  const [category, setCategory] = useState<Category>("daily");
  const [filter, setFilter] = useState<Filter>("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const router = useRouter();
  const [selectedFood, setSelectedFood] =
    useState<FoodItem | null>(null);

  useEffect(() => {
    if (!cartOpen && !selectedFood) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCartOpen(false);
        setSelectedFood(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [cartOpen, selectedFood]);

  const filteredMenu = menu.filter((food) => {
    const matchesCategory =
      category === "daily" || category === "bulk"
        ? food.category === category
        : food.tags.includes(category);

    const matchesFilter =
      filter === "all" || food.cuisine === filter;

    return matchesCategory && matchesFilter;
  });

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  function addToCart(food: FoodItem, quantity = 1) {
    if (!food.available) return;

    setCart((previous) => {
      const exists = previous.find(
        (item) => item.id === food.id
      );

      if (exists) {
        return previous.map((item) =>
          item.id === food.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [...previous, { ...food, quantity }];
    });
  }

  function updateQuantity(id: string, change: number) {
    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleNavigation(item: NavItem) {
  switch (item) {
    case "menu":
      setCategory("daily");
      setFilter("all");
      window.scrollTo({ top: 0, behavior: "smooth" });
      break;

    case "bulk":
      setCategory("bulk");
      setFilter("all");
      window.scrollTo({ top: 0, behavior: "smooth" });
      break;

    case "bag":
      setCartOpen(true);
      break;

    case "orders":
      router.push("/order");
      break;
  }
}

  return (
    <>
      <Header
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
      />

      <CategoryNav
        active={category}
        onChange={(value) => {
          setCategory(value);
          setFilter("all");
        }}
      />

<main className="mx-auto max-w-[1240px] px-5 pb-44 lg:px-12">
        {/* Menu title */}
        <section className="pb-5 pt-8 text-center sm:pt-12">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            {categoryTitles[category]}
          </h1>

          <p className="mt-2 text-xs text-black/55 sm:text-sm">
            Freshly made. Worth the Krave.
          </p>
        </section>

        {/* Cuisine filters */}
        <div className="mb-7 flex items-center justify-center gap-7">
          {[
            { id: "all", name: "All meals" },
            { id: "local", name: "Local" },
            { id: "oriental", name: "Oriental" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id as Filter)}
              className={`border-b-2 pb-2 text-sm transition ${
                filter === item.id
                  ? "border-accent font-semibold text-accent"
                  : "border-transparent text-black/60"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        {/* Food catalogue */}
        <section className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-10">
          {filteredMenu.map((food) => (
            <FoodCard
              key={food.id}
              food={food}
              onAdd={addToCart}
              onSelect={setSelectedFood}
            />
          ))}
        </section>

        {/* Empty category */}
        {filteredMenu.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold">
              Nothing on this menu yet.
            </p>
            <p className="mt-2 text-sm text-black/50">
              Explore another category.
            </p>
          </div>
        )}

      </main>

      {!cartOpen && !selectedFood && (
  <BottomNav
    active={category === "bulk" ? "bulk" : "menu"}
    cartCount={cartCount}
    onNavigate={handleNavigation}
  />
)}

      {/* Floating cart */}
      {cartCount > 0 && !cartOpen && !selectedFood && (
        <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 p-4">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="mx-auto flex w-full max-w-xl items-center justify-between rounded-full bg-black px-6 py-4 text-white shadow-xl"
          >
            <span className="flex items-center gap-3">
              <ShoppingBag size={20} />

              <span className="text-sm font-medium">
                View bag ({cartCount})
              </span>
            </span>

            <span className="flex items-center gap-3 font-semibold">
              ₦{cartTotal.toLocaleString("en-NG")}
              <ArrowRight size={19} />
            </span>
          </button>
        </div>
      )}

      {/* Product details */}
      {selectedFood && (
        <FoodDetails
          key={selectedFood.id}
          food={selectedFood}
          onClose={() => setSelectedFood(null)}
          onAdd={addToCart}
        />
      )}

      {/* Shopping bag */}
      {cartOpen && (
        <div className="fixed inset-0 z-[100]">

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
            <div className="flex items-center justify-between border-b border-black/10 p-6">
              <h2 className="text-2xl font-bold">
                Your bag ({cartCount})
              </h2>

              <button
                type="button"
                aria-label="Close bag"
                onClick={() => setCartOpen(false)}
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">

              {cart.length === 0 && (
                <div className="py-20 text-center">
                  <ShoppingBag
                    size={48}
                    strokeWidth={1}
                    className="mx-auto text-black/30"
                  />
                  <p className="mt-5 text-lg font-semibold">
                    Your bag is empty.
                  </p>
                </div>
              )}

              {cart.map((item) => (
                <div
                  key={item.id}
                  className="border-b border-black/10 py-5"
                >
                  <h3 className="font-semibold">
                    {item.name}
                  </h3>

                  <p className="mt-1 text-sm text-black/60">
                    ₦{item.price.toLocaleString("en-NG")} / {item.unit}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-4 rounded-full border border-black/15 p-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name}`}
                        onClick={() =>
                          updateQuantity(item.id, -1)
                        }
                      >
                        <Minus size={16} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        aria-label={`Increase ${item.name}`}
                        onClick={() =>
                          updateQuantity(item.id, 1)
                        }
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <span className="font-bold">
                      ₦{(item.price * item.quantity).toLocaleString("en-NG")}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-black/10 p-6">
              <div className="mb-5 flex justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>
                  ₦{cartTotal.toLocaleString("en-NG")}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-full rounded-full bg-primary py-4 font-semibold text-black"
              >
                Continue shopping
              </button>
            </div>
          </aside>
        </div>
      )}
      
    </>

    
  );
}