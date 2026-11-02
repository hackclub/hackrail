import type { APIRoute } from "astro";
import { FulfillOrder } from "../../../../utils/orders";
import { HandleOrderAction } from "../_action";

export const POST: APIRoute = (context) =>
  HandleOrderAction(context, "fulfilled", FulfillOrder);
