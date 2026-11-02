import "./initialize";
import type { AstroCookies } from "astro";
import { defineMiddleware } from "astro:middleware";
import {
  GetTokenCreatedAt,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  SessionCookieOptions,
  ValidateToken,
} from "./utils/auth";

const ADMIN_USERS = ["U05MKEZUY67", "U08RVF1BAN4"];
const REVIEWER_USERS = ["U05MKEZUY67", "U080HHYN0JD, U08RVF1BAN4"];

const PROTECTED_ROUTES: Record<string, "auth" | "admin" | "reviewer"> = {
  "/admin": "admin",
  "/api/admin": "admin",
  "/station": "auth",
  "/review": "reviewer",
  "/api/review": "reviewer",
};

const EXEMPTED_ROUTES = [
  "/station/project/",
  "/station/guide",
  "/station/shop/",
  "/station/help",
];

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

function isCrossSiteRequest(request: Request): boolean {
  if (SAFE_METHODS.includes(request.method)) return false;

  const source =
    request.headers.get("origin") ?? request.headers.get("referer");
  if (!source) return false;

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(source).host !== host;
  } catch {
    return true;
  }
}

function upgradeSessionCookie(cookies: AstroCookies, token: string) {
  const createdAt = GetTokenCreatedAt(token);
  if (!createdAt) return;

  const remaining = Math.floor(
    (createdAt.getTime() + SESSION_MAX_AGE * 1000 - Date.now()) / 1000,
  );
  if (remaining > 0) {
    cookies.set(SESSION_COOKIE, token, SessionCookieOptions(remaining));
  }
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (
    context.cookies.has(SESSION_COOKIE) &&
    isCrossSiteRequest(context.request)
  ) {
    return new Response("Cross-site request blocked", { status: 403 });
  }

  const level = Object.entries(PROTECTED_ROUTES).find(([prefix]) =>
    pathname.startsWith(prefix),
  )?.[1];

  if (!level) return next();

  const isExempted = EXEMPTED_ROUTES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  if (isExempted) return next();

  const token = context.cookies.get(SESSION_COOKIE)?.value;

  if (!token) {
    return context.redirect("/401");
  }

  const verificationResponse = await ValidateToken(token);

  if (!verificationResponse?.ok) {
    return context.redirect("/403");
  }

  upgradeSessionCookie(context.cookies, token);

  if (level === "admin" && !isAdmin(verificationResponse.value.slackId)) {
    return context.redirect("/403");
  }

  if (level === "reviewer" && !isReviewer(verificationResponse.value.slackId)) {
    return context.redirect("/403");
  }

  return next();
});

export function isAdmin(slackId: string): boolean {
  return ADMIN_USERS.includes(slackId);
}

export function isReviewer(slackId: string): boolean {
  return REVIEWER_USERS.includes(slackId);
}
