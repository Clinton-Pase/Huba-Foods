
import { Suspense } from "react";
import OrderingEntryClient from "./OrderingEntryClient";

async function OrderingEntry({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return <OrderingEntryClient token={token} />;
}

export default function OrderingEntryPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p>Preparing your ordering link...</p>
        </main>
      }
    >
      <OrderingEntry params={params} />
    </Suspense>
  );
}
