// Shared types + validation for the athlete registration flow.
// Used by the client form (inline validation) and the API routes
// (authoritative re-validation) so the two can never drift.

import { WAIVER_VERSION } from "@/lib/waiver";
import { COUNTRY_CODE_SET, countryName, STATE_CODES, US } from "@/lib/states";

export const POSITIONS = [
  "QB",
  "WR",
  "RB",
  "Center",
  "DB",
  "Rusher",
  "Safety",
] as const;

export const JERSEY_SIZES = [
  "Youth S",
  "Youth M",
  "Youth L",
  "Youth XL",
  "Adult XS",
  "Adult S",
  "Adult M",
  "Adult L",
  "Adult XL",
  "Adult 2XL",
] as const;

/** Sizes that are out of stock: still listed in the dropdown (marked
 * "sold out" and disabled) so families can see the full run, but rejected
 * on submit. Remove a size from here when it's restocked. */
export const SOLD_OUT_SIZES: readonly string[] = ["Youth L", "Youth XL", "Adult XS", "Adult S", "Adult M"];

/** Shirts on hand for sizes that still have spares (Dallas, founder Dec 10
 * 2026: the full vendor order per size). A size sells out automatically
 * once paid registrations in it reach this number, so a new registration
 * never forces a resize. None of the resized athletes draw from these. */
export const SHIRT_STOCK: Readonly<Record<string, number>> = {
  "Youth S": 3,
  "Youth M": 6,
  "Adult L": 5,
  "Adult XL": 3,
  "Adult 2XL": 1,
};

/** Sold-out sizes given paid registration counts per size. */
export function soldOutSizes(counts: Record<string, number> | null): string[] {
  const out = new Set(SOLD_OUT_SIZES);
  if (counts)
    for (const [size, stock] of Object.entries(SHIRT_STOCK))
      if ((counts[size] ?? 0) >= stock) out.add(size);
  return Array.from(out);
}

export interface RegistrationData {
  athleteFirst: string;
  athleteLast: string;
  /** ISO date, e.g. "2011-04-02" */
  dob: string;
  gradYear: string;
  positions: string[];
  /** One of JERSEY_SIZES */
  jerseySize: string;
  /** Optional Flag Football Finder profile URL */
  fffUrl: string;
  /** Optional free-text allergies / medical notes */
  medical: string;
  /** ISO country code; "US" by default */
  country: string;
  /** Home city */
  city: string;
  /** U.S.: 2-letter state code. Elsewhere: free-text state/province */
  state: string;
  /** U.S.: 5-digit ZIP (required). Elsewhere: postal code (optional) */
  zip: string;
  /** Optional club / travel team (blank = none) */
  clubTeam: string;
  /** Optional athlete Instagram handle (any of @handle, handle, or a profile URL) */
  instagram: string;
  /** Guardian confirms girls 12U–18U eligibility */
  eligibilityConfirmed: boolean;
  /** Opt-in to the guest player pool */
  guestPool: boolean;
  guardianFirst: string;
  guardianLast: string;
  guardianEmail: string;
  guardianPhone: string;
  emergencyFirst: string;
  emergencyLast: string;
  emergencyPhone: string;
  waiverAgreed: boolean;
  /** Guardian's typed full legal name, acting as signature */
  waiverSignature: string;
  /** Optional tournament-team discount code, validated server-side */
  discountCode: string;
}

export const EMPTY_REGISTRATION: RegistrationData = {
  athleteFirst: "",
  athleteLast: "",
  dob: "",
  gradYear: "",
  positions: [],
  jerseySize: "",
  fffUrl: "",
  medical: "",
  country: "US",
  city: "",
  state: "",
  zip: "",
  clubTeam: "",
  instagram: "",
  eligibilityConfirmed: false,
  guestPool: false,
  guardianFirst: "",
  guardianLast: "",
  guardianEmail: "",
  guardianPhone: "",
  emergencyFirst: "",
  emergencyLast: "",
  emergencyPhone: "",
  waiverAgreed: false,
  waiverSignature: "",
  discountCode: "",
};

// Current classes only — the class of 2026 has graduated.
export const GRAD_YEARS = Array.from({ length: 10 }, (_, i) => 2027 + i);

/** Showcase age groups run on age as of Aug 1 (iFlag / Zorts); the combine
 * is 12U–18U, so an athlete must be 18 or younger on this date. */
export const AGE_CUTOFF = "2026-08-01";
export const MAX_AGE = 18;
/** Plausibility floor only — 12U includes younger athletes. */
export const MIN_AGE = 7;

/** Age in whole years on the cutoff date. */
export function ageOnCutoff(dob: string, cutoff = AGE_CUTOFF): number {
  const b = new Date(`${dob}T00:00:00Z`);
  const c = new Date(`${cutoff}T00:00:00Z`);
  let age = c.getUTCFullYear() - b.getUTCFullYear();
  if (
    c.getUTCMonth() < b.getUTCMonth() ||
    (c.getUTCMonth() === b.getUTCMonth() && c.getUTCDate() < b.getUTCDate())
  )
    age -= 1;
  return age;
}

export type FieldErrors = Partial<Record<keyof RegistrationData, string>>;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INSTAGRAM_RE = /^[A-Za-z0-9._]{1,30}$/;

/** "@Jane.Doe", "jane.doe", or "instagram.com/jane.doe/" → "jane.doe".
 * Returns "" for blank input. */
export function normalizeInstagram(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "")
    .toLowerCase();
}

export function requiredName(value: string): string | undefined {
  if (!value.trim()) return "Required";
  if (value.trim().length > 80) return "Too long";
  return undefined;
}

export function requiredPhone(value: string): string | undefined {
  if (!value.trim()) return "Required";
  if (value.replace(/\D/g, "").length < 7) return "Enter a valid phone number";
  return undefined;
}

/** Validate a single step (1 = athlete, 2 = guardian + waiver) or, with no
 * step given, the whole form. */
export function validateRegistration(
  data: RegistrationData,
  step?: 1 | 2,
): FieldErrors {
  const errors: FieldErrors = {};

  if (step === undefined || step === 1) {
    errors.athleteFirst = requiredName(data.athleteFirst);
    errors.athleteLast = requiredName(data.athleteLast);
    if (!data.dob) {
      errors.dob = "Required";
    } else {
      const d = new Date(`${data.dob}T00:00:00Z`);
      if (Number.isNaN(d.getTime()) || d >= new Date())
        errors.dob = "Enter a valid date";
      else if (ageOnCutoff(data.dob) > MAX_AGE)
        errors.dob = "The combine is 12U–18U (age as of Aug 1, 2026)";
      else if (ageOnCutoff(data.dob) < MIN_AGE)
        errors.dob = "Check the date of birth";
    }
    const year = Number(data.gradYear);
    if (!data.gradYear) errors.gradYear = "Required";
    else if (!GRAD_YEARS.includes(year)) errors.gradYear = "Select a year";
    if (data.positions.length === 0)
      errors.positions = "Pick at least one position";
    if (!data.jerseySize) errors.jerseySize = "Required";
    else if (!(JERSEY_SIZES as readonly string[]).includes(data.jerseySize))
      errors.jerseySize = "Select a size";
    else if (SOLD_OUT_SIZES.includes(data.jerseySize))
      errors.jerseySize = `${data.jerseySize} is sold out. Pick another size`;
    if (data.fffUrl.trim() && !/^https?:\/\/\S+$/.test(data.fffUrl.trim()))
      errors.fffUrl = "Enter a full link (starting with http)";
    if (data.medical.length > 1000) errors.medical = "Too long";
    const inUS = data.country === US;
    if (!COUNTRY_CODE_SET.has(data.country)) errors.country = "Select a country";
    errors.city = requiredName(data.city);
    if (inUS) {
      if (!STATE_CODES.has(data.state)) errors.state = "Select a state";
      if (!/^\d{5}(-\d{4})?$/.test(data.zip.trim()))
        errors.zip = "Enter a 5-digit ZIP";
    } else {
      if (data.state.trim().length > 80) errors.state = "Too long";
      if (data.zip.trim().length > 12) errors.zip = "Too long";
    }
    if (data.clubTeam.trim().length > 80) errors.clubTeam = "Too long";
    const ig = normalizeInstagram(data.instagram ?? "");
    if ((data.instagram ?? "").trim() && !INSTAGRAM_RE.test(ig))
      errors.instagram = "Enter a valid Instagram handle";
    if (!data.eligibilityConfirmed)
      errors.eligibilityConfirmed = "Required to register";
  }

  if (step === undefined || step === 2) {
    errors.guardianFirst = requiredName(data.guardianFirst);
    errors.guardianLast = requiredName(data.guardianLast);
    if (!data.guardianEmail.trim()) errors.guardianEmail = "Required";
    else if (!EMAIL_RE.test(data.guardianEmail.trim()))
      errors.guardianEmail = "Enter a valid email";
    errors.guardianPhone = requiredPhone(data.guardianPhone);
    errors.emergencyFirst = requiredName(data.emergencyFirst);
    errors.emergencyLast = requiredName(data.emergencyLast);
    errors.emergencyPhone = requiredPhone(data.emergencyPhone);
    if (!data.waiverAgreed) errors.waiverAgreed = "Required to participate";
    errors.waiverSignature = requiredName(data.waiverSignature);
  }

  for (const key of Object.keys(errors) as (keyof RegistrationData)[]) {
    if (errors[key] === undefined) delete errors[key];
  }
  return errors;
}

/** Flatten form data into Stripe Checkout metadata (string values, <=500
 * chars each). The webhook rebuilds the Airtable record from this. */
export function toStripeMetadata(
  data: RegistrationData,
  eventSlug: string,
): Record<string, string> {
  const clip = (s: string) => s.trim().slice(0, 500);
  return {
    eventSlug,
    athleteFirst: clip(data.athleteFirst),
    athleteLast: clip(data.athleteLast),
    dob: clip(data.dob),
    gradYear: clip(data.gradYear),
    positions: clip(data.positions.join(", ")),
    jerseySize: clip(data.jerseySize ?? ""),
    fffUrl: clip(data.fffUrl),
    medical: clip(data.medical),
    country: clip(countryName(data.country || US)),
    city: clip(data.city ?? ""),
    state: clip(data.state ?? ""),
    zip: clip(data.zip ?? ""),
    // "Frisco, TX" in the U.S.; "Monterrey, Nuevo León, Mexico" elsewhere
    hometown: clip(
      (data.country === US
        ? [data.city, data.state]
        : [data.city, data.state, countryName(data.country)]
      )
        .map((x) => x?.trim())
        .filter(Boolean)
        .join(", "),
    ),
    clubTeam: clip(data.clubTeam ?? ""),
    instagram: clip(normalizeInstagram(data.instagram ?? "")),
    guestPool: data.guestPool ? "yes" : "no",
    guardianFirst: clip(data.guardianFirst),
    guardianLast: clip(data.guardianLast),
    guardianEmail: clip(data.guardianEmail),
    guardianPhone: clip(data.guardianPhone),
    emergencyFirst: clip(data.emergencyFirst),
    emergencyLast: clip(data.emergencyLast),
    emergencyPhone: clip(data.emergencyPhone),
    waiverSignature: clip(data.waiverSignature),
    waiverVersion: WAIVER_VERSION,
    discountCode: clip(data.discountCode ?? ""),
    waiverSignedAt: new Date().toISOString(),
  };
}
