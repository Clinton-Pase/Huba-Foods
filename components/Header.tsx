"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, MapPin } from "lucide-react";

interface HeaderProps {
  cartCount: number;
  onCartClick: () => void;
}

export default function Header({
  cartCount,
  onCartClick,
}: HeaderProps) {
  return (
    <header className="sticky cursor-pointer top-0 z-50 bg-white">
      <div className="mx-auto grid h-24 max-w-[1440px] grid-cols-3 items-center px-5 lg:px-16">

        {/* Location */}
        <div className="flex items-center gap-1.5  text-xs font-medium sm:text-sm">
          <MapPin size={16} />
          <span className="text-black">Lagos, NG</span>
        </div>

        {/* Logo */}
        <Link href="/" className="flex justify-center">
          <Image
            src="/images/koba-logo.png"
            alt="Koba Krave"
            width={120}
            height={74}
            priority
            className="h-auto w-24 mix-blend-multiply sm:w-28"
          />
        </Link>

        {/* Shopping bag */}
        <div className="flex justify-end font-black">
          <button
            type="button"
            onClick={onCartClick}
            aria-label={`Shopping bag, ${cartCount} items`}
            className="relative  p-2"
          >
            <ShoppingBag size={27} strokeWidth={1.5} />

            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>

      </div>
    </header>
  );
}