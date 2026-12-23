
"use client";

import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";

import { auth } from "@/lib/firebase";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  unit: string;
};

type Menu = {
  date: string;
  productIds: string[];
  closingTime: string;
  capacity: number;
  orderedQuantity: number;
  published: boolean;
  closed: boolean;
};

export default function DailyMenuPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [date, setDate] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [closingTime, setClosingTime] = useState("18:00");
  const [capacity, setCapacity] = useState("100");
  const [published, setPublished] = useState(false);
  const [closed, setClosed] = useState(false);
  const [orderedQuantity, setOrderedQuantity] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getToken = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) throw new Error("Your admin session has expired.");
    return user.getIdToken();
  }, []);

  const loadMenu = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = await getToken();

      const response = await fetch("/api/admin/daily-menu", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to load daily menu.");
      }

      setDate(data.date);
      setProducts(data.products ?? []);

      if (data.menu) {
        const menu = data.menu as Menu;

        setSelectedIds(menu.productIds ?? []);
        setClosingTime(menu.closingTime ?? "18:00");
        setCapacity(String(menu.capacity ?? 100));
        setPublished(menu.published ?? false);
        setClosed(menu.closed ?? false);
        setOrderedQuantity(menu.orderedQuantity ?? 0);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/admin");
        return;
      }

      void loadMenu();
    });

    return () => unsubscribe();
  }, [router, loadMenu]);

  function toggleProduct(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  async function saveMenu(shouldPublish: boolean) {
    if (selectedIds.length === 0) {
      setError("Select at least one meal.");
      return;
    }

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1 ||
      parsedCapacity < orderedQuantity
    ) {
      setError(
        `Capacity must be a whole number of at least ${orderedQuantity || 1}.`
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const token = await getToken();

      const response = await fetch("/api/admin/daily-menu", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date,
          productIds: selectedIds,
          closingTime,
          capacity: parsedCapacity,
          published: shouldPublish,
          closed,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to save menu.");
      }

      setPublished(shouldPublish);
      setOrderedQuantity(data.menu.orderedQuantity ?? orderedQuantity);
      setMessage(data.message || "Menu saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleClosed() {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const token = await getToken();

      const response = await fetch("/api/admin/daily-menu", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date,
          productIds: selectedIds,
          closingTime,
          capacity: Number(capacity),
          published,
          closed: !closed,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to update menu.");
      }

      setClosed(!closed);
      setMessage(!closed ? "Menu closed." : "Menu reopened.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF9F6] p-6">
        <p className="text-sm text-gray-500">Loading daily menu...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9F6] px-4 py-8 text-[#202020] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => router.push("/admin")}
          className="mb-6 text-sm font-semibold text-gray-500 hover:text-black"
        >
          ← Back to dashboard
        </button>

        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#F5A400]">
              Koba Krave · Admin
            </p>
            <h1 className="text-3xl font-bold">Daily Menu</h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage tomorrow's available meals.
            </p>
          </div>

          {published && (
            <span className="rounded-full bg-green-100 px-4 py-2 text-xs font-bold text-green-700">
              PUBLISHED
            </span>
          )}
        </div>

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-1 text-lg font-bold">Menu date</h2>
          <p className="text-sm text-gray-500">
            {date
              ? new Date(`${date}T12:00:00`).toLocaleDateString("en-NG", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "No date available"}
          </p>
        </section>

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold">Select meals</h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose which existing daily products customers can order.
            </p>
          </div>

          {products.length === 0 ? (
            <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">
              No available daily products found. Add or enable daily products
              in Product Management first.
            </p>
          ) : (
            <div className="space-y-3">
              {products.map((product) => {
                const selected = selectedIds.includes(product.id);

                return (
                  <label
                    key={product.id}
                    className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                      selected
                        ? "border-[#F5A400] bg-[#FFF9EA]"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleProduct(product.id)}
                      className="h-5 w-5 accent-[#F5A400]"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{product.name}</p>
                      <p className="mt-1 text-sm text-gray-500">
                        ₦{Number(product.price).toLocaleString("en-NG")} /{" "}
                        {product.unit}
                      </p>
                    </div>

                    {selected && (
                      <span className="text-xs font-bold text-[#B77900]">
                        SELECTED
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}

          <p className="mt-4 text-sm text-gray-500">
            {selectedIds.length} meal{selectedIds.length === 1 ? "" : "s"}{" "}
            selected
          </p>
        </section>

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-bold">Ordering settings</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Pre-order closing time
              </label>
              <input
                type="time"
                value={closingTime}
                onChange={(event) => setClosingTime(event.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#F5A400]"
              />
              <p className="mt-2 text-xs text-gray-500">
                West Africa Time.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Total portions available
              </label>
              <input
                type="number"
                min={Math.max(1, orderedQuantity)}
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#F5A400]"
              />
              <p className="mt-2 text-xs text-gray-500">
                {orderedQuantity} portions already ordered.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-gray-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Remaining portions</span>
              <strong>
                {Math.max(0, Number(capacity || 0) - orderedQuantity)}
              </strong>
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        <section className="flex flex-wrap gap-3 pb-10">
          <button
            onClick={() => saveMenu(false)}
            disabled={saving || products.length === 0}
            className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold hover:bg-gray-100 disabled:opacity-50"
          >
            Save draft
          </button>

          <button
            onClick={() => saveMenu(true)}
            disabled={saving || products.length === 0}
            className="rounded-xl bg-[#F5A400] px-5 py-3 text-sm font-bold text-black hover:bg-[#e99a00] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Publish menu"}
          </button>

          {published && (
            <button
              onClick={toggleClosed}
              disabled={saving}
              className={`rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50 ${
                closed
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {closed ? "Reopen orders" : "Close orders"}
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
