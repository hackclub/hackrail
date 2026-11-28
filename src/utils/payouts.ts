import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { payouts, reviewEvents } from "../db/schema";
import { TIERS as BASE_TIERS } from "./tiers";

// rates live in tiers.ts so the site and payouts can't disagree
export const TIERS = [...BASE_TIERS]
  .sort((a, b) => a.tier - b.tier)
  .map((t) => ({ tier: t.tier, rate: t.rate, description: t.short }));

export function GetTier(tier: number) {
  return TIERS.find((t) => t.tier === tier) ?? null;
}

export function CalculatePayout(hours: number, rate: number) {
  return Math.round(hours * rate);
}

export function GetPayoutForProject(projectId: number) {
  return (
    db.select().from(payouts).where(eq(payouts.projectId, projectId)).get() ??
    null
  );
}

export function GetPayoutsForUser(slackId: string) {
  return db
    .select()
    .from(payouts)
    .where(eq(payouts.recipientSlackId, slackId))
    .all();
}

export function GetAllPayouts() {
  return db.select().from(payouts).all();
}

export function GetLatestApproval(projectId: number) {
  const events = db
    .select()
    .from(reviewEvents)
    .where(
      and(
        eq(reviewEvents.projectId, projectId),
        eq(reviewEvents.type, "approved"),
      ),
    )
    .orderBy(desc(reviewEvents.createdAt), desc(reviewEvents.id))
    .all();

  for (const event of events) {
    const data = JSON.parse(event.jsonData || "{}");
    if (data.type !== "approval") continue;
    return {
      hours: typeof data.hoursApproved === "number" ? data.hoursApproved : null,
      note: (data.message as string | null) ?? null,
      reviewerSlackId: event.reviewAuthorSlackId,
      approvedAt: event.createdAt,
      data,
    };
  }
  return null;
}
