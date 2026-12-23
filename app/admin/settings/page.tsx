"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import {
  ArrowLeft,
  Save,
  Settings,
  Building2,
  Landmark,
  MessageCircle,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import type { BusinessSettings } from "@/types";

const emptySettings: BusinessSettings = {
  bank: {
    bankName: "",
    accountName: "",
    accountNumber: "",
  },
  whatsapp: "",
  location: "",
  pickupInstructions: "",
  orderingEnabled: true,
};

export default function AdminSettingsPage() {
  const router = useRouter();

  const [settings, setSettings] =
    useState<BusinessSettings>(emptySettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        router.replace("/admin/login");
        return;
      }

      try {
        const token = await user.getIdToken();

        const response = await fetch("/api/admin/settings", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
          signal: controller.signal,
        });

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

        if (!active || auth.currentUser !== user) return;

        if (data.settings) {
          setSettings({
            ...emptySettings,
            ...data.settings,
            bank: {
              ...emptySettings.bank,
              ...data.settings.bank,
            },
          });
        }

        setAuthorized(true);
      } catch (error) {
        if (!active) return;

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load settings."
        );
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      controller.abort();
      unsubscribe();
    };
  }, [router]);

  function updateField<K extends keyof BusinessSettings>(
    key: K,
    value: BusinessSettings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");
    setSuccess("");
  }

  function updateBank(
    key: keyof BusinessSettings["bank"],
    value: string
  ) {
    setSettings((previous) => ({
      ...previous,
      bank: {
        ...previous.bank,
        [key]: value,
      },
    }));

    setError("");
    setSuccess("");
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    if (
      settings.bank.accountNumber &&
      !/^\d{10}$/.test(settings.bank.accountNumber)
    ) {
      setError("Bank account number must contain exactly 10 digits.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const user = auth.currentUser;

      if (!user) {
        router.replace("/admin/login");
        return;
      }

      const token = await user.getIdToken();

      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setSettings(data.settings);
      setSuccess("Business settings saved successfully.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save settings."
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
          Unable to load settings
        </h1>
        <p className="mt-3 text-sm text-accent">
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

      <main className="mx-auto max-w-3xl px-5 py-8 lg:py-12">
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <Settings size={27} />
            <h1 className="text-4xl font-bold tracking-tight">
              Business settings
            </h1>
          </div>
          <p className="mt-2 text-sm text-black/50">
            Manage payment, contact and fulfilment information.
          </p>
        </div>

        <form onSubmit={saveSettings} className="space-y-6">
          <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <Landmark size={22} />
              <h2 className="text-xl font-bold">
                Bank transfer details
              </h2>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Bank name
              </label>
              <input
                value={settings.bank.bankName}
                onChange={(event) =>
                  updateBank("bankName", event.target.value)
                }
                placeholder="Bank name"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Account name
              </label>
              <input
                value={settings.bank.accountName}
                onChange={(event) =>
                  updateBank("accountName", event.target.value)
                }
                placeholder="Account name"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Account number
              </label>
              <input
                inputMode="numeric"
                maxLength={10}
                value={settings.bank.accountNumber}
                onChange={(event) =>
                  updateBank(
                    "accountNumber",
                    event.target.value.replace(/\D/g, "")
                  )
                }
                placeholder="10-digit account number"
                className={inputClass}
              />
            </div>
          </section>

          <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <MessageCircle size={22} />
              <h2 className="text-xl font-bold">
                Contact information
              </h2>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                WhatsApp number
              </label>
              <input
                type="tel"
                value={settings.whatsapp}
                onChange={(event) =>
                  updateField("whatsapp", event.target.value)
                }
                placeholder="2348012345678"
                className={inputClass}
              />
              <p className="mt-2 text-xs text-black/45">
                Include country code, for example 2348012345678.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Business location
              </label>
              <input
                value={settings.location}
                onChange={(event) =>
                  updateField("location", event.target.value)
                }
                placeholder="Lagos, Nigeria"
                className={inputClass}
              />
            </div>
          </section>

          <section className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 sm:p-7">
            <div className="flex items-center gap-3">
              <Building2 size={22} />
              <h2 className="text-xl font-bold">
                Fulfilment
              </h2>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Pickup instructions
              </label>
              <textarea
                rows={3}
                value={settings.pickupInstructions}
                onChange={(event) =>
                  updateField(
                    "pickupInstructions",
                    event.target.value
                  )
                }
                placeholder="Where and how customers should collect orders."
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl bg-muted p-4">
              <div>
                <p className="font-semibold">
                  Accepting orders
                </p>
                <p className="mt-1 text-xs text-black/50">
                  Turn off to temporarily stop new orders.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.orderingEnabled}
                onClick={() =>
                  updateField(
                    "orderingEnabled",
                    !settings.orderingEnabled
                  )
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  settings.orderingEnabled
                    ? "bg-green-600"
                    : "bg-black/20"
                }`}
              >
                <span
                  className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${
                    settings.orderingEnabled ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          </section>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-3 rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? "Saving settings..." : "Save settings"}
          </button>
        </form>
      </main>
    </div>
  );
}