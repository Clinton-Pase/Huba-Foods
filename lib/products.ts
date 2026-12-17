import "server-only";

import { adminDb } from "@/lib/firebase-admin";
import type { FoodItem } from "@/types";

const productsCollection = adminDb.collection("products");

export async function getProducts(): Promise<FoodItem[]> {
  const snapshot = await productsCollection.get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      name: data.name,
      description: data.description,
      price: data.price,
      category: data.category,
      tags: data.tags ?? [],
      cuisine: data.cuisine,
      image: data.image ?? "",
      unit: data.unit,
      available: data.available,
    };
  });
}

export async function getProductById(
  id: string
): Promise<FoodItem | null> {
  const doc = await productsCollection.doc(id).get();

  if (!doc.exists) return null;

  return {
    ...doc.data(),
    id: doc.id,
  } as FoodItem;
}