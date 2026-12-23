"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";

import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  ClipboardList,
  LogOut,
  PackageCheck,
  RefreshCw,
  Truck,
  ShoppingBag,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import type { Order } from "@/types";

type KitchenAction = "start_preparing" | "dispatch" | "complete";

function getTomorrowLagos() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);

  return date.toISOString().slice(0, 10);
}

function formatMoney(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}

function formatDate(date: string) {
  if (!date) return "";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(new Date(`${date}T12:00:00Z`));
}

function formatTime(date: string) {
  if (!date) return "";

  return new Intl.DateTimeFormat("en-NG", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  }).format(new Date(date));
}

function getStatusLabel(status: Order["status"]) {
  const labels: Record<Order["status"], string> = {
    awaiting_confirmation: "Awaiting confirmation",
    awaiting_payment: "Awaiting payment",
    payment_under_review: "Payment under review",
    confirmed: "Confirmed",
    preparing: "Preparing",
    ready_for_pickup: "Ready for pickup",
    out_for_delivery: "Out for delivery",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[status];
}

export default function KitchenPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [date, setDate] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);

  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState("");

  const loadOrders = useCallback(
    async (currentUser: User, selectedDate: string) => {
      if (!selectedDate) return;

      setRefreshing(true);
      setError("");

      try {
        const token = await currentUser.getIdToken();

        const response = await fetch(
          `/api/admin/kitchen?date=${encodeURIComponent(selectedDate)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        if (auth.currentUser !== currentUser) return;

        if (response.status === 401 || response.status === 403) {
          await signOut(auth);
          router.replace("/admin/login");
          return;
        }

        const data = await response.json();

        if (!response.ok || !Array.isArray(data.orders)) {
          throw new Error(
            data.message || "Unable to load kitchen orders."
          );
        }

        if (auth.currentUser !== currentUser) return;

        setOrders(data.orders);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Unable to load kitchen orders."
        );
      } finally {
        setRefreshing(false);
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    setDate(getTomorrowLagos());
  }, []);

  useEffect(() => {
    if (!date) return;

    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;

      if (!currentUser) {
        router.replace("/admin/login");
        return;
      }

      setUser(currentUser);

      try {
        const token = await currentUser.getIdToken();

        const response = await fetch("/api/admin/session", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Access denied.");
        }

        if (!active || auth.currentUser !== currentUser) return;

        setAuthorized(true);
        await loadOrders(currentUser, date);
      } catch {
        if (!active) return;

        await signOut(auth).catch(() => undefined);
        router.replace("/admin/login");
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [date, loadOrders, router]);

  async function handleLogout() {
    await signOut(auth);
    setAuthorized(false);
    setOrders([]);
    router.replace("/admin/login");
  }

  async function updateOrder(order: Order, action: KitchenAction) {
    if (!user || updatingOrder) return;

    const confirmationMessages: Partial<Record<KitchenAction, string>> = {
      dispatch:
        order.fulfilment === "delivery"
          ? "Mark this order as out for delivery?"
          : "Mark this order as ready for pickup?",
      complete: "Mark this order as completed?",
    };

    const confirmation = confirmationMessages[action];

    if (confirmation && !window.confirm(confirmation)) return;

    setUpdatingOrder(order.id);
    setError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch("/api/admin/order", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: order.id,
          action,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order.");
      }

      if (action === "complete") {
        setOrders((previous) =>
          previous.filter((item) => item.id !== order.id)
        );
      } else {
        setOrders((previous) =>
          previous.map((item) =>
            item.id === order.id ? data.order : item
          )
        );
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update order."
      );
    } finally {
      setUpdatingOrder("");
    }
  }

  const deliveryOrders = useMemo(
    () => orders.filter((order) => order.fulfilment === "delivery"),
    [orders]
  );

  const pickupOrders = useMemo(
    () => orders.filter((order) => order.fulfilment === "pickup"),
    [orders]
  );

  const productionSummary = useMemo(() => {
    const totals = new Map<
      string,
      { name: string; quantity: number; unit: string }
    >();

    for (const order of orders) {
      for (const item of order.items) {
        const current = totals.get(item.id);

        if (current) {
          current.quantity += item.quantity;
        } else {
          totals.set(item.id, {
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
          });
        }
      }
    }

    return Array.from(totals.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [orders]);

  const totalPortions = productionSummary.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const confirmedCount = orders.filter(
    (order) => order.status === "confirmed"
  ).length;

  const preparingCount = orders.filter(
    (order) => order.status === "preparing"
  ).length;

  if (loading || !authorized) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <div className="size-9 animate-spin rounded-full border-2 border-black/10 border-t-primary" />
      </main>
    );
  }

  function renderOrder(order: Order) {
    const busy = updatingOrder === order.id;

    return (
      <article
        key={order.id}
        className="rounded-2xl border border-black/10 bg-white p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-black/40">
              {order.reference}
            </p>

            <h3 className="mt-1 text-lg font-bold">
              {order.fullName}
            </h3>

            <p className="mt-1 text-xs text-black/45">
              Received {formatTime(order.createdAt)}
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              order.status === "confirmed"
                ? "bg-green-100 text-green-800"
                : order.status === "preparing"
                  ? "bg-orange-100 text-orange-800"
                  : "bg-blue-100 text-blue-800"
            }`}
          >
            {getStatusLabel(order.status)}
          </span>
        </div>

        <div className="my-4 border-t border-black/10" />

        <div className="space-y-3">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 text-sm"
            >
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="mt-1 text-xs text-black/45">
                  {item.unit}
                </p>
              </div>

              <span className="shrink-0 rounded-lg bg-muted px-3 py-1.5 font-bold">
                × {item.quantity}
              </span>
            </div>
          ))}
        </div>

        {order.notes && (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            <p className="mb-1 text-xs font-bold uppercase tracking-wide">
              Customer notes
            </p>
            {order.notes}
          </div>
        )}

        {order.fulfilment === "delivery" && (
          <div className="mt-4 rounded-xl bg-muted p-3 text-sm">
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-black/45">
              Delivery address
            </p>
            {order.address}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-4 text-sm">
          <span className="text-black/50">Order total</span>
          <span className="font-bold">
            {formatMoney(order.totalPayable ?? order.subtotal)}
          </span>
        </div>

        <div className="mt-4">
          {order.status === "confirmed" && (
            <button
              type="button"
              disabled={busy || Boolean(updatingOrder)}
              onClick={() => void updateOrder(order, "start_preparing")}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-black px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-accent disabled:opacity-50"
            >
              <ChefHat size={17} />
              {busy ? "Updating..." : "Start preparing"}
            </button>
          )}

          {order.status === "preparing" && (
            <button
              type="button"
              disabled={busy || Boolean(updatingOrder)}
              onClick={() => void updateOrder(order, "dispatch")}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-black transition hover:brightness-95 disabled:opacity-50"
            >
              {order.fulfilment === "delivery" ? (
                <Truck size={17} />
              ) : (
                <ShoppingBag size={17} />
              )}

              {busy
                ? "Updating..."
                : order.fulfilment === "delivery"
                  ? "Mark out for delivery"
                  : "Mark ready for pickup"}
            </button>
          )}

          {(order.status === "ready_for_pickup" ||
            order.status === "out_for_delivery") && (
            <button
              type="button"
              disabled={busy || Boolean(updatingOrder)}
              onClick={() => void updateOrder(order, "complete")}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-black/15 px-5 py-3.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50"
            >
              <PackageCheck size={17} />
              {busy ? "Updating..." : "Mark completed"}
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/40">
      <header className="sticky top-0 z-40 border-b border-black/5 bg-background">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 lg:px-12">
          <Image
            src="/images/koba-logo.png"
            alt="Koba Krave"
            width={110}
            height={65}
            priority
            className="h-auto w-24"
          />

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-black/50 sm:block">
              {user?.email}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-full border border-black/15 px-4 py-3 text-sm font-medium hover:bg-muted"
            >
              <LogOut size={17} />
              Sign out
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-5 pb-4 lg:px-12">
          <Link
            href="/admin"
            className="rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            Overview
          </Link>

          <Link
            href="/admin/kitchen"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold"
          >
            Kitchen
          </Link>

          <Link
            href="/admin/menu"
            className="rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            Daily menu
          </Link>

          <Link
            href="/admin/products"
            className="rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            Products
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-8 px-5 py-8 lg:px-12 lg:py-12">
        <section className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-accent">
              KITCHEN OPERATIONS
            </p>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Kitchen fulfilment
            </h1>

            <p className="mt-2 text-sm text-black/50">
              Production summary and orders ready for preparation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-3">
              <CalendarDays size={17} className="text-black/45" />
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="min-w-0 bg-transparent text-sm outline-none"
              />
            </label>

            <button
              type="button"
              disabled={refreshing}
              onClick={() => {
                if (user) void loadOrders(user, date);
              }}
              className="flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </section>

        <p className="text-sm text-black/50">
          Fulfilment date: <strong className="text-black">{formatDate(date)}</strong>
        </p>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-black/50">Kitchen orders</p>
              <ClipboardList size={20} className="text-black/40" />
            </div>
            <p className="mt-3 text-3xl font-bold">{orders.length}</p>
          </div>

          <div className="rounded-2xl bg-white p-5">
            <p className="text-sm text-black/50">Total portions</p>
            <p className="mt-3 text-3xl font-bold">{totalPortions}</p>
          </div>

          <div className="rounded-2xl bg-white p-5">
            <p className="text-sm text-black/50">Awaiting preparation</p>
            <p className="mt-3 text-3xl font-bold">{confirmedCount}</p>
          </div>

          <div className="rounded-2xl bg-white p-5">
            <p className="text-sm text-black/50">Being prepared</p>
            <p className="mt-3 text-3xl font-bold">{preparingCount}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Production summary</h2>
              <p className="mt-1 text-sm text-black/50">
                Total quantities required across the selected date.
              </p>
            </div>

            <span className="rounded-full bg-primary/20 px-4 py-2 text-xs font-bold">
              {productionSummary.length} meal types
            </span>
          </div>

          {productionSummary.length === 0 ? (
            <p className="rounded-xl bg-muted p-5 text-sm text-black/50">
              No paid, confirmed orders are in the kitchen queue for this date.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {productionSummary.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-4 rounded-xl bg-muted p-4"
                >
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="mt-1 text-xs text-black/45">
                      {item.unit}
                    </p>
                  </div>

                  <span className="text-2xl font-bold">
                    {item.quantity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="grid items-start gap-8 xl:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Truck size={21} />
                <h2 className="text-2xl font-bold">Delivery orders</h2>
              </div>

              <span className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-800">
                {deliveryOrders.length}
              </span>
            </div>

            <div className="space-y-4">
              {deliveryOrders.length ? (
                deliveryOrders.map(renderOrder)
              ) : (
                <p className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-black/45">
                  No delivery orders for this date.
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShoppingBag size={21} />
                <h2 className="text-2xl font-bold">Pickup orders</h2>
              </div>

              <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-800">
                {pickupOrders.length}
              </span>
            </div>

            <div className="space-y-4">
              {pickupOrders.length ? (
                pickupOrders.map(renderOrder)
              ) : (
                <p className="rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-black/45">
                  No pickup orders for this date.
                </p>
              )}
            </div>
          </div>
        </section>

        {orders.length === 0 && (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center">
            <ClipboardList
              size={30}
              className="mx-auto text-black/25"
            />
            <h2 className="mt-3 font-bold">Kitchen queue is clear</h2>
            <p className="mt-1 text-sm text-black/50">
              There are no paid orders awaiting fulfilment for this date.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}