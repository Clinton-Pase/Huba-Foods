"use client";

import { useEffect, use } from "react";
import { useRouter } from "next/navigation";

export default function OrderingEntryPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function validateLink() {
      try {
        const response = await fetch(
          `/api/ordering-link/validate?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!active) return;

        if (!response.ok || data.valid !== true) {
          router.replace("/?ordering=invalid");
          return;
        }

        sessionStorage.setItem("koba-krave-ordering-token", token);
        router.replace("/");
      } catch {
        if (active) router.replace("/?ordering=invalid");
      }
    }

    if (token) void validateLink();

    return () => {
      active = false;
    };
  }, [token, router]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5">
      <div className="text-center">
        <div className="mx-auto size-9 animate-spin rounded-full border-2 border-black/10 border-t-primary" />
        <h1 className="mt-5 text-xl font-bold">Opening Koba Krave</h1>
        <p className="mt-2 text-sm text-black/50">
          Verifying your ordering link...
        </p>
      </div>
    </main>
  );
}