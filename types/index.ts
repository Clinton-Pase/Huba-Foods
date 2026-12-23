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

export type FulfilmentMethod = "delivery" | "pickup";

export interface CheckoutDetails {
  fullName: string;
  phone: string;
  fulfilment: FulfilmentMethod;
  address: string;
  deliveryDate: string;
  notes: string;
}

export interface CheckoutSession extends CheckoutDetails {
  items: CartItem[];
  subtotal: number;
  requiresConfirmation: boolean;
}

export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "paid";

export type OrderStatus =
  | "awaiting_confirmation"
  | "awaiting_payment"
  | "payment_under_review"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export interface Order extends CheckoutSession {
  id: string;
  reference: string;
  senderName: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  deliveryFee?: number;
totalPayable?: number;
updatedAt?: string;
updatedBy?: string;
paymentVerifiedAt?: string;
}
export interface BusinessSettings {
  bank: {
    bankName: string;
    accountName: string;
    accountNumber: string;
  };
  whatsapp: string;
  location: string;
  pickupInstructions: string;
  orderingEnabled: boolean;
  updatedAt?: string;
}