import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";

import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Huba Krave — Worth the Krave",
  description:
    "Pre-order freshly prepared local and oriental meals, soups and bulk food.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${bricolage.variable} font-sans antialiased`}
      >
   <CartProvider>
  {children}
  <CartDrawer />
</CartProvider>
      </body>
    </html>
  );
}