"use client";

import {
  CalendarDays,
  Utensils,
  Soup,
  CookingPot,
  Package,
} from "lucide-react";

export const categories = [
  { id: "daily", name: "Daily", icon: CalendarDays },
  { id: "rice", name: "Rice", icon: Utensils },
  { id: "oriental", name: "Oriental", icon: Soup },
  { id: "soups", name: "Soups", icon: CookingPot },
  { id: "bulk", name: "Bulk", icon: Package },
] as const;

export type Category = (typeof categories)[number]["id"];

interface CategoryNavProps {
  active: Category;
  onChange: (category: Category) => void;
}

export default function CategoryNav({
  active,
  onChange,
}: CategoryNavProps) {
  return (
    <nav
      aria-label="Food categories"
      className="bg-primary"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5 px-2">
        {categories.map((category) => {
          const Icon = category.icon;

          return (
            <button
              key={category.id}
              type="button"
              aria-pressed={active === category.id}
              onClick={() => onChange(category.id)}
              className={`relative flex flex-col items-center gap-2 px-1 py-4 transition ${
                active === category.id
                  ? "bg-black/5 font-bold"
                  : "font-medium hover:bg-black/5"
              }`}
            >
              <Icon size={27} strokeWidth={1.4} />

              <span className="text-xs sm:text-sm">
                {category.name}
              </span>

              {active === category.id && (
                <span className="absolute bottom-1 h-[3px] w-6 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}