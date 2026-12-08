export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;

  category: "daily" | "bulk";

  tags: ("rice" | "oriental" | "soups")[];

  cuisine: "local" | "oriental";

  image?: string;
  unit: string;
  available: boolean;
}

export interface CartItem extends FoodItem {
  quantity: number;
}