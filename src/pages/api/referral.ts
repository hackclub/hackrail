import type { APIRoute } from "astro";
import { GetUserFromCookies } from "../../utils/auth";
import { ApplyReferralCode } from "../../utils/referrals";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const user = await GetUserFromCookies(cookies);
  if (!user) return redirect("/login");

  const formData = await request.formData();
  const code = (formData.get("code") as string) || "";

  const result = ApplyReferralCode(user, code);
  if (!result.ok) {
    cookies.set("flash_error", result.error, { path: "/", maxAge: 10 });
  }

  return redirect("/station/home");
};
