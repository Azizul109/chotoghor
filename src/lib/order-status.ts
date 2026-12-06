export const statuses = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof statuses)[number];

// Allowed next steps. Cancelling is only possible before an order ships.
export const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export const statusLabel: Record<OrderStatus, string> = {
  pending: "Order placed", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped",
  delivered: "Delivered", cancelled: "Cancelled", returned: "Returned",
};

export const canTransition = (from: OrderStatus, to: OrderStatus) => transitions[from]?.includes(to) ?? false;
