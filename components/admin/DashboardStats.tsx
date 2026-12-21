import {
  ShoppingBag,
  Clock3,
  CookingPot,
  Wallet,
} from "lucide-react";

interface DashboardStatsProps {
  totalOrders: number;
  pendingOrders: number;
  preparingOrders: number;
  revenue: number;
}

export default function DashboardStats({
  totalOrders,
  pendingOrders,
  preparingOrders,
  revenue,
}: DashboardStatsProps) {
  const stats = [
    {
      label: "Recent orders",
      value: totalOrders,
      icon: ShoppingBag,
    },
    {
      label: "Awaiting confirmation",
      value: pendingOrders,
      icon: Clock3,
    },
    {
      label: "Preparing",
      value: preparingOrders,
      icon: CookingPot,
    },
    {
      label: "Verified food sales",
      value: `₦${revenue.toLocaleString("en-NG")}`,
      icon: Wallet,
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">

      {stats.map((stat, index) => {
        const Icon = stat.icon;

        return (
          <article
            key={stat.label}
            className={`min-w-0 rounded-2xl border border-black/5 p-4 sm:p-6 ${
              index === 0
                ? "bg-primary"
                : "bg-white"
            }`}
          >

            <div className="flex size-11 items-center justify-center rounded-xl bg-black/5">
              <Icon size={23} strokeWidth={1.6} />
            </div>

            <p className="mt-5 text-xs font-medium text-black/60 sm:text-sm">
              {stat.label}
            </p>

            <p className="mt-2 break-words text-2xl font-bold tracking-tight sm:text-3xl xl:text-4xl">
              {stat.value}
            </p>

          </article>
        );
      })}

    </section>
  );
}