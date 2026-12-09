import { NextResponse } from "next/server";
import { findCoachByEmail } from "@/lib/coachRsvp";
import {
  HUB_COOKIE,
  HUB_SESSION_TTL_MS,
  hubSessionToken,
  verifyHubToken,
} from "@/lib/coachHub";

export const runtime = "nodejs";

/** Sign-in link target: trade a valid link token for a session cookie. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const email = verifyHubToken(url.searchParams.get("t") ?? undefined);
  const coach = email ? await findCoachByEmail(email).catch(() => null) : null;
  const session = coach ? hubSessionToken(coach.email) : null;
  if (!session) {
    return NextResponse.redirect(new URL("/colleges/hub?expired=1", url.origin));
  }
  const res = NextResponse.redirect(new URL("/colleges/hub", url.origin));
  res.cookies.set(HUB_COOKIE, session, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: HUB_SESSION_TTL_MS / 1000,
  });
  return res;
}
