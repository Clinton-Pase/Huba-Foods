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
import { getOrders, saveOrder } from "@/lib/orders";

import type { Order } from "@/types";

type OrderFilter = "all" | "active" | "completed";

const filters = [
  { id: "all", label: "All orders" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
] as const;

function sortOrders(orders: Order[]) {
  return [...orders].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );
}

export default function OrdersPage() {
  const router = useRouter();

  const {
    cartCount,
    cartOpen,
    setCartOpen,
  } = useCart();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(false);

  const [filter, setFilter] =
    useState<OrderFilter>("all");

  const [selectedOrder, setSelectedOrder] =
    useState<Order | null>(null);

  // Synchronize orders with Firestore

  useEffect(() => {
    let active = true;
    let syncing = false;

    const controller = new AbortController();

    function refreshOrders() {
      if (!active) return;

      setOrders(sortOrders(getOrders()));
    }

    async function syncOrders() {
      if (
        !active ||
        syncing ||
        document.visibilityState === "hidden"
      ) {
        return;
      }

      syncing = true;

      const activeOrders = getOrders().filter(
        (order) =>
          order.status !== "completed" &&
          order.status !== "cancelled"
      );

      try {
        const results = await Promise.allSettled(
          activeOrders.map(async (localOrder) => {

            const response = await fetch(
              "/api/orders/track",
              {
                method: "POST",

                headers: {
                  "Content-Type": "application/json",
                },

                body: JSON.stringify({
                  orderId: localOrder.id,
                }),

                signal: AbortSignal.any([
                  controller.signal,
                  AbortSignal.timeout(20000),
                ]),
              }
            );

            if (!response.ok) {
              throw new Error("Unable to refresh order.");
            }

            const data = await response.json();

            if (!active) return;

            const latestLocalOrder =
              getOrders().find(
                (item) => item.id === localOrder.id
              ) ?? localOrder;

            const incomingTime =
              data.order.updatedAt ??
              data.order.createdAt;

            if (
              latestLocalOrder.updatedAt &&
              incomingTime &&
              latestLocalOrder.updatedAt > incomingTime
            ) {
              return;
            }

            const updatedOrder: Order = {
              ...latestLocalOrder,

              status: data.order.status,

              paymentStatus:
                data.order.paymentStatus,

              subtotal: data.order.subtotal,

              deliveryDate:
                data.order.deliveryDate,

              requiresConfirmation:
                data.order.requiresConfirmation,

              deliveryFee:
                data.order.deliveryFee ?? undefined,

              totalPayable:
                data.order.totalPayable ?? undefined,

              updatedAt: incomingTime,
            };

            saveOrder(updatedOrder);

          })
        );

        if (!active) return;

        setSyncError(
          results.some(
            (result) => result.status === "rejected"
          )
        );

        refreshOrders();

      } catch (error) {
        if (!active) return;

        console.error("Order sync failed:", error);
        setSyncError(true);

      } finally {
        syncing = false;
      }
    }

    function handleFocus() {
      refreshOrders();
      void syncOrders();
    }

    refreshOrders();
    setLoading(false);

    void syncOrders();

    const interval = setInterval(
      syncOrders,
      30000
    );

    window.addEventListener(
      "storage",
      refreshOrders
    );

    window.addEventListener(
      "focus",
      handleFocus
    );

    document.addEventListener(
      "visibilitychange",
      handleFocus
    );

    return () => {
      active = false;

      controller.abort();

      clearInterval(interval);

      window.removeEventListener(
        "storage",
        refreshOrders
      );

      window.removeEventListener(
        "focus",
        handleFocus
      );

      document.removeEventListener(
        "visibilitychange",
        handleFocus
      );
    };
  }, []);

  // Filter orders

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

  // Update an order after payment submission

  function handleOrderUpdated(updatedOrder: Order) {
    try {
      saveOrder(updatedOrder);
    } catch (error) {
      console.error(
        "Unable to save local order",
        error
      );
    }

    setOrders((previous) =>
      sortOrders([
        updatedOrder,
        ...previous.filter(
          (item) => item.id !== updatedOrder.id
        ),
      ])
    );

    setSelectedOrder((previous) =>
      previous?.id === updatedOrder.id
        ? updatedOrder
        : previous
    );
  }

  // Navigation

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

        {/* Synchronization notice */}

        {syncError && (
          <div
            role="status"
            className="mb-5 rounded-xl bg-amber-50 p-4 text-xs text-amber-800"
          >
            Unable to refresh some orders.
            Showing your last saved information.
          </div>
        )}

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
          key={selectedOrder.id}

          order={
            orders.find(
              (order) =>
                order.id === selectedOrder.id
            ) ?? selectedOrder
          }

          onClose={() => setSelectedOrder(null)}

          onUpdated={handleOrderUpdated}
        />
      )}

    </>
  );
}