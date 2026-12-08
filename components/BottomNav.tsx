"use client";

import {
  UtensilsCrossed,
  CookingPot,
  ShoppingBag,
  ReceiptText,
} from "lucide-react";

export type NavItem = "menu" | "bulk" | "bag" | "orders";

interface BottomNavProps {
  active: NavItem;
  cartCount: number;
  onNavigate: (item: NavItem) => void;
}

const navigation = [
  {
    id: "menu",
    label: "Menu",
    icon: UtensilsCrossed,
  },
  {
    id: "bulk",
    label: "Bulk Orders",
    icon: CookingPot,
  },
  {
    id: "bag",
    label: "My Bag",
    icon: ShoppingBag,
  },
  {
    id: "orders",
    label: "Orders",
    icon: ReceiptText,
  },
] as const;

export default function BottomNav({
  active,
  cartCount,
  onNavigate,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Bottom navigation"
    className="fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <div className="mx-auto grid h-[72px] max-w-xl grid-cols-4">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 transition ${
                isActive
                  ? "text-black"
                  : "text-black/45 hover:text-black"
              }`}
            >
              <div
                className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300 ${
                  isActive ? "bg-primary" : "bg-transparent"
                }`}
              >
                <Icon
                  size={22}
                  strokeWidth={isActive ? 1.8 : 1.5}
                />

                {item.id === "bag" && cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-[18px] items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] ${
                  isActive
                    ? "font-semibold"
                    : "font-medium"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}