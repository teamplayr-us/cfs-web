// Zorts roster sync for the College Coach Hub (Dallas).
//
// scripts/zorts-roster-sync.cjs scrapes the Zorts tournament roster list
// (Playwright, organizer login) and POSTs the rows here with
// ?key=<INVITE_SEND_KEY>. This route keeps "Event Athletes" in step with the
// girls 12U–18U Showcase rosters:
//   - roster athletes not in the hub are added (Source "Roster"), including
//     teams new to the hub (reported in newTeams; ?teams=none holds them);
//   - an athlete on several teams becomes one card (Team "Club 14U & 16U",
//     Team Pages lists each team);
//   - camp-only athletes who now appear on a roster get their team;
//   - jersey numbers are filled in or corrected from Zorts;
//   - roster-only athletes whose name was corrected in Zorts are renamed.
// Hub records carry no birthdays, so matching is by team plus a close name
// (first names within a letter or two, a shared last name).
// Athletes no longer on their Zorts team are hidden from the hub, except
// anyone registered for the Combine & Camp (founder, Dec 10 2026), who stays
// on. More than 10 drops in one run are only reported (likely a bad scrape).
// Hidden athletes who reappear on a roster are reported, not re-created.
// Nothing is ever deleted. ?dry=1 reports without writing.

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
  hidden: "fldgFaMgXq1L1PNI7",
  camp: "fldKqy92A1FlP0MGv",
  slug: "fldeSLLQTZRnSSdhU",
  teamPages: "fldCEUQm18TJ9p5Zg",
} as const;

/** One row from the Zorts roster table, as scraped. */
interface ZortsRow {
  name: string;
  team: string; // e.g. "KC Heat Red Girl's 16U 5v5"
  grade?: string;
  dob?: string; // M/D/YYYY (used only to tell athletes apart; never stored)
  jersey?: string;
  position?: string;
  guardianName?: string;
  guardianEmail?: string;
}

interface Spot {
  team: string; // "KC Heat Red 16U"
  club: string;
  division: string;
  jersey: string;
}

/** One athlete, across every Showcase team she is rostered on. */
interface Person {
  name: string;
  first: string;
  last: string;
  spots: Spot[];
  position: string;
  gradYear?: number;
  guardianName: string;
  guardianEmail: string;
}

interface Rec {
  id: string;
  f: Record<string, unknown>;
}

const DIVS = ["12U", "14U", "16U", "18U"];
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const sel = (v: unknown) => (v && typeof v === "object" && "name" in v ? str((v as { name: unknown }).name) : str(v));
const key = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const tokens = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
const sameName = (a: string, b: string) => tokens(a).join(" ") === tokens(b).join(" ");
/** Tidy ALL-CAPS or all-lowercase words in a person's name. */
const tidy = (s: string) =>
  s
    .split(/\s+/)
    .map((w) => (w.length > 1 && (w === w.toUpperCase() || w === w.toLowerCase()) && /[a-z]/i.test(w) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Same first name (allowing a small spelling difference) and a shared last name. */
function similar(a: string, b: string) {
  const [fa, ...la] = tokens(a);
  const [fb, ...lb] = tokens(b);
  if (!fa || !fb) return false;
  const firstOk = fa === fb || (Math.min(fa.length, fb.length) >= 4 && lev(fa, fb) <= 2) || (Math.min(fa.length, fb.length) >= 3 && (fa.startsWith(fb) || fb.startsWith(fa)));
  return firstOk && la.some((t) => lb.includes(t));
}

/** Girls 12U–18U rows only (every such team is in the Showcase). */
function parseTeam(raw: string): Omit<Spot, "jersey"> | null {
  const m = str(raw).match(/^(.*?) Girl's (12U|14U|16U|18U)\b/);
  if (!m) return null;
  const division = m[2];
  // "WTX Lady Havoc 14U Girl's 14U" → club "WTX Lady Havoc"
  const club = m[1].trim().replace(new RegExp(`\\s+${division}$`, "i"), "").trim();
  return { club, division, team: `${club} ${division}` };
}

function people(rows: ZortsRow[]): Person[] {
  const map = new Map<string, Person>();
  for (const r of rows) {
    const t = parseTeam(r.team);
    const name = tidy(str(r.name));
    if (!t || !name) continue;
    const id = `${tokens(name).join(" ")}|${str(r.dob)}`;
    const grade = parseInt(str(r.grade), 10);
    const p =
      map.get(id) ??
      ({
        name,
        first: name.split(/\s+/)[0],
        last: name.split(/\s+/).slice(1).join(" "),
        spots: [],
        position: str(r.position),
        gradYear: grade >= 1 && grade <= 12 ? 2027 + 12 - grade : undefined,
        guardianName: str(r.guardianName),
        guardianEmail: str(r.guardianEmail).replace(/\*$/, ""),
      } as Person);
    if (!p.spots.some((s) => key(s.team) === key(t.team))) p.spots.push({ ...t, jersey: str(r.jersey).replace(/^#/, "") });
    map.set(id, p);
  }
  return Array.from(map.values());
}

/** Every team a hub record belongs to (Team, "Club 14U & 12U", Team Pages). */
function recTeams(r: Rec): string[] {
  const out = new Set<string>();
  const team = str(r.f[A.team]);
  const m = team.match(/^(.*?) ((?:\d{2}U)(?:\s*&\s*\d{2}U)+)$/);
  if (m) m[2].split(/\s*&\s*/).forEach((d) => out.add(key(`${m[1]} ${d}`)));
  else if (team) out.add(key(team));
  str(r.f[A.teamPages]).split(",").map((t) => key(t)).filter(Boolean).forEach((t) => out.add(t));
  return Array.from(out);
}

function authorized(req: Request): NextResponse | null {
  const k = process.env.INVITE_SEND_KEY;
  if (!k) return NextResponse.json({ error: "INVITE_SEND_KEY isn't set" }, { status: 500 });
  if (new URL(req.url).searchParams.get("key") !== k) return NextResponse.json({ error: "not authorized" }, { status: 403 });
  return null;
}

function cfg() {
  const apiKey = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!apiKey || !baseId) throw new Error("Airtable isn't configured");
  return { apiKey, baseId };
}

async function listAthletes(): Promise<Rec[]> {
  const { apiKey, baseId } = cfg();
  for (let attempt = 0; attempt < 2; attempt++) {
    const out: Rec[] = [];
    let offset = "";
    let stale = false;
    do {
      const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: `{Event Slug} = '${SLUG}'` });
      Object.values(A).forEach((f) => p.append("fields[]", f));
      if (offset) p.set("offset", offset);
      const res = await fetch(`${API}/${baseId}/${TABLE}?${p}`, { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" });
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

async function write(method: "POST" | "PATCH", records: { id?: string; fields: Record<string, unknown> }[], table = TABLE) {
  const { apiKey, baseId } = cfg();
  for (let i = 0; i < records.length; i += 10) {
    const res = await fetch(`${API}/${baseId}/${table}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ records: records.slice(i, i + 10), typecast: true }),
    });
    if (!res.ok) throw new Error(`Airtable ${method} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
}

// ---- Game schedule ("Tournament Games") ----
const GAMES = "tblPxsLfDvKpu2Gu4";
const G = {
  id: "fldgT7DCEEY25dlr3",
  slug: "fldKmm4w9R9RpOC5D",
  start: "fldbJbHvqwN3HIrK4",
  field: "fldjAldX96Uxsaco5",
  division: "fld8RSryyZbyN8duU",
  away: "fldQijnWZZlrUSRHq",
  home: "fld46BKIAKSRBp9v7",
  awayTeam: "fld30CNx5dR76WRlk",
  homeTeam: "flddOcKu5gqKf6Ape",
  gameNo: "fldIErNI4lW6FOLvp",
} as const;

/** One game from the Zorts calendar, as scraped. */
interface ZortsGame {
  id: string;
  start: string | null; // ISO; null once the game shows a score
  field: string;
  division: string; // "Girl's 14U 5v5 H - 14u Girls"
  gameNo?: string;
  away: string; // display name, or a bracket slot ("Game 2 [Winner]", "5 Seed")
  home: string;
  awayTeam?: string; // roster-form team name ("Jr. Stockmen Red Girl's 18U 5v5"), blank for slots
  homeTeam?: string;
}

async function listGames(): Promise<Rec[]> {
  const { apiKey, baseId } = cfg();
  const out: Rec[] = [];
  let offset = "";
  do {
    const p = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100", filterByFormula: `{Event Slug} = '${SLUG}'` });
    if (offset) p.set("offset", offset);
    const res = await fetch(`${API}/${baseId}/${GAMES}?${p}`, { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`Airtable games read failed: ${res.status}`);
    const j = (await res.json()) as { records: { id: string; fields: Record<string, unknown> }[]; offset?: string };
    out.push(...j.records.map((r) => ({ id: r.id, f: r.fields })));
    offset = j.offset ?? "";
  } while (offset);
  return out;
}

async function removeGames(ids: string[]) {
  const { apiKey, baseId } = cfg();
  for (let i = 0; i < ids.length; i += 10) {
    const p = new URLSearchParams();
    ids.slice(i, i + 10).forEach((id) => p.append("records[]", id));
    const res = await fetch(`${API}/${baseId}/${GAMES}?${p}`, { method: "DELETE", headers: { Authorization: `Bearer ${apiKey}` } });
    if (!res.ok) throw new Error(`Airtable games delete failed: ${res.status}`);
  }
}

/** Keep "Tournament Games" equal to the girls 12U–18U games on the Zorts
 * calendar. Teams are stored as hub team names so the hub can match them. */
async function syncGames(scraped: ZortsGame[], teamName: (t: string) => string, known: (t: string) => boolean, dry: boolean) {
  const hubTeam = (raw?: string) => {
    const t = raw ? parseTeam(raw) : null;
    return t ? teamName(t.team) : "";
  };
  const showcase = scraped.filter((g) => /Girl's (12U|14U|16U|18U)\b/.test(g.division) && g.id);
  const existing = await listGames();
  // A partial scrape must never wipe the schedule.
  if (showcase.length < existing.length * 0.8)
    return { error: `schedule scrape looks incomplete: ${showcase.length} games vs ${existing.length} stored; schedule unchanged` };
  const byId = new Map(existing.map((r) => [str(r.f[G.id]), r]));
  const creates: { fields: Record<string, unknown> }[] = [];
  const updates: { id: string; fields: Record<string, unknown> }[] = [];
  const changed: string[] = [];
  for (const g of showcase) {
    const fields: Record<string, unknown> = {
      [G.id]: g.id,
      [G.slug]: SLUG,
      [G.start]: g.start,
      [G.field]: str(g.field),
      [G.division]: (g.division.match(/Girl's (\d+U)/) ?? [])[1] ?? str(g.division),
      [G.away]: str(g.away).replace(/\s+/g, " "),
      [G.home]: str(g.home).replace(/\s+/g, " "),
      [G.awayTeam]: hubTeam(g.awayTeam),
      [G.homeTeam]: hubTeam(g.homeTeam),
      [G.gameNo]: str(g.gameNo),
    };
    const r = byId.get(g.id);
    if (!g.start) delete fields[G.start]; // scored game: keep the stored start
    if (!r) {
      if (g.start) creates.push({ fields });
      continue;
    }
    const diff = Object.entries(fields).filter(([k, v]) =>
      k === G.start ? new Date(str(r.f[k])).getTime() !== new Date(String(v)).getTime() : str(r.f[k]) !== v,
    );
    if (diff.length) {
      updates.push({ id: r.id, fields: Object.fromEntries(diff) });
      changed.push(`${fields[G.division]} ${fields[G.away]} @ ${fields[G.home]}`);
    }
  }
  const ids = new Set(showcase.map((g) => g.id));
  const removed = existing.filter((r) => !ids.has(str(r.f[G.id])));
  if (!dry) {
    if (creates.length) await write("POST", creates, GAMES);
    if (updates.length) await write("PATCH", updates, GAMES);
    if (removed.length) await removeGames(removed.map((r) => r.id));
  }
  const notInHub = Array.from(
    new Set(showcase.flatMap((g) => [g.awayTeam, g.homeTeam]).map((t) => (t ? parseTeam(t)?.team ?? "" : "")).filter((t) => t && !known(t))),
  );
  return { games: showcase.length, added: creates.length, updated: changed, removed: removed.length, teamsNotInHub: notInHub };
}

export async function POST(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  const url = new URL(req.url);
  const dry = url.searchParams.get("dry") === "1";
  const approved = (url.searchParams.get("teams") ?? "").split(",").map(key).filter(Boolean);
  try {
    const body = (await req.json()) as { rows?: ZortsRow[]; games?: ZortsGame[] };
    const roster = people(body.rows ?? []);
    const all = await listAthletes();
    const recs = all.filter((r) => r.f[A.hidden] !== true);
    const hiddenRecs = all.filter((r) => r.f[A.hidden] === true);
    const onRoster = recs.filter((r) => str(r.f[A.team]));

    // A short or failed scrape must never look like everyone left.
    if (roster.length < Math.max(50, onRoster.length * 0.8))
      return NextResponse.json({ error: `scrape looks incomplete: ${roster.length} athletes vs ${onRoster.length} on hub rosters; nothing written` }, { status: 409 });

    const display = new Map<string, string>(); // normalized team → hub spelling
    onRoster.forEach((r) => {
      const t = str(r.f[A.team]);
      if (!t.includes("&")) display.set(key(t), t);
      recTeams(r).forEach((k) => display.has(k) || display.set(k, k));
    });
    const knownTeam = (t: string) => display.has(key(t));
    // Every girls 12U–18U team is in the Showcase (founder, Dec 10 2026), so
    // new teams are added right away and only reported. ?teams=none holds them.
    const okTeam = (t: string) => knownTeam(t) || !approved.includes("none");
    const teamName = (t: string) => (display.get(key(t)) && display.get(key(t)) !== key(t) ? display.get(key(t))! : t);

    const recName = (r: Rec) => str(r.f[A.name]);
    const matched = new Set<string>();
    const creates: { fields: Record<string, unknown> }[] = [];
    const updates = new Map<string, Record<string, unknown>>();
    const created: string[] = [];
    const changed: string[] = [];
    const held = new Map<string, string[]>(); // new team → athletes waiting for approval
    const hiddenBack: string[] = []; // hidden in the hub but on a Zorts roster again
    const zortsDuplicates: string[] = []; // listed twice in Zorts
    const queue = (r: Rec, fields: Record<string, unknown>, note: string) => {
      updates.set(r.id, { ...(updates.get(r.id) ?? {}), ...fields });
      changed.push(`${recName(r)}: ${note}`);
    };
    const teamFields = (spots: Spot[], club: string) => {
      const names = spots.map((s) => teamName(s.team));
      const one = spots.length === 1;
      const sameClub = spots.every((s) => key(s.club) === key(spots[0].club));
      return {
        [A.team]: one ? names[0] : sameClub ? `${spots[0].club} ${spots.map((s) => s.division).join(" & ")}` : names.join(" & "),
        [A.teamPages]: one ? "" : names.join(", "),
        [A.division]: spots[0].division,
        [A.club]: club,
      };
    };

    for (const p of roster) {
      const pTeams = p.spots.map((s) => key(s.team));
      const exact = (r: Rec) => sameName(recName(r), p.name);
      let r =
        recs.find((x) => !matched.has(x.id) && recTeams(x).some((t) => pTeams.includes(t)) && exact(x)) ??
        recs.find((x) => !matched.has(x.id) && recTeams(x).some((t) => pTeams.includes(t)) && similar(recName(x), p.name));
      if (!r) {
        // Camp-only athlete (no team yet) who is now on a roster.
        r = recs.find((x) => {
          if (matched.has(x.id) || str(x.f[A.team]) || !similar(recName(x), p.name)) return false;
          if (exact(x)) return true; // same full name: her camp club may be spelled out ("Texas Sports Academy")
          const club = tokens(str(x.f[A.club]));
          return !club.length || p.spots.some((s) => tokens(s.club).some((t) => club.includes(t)));
        });
      }
      const spots = p.spots.filter((s) => okTeam(s.team));
      p.spots.filter((s) => !okTeam(s.team)).forEach((s) => held.set(s.team, [...(held.get(s.team) ?? []), p.name]));

      if (!r) {
        // Same name on the same team twice in Zorts (a duplicate entry with a
        // different birthday): the athlete already has her card.
        const dup = recs.find((x) => matched.has(x.id) && recTeams(x).some((t) => pTeams.includes(t)) && exact(x));
        if (dup) {
          zortsDuplicates.push(`${p.name} (${p.spots.map((s) => s.team).join(", ")})`);
          continue;
        }
        const was = hiddenRecs.find((x) => recTeams(x).some((t) => pTeams.includes(t)) && similar(recName(x), p.name));
        if (was) {
          hiddenBack.push(`${recName(was)} (${str(was.f[A.team])})`);
          continue;
        }
        if (!spots.length) continue; // only on teams new to the hub: held for approval
        const fields: Record<string, unknown> = {
          [A.name]: p.name,
          [A.first]: p.first,
          [A.last]: p.last,
          ...teamFields(spots, spots[0].club),
          [A.slug]: SLUG,
          [A.source]: "Roster",
        };
        if (!fields[A.teamPages]) delete fields[A.teamPages];
        if (spots.length === 1 && spots[0].jersey) fields[A.jersey] = spots[0].jersey;
        if (p.gradYear) fields[A.gradYear] = p.gradYear;
        if (p.position) fields[A.positions] = p.position;
        if (p.guardianEmail) {
          fields[A.guardianEmail] = p.guardianEmail;
          fields[A.guardianName] = p.guardianName;
        }
        creates.push({ fields });
        created.push(`${p.name} (${spots.map((s) => teamName(s.team) + (s.jersey ? ` #${s.jersey}` : "")).join(", ")})`);
        continue;
      }
      matched.add(r.id);
      const team = str(r.f[A.team]);
      if (!team) {
        if (!spots.length) continue;
        const fields: Record<string, unknown> = { ...teamFields(spots, str(r.f[A.club]) || spots[0].club), [A.source]: "Roster + Camp" };
        if (!fields[A.teamPages]) delete fields[A.teamPages];
        if (spots.length === 1 && spots[0].jersey) fields[A.jersey] = spots[0].jersey;
        queue(r, fields, `added to ${spots.map((s) => teamName(s.team)).join(", ")}`);
        continue;
      }
      // Jersey only for single-team cards, from that team's row.
      const own = p.spots.find((s) => key(s.team) === key(team));
      if (own?.jersey && own.jersey !== str(r.f[A.jersey]))
        queue(r, { [A.jersey]: own.jersey }, `jersey ${str(r.f[A.jersey]) || "(none)"} → ${own.jersey}`);
      if (own && sel(r.f[A.source]) === "Roster" && !sameName(recName(r), p.name) && !p.name.includes("\uFFFD"))
        queue(r, { [A.name]: p.name, [A.first]: p.first, [A.last]: p.last }, `renamed to ${p.name}`);
    }

    // Report (never hide) hub athletes no longer on their Zorts team.
    const scraped = new Set(roster.flatMap((p) => p.spots.map((s) => key(s.team))));
    const gone = onRoster.filter((r) => !matched.has(r.id) && sel(r.f[A.source]) !== "Camp" && recTeams(r).some((t) => scraped.has(t)));
    const label = (r: Rec) => `${recName(r)} (${str(r.f[A.team])})`;
    const keepCamp = gone.filter((r) => r.f[A.camp] === true).map(label);
    const drop = gone.filter((r) => r.f[A.camp] !== true);
    const tooMany = drop.length > 10;
    if (!tooMany) drop.forEach((r) => updates.set(r.id, { ...(updates.get(r.id) ?? {}), [A.hidden]: true }));

    if (!dry) {
      if (creates.length) await write("POST", creates);
      if (updates.size) await write("PATCH", Array.from(updates).map(([id, fields]) => ({ id, fields })));
    }
    let schedule: unknown = "not sent";
    if (Array.isArray(body.games) && body.games.length) {
      try {
        schedule = await syncGames(body.games, teamName, knownTeam, dry);
      } catch (e) {
        schedule = { error: (e as Error).message };
      }
    }
    return NextResponse.json({
      schedule,
      dry,
      athletes: roster.length,
      created,
      changed,
      hidden: tooMany ? [] : drop.map(label),
      notHiddenTooMany: tooMany ? drop.map(label) : [],
      offRosterKeptForCamp: keepCamp,
      hiddenButOnRoster: hiddenBack,
      zortsDuplicates,
      newTeams: Array.from(new Set(roster.flatMap((p) => p.spots.map((x) => x.team)).filter((t) => !knownTeam(t)))),
      held: Array.from(held).map(([team, names]) => `${team}: ${names.length} athletes`),
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
