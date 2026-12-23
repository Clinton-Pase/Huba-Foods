
"use client";

import Image from "next/image";
import { useState } from "react";
import {
  ArrowLeft,
  Minus,
  Plus,
  Utensils,
} from "lucide-react";
import type { FoodItem } from "@/types";

interface FoodDetailsProps {
  food: FoodItem;
  onClose: () => void;
  onAdd: (food: FoodItem, quantity?: number) => void;
  orderingEnabled?: boolean;
}

export default function FoodDetails({
  food,
  onClose,
  onAdd,
  orderingEnabled = true,
}: FoodDetailsProps) {
  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);

  const canOrder = food.available && orderingEnabled;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={food.name}
      className="fixed inset-0 z-[80] overflow-y-auto bg-background"
    >
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
        <div className="px-5 pt-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to menu"
            className="p-2 text-accent"
          >
            <ArrowLeft size={26} />
          </button>
        </div>

        <div className="relative mx-auto flex aspect-square w-full max-w-[380px] items-center justify-center">
          {food.image && !imageError ? (
            <Image
              src={food.image}
              alt={food.name}
              fill
              sizes="380px"
              onError={() => setImageError(true)}
              className="object-contain p-5"
            />
          ) : (
            <Utensils
              size={100}
              strokeWidth={1}
              className="text-black/15"
            />
          )}
        </div>

        <div className="px-6 pb-6">
          <h2 className="text-4xl font-bold tracking-tight">
            {food.name}
          </h2>
        </div>

        <div className="flex flex-1 flex-col rounded-t-3xl bg-primary p-6">
          <div className="flex gap-3 border-b border-black/15 pb-4 text-sm font-medium">
            <span>
              {food.category === "daily"
                ? "Pre-order"
                : "Made to order"}
            </span>
            <span>·</span>
            <span>Per {food.unit}</span>
          </div>

          <p className="mt-5 text-lg leading-relaxed">
            {food.description}
          </p>

          <p className="mt-3 text-sm text-black/65">
            {food.category === "daily"
              ? "Freshly prepared for the scheduled menu date."
              : "Prepared in advance for your preferred delivery date."}
          </p>

          {!orderingEnabled && (
            <p className="mt-4 rounded-xl bg-black/10 px-4 py-3 text-sm font-medium">
              Ordering is currently closed. Please check back later.
            </p>
          )}

          <div className="mt-auto pt-8">
            <p className="mb-5 text-right text-4xl font-extrabold">
              ₦{(food.price * quantity).toLocaleString("en-NG")}
            </p>

            <div className="flex gap-3">
              <div className="flex items-center justify-between gap-3 rounded-full border border-black px-3">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity === 1}
                  onClick={() =>
                    setQuantity((n) => Math.max(1, n - 1))
                  }
                  className="p-2 disabled:opacity-30"
                >
                  <Minus size={18} />
                </button>

                <span className="font-semibold">
                  {quantity}
                </span>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((n) => n + 1)}
                  className="p-2"
                >
                  <Plus size={18} />
                </button>
              </div>

              <button
                type="button"
                disabled={!canOrder}
                onClick={() => {
                  onAdd(food, quantity);
                  onClose();
                }}
                className="flex-1 rounded-full bg-black px-5 py-4 font-semibold text-white disabled:opacity-40"
              >
                {!food.available
                  ? "Sold out"
                  : !orderingEnabled
                    ? "Ordering closed"
                    : "Add to bag"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
