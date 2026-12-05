// Personal "Connect her profile" links for families (/connect/[token]).
// token = "<Event Athletes record id>.<Connect Token field>". The secret
// half lives on her row (random, set when links are issued), so a family
// can only ever change their own athlete's link, and clearing the field
// disables a link. No expiry: it keeps working after the event too.

import { timingSafeEqual } from "node:crypto";

export function parseConnectToken(token: string | undefined): { id: string; secret: string } | null {
  if (!token) return null;
  const [id, secret] = decodeURIComponent(token).split(".");
  if (!id || !secret || !/^rec[A-Za-z0-9]{14}$/.test(id) || !/^[A-Za-z0-9]{12,64}$/.test(secret)) return null;
  return { id, secret };
}

export function secretsMatch(given: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}
