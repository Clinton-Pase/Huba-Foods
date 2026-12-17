"use client";

import { useEffect, useState } from "react";
import { ReceiptText } from "lucide-react";
import { useRouter } from "next/navigation";

import Header from "@/components/Header";

import BottomNav, {
  type NavItem,
} from "@/components/BottomNav";

import OrderCard from "@/components/OrderCard";
import OrderDetails from "@/components/OrderDetails";

import { useCart } from "@/context/CartContext";
import { getOrders } from "@/lib/orders";

import type { Order } from "@/types";

type OrderFilter = "all" | "active" | "completed";

const filters = [
  { id: "all", label: "All orders" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
] as const;

export default function OrdersPage() {
  const router = useRouter();

  const {
    cartCount,
    cartOpen,
    setCartOpen,
  } = useCart();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [filter, setFilter] =
    useState<OrderFilter>("all");

  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);

  useEffect(() => {
    function refreshOrders() {
      setOrders(getOrders());
    }

    refreshOrders();
    setLoading(false);

    window.addEventListener("storage", refreshOrders);
    window.addEventListener("focus", refreshOrders);

    return () => {
      window.removeEventListener(
        "storage",
        refreshOrders
      );

      window.removeEventListener(
        "focus",
        refreshOrders
      );
    };
  }, []);

  const filteredOrders = orders.filter((order) => {
    if (filter === "completed") {
      return order.status === "completed";
    }

    if (filter === "active") {
      return (
        order.status !== "completed" &&
        order.status !== "cancelled"
      );
    }

    return true;
  });

  function handleNavigation(item: NavItem) {
    switch (item) {
      case "menu":
        router.push("/");
        break;

      case "bulk":
        router.push("/?category=bulk");
        break;

      case "bag":
        setCartOpen(true);
        break;

      case "orders":
        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
        break;
    }
  }

  return (
    <>

      {/* Branded header */}

      <Header
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
      />

      <main className="mx-auto min-h-[calc(100dvh-96px)] max-w-[1000px] px-5 pb-32 lg:px-12">

        {/* Page heading */}

        <header className="pb-7 pt-9 sm:pt-12">

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            My orders
          </h1>

          <p className="mt-3 text-sm text-black/50">
            Track your orders and revisit your favourites.
          </p>

        </header>

        {/* Filters */}

        <nav
          aria-label="Filter orders"
          className="mb-7 flex items-center gap-7 border-b border-black/10"
        >

          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`border-b-2 pb-3 text-sm transition ${
                filter === item.id
                  ? "border-accent font-semibold text-accent"
                  : "border-transparent text-black/50 hover:text-black"
              }`}
            >
              {item.label}
            </button>
          ))}

        </nav>

        {/* Loading state */}

        {loading ? (
          <p className="py-20 text-center text-sm text-black/50">
            Loading your orders...
          </p>
        ) : filteredOrders.length === 0 ? (

          /* Empty state */

          <section className="flex flex-col items-center py-20 text-center">

            <div className="flex size-24 items-center justify-center rounded-full bg-primary/15">

              <ReceiptText
                size={44}
                strokeWidth={1.2}
              />

            </div>

            <h2 className="mt-6 text-2xl font-bold">
              {filter === "active"
                ? "No active orders"
                : filter === "completed"
                  ? "No completed orders"
                  : "No orders yet"}
            </h2>

            <p className="mt-3 max-w-xs text-sm leading-relaxed text-black/50">
              {filter === "all"
                ? "Your food orders will appear here once you place an order."
                : "Orders matching this status will appear here."}
            </p>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="mt-7 rounded-full bg-black px-8 py-4 text-sm font-semibold text-white transition hover:bg-accent active:scale-95"
            >
              Explore menu
            </button>

          </section>

        ) : (

          /* Orders grid */

          <section className="grid gap-5 md:grid-cols-2">

            {filteredOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onSelect={setSelectedOrder}
              />
            ))}

          </section>

        )}

      </main>

      {/* Bottom navigation */}

      {!cartOpen && !selectedOrder && (
        <BottomNav
          active="orders"
          cartCount={cartCount}
          onNavigate={handleNavigation}
        />
      )}

      {/* Selected order details */}

      {selectedOrder && (
        <OrderDetails
          order={
            orders.find(
              (order) => order.id === selectedOrder.id
            ) ?? selectedOrder
          }
          onClose={() => setSelectedOrder(null)}
        />
      )}

    </>
  );
}