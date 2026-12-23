
"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";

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
import type { FoodItem } from "@/types";

type Filter = "all" | "local" | "oriental";

const categoryTitles: Record<Category, string> = {
  daily: "Tomorrow's menu",
  rice: "Rice dishes",
  oriental: "Oriental dishes",
  soups: "Our soups",
  custom: "Custom orders",
};

export default function Home() {
  const router = useRouter();

  const { settings, loading: settingsLoading } =
    useBusinessSettings();

  const orderingEnabled =
    !settingsLoading && settings.orderingEnabled;

  const [menu, setMenu] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState("");

  const [validOrderingLink, setValidOrderingLink] =
    useState(false);

  const [checkingOrderingLink, setCheckingOrderingLink] =
    useState(true);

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

  // Validate customer ordering access
  useEffect(() => {
    let active = true;

    async function validateOrderingAccess() {
      const token = sessionStorage.getItem(
        "koba-krave-ordering-token"
      );

      if (!token) {
        if (active) {
          setValidOrderingLink(false);
          setCheckingOrderingLink(false);
        }
        return;
      }

      try {
        const response = await fetch(
          `/api/ordering-link/validate?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!active) return;

        if (data.valid === true) {
          setValidOrderingLink(true);
        } else {
          sessionStorage.removeItem(
            "koba-krave-ordering-token"
          );
          setValidOrderingLink(false);
        }
      } catch {
        if (active) setValidOrderingLink(false);
      } finally {
        if (active) setCheckingOrderingLink(false);
      }
    }

    void validateOrderingAccess();

    return () => {
      active = false;
    };
  }, []);

  // Load menu
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const timeout = setTimeout(() => {
      controller.abort();
    }, 60000);

    async function loadProducts() {
      try {
        setLoading(true);
        setMenuError("");

        const response = await fetch("/api/daily-menu", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data.products)) {
          throw new Error("Invalid products response");
        }

        if (active) {
          setMenu(data.products);
        }
      } catch (error) {
        if (!active) return;

        console.error("Menu loading failed:", error);

        setMenuError(
          "Unable to load the menu. Please try again."
        );
      } finally {
        clearTimeout(timeout);

        if (active) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  // Handle navigation from other pages
  useEffect(() => {
    const params = new URLSearchParams(
      window.location.search
    );

    if (params.get("category") === "bulk") {
      setCategory("custom");
    }

    if (params.get("bag") === "open") {
      setCartOpen(true);
    }

    if (params.has("category") || params.has("bag")) {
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

  // Filter products
  const filteredMenu = menu.filter((food) => {
    let matchesCategory = false;

    switch (category) {
      case "daily":
        matchesCategory = food.category === "daily";
        break;

      case "custom":
        matchesCategory = food.category === "bulk";
        break;

      case "rice":
      case "oriental":
      case "soups":
        matchesCategory = food.tags?.includes(category) ?? false;
        break;
    }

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
        setCategory("custom");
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

  if (checkingOrderingLink) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <div className="size-9 animate-spin rounded-full border-2 border-black/10 border-t-primary" />
      </main>
    );
  }

  if (!validOrderingLink) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome to Koba Krave
          </h1>

          <p className="mt-3 text-black/55">
            Please use the customer ordering link shared by Koba Krave to place an order.
          </p>
        </div>
      </main>
    );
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

      <main className="mx-auto max-w-[1240px] px-4 pb-44 sm:px-6 lg:px-12">

        {/* Menu title */}
        <section className="pb-6 pt-8 text-center sm:pt-12">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            {categoryTitles[category]}
          </h1>

          <p className="mt-2 text-xs text-black/55 sm:text-sm">
            Freshly made. Worth the Krave.
          </p>

          {!settingsLoading && !orderingEnabled && (
            <div className="mx-auto mt-5 max-w-xl rounded-xl bg-primary/20 px-5 py-4">
              <p className="font-semibold">
                Ordering is currently closed.
              </p>

              <p className="mt-1 text-sm text-black/65">
                Please check back later. You can still browse our menu.
              </p>
            </div>
          )}
        </section>

        {/* Cuisine filters */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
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
        {loading ? (
          <section className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse"
              >
                <div className="aspect-square rounded-lg bg-black/5" />

                <div className="mt-4 h-5 w-3/4 rounded bg-black/10" />

                <div className="mt-3 h-3 w-full rounded bg-black/5" />

                <div className="mt-2 h-3 w-1/2 rounded bg-black/5" />

                <div className="mt-4 size-9 rounded-full bg-black/5" />
              </div>
            ))}
          </section>
        ) : menuError ? (
          <section className="py-20 text-center">
            <h2 className="text-xl font-semibold">
              Something went wrong.
            </h2>

            <p className="mt-3 text-sm text-black/50">
              {menuError}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-primary px-7 py-3 text-sm font-semibold"
            >
              Try again
            </button>
          </section>
        ) : filteredMenu.length === 0 ? (
          <section className="py-20 text-center">
            <p className="text-lg font-semibold">
              Nothing on this menu yet.
            </p>

            <p className="mt-2 text-sm text-black/50">
              Explore another category.
            </p>
          </section>
        ) : (
          <section className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-10">
            {filteredMenu.map((food) => (
              <FoodCard
                key={food.id}
                food={food}
                onAdd={addToCart}
                onSelect={setSelectedFood}
                orderingEnabled={
                  orderingEnabled &&
                  validOrderingLink &&
                  !checkingOrderingLink
                }
              />
            ))}
          </section>
        )}
      </main>

      {/* Bottom navigation */}
      {!cartOpen && !selectedFood && (
        <BottomNav
          active={
            category === "custom" ? "bulk" : "menu"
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
          orderingEnabled={
            orderingEnabled &&
            validOrderingLink &&
            !checkingOrderingLink
          }
          onAdd={addToCart}
        />
      )}
    </>
  );
}
