import type { APIRoute } from "astro";
import { RefundOrder } from "../../../../utils/orders";
import { HandleOrderAction } from "../_action";

export const POST: APIRoute = (context) =>
  HandleOrderAction(context, "refunded", RefundOrder);
