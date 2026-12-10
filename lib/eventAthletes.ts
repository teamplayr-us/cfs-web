// Athlete directory for the college coach hub (/coaches).
// Airtable "Event Athletes" table: one row per athlete at an event, built by
// merging the Zorts Showcase-division rosters with Combine & Camp
// registrations. Coaches only ever receive PublicAthlete fields; guardian
// details stay server-side and are used solely for Request Contact notices.
// "Coach Saves" holds each coach's stars, notes and contact requests.
import { secretsMatch } from "@/lib/connectToken";
import { parsePositions, positionLabel, type PositionCode } from "@/lib/positions";

const API = "https://api.airtable.com/v0";
const ATHLETES_TABLE = "tblPrD8mP1KrSCYDC";
const SAVES_TABLE = "tbl8BooUTkZGJctn1";

const A = {
  name: "fldugKEvRrh9cpdhu",
  first: "fldGBbkHXljsLvLLa",
  last: "fldFJJH6yUlpuGrI2",
  team: "fldAeOyC5yJRWFciz",
  division: "fldjWbgRGlttIbPoD",
  jersey: "fldzpthWZ9Usl1IRj", // "Tournament #"
  campNumber: "fld6SovlWMtffShOq", // rollup of Athlete Registrations "Camp #"
  gradYear: "fldd0mDZeTSugVrQP",
  positions: "fld6HB4oNWWL5qipE",
  club: "fldpuLtdYOsrLLeW3",
  hometown: "fld7nfsiCILLNrmxO",
  fff: "flddYxPntQ3hTIuz8",
  instagram: "fldDrvkbOx3rT2XFY",
  camp: "fldKqy92A1FlP0MGv",
  guardianName: "fldkJXbyum5vqe4p3",
  guardianEmail: "fldIDb3MSNb0eqqvj",
  // Flag Football Finder link (see lib/fff.ts and /connect/[token])
  fffId: "fldWUwawJKqV82BDD",
  fffMatch: "fldTVpmCxjCR0Els7",
  fffFilm: "fldaDeJz5BmgW6GWg",
  fffAt: "fld8QsTBQyfhBvF9v",
  connectToken: "fldRuw1EfdU0hAY76", // secret half of her family's Connect link
  // Entered by her club coach on the team link (lib/teamLinks.ts)
  school: "fld5rgK4Xbes2y3eK",
  height: "fldJX9wnIt8UaaAGK",
  gpa: "fld3mqnHZas6MpDhF",
  infoSource: "fldN3L9zd7hlKjvNA",
} as const;

/** "Needs review" links are kept for staff but never shown to coaches. */
const FFF_REVIEW = "Needs review";
const PUBLIC_FIELDS = [
  A.name, A.team, A.division, A.jersey, A.campNumber, A.gradYear, A.positions,
  A.club, A.hometown, A.fff, A.instagram, A.camp, A.fffMatch, A.fffFilm,
  A.school, A.height, A.gpa,
];

const S = {
  key: "fldKSYGKOBOh3pyUo",
  coachEmail: "fldKtTghrZrKtSasr",
  coach: "fldjTmVe7cVh8wDhm",
  athlete: "fldP5pDc5G696tR9U",
  saved: "fldPHASYWgVmvDX4a",
  note: "fldunE1cm4mJkpOpf",
  contactAt: "fldWCcRHAN61kIGLg",
  updatedAt: "fld7nyPi1mAmTw7zP",
} as const;

export interface PublicAthlete {
  id: string;
  name: string;
  team?: string;
  division?: string;
  /** Tournament jersey number */
  jersey?: string;
  /** Showcase Combine & Camp number */
  campNumber?: number;
  gradYear?: number;
  /** Display string, standardized ("QB, Center, Rusher") */
  positions?: string;
  /** Standardized position codes for filtering */
  positionCodes: PositionCode[];
  club?: string;
  hometown?: string;
  /** Flag Football Finder profile URL (confirmed links only) */
  fff?: string;
  /** Her FFF profile has film */
  film: boolean;
  instagram?: string;
  camp: boolean;
  school?: string;
  /** Feet and inches, e.g. 5'6" */
  height?: string;
  gpa?: number;
}

export interface CoachSave {
  athleteId: string;
  saved: boolean;
  note: string;
  contactRequestedAt: string | null;
}

function cfg() {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!key || !baseId) throw new Error("Airtable is not configured");
  return { key, baseId };
}

type Rec = { id: string; fields: Record<string, unknown> };

async function listAll(
  table: string,
  params: URLSearchParams,
  revalidate?: number,
): Promise<Rec[]> {
  const { key, baseId } = cfg();
  // Airtable answers 422 when a page's offset has gone stale: records were
  // edited mid-listing, or page 1 came from Next's data cache with an old
  // offset. Start the whole listing over, uncached, once.
  for (let attempt = 0; ; attempt++) {
    const cached = attempt === 0 && revalidate;
    const out: Rec[] = [];
    let offset: string | undefined;
    let stale = false;
    do {
      const p = new URLSearchParams(params);
      p.set("returnFieldsByFieldId", "true");
      p.set("pageSize", "100");
      if (offset) p.set("offset", offset);
      const res = await fetch(`${API}/${baseId}/${table}?${p}`, {
        headers: { Authorization: `Bearer ${key}` },
        ...(cached ? { next: { revalidate } } : { cache: "no-store" as const }),
      });
      if (res.status === 422 && offset && attempt === 0) {
        stale = true;
        break;
      }
      if (!res.ok) throw new Error(`Airtable ${table}: ${res.status}`);
      const page = (await res.json()) as { records: Rec[]; offset?: string };
      out.push(...page.records);
      offset = page.offset;
    } while (offset);
    if (!stale) return out;
  }
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const sel = (v: unknown) =>
  typeof v === "string" ? v : v && typeof v === "object" && "name" in v ? String((v as { name: unknown }).name) : undefined;
const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

// The directory changes only when we re-import or add camp numbers, so it is
// cached for a minute: in Next's shared data cache (one Airtable read a minute
// for every coach, whichever server answers) and in memory on each server.
let cache: { at: number; slug: string; athletes: PublicAthlete[] } | null = null;
const CACHE_MS = 60_000;

/** Every visible athlete at an event, public fields only, sorted by name. */
export async function listEventAthletes(slug: string): Promise<PublicAthlete[]> {
  if (cache && cache.slug === slug && Date.now() - cache.at < CACHE_MS)
    return cache.athletes;
  const params = new URLSearchParams({
    filterByFormula: `AND({Event Slug} = '${q(slug)}', NOT({Hidden}))`,
  });
  for (const f of PUBLIC_FIELDS) params.append("fields[]", f);
  const recs = await listAll(ATHLETES_TABLE, params, 60);
  const athletes = recs
    .map(({ id, fields: f }): PublicAthlete => ({
      id,
      name: str(f[A.name]) ?? "",
      team: str(f[A.team]),
      division: sel(f[A.division]),
      jersey: str(f[A.jersey]),
      // The rollup reads 0 until a number is entered; camp numbers start at 1.
      campNumber: typeof f[A.campNumber] === "number" && (f[A.campNumber] as number) > 0 ? (f[A.campNumber] as number) : undefined,
      gradYear: typeof f[A.gradYear] === "number" ? (f[A.gradYear] as number) : undefined,
      ...(() => {
        const raw = str(f[A.positions]);
        const codes = parsePositions(raw);
        // Keep the original text if nothing in it was recognized.
        return { positionCodes: codes, positions: codes.length ? codes.map(positionLabel).join(", ") : raw };
      })(),
      club: str(f[A.club]),
      hometown: str(f[A.hometown]),
      ...(sel(f[A.fffMatch]) === FFF_REVIEW
        ? { fff: undefined, film: false }
        : { fff: str(f[A.fff]), film: Boolean(str(f[A.fff])) && f[A.fffFilm] === true }),
      instagram: str(f[A.instagram])?.replace(/^@/, ""),
      camp: f[A.camp] === true,
      school: str(f[A.school]),
      height: str(f[A.height]),
      gpa: typeof f[A.gpa] === "number" && (f[A.gpa] as number) > 0 ? (f[A.gpa] as number) : undefined,
    }))
    .filter((a) => a.name)
    .sort((a, b) => a.name.localeCompare(b.name));
  cache = { at: Date.now(), slug, athletes };
  return athletes;
}

/** Server-only: the details needed to notify an athlete's family. */
export async function athleteContact(id: string): Promise<{
  name: string;
  first: string;
  team?: string;
  guardianName?: string;
  guardianEmail?: string;
} | null> {
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) return null;
  const { key, baseId } = cfg();
  const p = new URLSearchParams({ returnFieldsByFieldId: "true" });
  const res = await fetch(`${API}/${baseId}/${ATHLETES_TABLE}/${id}?${p}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const f = ((await res.json()) as Rec).fields ?? {};
  if (f["fldgFaMgXq1L1PNI7"] === true) return null; // Hidden
  const name = str(f[A.name]) ?? "";
  return {
    name,
    first: str(f[A.first]) ?? name.split(" ")[0],
    team: str(f[A.team]) ?? str(f[A.club]),
    guardianName: str(f[A.guardianName]),
    guardianEmail: str(f[A.guardianEmail]),
  };
}

/** A coach's stars, notes and contact requests, keyed by athlete id. */
export async function listCoachSaves(coachEmail: string): Promise<CoachSave[]> {
  const params = new URLSearchParams({
    filterByFormula: `LOWER({Coach Email}) = '${q(coachEmail.toLowerCase())}'`,
  });
  for (const f of [S.athlete, S.saved, S.note, S.contactAt]) params.append("fields[]", f);
  const recs = await listAll(SAVES_TABLE, params);
  return recs
    .map(({ fields: f }) => ({
      athleteId: ((f[S.athlete] as string[] | undefined) ?? [])[0] ?? "",
      saved: f[S.saved] === true,
      note: str(f[S.note]) ?? "",
      contactRequestedAt: str(f[S.contactAt]) ?? null,
    }))
    .filter((s) => s.athleteId);
}

/** Create or update this coach's row for one athlete (matched on Key). */
export async function upsertCoachSave(
  coach: { email: string; id: string },
  athleteId: string,
  patch: { saved?: boolean; note?: string; contactRequestedAt?: string },
): Promise<void> {
  const { key, baseId } = cfg();
  const fields: Record<string, unknown> = {
    [S.key]: `${coach.email.toLowerCase()}|${athleteId}`,
    [S.coachEmail]: coach.email.toLowerCase(),
    [S.coach]: [coach.id],
    [S.athlete]: [athleteId],
    [S.updatedAt]: new Date().toISOString(),
  };
  if (patch.saved !== undefined) fields[S.saved] = patch.saved;
  if (patch.note !== undefined) fields[S.note] = patch.note;
  if (patch.contactRequestedAt) fields[S.contactAt] = patch.contactRequestedAt;
  const res = await fetch(`${API}/${baseId}/${SAVES_TABLE}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      performUpsert: { fieldsToMergeOn: [S.key] },
      records: [{ fields }],
    }),
  });
  if (!res.ok) throw new Error(`Airtable save: ${res.status} ${await res.text()}`);
}


/** For the family Connect page: who she is and what is linked now.
 * Null unless `secret` matches her Connect Token. */
export async function athleteForConnect(id: string, secret: string): Promise<{
  id: string;
  first: string;
  last: string;
  name: string;
  gradYear?: number;
  team?: string;
  fff?: string;
  fffId?: string;
  fffMatch?: string;
} | null> {
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) return null;
  const { key, baseId } = cfg();
  const p = new URLSearchParams({ returnFieldsByFieldId: "true" });
  const res = await fetch(`${API}/${baseId}/${ATHLETES_TABLE}/${id}?${p}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const f = ((await res.json()) as Rec).fields ?? {};
  if (f["fldgFaMgXq1L1PNI7"] === true) return null; // Hidden
  if (!secretsMatch(secret, str(f[A.connectToken]))) return null;
  const name = str(f[A.name]) ?? "";
  return {
    id,
    name,
    first: str(f[A.first]) ?? name.split(" ")[0],
    last: str(f[A.last]) ?? name.split(" ").slice(1).join(" "),
    gradYear: typeof f[A.gradYear] === "number" ? (f[A.gradYear] as number) : undefined,
    team: str(f[A.team]) ?? str(f[A.club]),
    fff: str(f[A.fff]),
    fffId: str(f[A.fffId]),
    fffMatch: sel(f[A.fffMatch]),
  };
}

/** Link (or relink) her Flag Football Finder profile. */
export async function setFffLink(
  athleteId: string,
  link: { fffId: string; url: string; film: boolean; match: string },
): Promise<void> {
  const { key, baseId } = cfg();
  const res = await fetch(`${API}/${baseId}/${ATHLETES_TABLE}/${athleteId}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      typecast: true,
      fields: {
        [A.fffId]: link.fffId,
        [A.fff]: link.url,
        [A.fffFilm]: link.film,
        [A.fffMatch]: link.match,
        [A.fffAt]: new Date().toISOString(),
      },
    }),
  });
  if (!res.ok) throw new Error(`Airtable FFF link: ${res.status} ${await res.text()}`);
  cache = null; // show it in the hub right away (this server)
}
