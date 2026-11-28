import { and, eq, gte } from "drizzle-orm";
import { db } from "../db";
import { payouts, projects, users, type User } from "../db/schema";
import type { ShopItem, ShopOption } from "./shop";

// the referrer gets this off grants once one friend qualifies
export const REFERRER_DISCOUNT = 0.2;
// the friend gets this off grants once they qualify themselves
export const FRIEND_DISCOUNT = 0.1;
// a friend qualifies with one approved project of at least this many hours
export const MIN_APPROVED_HOURS = 5;

// no unambiguous chars (0/o, 1/l/i) so codes are easy to type from a dm
const CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
const CODE_LENGTH = 6;

// grants are the only items referral discounts apply to
export function IsGrant(item: ShopItem): boolean {
  return item.id.includes("grant");
}

// true if this user has an approved project paid out for 5h+
function HasQualifyingProject(slackId: string): boolean {
  const row = db
    .select({ id: payouts.id })
    .from(payouts)
    .where(
      and(
        eq(payouts.recipientSlackId, slackId),
        gte(payouts.hours, MIN_APPROVED_HOURS),
      ),
    )
    .get();
  return !!row;
}

// 0, FRIEND_DISCOUNT or REFERRER_DISCOUNT (the bigger one wins, no stacking)
export function GetReferralDiscount(user: User): number {
  const referredFriends = db
    .select({ slackId: users.slackId })
    .from(users)
    .where(eq(users.referredBy, user.slackId))
    .all();
  if (referredFriends.some((f) => HasQualifyingProject(f.slackId))) {
    return REFERRER_DISCOUNT;
  }

  if (user.referredBy && HasQualifyingProject(user.slackId)) {
    return FRIEND_DISCOUNT;
  }

  return 0;
}

// price of one unit of an option for this user, rounded to whole tracks
export function GetOptionPrice(
  item: ShopItem,
  option: ShopOption,
  referralDiscount: number,
): number {
  if (referralDiscount > 0 && IsGrant(item)) {
    return Math.round(option.price * (1 - referralDiscount));
  }
  return option.price;
}

// "12 =" / "from 540 =" chip on shop cards, with this user's price
export function GetPriceChipText(item: ShopItem, referralDiscount: number) {
  const first = item.options[0];
  const price = first ? GetOptionPrice(item, first, referralDiscount) : 0;
  return (item.options.length > 1 ? "from " : "") + price + " =";
}

// what the DiscountChip shows ("20%"), or null when there's no discount
export function GetDiscountChipText(
  item: ShopItem,
  referralDiscount: number,
): string | null {
  if (referralDiscount > 0 && IsGrant(item)) {
    return `${Math.round(referralDiscount * 100)}%`;
  }
  return null;
}

function RandomCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

// codes are made the first time someone needs to see theirs
export function GetOrCreateReferralCode(user: User): string {
  if (user.referralCode) return user.referralCode;

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = RandomCode();
    const taken = db
      .select({ slackId: users.slackId })
      .from(users)
      .where(eq(users.referralCode, code))
      .get();
    if (taken) continue;

    db.update(users)
      .set({ referralCode: code })
      .where(and(eq(users.slackId, user.slackId), eq(users.referralCode, "")))
      .run();

    // read back in case another request set it first
    const saved = db
      .select({ referralCode: users.referralCode })
      .from(users)
      .where(eq(users.slackId, user.slackId))
      .get();
    return saved?.referralCode || code;
  }
  throw new Error("couldn't generate a unique referral code");
}

// can this user still say who invited them? only before anything got approved
export function CanEnterReferralCode(user: User): boolean {
  if (user.referredBy) return false;
  const approved = db
    .select({ id: projects.id })
    .from(projects)
    .where(
      and(eq(projects.authorSlackId, user.slackId), eq(projects.approved, true)),
    )
    .get();
  return !approved;
}

export function ApplyReferralCode(
  user: User,
  rawCode: string,
): { ok: true } | { ok: false; error: string } {
  const code = rawCode.trim().toLowerCase();
  if (!code) return { ok: false, error: "enter a referral code!" };

  if (!CanEnterReferralCode(user)) {
    return { ok: false, error: "you can't add a referral code anymore." };
  }

  const referrer = db
    .select()
    .from(users)
    .where(eq(users.referralCode, code))
    .get();
  if (!referrer) return { ok: false, error: "that code doesn't exist :(" };
  if (referrer.slackId === user.slackId) {
    return { ok: false, error: "you can't refer yourself silly" };
  }
  if (referrer.referredBy === user.slackId) {
    return { ok: false, error: "you can't refer each other!" };
  }

  // only set it if it's still empty, so two quick submits can't overwrite
  db.update(users)
    .set({ referredBy: referrer.slackId })
    .where(and(eq(users.slackId, user.slackId), eq(users.referredBy, "")))
    .run();

  return { ok: true };
}
