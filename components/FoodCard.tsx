"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Plus, Utensils } from "lucide-react";
import type { FoodItem } from "@/types";

interface FoodCardProps {
  food: FoodItem;
  onAdd: (food: FoodItem) => void;
  onSelect: (food: FoodItem) => void;
  orderingEnabled?: boolean;
}

export default function FoodCard({
  food,
  onAdd,
  onSelect,
  orderingEnabled = true,
}: FoodCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <article className="group min-w-0">
      <button
        type="button"
        onClick={() => onSelect(food)}
        className="relative block w-full overflow-hidden rounded-lg bg-primary text-left"
      >
        <div className="relative z-10 flex items-center justify-between gap-1 px-3 pt-3 text-[11px] sm:text-sm">
          <span className="font-medium">
            {!food.available
              ? "Sold out"
              : food.category === "daily"
                ? "Pre-order"
                : "Bulk order"}
          </span>

          <span className="font-bold">
            ₦{food.price.toLocaleString("en-NG")}
          </span>
        </div>

        <div className="relative flex aspect-square items-center justify-center p-3">
          {food.image && !imageError ? (
            <Image
              src={food.image}
              alt={food.name}
              fill
              sizes="(max-width: 640px) 50vw, 25vw"
              onError={() => setImageError(true)}
              className="object-contain p-3 transition duration-500 group-hover:scale-105"
            />
          ) : (
            <Utensils
              size={52}
              strokeWidth={1}
              className="text-black/20"
            />
          )}
        </div>
      </button>

      <div className="pt-3">
        <button
          type="button"
          onClick={() => onSelect(food)}
          className="text-left"
        >
          <h3 className="text-base font-semibold leading-tight tracking-tight sm:text-xl">
            {food.name}
          </h3>
        </button>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-black/60 sm:text-sm">
          {food.description}
        </p>

        <div className="mt-3 flex items-center justify-between">
          <button
            type="button"
            disabled={!food.available || !orderingEnabled}
            onClick={() => onAdd(food)}
            aria-label={`Add ${food.name} to bag`}
            className="flex size-8 items-center justify-center rounded-full border border-black/20 transition hover:bg-primary disabled:opacity-30"
          >
            <Plus size={17} />
          </button>

          <button
            type="button"
            onClick={() => onSelect(food)}
            aria-label={`View ${food.name}`}
            className="p-2 text-accent transition hover:translate-x-1"
          >
            <ArrowRight size={20} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </article>
  );
}