// Club coach team links (collegeflagshowcase.com/teams/<token>).
// Airtable "Team Links": one row per Showcase Tournament team with a secret
// token. The page lets that team's club coaches add High School, Height and
// GPA for their own athletes in "Event Athletes"; the values show on each
// athlete's card in the College Coach Hub (lib/eventAthletes.ts).

import { parsePositions, positionLabel, POSITIONS, type PositionCode } from "@/lib/positions";

const API = "https://api.airtable.com/v0";
const LINKS_TABLE = "tblVBxJDgn6pKxsnj";
const ATHLETES_TABLE = "tblPrD8mP1KrSCYDC";

const L = {
  team: "fldoFdBFexZ8TFfcZ",
  slug: "fldYO9AQC8UMzvtSE",
  token: "fldRpJ4qPqv7TQA04",
  lastEdit: "fldVLpK5SbFnN7k7Y",
} as const;

const A = {
  name: "fldugKEvRrh9cpdhu",
  team: "fldAeOyC5yJRWFciz",
  slug: "fldeSLLQTZRnSSdhU",
  division: "fldjWbgRGlttIbPoD",
  jersey: "fldzpthWZ9Usl1IRj",
  gradYear: "fldd0mDZeTSugVrQP",
  hidden: "fldgFaMgXq1L1PNI7",
  school: "fld5rgK4Xbes2y3eK",
  height: "fldJX9wnIt8UaaAGK",
  gpa: "fld3mqnHZas6MpDhF",
  infoSource: "fldN3L9zd7hlKjvNA",
  positions: "fld6HB4oNWWL5qipE",
  // Athletes on several teams list every team here (comma-separated)
  teamPages: "fldCEUQm18TJ9p5Zg",
} as const;

export interface TeamLink {
  id: string;
  team: string;
  slug: string;
}

export interface TeamAthlete {
  id: string;
  name: string;
  jersey?: string;
  gradYear?: number;
  school?: string;
  height?: string;
  gpa?: number;
  /** Standardized position codes (QB, WR, C, RB, R, DB, S) */
  positions: PositionCode[];
}

type Rec = { id: string; fields: Record<string, unknown> };

function cfg() {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!key || !baseId) throw new Error("Airtable is not configured");
  return { key, baseId };
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

async function get(path: string, params: URLSearchParams): Promise<{ records: Rec[]; offset?: string }> {
  const { key, baseId } = cfg();
  params.set("returnFieldsByFieldId", "true");
  const res = await fetch(`${API}/${baseId}/${path}?${params}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Airtable ${path}: ${res.status}`);
  return res.json();
}

/** The team a link token belongs to, or null. */
export async function findTeamLink(token: string | undefined): Promise<TeamLink | null> {
  if (!token || !/^[A-Za-z0-9_-]{12,64}$/.test(token)) return null;
  const p = new URLSearchParams({ filterByFormula: `{Token} = '${q(token)}'`, maxRecords: "1" });
  const rec = (await get(LINKS_TABLE, p)).records[0];
  const team = rec && str(rec.fields[L.team]);
  // Exact match only (the formula is case-insensitive on some setups).
  if (!rec || !team || rec.fields[L.token] !== token) return null;
  return { id: rec.id, team, slug: str(rec.fields[L.slug]) ?? "mckinney-tx" };
}

/** The team's athletes with their current info, sorted by name. */
export async function listTeamAthletes(link: TeamLink): Promise<TeamAthlete[]> {
  const p = new URLSearchParams({
    // Her own Team, or any team listed in Team Pages (multi-team athletes).
    filterByFormula: `AND(OR({Team} = '${q(link.team)}', FIND('|${q(link.team)}|', '|' & SUBSTITUTE(SUBSTITUTE({Team Pages}, ', ', '|'), ',', '|') & '|')), {Event Slug} = '${q(link.slug)}', NOT({Hidden}))`,
    pageSize: "100",
  });
  for (const f of [A.name, A.jersey, A.gradYear, A.school, A.height, A.gpa, A.positions]) p.append("fields[]", f);
  const out: Rec[] = [];
  let offset: string | undefined;
  do {
    if (offset) p.set("offset", offset);
    const page = await get(ATHLETES_TABLE, p);
    out.push(...page.records);
    offset = page.offset;
  } while (offset);
  return out
    .map(({ id, fields: f }) => ({
      id,
      name: str(f[A.name]) ?? "",
      jersey: str(f[A.jersey]),
      gradYear: typeof f[A.gradYear] === "number" ? (f[A.gradYear] as number) : undefined,
      school: str(f[A.school]),
      height: str(f[A.height]),
      gpa: typeof f[A.gpa] === "number" ? (f[A.gpa] as number) : undefined,
      positions: parsePositions(str(f[A.positions])),
    }))
    .filter((a) => a.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const HEIGHT_RE = /^[4-6]'(?:[0-9]|1[01])"$/;

/** Save one athlete's info. Only athletes on the link's team can be edited.
 * Each key present in `patch` is written; null clears it. */
export async function saveAthleteInfo(
  link: TeamLink,
  athleteId: string,
  patch: { school?: string | null; height?: string | null; gpa?: number | null; positions?: PositionCode[] },
): Promise<void> {
  if (!/^rec[A-Za-z0-9]{14}$/.test(athleteId)) throw new Error("bad athlete");
  const { key, baseId } = cfg();
  const res = await fetch(`${API}/${baseId}/${ATHLETES_TABLE}/${athleteId}?returnFieldsByFieldId=true`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("not found");
  const f = ((await res.json()) as Rec).fields ?? {};
  const pages = (str(f[A.teamPages]) ?? "").split(",").map((t) => t.trim());
  const onTeam = f[A.team] === link.team || pages.includes(link.team);
  if (!onTeam || f[A.slug] !== link.slug || f[A.hidden] === true) throw new Error("not on team");

  const fields: Record<string, unknown> = { [A.infoSource]: "Club coach (team link)" };
  if ("school" in patch) fields[A.school] = patch.school || null;
  if ("height" in patch) fields[A.height] = patch.height || null;
  if ("gpa" in patch) fields[A.gpa] = patch.gpa ?? null;
  if (patch.positions) {
    // Keep the standard order (QB, WR, Center, ...) and readable labels.
    const order = POSITIONS.map((p) => p.code).filter((c) => patch.positions!.includes(c));
    fields[A.positions] = order.length ? order.map(positionLabel).join(", ") : null;
  }
  const w = await fetch(`${API}/${baseId}/${ATHLETES_TABLE}/${athleteId}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!w.ok) throw new Error(`Airtable save: ${w.status} ${await w.text()}`);
  // Best effort: when this team last edited (for follow-up).
  await fetch(`${API}/${baseId}/${LINKS_TABLE}/${link.id}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { [L.lastEdit]: new Date().toISOString() } }),
  }).catch(() => undefined);
}
