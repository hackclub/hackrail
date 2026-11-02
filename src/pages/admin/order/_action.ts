import type { APIContext } from "astro";
import type { Order } from "../../../db/schema";
import { isAdmin } from "../../../middleware";
import { GetUserFromCookies } from "../../../utils/auth";
import { GetOrderById } from "../../../utils/orders";
import {
  OrderUpdateDMBlocks,
  SendSlackBlocksToUser,
} from "../../../utils/slack";

// shared handler for the fulfill & refund buttons on /admin/orders
export async function HandleOrderAction(
  { params, request, cookies, redirect }: APIContext,
  action: "fulfilled" | "refunded",
  apply: (orderId: number) => Order | null,
) {
  // middleware already gates /admin, this is a second check
  const admin = await GetUserFromCookies(cookies);
  if (!admin || !isAdmin(admin.slackId)) return redirect("/403");

  const fail = (message: string) => {
    cookies.set("flash_error", message, { path: "/", maxAge: 10 });
    return redirect("/admin/orders");
  };

  const orderId = Number(params.id);
  if (!Number.isInteger(orderId)) return fail("Invalid order ID");

  const formData = await request.formData();
  const reason = ((formData.get("reason") as string) || "").trim();
  if (!reason) return fail("A reason is required");

  const existing = GetOrderById(orderId);
  if (!existing) return fail(`Order ${orderId} not found`);
  if (existing.status !== "processing") {
    return fail(`Order ${orderId} is already ${existing.status}`);
  }

  const order = apply(orderId);
  if (!order) return fail(`Order ${orderId} was already handled`);

  console.log(
    `[orders] ${admin.slackId} ${action} order ${order.id}: ${reason}`,
  );

  // the order is updated at this point, a slack failure shouldn't error it
  try {
    await SendSlackBlocksToUser(
      order.slackId,
      OrderUpdateDMBlocks(order, action, reason),
      { unfurl: false },
    );
  } catch (error) {
    console.error(`Order DM failed for order ${order.id}:`, error);
  }

  return redirect("/admin/orders");
}
