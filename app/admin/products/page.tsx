"use client";

import { useEffect, useState, type FormEvent } from "react";

import Image from "next/image";
import Link from "next/link";

import { useRouter } from "next/navigation";

import {
  Plus,
  X,
  Pencil,
  Search,
  ArrowLeft,
  Utensils,
  Package,
} from "lucide-react";

import {
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

import type { FoodItem } from "@/types";

type ProductForm = {
  id?: string;
  name: string;
  description: string;
  price: string;
  category: FoodItem["category"];
  cuisine: FoodItem["cuisine"];
  tags: FoodItem["tags"];
  unit: string;
  image: string;
  available: boolean;
};

const emptyForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  category: "daily",
  cuisine: "local",
  tags: [],
  unit: "portion",
  image: "",
  available: false,
};

const availableTags = [
  "rice",
  "oriental",
  "soups",
] as const;

export default function ProductsPage() {
  const router = useRouter();

  const [products, setProducts] =
    useState<FoodItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [formOpen, setFormOpen] = useState(false);

  const [form, setForm] =
    useState<ProductForm>({ ...emptyForm });

  const [imageErrors, setImageErrors] =
    useState<string[]>([]);

  // Load products and check administrator access

  useEffect(() => {
    let active = true;

    const controller = new AbortController();

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!active) return;

        setLoading(true);
        setAuthorized(false);
        setProducts([]);
        setFormOpen(false);
        setError("");

        if (!user) {
          router.replace("/admin/login");
          return;
        }

        try {
          const token = await user.getIdToken();

          const response = await fetch(
            "/api/admin/products",
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              cache: "no-store",
              signal: controller.signal,
            }
          );

          if (!active || auth.currentUser !== user) {
            return;
          }

          if (
            response.status === 401 ||
            response.status === 403
          ) {
            await signOut(auth);

            router.replace("/admin/login");

            return;
          }

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message);
          }

          if (!Array.isArray(data.products)) {
            throw new Error("Invalid products response.");
          }

          if (!active || auth.currentUser !== user) {
            return;
          }

          setProducts(data.products);
          setAuthorized(true);

        } catch (error) {
          if (!active) return;

          setError(
            error instanceof Error
              ? error.message
              : "Unable to load products."
          );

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

  }, [router]);

  const filteredProducts = products.filter((product) => {

    const query = search.trim().toLowerCase();

    return (
      product.name.toLowerCase().includes(query) ||
      product.category.includes(query) ||
      product.cuisine.includes(query)
    );
  });

  // Form controls

  function updateForm<K extends keyof ProductForm>(
    key: K,
    value: ProductForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setFormError("");
  }

  function toggleTag(tag: FoodItem["tags"][number]) {
    setForm((previous) => ({
      ...previous,

      tags: previous.tags.includes(tag)
        ? previous.tags.filter(
            (item) => item !== tag
          )
        : [...previous.tags, tag],
    }));
  }

  function openNewProduct() {
    setForm({
      ...emptyForm,
      tags: [],
    });

    setFormError("");
    setFormOpen(true);
  }

  function openEditProduct(product: FoodItem) {
    setForm({
      id: product.id,
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      cuisine: product.cuisine,
      tags: [...product.tags],
      unit: product.unit,
      image: product.image ?? "",
      available: product.available,
    });

    setFormError("");
    setFormOpen(true);
  }

  // Save product to Firestore

  async function saveProduct(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    const user = auth.currentUser;

    if (!user) {
      router.replace("/admin/login");
      return;
    }

    const price = Number(form.price);

    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !Number.isSafeInteger(price) ||
      price <= 0
    ) {
      setFormError(
        "Please enter valid product details."
      );
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        "/api/admin/products",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            ...form,
            price,
          }),
        }
      );

      const data = await response.json();

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        await signOut(auth);

        router.replace("/admin/login");

        return;
      }

      if (!response.ok) {
        throw new Error(data.message);
      }

      if (auth.currentUser !== user) return;

      const savedProduct: FoodItem = data.product;

      setProducts((previous) =>
        [
          ...previous.filter(
            (product) =>
              product.id !== savedProduct.id
          ),
          savedProduct,
        ].sort(
          (a, b) => a.name.localeCompare(b.name)
        )
      );

      setImageErrors((previous) =>
        previous.filter(
          (id) => id !== savedProduct.id
        )
      );

      setFormOpen(false);

    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save product."
      );

    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-black/15 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center">

        <div className="size-9 animate-spin rounded-full border-2 border-black/10 border-t-primary" />

      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="mx-auto max-w-md px-5 py-20 text-center">

        <h1 className="text-2xl font-bold">
          Unable to load products
        </h1>

        <p className="mt-4 text-sm text-accent">
          {error || "Administrator access required."}
        </p>

        <Link
          href="/admin"
          className="mt-6 inline-block rounded-full bg-black px-6 py-3 text-white"
        >
          Back to dashboard
        </Link>

      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-muted/40">

      {/* Header */}

      <header className="sticky top-0 z-40 border-b border-black/10 bg-background">

        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 lg:px-12">

          <Image
            src="/images/koba-logo.png"
            alt="Koba Krave"
            width={110}
            height={65}
            className="h-auto w-24"
          />

          <Link
            href="/admin"
            className="flex items-center gap-2 text-sm font-medium"
          >
            <ArrowLeft size={17} />
            Dashboard
          </Link>

        </div>

      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-8 lg:px-12">

        {/* Page heading */}

        <section className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-4xl font-bold tracking-tight">
              Products
            </h1>

            <p className="mt-2 text-sm text-black/50">
              Manage your meals, prices and availability.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewProduct}
            className="flex items-center gap-2 rounded-full bg-black px-6 py-3.5 text-sm font-semibold text-white"
          >
            <Plus size={19} />
            Add product
          </button>

        </section>

        {/* Statistics */}

        <div className="mt-8 grid grid-cols-3 gap-3">

          {[
            {
              label: "Total products",
              value: products.length,
            },
            {
              label: "Available",
              value: products.filter(
                (item) => item.available
              ).length,
            },
            {
              label: "Sold out",
              value: products.filter(
                (item) => !item.available
              ).length,
            },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`rounded-xl border border-black/5 p-4 sm:p-6 ${
                index === 0
                  ? "bg-primary"
                  : "bg-white"
              }`}
            >

              <p className="text-xs text-black/60">
                {item.label}
              </p>

              <p className="mt-2 text-3xl font-bold">
                {item.value}
              </p>

            </div>
          ))}

        </div>

        {/* Search */}

        <div className="relative mt-8 max-w-md">

          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-black/40"
          />

          <input
            type="search"
            placeholder="Search products..."
            aria-label="Search products"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="w-full rounded-full border border-black/10 bg-white py-4 pl-12 pr-5 text-sm outline-none focus:border-primary"
          />

        </div>

        {/* Product list */}

        <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">

          {filteredProducts.map((product) => (
            <article
              key={product.id}
              className="flex items-center gap-4 rounded-2xl border border-black/10 bg-white p-4"
            >

              {/* Product image */}

              <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/20 sm:size-28">

                {product.image &&
                !imageErrors.includes(product.id) ? (

                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="112px"
                    className="object-contain p-2"
                    onError={() =>
                      setImageErrors((previous) => [
                        ...previous,
                        product.id,
                      ])
                    }
                  />

                ) : (

                  <Utensils
                    size={32}
                    strokeWidth={1}
                    className="text-black/30"
                  />

                )}

              </div>

              {/* Product information */}

              <div className="min-w-0 flex-1">

                <h2 className="font-bold leading-tight">
                  {product.name}
                </h2>

                <p className="mt-1 text-xs capitalize text-black/45">
                  {product.category} · {product.unit}
                </p>

                <p className="mt-2 font-bold">
                  ₦{product.price.toLocaleString("en-NG")}
                </p>

                <span
                  className={`mt-2 inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    product.available
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {product.available
                    ? "Available"
                    : "Sold out"}
                </span>

              </div>

              <button
                type="button"
                aria-label={`Edit ${product.name}`}
                onClick={() => openEditProduct(product)}
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-black/10 transition hover:bg-primary"
              >
                <Pencil size={17} />
              </button>

            </article>
          ))}

        </section>

        {filteredProducts.length === 0 && (
          <section className="py-20 text-center">

            <Package
              size={44}
              strokeWidth={1}
              className="mx-auto text-black/25"
            />

            <p className="mt-4 font-semibold">
              No products found.
            </p>

          </section>
        )}

      </main>

      {/* Product editor */}

      {formOpen && (
        <div className="fixed inset-0 z-[100]">

          <button
            type="button"
            aria-label="Close product editor"
            disabled={saving}
            onClick={() => setFormOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Product editor"
            className="absolute right-0 top-0 h-dvh w-full max-w-xl overflow-y-auto bg-background shadow-2xl"
          >

            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-black/10 bg-background p-6">

              <h2 className="text-2xl font-bold">
                {form.id
                  ? "Edit product"
                  : "Add product"}
              </h2>

              <button
                type="button"
                aria-label="Close product editor"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                className="p-2"
              >
                <X size={24} />
              </button>

            </header>

            <form
              onSubmit={saveProduct}
              className="space-y-6 p-6"
            >

              {/* Product name */}

              <div>

                <label className="mb-2 block text-sm font-semibold">
                  Product name
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    updateForm(
                      "name",
                      event.target.value
                    )
                  }
                  placeholder="Special Jollof Rice"
                  className={inputClass}
                />

              </div>

              {/* Description */}

              <div>

                <label className="mb-2 block text-sm font-semibold">
                  Description
                </label>

                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    updateForm(
                      "description",
                      event.target.value
                    )
                  }
                  className={`${inputClass} resize-none`}
                  placeholder="Describe the meal"
                />

              </div>

              {/* Price and unit */}

              <div className="grid grid-cols-2 gap-4">

                <div>

                  <label className="mb-2 block text-sm font-semibold">
                    Price (₦)
                  </label>

                  <input
                    type="number"
                    min={1}
                    step={1}
                    max={10000000}
                    required
                    value={form.price}
                    onChange={(event) =>
                      updateForm(
                        "price",
                        event.target.value
                      )
                    }
                    className={inputClass}
                  />

                </div>

                <div>

                  <label className="mb-2 block text-sm font-semibold">
                    Unit
                  </label>

                  <input
                    required
                    value={form.unit}
                    onChange={(event) =>
                      updateForm(
                        "unit",
                        event.target.value
                      )
                    }
                    placeholder="Portion or litre"
                    className={inputClass}
                  />

                </div>

              </div>

              {/* Order type */}

              <div>

                <label className="mb-3 block text-sm font-semibold">
                  Order type
                </label>

                <div className="grid grid-cols-2 gap-3">

                  {[
                    {
                      id: "daily",
                      label: "Daily meal",
                    },
                    {
                      id: "bulk",
                      label: "Bulk / Custom",
                    },
                  ].map((item) => (

                    <button
                      type="button"
                      key={item.id}
                      aria-pressed={
                        form.category === item.id
                      }
                      onClick={() =>
                        updateForm(
                          "category",
                          item.id as FoodItem["category"]
                        )
                      }
                      className={`rounded-xl border px-4 py-4 text-sm font-medium ${
                        form.category === item.id
                          ? "border-primary bg-primary"
                          : "border-black/15 bg-white"
                      }`}
                    >
                      {item.label}
                    </button>

                  ))}

                </div>

              </div>

              {/* Cuisine */}

              <div>

                <label className="mb-2 block text-sm font-semibold">
                  Cuisine
                </label>

                <select
                  value={form.cuisine}
                  onChange={(event) =>
                    updateForm(
                      "cuisine",
                      event.target.value as FoodItem["cuisine"]
                    )
                  }
                  className={inputClass}
                >
                  <option value="local">Local</option>
                  <option value="oriental">Oriental</option>
                </select>

              </div>

              {/* Tags */}

              <div>

                <label className="mb-3 block text-sm font-semibold">
                  Food categories
                </label>

                <div className="flex flex-wrap gap-3">

                  {availableTags.map((tag) => (

                    <button
                      key={tag}
                      type="button"
                      aria-pressed={form.tags.includes(tag)}
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full border px-5 py-2.5 text-sm font-medium capitalize ${
                        form.tags.includes(tag)
                          ? "border-primary bg-primary"
                          : "border-black/15 bg-white"
                      }`}
                    >
                      {tag}
                    </button>

                  ))}

                </div>

              </div>

              {/* Image */}

              <div>

                <label className="mb-2 block text-sm font-semibold">
                  Product image path
                </label>

                <input
                  value={form.image}
                  onChange={(event) =>
                    updateForm(
                      "image",
                      event.target.value
                    )
                  }
                  placeholder="/images/jollof.png"
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-black/45">
                  Leave empty if no photograph is available.
                </p>

              </div>

              {/* Availability */}

              <div className="flex items-center justify-between gap-4 rounded-xl border border-black/10 bg-white p-4">

                <div>
                  <p className="font-semibold">
                    Available for orders
                  </p>

                  <p className="mt-1 text-xs text-black/50">
                    Disable ordering when sold out.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-label="Available for orders"
                  aria-checked={form.available}
                  onClick={() =>
                    updateForm(
                      "available",
                      !form.available
                    )
                  }
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                    form.available
                      ? "bg-green-600"
                      : "bg-black/20"
                  }`}
                >

                  <span
                    className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${
                      form.available
                        ? "left-6"
                        : "left-1"
                    }`}
                  />

                </button>

              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 p-3 text-sm text-accent"
                >
                  {formError}
                </p>
              )}

              {/* Save */}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent disabled:opacity-40"
              >

                {saving
                  ? "Saving..."
                  : form.id
                    ? "Save changes"
                    : "Create product"}

              </button>

            </form>

          </aside>

        </div>
      )}

    </div>
  );
}