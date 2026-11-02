import { db } from "../db";
import { and, eq, sql } from "drizzle-orm";
import { orders, users, type Order } from "../db/schema";

export function GetOrdersByUser(slackId: string): Order[] {
  if (!slackId) return [];

  const result = db
    .select()
    .from(orders)
    .where(eq(orders.slackId, slackId))
    .all();

  return result ?? [];
}

export function GetOrders(): Order[] {
  const result = db.select().from(orders).all();
  return result ?? [];
}

export function UpdateOrderStatus(
  orderId: number,
  status: string,
): Order | null {
  const result = db
    .update(orders)
    .set({ status })
    .where(eq(orders.id, orderId))
    .returning()
    .get();

  return result ?? null;
}

export function GetOrderById(orderId: number): Order | null {
  return db.select().from(orders).where(eq(orders.id, orderId)).get() ?? null;
}

export function FulfillOrder(orderId: number): Order | null {
  const result = db
    .update(orders)
    .set({ status: "fulfilled" })
    .where(and(eq(orders.id, orderId), eq(orders.status, "processing")))
    .returning()
    .get();

  return result ?? null;
}

export function RefundOrder(orderId: number): Order | null {
  return db.transaction((tx) => {
    const order = tx
      .update(orders)
      .set({ status: "refunded" })
      .where(and(eq(orders.id, orderId), eq(orders.status, "processing")))
      .returning()
      .get();
    if (!order) return null;

    tx.update(users)
      .set({ balance: sql`${users.balance} + ${order.totalPrice}` })
      .where(eq(users.slackId, order.slackId))
      .run();

    return order;
  });
}
