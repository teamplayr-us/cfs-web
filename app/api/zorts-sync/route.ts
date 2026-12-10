// Zorts roster sync for the College Coach Hub (Dallas).
//
// scripts/zorts-roster-sync.cjs scrapes the Zorts tournament "Players" list
// (Playwright, organizer login) and POSTs the rows here with
// ?key=<INVITE_SEND_KEY>. This route keeps "Event Athletes" in step with the
// girls 12U–18U Showcase rosters:
//   - roster athletes not in the hub are added (Source "Roster");
//   - camp-only athletes who now appear on a roster get their team;
//   - jersey numbers are filled in or corrected from Zorts;
//   - roster-only athletes whose name was corrected in Zorts are renamed.
// It never hides or deletes anyone: athletes no longer on a Zorts roster are
// only reported. ?dry=1 reports without writing.

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const API = "https://api.airtable.com/v0";
const TABLE = "tblPrD8mP1KrSCYDC";
const SLUG = "mckinney-tx";
const A = {
  name: "fldugKEvRrh9cpdhu",
  first: "fldGBbkHXljsLvLLa",
  last: "fldFJJH6yUlpuGrI2",
  team: "fldAeOyC5yJRWFciz",
  division: "fldjWbgRGlttIbPoD",
  jersey: "fldzpthWZ9Usl1IRj",
  gradYear: "fldd0mDZeTSugVrQP",
  positions: "fld6HB4oNWWL5qipE",
  club: "fldpuLtdYOsrLLeW3",
  guardianName: "fldkJXbyum5vqe4p3",
  guardianEmail: "fldIDb3MSNb0eqqvj",
  source: "fld1jTZV6BJls8hP0",
  dob: "fldSlnvTgKGciZp2x",
  hidden: "fldgFaMgXq1L1PNI7",
  slug: "fldeSLLQTZRnSSdhU",
  teamPages: "fldCEUQm18TJ9p5Zg",
} as const;

/** One row from the Zorts Players table, as scraped. */
interface ZortsRow {
  name: string;
  team: string; // e.g. "KC Heat Red Girl's 16U 5v5"
  grade?: string;
  dob?: string; // M/D/YYYY
  jersey?: string;
  position?: string;
  guardianName?: string;
  guardianEmail?: string;
}

interface Player {
  name: string;
  first: string;
  last: string;
  team: string; // "KC Heat Red 16U"
  club: string;
  division: string;
  jersey: string;
  position: string;
  gradYear?: number;
  dob: string; // YYYY-MM-DD
  guardianName: string;
  guardianEmail: string;
}

interface Rec {
  id: string;
  f: Record<string, unknown>;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const sel = (v: unknown) => (v && typeof v === "object" && "name" in v ? str((v as { name: unknown }).name) : str(v));
const tokens = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
const overlap = (a: string, b: string) => {
  const t = new Set(tokens(a));
  return tokens(b).some((x) => t.has(x));
};
const sameName = (a: string, b: string) => tokens(a).join(" ") === tokens(b).join(" ");
/** Tidy ALL-CAPS words ("SEASTRUNK" → "Seastrunk"). */
const tidy = (s: string) =>
  s.split(/\s+/).map((w) => (w.length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w) ? w[0] + w.slice(1).toLowerCase() : w)).join(" ");

function isoDate(d = "") {
  const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : "";
}

/** Girls 12U–18U rows only (every such team is in the Showcase). */
function toPlayer(r: ZortsRow): Player | null {
  const m = str(r.team).match(/^(.*?) Girl's (12U|14U|16U|18U)\b/);
  const name = tidy(str(r.name));
  if (!m || !name) return null;
  const [first, ...rest] = name.split(/\s+/);
  const grade = parseInt(str(r.grade), 10);
  return {
    name,
    first,
    last: rest.join(" "),
    club: m[1].trim(),
    division: m[2],
    team: `${m[1].trim()} ${m[2]}`,
    jersey: str(r.jersey).replace(/^#/, ""),
    position: str(r.position),
    gradYear: grade >= 1 && grade <= 12 ? 2027 + 12 - grade : undefined,
    dob: isoDate(str(r.dob)),
    guardianName: str(r.guardianName),
    guardianEmail: str(r.guardianEmail).replace(/\*$/, ""),
  };
}

function authorized(req: Request): NextResponse | null {
  const key = process.env.INVITE_SEND_KEY;
  if (!key) return NextResponse.json({ error: "INVITE_SEND_KEY isn't set" }, { status: 500 });
  if (new URL(req.url).searchParams.get("key") !== key) return NextResponse.json({ error: "not authorized" }, { status: 403 });
  return null;
}

function cfg() {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!key || !baseId) throw new Error("Airtable isn't configured");
  return { key, baseId };
}

async function listAthletes(): Promise<Rec[]> {
  const { key, baseId } = cfg();
  for (let attempt = 0; attempt < 2; attempt++) {
    const out: Rec[] = [];
    let offset = "";
    let stale = false;
    do {
      const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: `{Event Slug} = '${SLUG}'` });
      Object.values(A).forEach((f) => p.append("fields[]", f));
      if (offset) p.set("offset", offset);
      const res = await fetch(`${API}/${baseId}/${TABLE}?${p}`, { headers: { Authorization: `Bearer ${key}` }, cache: "no-store" });
      if (res.status === 422 && offset) {
        stale = true;
        break;
      }
      if (!res.ok) throw new Error(`Airtable read failed: ${res.status}`);
      const j = (await res.json()) as { records: { id: string; fields: Record<string, unknown> }[]; offset?: string };
      out.push(...j.records.map((r) => ({ id: r.id, f: r.fields })));
      offset = j.offset ?? "";
    } while (offset);
    if (!stale) return out;
  }
  throw new Error("Airtable listing kept failing");
}

async function write(method: "POST" | "PATCH", records: { id?: string; fields: Record<string, unknown> }[]) {
  const { key, baseId } = cfg();
  for (let i = 0; i < records.length; i += 10) {
    const res = await fetch(`${API}/${baseId}/${TABLE}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ records: records.slice(i, i + 10), typecast: true }),
    });
    if (!res.ok) throw new Error(`Airtable ${method} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
}

export async function POST(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  try {
    const body = (await req.json()) as { rows?: ZortsRow[] };
    const players = (body.rows ?? []).map(toPlayer).filter((p): p is Player => !!p);
    const recs = (await listAthletes()).filter((r) => r.f[A.hidden] !== true);
    const onRoster = recs.filter((r) => str(r.f[A.team]));

    // A short or failed scrape must never look like everyone left.
    if (players.length < Math.max(50, onRoster.length * 0.8))
      return NextResponse.json({ error: `scrape looks incomplete: ${players.length} girls rows vs ${onRoster.length} roster athletes; nothing written` }, { status: 409 });

    const recName = (r: Rec) => str(r.f[A.name]);
    const twins = (p: Player) => players.filter((q) => q !== p && q.dob && q.dob === p.dob && overlap(q.last, p.last)).length > 0;

    const matchedIds = new Set<string>();
    const creates: { fields: Record<string, unknown> }[] = [];
    const updates = new Map<string, Record<string, unknown>>();
    const created: string[] = [];
    const changed: string[] = [];
    const queue = (r: Rec, fields: Record<string, unknown>, note: string) => {
      updates.set(r.id, { ...(updates.get(r.id) ?? {}), ...fields });
      changed.push(`${recName(r)}: ${note}`);
    };

    for (const p of players) {
      // 1) same team, same name  2) same birthday and a shared name
      // (first name too when the roster has same-birthday siblings).
      let r = recs.find((x) => str(x.f[A.team]) === p.team && sameName(recName(x), p.name));
      let byDob = false;
      if (!r && p.dob) {
        r = recs.find(
          (x) =>
            str(x.f[A.dob]) === p.dob &&
            (twins(p) ? overlap(recName(x), p.first) && overlap(recName(x), p.last) : overlap(recName(x), p.name)),
        );
        byDob = !!r;
      }
      if (!r) {
        const fields: Record<string, unknown> = {
          [A.name]: p.name,
          [A.first]: p.first,
          [A.last]: p.last,
          [A.team]: p.team,
          [A.division]: p.division,
          [A.club]: p.club,
          [A.slug]: SLUG,
          [A.source]: "Roster",
        };
        if (p.jersey) fields[A.jersey] = p.jersey;
        if (p.gradYear) fields[A.gradYear] = p.gradYear;
        if (p.position) fields[A.positions] = p.position;
        if (p.dob) fields[A.dob] = p.dob;
        if (p.guardianEmail) {
          fields[A.guardianEmail] = p.guardianEmail;
          fields[A.guardianName] = p.guardianName;
        }
        creates.push({ fields });
        created.push(`${p.name} (${p.team}${p.jersey ? ` #${p.jersey}` : ""})`);
        continue;
      }
      matchedIds.add(r.id);
      const team = str(r.f[A.team]);
      if (!team) {
        // Camp-only athlete who is now on a tournament roster.
        const fields: Record<string, unknown> = { [A.team]: p.team, [A.division]: p.division, [A.club]: p.club, [A.source]: "Roster + Camp" };
        if (p.jersey) fields[A.jersey] = p.jersey;
        queue(r, fields, `added to ${p.team}${p.jersey ? ` #${p.jersey}` : ""}`);
        continue;
      }
      if (team !== p.team) continue; // multi-team athlete: only her own team's row updates her
      if (p.jersey && p.jersey !== str(r.f[A.jersey]))
        queue(r, { [A.jersey]: p.jersey }, `jersey ${str(r.f[A.jersey]) || "(none)"} → ${p.jersey}`);
      if (byDob && sel(r.f[A.source]) === "Roster" && !sameName(recName(r), p.name))
        queue(r, { [A.name]: p.name, [A.first]: p.first, [A.last]: p.last }, `renamed to ${p.name}`);
    }

    // Report (never hide) roster athletes no longer on their Zorts team.
    const scrapedTeams = new Set(players.map((p) => p.team));
    const missing = onRoster
      .filter((r) => !matchedIds.has(r.id) && scrapedTeams.has(str(r.f[A.team])) && sel(r.f[A.source]) !== "Camp")
      .filter((r) => !players.some((p) => sameName(p.name, recName(r))))
      .map((r) => `${recName(r)} (${str(r.f[A.team])})`);
    const knownTeams = new Set(onRoster.map((r) => str(r.f[A.team])));
    const newTeams = Array.from(scrapedTeams).filter((t) => !knownTeams.has(t));

    if (!dry) {
      if (creates.length) await write("POST", creates);
      if (updates.size) await write("PATCH", Array.from(updates).map(([id, fields]) => ({ id, fields })));
    }
    return NextResponse.json({
      dry,
      girlsRows: players.length,
      created,
      changed,
      missing,
      newTeams,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
