// College coach hub (/coaches) — the page behind the QR code on the
// printed coach credentials. Coaches sign in by emailed link with the email
// on their Coach Registrations row (same pattern as the guest player pool,
// but a separate signing key and cookie so neither unlocks the other).

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { findCoachByEmail, type CoachRsvp } from "@/lib/coachRsvp";

export const HUB_COOKIE = "cfs_coach_hub";
const LINK_TTL_MS = 1000 * 60 * 60 * 24; // sign-in link: 24 hours
export const HUB_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // session: 30 days

function signingKey(): Buffer | null {
  const secret = process.env.AIRTABLE_API_KEY;
  if (!secret) return null;
  return createHmac("sha256", secret).update("coach-hub-v1").digest();
}

function sign(email: string, ttlMs: number): string | null {
  const key = signingKey();
  if (!key) return null;
  const body = Buffer.from(
    JSON.stringify({ e: email.toLowerCase(), x: Date.now() + ttlMs }),
  ).toString("base64url");
  const sig = createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** The email inside a valid, unexpired token — or null. */
export function verifyHubToken(token: string | undefined): string | null {
  const key = signingKey();
  if (!key || !token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return null;
  try {
    const { e, x } = JSON.parse(Buffer.from(body, "base64url").toString());
    return typeof e === "string" && typeof x === "number" && x > Date.now()
      ? e
      : null;
  } catch {
    return null;
  }
}

export const hubLinkToken = (email: string) => sign(email, LINK_TTL_MS);
/** A sign-in link token that works until `until` (campaign emails). */
export const hubLinkTokenUntil = (email: string, until: Date) =>
  sign(email, Math.max(0, until.getTime() - Date.now()));
export const hubSessionToken = (email: string) =>
  sign(email, HUB_SESSION_TTL_MS);

// Every hub action checks who the coach is. Remember the answer for a few
// minutes so a star tap costs one Airtable call (the save), not two —
// Airtable allows 5 requests a second per base, shared with the whole site.
const coachCache = new Map<string, { at: number; coach: CoachRsvp }>();
const COACH_CACHE_MS = 5 * 60_000;

/** The signed-in college coach for this request, or null. */
export async function hubCoach(): Promise<CoachRsvp | null> {
  const email = verifyHubToken(cookies().get(HUB_COOKIE)?.value);
  if (!email) return null;
  const hit = coachCache.get(email);
  if (hit && Date.now() - hit.at < COACH_CACHE_MS) return hit.coach;
  const coach = await findCoachByEmail(email).catch(() => null);
  if (coach) coachCache.set(email, { at: Date.now(), coach });
  return coach;
}
