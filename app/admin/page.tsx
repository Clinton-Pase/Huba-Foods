"use client";

import { useEffect, useState, useCallback } from "react";

import Image from "next/image";
import Link from "next/link";

import { useRouter } from "next/navigation";

import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";

import {
  LogOut,
  RefreshCw,
  LayoutDashboard,
  Package,
  ChefHat,Settings,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import OrderingLinkManager from "@/components/admin/OrderingLinkManager";
import DashboardStats from "@/components/admin/DashboardStats";

import RecentOrders, {
  type AdminOrder,
} from "@/components/admin/RecentOrders";

export default function AdminPage() {

  const router = useRouter();

  const [user, setUser] =
    useState<User | null>(null);

  const [orders, setOrders] =
    useState<AdminOrder[]>([]);

  const [authorized, setAuthorized] =
    useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOrders = useCallback(
    async (
      currentUser: User,
      signal?: AbortSignal
    ) => {

      setRefreshing(true);
      setError("");

      try {
        const token = await currentUser.getIdToken();

        const response = await fetch(
          "/api/admin/orders",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal,
          }
        );

        if (
          signal?.aborted ||
          auth.currentUser !== currentUser
        ) {
          return;
        }

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          setAuthorized(false);
          setOrders([]);

          await signOut(auth);

          router.replace("/admin/login");

          return;
        }

        const data = await response.json();

        if (
          !response.ok ||
          !Array.isArray(data.orders)
        ) {
          throw new Error(
            "Unable to retrieve orders."
          );
        }

        if (
          signal?.aborted ||
          auth.currentUser !== currentUser
        ) {
          return;
        }

        setOrders(data.orders);

      } catch {
        if (!signal?.aborted) {
          setError(
            "Unable to load orders. Please try again."
          );
        }

      } finally {
        if (!signal?.aborted) {
          setRefreshing(false);
        }
      }
    },
    [router]
  );

  useEffect(() => {
    let active = true;

    const controller = new AbortController();

    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {

        if (!active) return;

        setAuthorized(false);
        setOrders([]);
        setLoading(true);

        if (!currentUser) {
          router.replace("/admin/login");
          return;
        }

        try {
          const token = await currentUser.getIdToken();

          const response = await fetch(
            "/api/admin/session",
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              cache: "no-store",
              signal: controller.signal,
            }
          );

          if (!response.ok) {
            throw new Error("Access denied.");
          }

          if (
            !active ||
            auth.currentUser !== currentUser
          ) {
            return;
          }

          setUser(currentUser);
          setAuthorized(true);

          await loadOrders(
            currentUser,
            controller.signal
          );

        } catch {
          if (!active) return;

          await signOut(auth).catch(
            () => undefined
          );

          router.replace("/admin/login");

        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }
    );

    return () => {
      active = false;
      controller.abort();
      unsubscribe();
    };

  }, [router, loadOrders]);

  async function handleLogout() {
    await signOut(auth);

    setAuthorized(false);
    setOrders([]);

    router.replace("/admin/login");
  }

  const pendingOrders = orders.filter(
    (order) =>
      order.status === "awaiting_confirmation"
  ).length;

  const preparingOrders = orders.filter(
    (order) =>
      order.status === "preparing"
  ).length;

  const revenue = orders
    .filter(
      (order) =>
        order.paymentStatus === "paid" &&
        order.status !== "cancelled"
    )
    .reduce(
      (total, order) => total + order.subtotal,
      0
    );

  if (loading || !authorized) {
    return (
      <main className="flex min-h-dvh items-center justify-center">

        <div className="size-9 animate-spin rounded-full border-2 border-black/10 border-t-primary" />

      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/40">

      {/* Admin header */}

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

          <div className="flex items-center gap-4">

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

        {/* Admin navigation */}

        <nav className="mx-auto flex max-w-[1440px] items-center gap-3 px-5 pb-4 lg:px-12">

          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold"
          >
            <LayoutDashboard size={17} />
            Overview
          </Link>

          <Link
            href="/admin/products"
            className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            <Package size={17} />
            Products
          </Link>
          
          <Link
  href="/admin/settings"
  className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
>
  <Settings size={17} />
  Settings
</Link>
           <Link
            href="/admin/menu"
            className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
          >
            <Package size={17} />
          Daily Menu
          </Link>

<Link
  href="/admin/kitchen"
  className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
>
  <ChefHat size={17} />
  Kitchen
</Link>

        </nav>

      </header>

      <main className="mx-auto max-w-[1440px] space-y-8 px-5 py-8 lg:px-12 lg:py-12">

        {/* Page heading */}

        <section className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Overview
            </h1>

            <p className="mt-2 text-sm text-black/50">
              Your latest business activity.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => {
              if (user) {
                void loadOrders(user);
              }
            }}
            className="flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
          >

            <RefreshCw
              size={17}
              className={
                refreshing ? "animate-spin" : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh"}

          </button>

        </section>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <DashboardStats
          totalOrders={orders.length}
          pendingOrders={pendingOrders}
          preparingOrders={preparingOrders}
          revenue={revenue}
        />

<OrderingLinkManager />

        <p className="text-xs text-black/50">
          Figures are based on the latest 50 orders.
        </p>

        <RecentOrders
          orders={orders}
          onUpdated={() => {
            if (user) {
              void loadOrders(user);
            }
          }}
        />

      </main>

    </div>
  );
}