// Minimal Airtable REST helpers for the registration webhook.
// Configured via env vars (see .env.example); every function degrades
// gracefully when Airtable isn't configured yet.

const API = "https://api.airtable.com/v0";

// Field IDs for the Athlete Registrations table (base app0mk0cTZLDeVahe,
// table tblmp5EHSrHHaxjpD). Records are written by field ID so renaming
// fields in the Airtable UI can't break the webhook. Exception: the
// filterByFormula queries below must reference {Stripe Session} and
// {Event Slug} by NAME (Airtable formulas can't use IDs) — those two field
// names are marked "do not rename" in their Airtable descriptions.
export const REG_FIELD = {
  athlete: "fldBLv82pfsp2b4Jc",
  athleteFirst: "fld0lmFkhOuTuAbs1",
  athleteLast: "fldwCkY7m4O4jykKE",
  dob: "flduSMZdKcmemyMwl",
  gradYear: "fldBq3ZWLas5mLCpb",
  positions: "fldzshsnjy0TZiTic",
  fffProfile: "fldPEZHF9FtfdQUVb",
  medicalNotes: "fldlrQNWFtQdIM0EW",
  guardianFirst: "fldqThLrWw0hTvGgs",
  guardianLast: "fldkmtahzTHX11BD5",
  guardianEmail: "fldaK7Wc9ZTMpwPul",
  guardianPhone: "fldqp481xrlBiHML2",
  emergencyFirst: "fld10xpV6E9UomgqD",
  emergencyLast: "fldMu0pyGwG818Cb5",
  emergencyPhone: "fldDqS009VxlikFj4",
  waiverSignature: "fldzlvABW62rFvM7Y",
  waiverSignedAt: "flda84f0IhxbHQ1H7",
  eventSlug: "fld4IJ9L69PeyW12o",
  eventLabel: "fldDg7u5E7Q5Ce7HI",
  amountPaid: "fldoNmg8VveKzklOa",
  stripeSession: "fld53TALilRE89tuM",
  status: "fld8yD9hKqpillzM3",
  clubTeam: "fldWXr4Hurkyyf6Ie",
  instagram: "fld9Cv8LfG4ED76Wo",
  hometown: "fld26HihlnwAFJbK9",
  guestPool: "fldzazO74xKG7kOLA",
  discountCode: "fldmXg1NAoksg8rWG",
  waiverVersion: "fld13uKFBAADHnr9Q",
  jerseySize: "fldXumKxBiWOsg33j",
  discountCodeLink: "fldvNxXTTTdQ9FPNH",
  city: "fldnMP6Vf7XMLE7uM",
  state: "fldclOeeV7GOzIWvb",
  zip: "fldnSzR1Jy1nNu1Zp",
  country: "fldODJu0vBOSDHSxr",
} as const;

/** Build the Airtable record for a paid registration from Stripe Checkout
 * metadata. Keys are field IDs (rename-proof). Shared by the webhook and
 * the /api/health write probe so the two can't drift. */
export function buildRegistrationFields(
  m: Record<string, string | undefined>,
  amountPaid: number,
  sessionId: string,
  eventLabel: string,
): Record<string, unknown> {
  return {
    [REG_FIELD.athlete]: `${m.athleteFirst ?? ""} ${m.athleteLast ?? ""}`.trim(),
    [REG_FIELD.athleteFirst]: m.athleteFirst,
    [REG_FIELD.athleteLast]: m.athleteLast,
    [REG_FIELD.dob]: m.dob,
    [REG_FIELD.gradYear]: m.gradYear ? Number(m.gradYear) : undefined,
    [REG_FIELD.positions]: m.positions,
    [REG_FIELD.fffProfile]: m.fffUrl || undefined,
    [REG_FIELD.medicalNotes]: m.medical || undefined,
    [REG_FIELD.guardianFirst]: m.guardianFirst,
    [REG_FIELD.guardianLast]: m.guardianLast,
    [REG_FIELD.guardianEmail]: m.guardianEmail,
    [REG_FIELD.guardianPhone]: m.guardianPhone,
    [REG_FIELD.emergencyFirst]: m.emergencyFirst,
    [REG_FIELD.emergencyLast]: m.emergencyLast,
    [REG_FIELD.emergencyPhone]: m.emergencyPhone,
    [REG_FIELD.waiverSignature]: m.waiverSignature,
    [REG_FIELD.waiverSignedAt]: m.waiverSignedAt,
    [REG_FIELD.eventSlug]: m.eventSlug,
    [REG_FIELD.eventLabel]: eventLabel,
    [REG_FIELD.amountPaid]: amountPaid,
    [REG_FIELD.stripeSession]: sessionId,
    [REG_FIELD.status]: "Paid",
    [REG_FIELD.clubTeam]: m.clubTeam || undefined,
    [REG_FIELD.instagram]: m.instagram || undefined,
    [REG_FIELD.hometown]: m.hometown || undefined,
    [REG_FIELD.guestPool]: m.guestPool === "yes",
    [REG_FIELD.discountCode]: m.discountCode || undefined,
    [REG_FIELD.discountCodeLink]: m.discountCodeId
      ? [m.discountCodeId]
      : undefined,
    [REG_FIELD.waiverVersion]: m.waiverVersion || undefined,
    [REG_FIELD.jerseySize]: m.jerseySize || undefined,
    [REG_FIELD.city]: m.city || undefined,
    [REG_FIELD.state]: m.state || undefined,
    [REG_FIELD.zip]: m.zip || undefined,
    [REG_FIELD.country]: m.country || undefined,
  };
}

function config() {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const table = process.env.AIRTABLE_TABLE ?? "Registrations";
  if (!key || !baseId) return null;
  return { key, baseId, table };
}

async function listRecords(
  params: URLSearchParams,
): Promise<{ records: { id: string }[]; offset?: string } | null> {
  const cfg = config();
  if (!cfg) return null;
  const res = await fetch(
    `${API}/${cfg.baseId}/${encodeURIComponent(cfg.table)}?${params}`,
    { headers: { Authorization: `Bearer ${cfg.key}` }, cache: "no-store" },
  );
  if (!res.ok) throw new Error(`Airtable list failed: ${res.status}`);
  return res.json();
}

/** Count active registrations for an event (refunded/canceled rows don't
 * hold a spot). Returns null when Airtable isn't configured (callers treat
 * that as "can't check, don't block"). {Status} is referenced by NAME here. */
export async function countRegistrations(
  eventSlug: string,
): Promise<number | null> {
  if (!config()) return null;
  let count = 0;
  let offset: string | undefined;
  do {
    const params = new URLSearchParams({
      filterByFormula: `AND({Event Slug} = '${eventSlug.replace(/'/g, "\\'")}', NOT(OR({Status} = 'Refunded', {Status} = 'Canceled')))`,
      pageSize: "100",
      "fields[]": REG_FIELD.eventSlug,
    });
    if (offset) params.set("offset", offset);
    const page = await listRecords(params);
    if (!page) return null;
    count += page.records.length;
    offset = page.offset;
  } while (offset);
  return count;
}

/** Active (not refunded/canceled) registrations per jersey size for an
 * event, or null when Airtable isn't configured. */
export async function countRegistrationsBySize(
  eventSlug: string,
): Promise<Record<string, number> | null> {
  if (!config()) return null;
  const counts: Record<string, number> = {};
  let offset: string | undefined;
  do {
    const params = new URLSearchParams({
      filterByFormula: `AND({Event Slug} = '${eventSlug.replace(/'/g, "\\'")}', NOT(OR({Status} = 'Refunded', {Status} = 'Canceled')))`,
      pageSize: "100",
      returnFieldsByFieldId: "true",
      "fields[]": REG_FIELD.jerseySize,
    });
    if (offset) params.set("offset", offset);
    const page = await listRecords(params);
    if (!page) return null;
    for (const r of page.records as unknown as { fields: Record<string, unknown> }[]) {
      const size = r.fields[REG_FIELD.jerseySize];
      const name = typeof size === "string" ? size : (size as { name?: string } | undefined)?.name;
      if (name) counts[name] = (counts[name] ?? 0) + 1;
    }
    offset = page.offset;
  } while (offset);
  return counts;
}

/** True if a registration for this Stripe session already exists (webhook
 * retries must not create duplicates). */
export async function registrationExists(sessionId: string): Promise<boolean> {
  const params = new URLSearchParams({
    filterByFormula: `{Stripe Session} = '${sessionId.replace(/'/g, "\\'")}'`,
    maxRecords: "1",
    "fields[]": REG_FIELD.stripeSession,
  });
  const page = await listRecords(params);
  return page !== null && page.records.length > 0;
}

async function createRecord(
  table: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const cfg = config();
  if (!cfg) throw new Error("Airtable is not configured");
  const res = await fetch(`${API}/${cfg.baseId}/${encodeURIComponent(table)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ records: [{ fields }], typecast: true }),
  });
  if (!res.ok) {
    throw new Error(`Airtable create failed: ${res.status} ${await res.text()}`);
  }
}

export async function createRegistration(
  fields: Record<string, unknown>,
): Promise<void> {
  const cfg = config();
  if (!cfg) throw new Error("Airtable is not configured");
  await createRecord(cfg.table, fields);
}

// "Team Invite Requests" table (same base). Field IDs so Airtable UI renames
// can't break the write.
const TEAM_TABLE = process.env.AIRTABLE_TEAM_TABLE ?? "tblqtHoZgqgkNTgle";

export const TEAM_FIELD = {
  team: "fldkc8soCTt9yvlJ1",
  coachFirst: "fldisZpLGuhz3aOW8",
  coachLast: "fldYf1h7UxsZE8GjK",
  email: "fldq8dm7oYah3x1H3",
  phone: "flduHKXhxTYJ3UMce",
  location: "flda6WOEaSX5roC83",
  ageGroups: "fldXBI0MCZ58ziqQ4",
  about: "fldCvythSLp4w8bo6",
  link: "fldXywG8M4mlQdsl7",
  events: "fldyZEXwiExXWMCrM",
  status: "fldgc3YtsQgwt8Pc3",
  submittedAt: "fldKtW5o0BNkvgCku",
} as const;

export async function createTeamInvite(
  fields: Record<string, unknown>,
): Promise<void> {
  await createRecord(TEAM_TABLE, fields);
}

// "Sponsor Interest" table (same base). Field IDs so Airtable UI renames
// can't break the write.
const SPONSOR_TABLE = process.env.AIRTABLE_SPONSOR_TABLE ?? "tblW8wpENPt3yQDB0";

export const SPONSOR_FIELD = {
  company: "fld9GvaUIXTkHw1dJ",
  contactFirst: "fldMMy0XPZFNXEvCm",
  contactLast: "fldesxdVNpnLOhZVq",
  email: "fldGaSIvvLqG8sIIJ",
  phone: "fldBBPfQFkPH1y9Ad",
  website: "fld8aOTiHWAy6yZ5P",
  pkg: "fldGSnIN5KBpE9SFw",
  markets: "fld60JA9UT1XmWOvq",
  message: "fldSG7Am8NVwcKpUL",
  status: "fldpsLr5lrB9IF8wH",
  submittedAt: "fldelEOO1iDtVVQZH",
} as const;

export async function createSponsorInterest(
  fields: Record<string, unknown>,
): Promise<void> {
  await createRecord(SPONSOR_TABLE, fields);
}

// "Athlete Interest" table (same base) — the /interest "Get on the List"
// form. Field IDs so Airtable UI renames can't break the write.
const ATHLETE_INTEREST_TABLE =
  process.env.AIRTABLE_ATHLETE_INTEREST_TABLE ?? "tblryGWWha3ri0Bsw";

export const ATHLETE_INTEREST_FIELD = {
  athlete: "fldHkLN0Tl5byzuxa",
  athleteFirst: "fldE3Rvd1djoH97Ew",
  athleteLast: "fldsbzh3uhECuHiC4",
  gradYear: "fldY8gGnXrEMkP4no",
  positions: "fldDM0bHaXHfBSdwT",
  club: "fld2LYj6Cmb93bt05",
  hometown: "fldQvPDAeYnpxI5iB",
  contactName: "fldZ5hld2ofYcZukp",
  contactRole: "fldZrr3lSYTmGU2Qw",
  email: "fldfwiLRKGYJbNWZZ",
  phone: "fldcHobGFLtzYcj5m",
  events: "fldzFgFlBnf26bg7L",
  message: "fldyNy99lHwUNcM5r",
  status: "fldZSDPRNIn3tlcjz",
  submittedAt: "fldpMeUxPVZikl40j",
} as const;

export async function createAthleteInterest(
  fields: Record<string, unknown>,
): Promise<void> {
  await createRecord(ATHLETE_INTEREST_TABLE, fields);
}

// "Coach Registrations" table (same base). Field IDs so Airtable UI renames
// can't break the write.
const COACH_TABLE = process.env.AIRTABLE_COACH_TABLE ?? "tblCZuBfVMjkEo5c5";

export const COACH_FIELD = {
  program: "fld6cOxBJa4pxIYwt",
  coachFirst: "fldNjZFox9FVxi5cZ",
  coachLast: "fldoe7n1csAhlHNo6",
  role: "fldQZh36x6uGV7mle",
  email: "fld4L5p35saiU7wPw",
  phone: "fldGOlggqIr2gl4kH",
  level: "fldXCkBRKRimSP4ai",
  events: "fldsQJxM4a1XoPhTE",
  collegeRowTent: "fldiWWTASldaYWD5w",
  notes: "fldxwfgJHVwZ9lZMw",
  status: "fldEKThYRZujXW7Ow",
  submittedAt: "fldV38CVATieckdgn",
} as const;

export async function createCoachRegistration(
  fields: Record<string, unknown>,
): Promise<void> {
  await createRecord(COACH_TABLE, fields);
}

// "Dallas Athlete Survey" table — see lib/athleteSurvey.ts for field IDs.
export async function createSurveyResponse(
  table: string,
  fields: Record<string, unknown>,
): Promise<void> {
  await createRecord(table, fields);
}
