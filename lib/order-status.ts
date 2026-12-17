import type { Order } from "@/types";

type OrderStatus = Order["status"];

export const orderStatusLabels: Record<OrderStatus, string> = {
  awaiting_confirmation: "Awaiting confirmation",
  awaiting_payment: "Awaiting payment",
  payment_under_review: "Payment under review",
  confirmed: "Order confirmed",
  preparing: "Preparing your food",
  ready_for_pickup: "Ready for pickup",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const orderStatusDescriptions: Record<OrderStatus, string> = {
  awaiting_confirmation:
    "We're reviewing your order and will confirm the final amount.",

  awaiting_payment:
    "Your order has been reviewed. Payment is now required.",

  payment_under_review:
    "We're verifying your bank transfer.",

  confirmed:
    "Your order has been accepted.",

  preparing:
    "Your delicious food is being prepared.",

  ready_for_pickup:
    "Your food is ready to be collected.",

  out_for_delivery:
    "Your food is on its way to you.",

  completed:
    "Thank you for ordering from Koba Krave!",

  cancelled:
    "This order has been cancelled.",
};

export const orderStatusColors: Record<OrderStatus, string> = {
  awaiting_confirmation: "bg-amber-100 text-amber-800",
  awaiting_payment: "bg-yellow-100 text-yellow-800",
  payment_under_review: "bg-blue-100 text-blue-800",
  confirmed: "bg-green-100 text-green-800",
  preparing: "bg-orange-100 text-orange-800",
  ready_for_pickup: "bg-green-100 text-green-800",
  out_for_delivery: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};