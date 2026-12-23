
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OrderingEntryClient({
  token,
}: {
  token: string;
}) {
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

        sessionStorage.setItem(
          "koba-krave-ordering-token",
          token
        );

        router.replace("/");
      } catch {
        if (active) {
          router.replace("/?ordering=invalid");
        }
      }
    }

    if (token) void validateLink();

    return () => {
      active = false;
    };
  }, [token, router]);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <p>Verifying your ordering link...</p>
    </main>
  );
}
