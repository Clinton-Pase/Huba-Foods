"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Link2, RefreshCw, XCircle } from "lucide-react";
import { auth } from "@/lib/firebase";

export default function OrderingLinkManager() {
  const [token, setToken] = useState("");
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const request = useCallback(async (method = "GET") => {
    const user = auth.currentUser;
    if (!user) throw new Error("Admin session expired.");

    const idToken = await user.getIdToken();

    return fetch("/api/admin/ordering-link", {
      method,
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
    });
  }, []);

  const loadLink = useCallback(async () => {
    try {
      const response = await request();

      if (!response.ok) throw new Error("Unable to load ordering link.");

      const data = await response.json();
      setActive(data.active === true);
      setToken(data.token ?? "");
    } catch {
      setMessage("Unable to load ordering link.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadLink();
  }, [loadLink]);

  async function generateLink() {
    setBusy(true);
    setMessage("");

    try {
      const response = await request("POST");
      const data = await response.json();

      if (!response.ok || !data.token) {
        throw new Error("Unable to generate link.");
      }

      setToken(data.token);
      setActive(true);
      setMessage("New ordering link generated.");
    } catch {
      setMessage("Could not generate the ordering link.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!token) return;

    const url = `${window.location.origin}/order/${token}`;

    try {
      await navigator.clipboard.writeText(url);
      setMessage("Ordering link copied.");
    } catch {
      setMessage("Unable to copy link. Please copy it from the address below.");
    }
  }

  async function deactivateLink() {
    if (!window.confirm("Deactivate this ordering link? Customers will no longer be able to place orders through it.")) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await request("DELETE");

      if (!response.ok) throw new Error("Unable to deactivate link.");

      setToken("");
      setActive(false);
      setMessage("Ordering link deactivated.");
    } catch {
      setMessage("Could not deactivate the ordering link.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="rounded-2xl border border-black/10 bg-white p-6">Loading ordering link...</div>;
  }

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-primary/15 p-3">
          <Link2 size={22} />
        </div>
        <div>
          <h2 className="text-xl font-bold">Customer ordering link</h2>
          <p className="text-sm text-black/50">
            Share one reusable link with your customers.
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 text-sm">
        <span className={`size-2 rounded-full ${active ? "bg-green-500" : "bg-red-500"}`} />
        {active ? "Link active" : "No active ordering link"}
      </div>

      {active && token && (
        <div className="mt-4 break-all rounded-xl bg-muted p-4 text-sm">
          {typeof window !== "undefined"
            ? `${window.location.origin}/order/${token}`
            : "Your ordering link"}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={generateLink}
          className="flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw size={16} />
          {active ? "Regenerate link" : "Generate link"}
        </button>

        {active && (
          <>
            <button
              type="button"
              onClick={copyLink}
              className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold"
            >
              <Copy size={16} />
              Copy link
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={deactivateLink}
              className="flex items-center gap-2 rounded-full border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 disabled:opacity-50"
            >
              <XCircle size={16} />
              Deactivate
            </button>
          </>
        )}
      </div>

      {message && (
        <p role="status" className="mt-4 text-sm text-black/60">
          {message}
        </p>
      )}
    </section>
  );
}