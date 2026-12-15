"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import Header from "@/components/Header";

import CategoryNav, {
  type Category,
} from "@/components/CategoryNav";

import BottomNav, {
  type NavItem,
} from "@/components/BottomNav";

import FoodCard from "@/components/FoodCard";
import FoodDetails from "@/components/FoodDetails";

import { useCart } from "@/context/CartContext";
import { menu } from "@/data/menu";
import type { FoodItem } from "@/types";

type Filter = "all" | "local" | "oriental";

const categoryTitles: Record<Category, string> = {
  daily: "Tomorrow's menu",
  rice: "Rice dishes",
  oriental: "Oriental dishes",
  soups: "Our soups",
  bulk: "Bulk orders",
};

export default function Home() {
  const router = useRouter();

  const {
    cartCount,
    cartTotal,
    cartOpen,
    setCartOpen,
    addToCart,
  } = useCart();

  const [category, setCategory] =
    useState<Category>("daily");

  const [filter, setFilter] =
    useState<Filter>("all");

  const [selectedFood, setSelectedFood] =
    useState<FoodItem | null>(null);

  // Handle navigation from other pages
  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    if (params.get("category") === "bulk") {
      setCategory("bulk");
    }

    if (params.get("bag") === "open") {
      setCartOpen(true);
    }

    if (
      params.has("category") ||
      params.has("bag")
    ) {
      window.history.replaceState(null, "", "/");
    }
  }, [setCartOpen]);

  // Prevent background scrolling on product details
  useEffect(() => {
    if (!selectedFood) return;

    const previous = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedFood(null);
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previous;

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [selectedFood]);

  const filteredMenu = menu.filter((food) => {
    const matchesCategory =
      category === "daily" || category === "bulk"
        ? food.category === category
        : food.tags.includes(category);

    const matchesFilter =
      filter === "all" || food.cuisine === filter;

    return matchesCategory && matchesFilter;
  });

  function handleNavigation(item: NavItem) {
    switch (item) {
      case "menu":
        setCategory("daily");
        setFilter("all");

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

        break;

      case "bulk":
        setCategory("bulk");
        setFilter("all");

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });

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
              onClick={() =>
                setFilter(item.id as Filter)
              }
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

      {/* Bottom navigation */}
      {!cartOpen && !selectedFood && (
        <BottomNav
          active={
            category === "bulk" ? "bulk" : "menu"
          }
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
    </>
  );
}