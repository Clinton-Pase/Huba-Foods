"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const token = await credential.user.getIdToken();

      const response = await fetch("/api/admin/session", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        await signOut(auth);
        throw new Error("Administrator access denied.");
      }

      router.replace("/admin");

   } catch (error) {
  console.error("Admin login error:", error);
      await signOut(auth).catch(() => undefined);

      setError(
        "Unable to sign in. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted px-5 py-10">

      <section className="w-full max-w-md rounded-3xl border border-black/5 bg-white p-7 shadow-sm sm:p-10">

        <Image
          src="/images/koba-logo.png"
          alt="Koba Krave"
          width={120}
          height={74}
          priority
          className="mx-auto h-auto w-28 object-contain"
        />

        <div className="mt-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight">
            Welcome back.
          </h1>

          <p className="mt-3 text-sm text-black/50">
            Sign in to manage your business.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="mt-8 space-y-5"
        >

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-semibold"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full rounded-xl border border-black/15 px-4 py-4 outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold"
            >
              Password
            </label>

            <div className="relative">

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-black/15 px-4 py-4 pr-12 outline-none focus:border-primary"
              />

              <button
                type="button"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-black/50"
              >
                {showPassword
                  ? <EyeOff size={20} />
                  : <Eye size={20} />}
              </button>

            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-between rounded-full bg-black px-6 py-4 font-semibold text-white transition hover:bg-accent disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}

            <ArrowRight size={20} />
          </button>

        </form>

        <Link
          href="/"
          className="mt-7 flex items-center justify-center gap-2 text-sm text-black/50 hover:text-black"
        >
          <ArrowLeft size={16} />
          Back to storefront
        </Link>

      </section>

    </main>
  );
}