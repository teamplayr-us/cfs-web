"use client";

import { useEffect, useMemo, useState } from "react";
import type { CoachSave, PublicAthlete } from "@/lib/eventAthletes";
import { POSITIONS, positionCode, type PositionCode } from "@/lib/positions";

type Tab = "athletes" | "list" | "schedule";
const DIVISIONS = ["12U", "14U", "16U", "18U"];

type SortKey = "team" | "name" | "jersey" | "camp" | "class" | "height" | "gpa";
const SORTS: [SortKey, string][] = [
  ["team", "Team (A–Z)"],
  ["name", "Name (A–Z)"],
  ["jersey", "Tournament #"],
  ["camp", "Camp #"],
  ["class", "Class (oldest first)"],
  ["height", "Height (tallest first)"],
  ["gpa", "GPA (highest first)"],
];

/** 5'6" → 66 */
function inches(h?: string): number | null {
  const m = h?.match(/(\d)\s*'\s*(\d{1,2})?/);
  return m ? Number(m[1]) * 12 + Number(m[2] ?? 0) : null;
}
/** "Sat 9:00 AM", on venue (Central) time */
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", weekday: "short", hour: "numeric", minute: "2-digit" });
/** "Game 2 [Winner]" → "Winner of Game 2"; team names pass through. */
const side = (s: string) => s.replace(/^(Game \d+) \[(Winner|Loser)\]$/i, (_, g, r) => `${r[0].toUpperCase()}${r.slice(1).toLowerCase()} of ${g}`);
/** Her next game: the first that started less than an hour ago or later. */
const nextGame = (a: PublicAthlete) => a.games?.find((g) => new Date(g.start).getTime() > Date.now() - 60 * 60_000);
const num = (v?: string | number | null) => (v === undefined || v === null || v === "" ? null : Number(v));
/** ascending with blanks last */
const asc = (a: number | null, b: number | null) => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : a - b);

export default function CoachHubTabs({ schedule }: { schedule: React.ReactNode }) {
  const [tab, setTab] = useState<Tab>("athletes");
  const [athletes, setAthletes] = useState<PublicAthlete[] | null>(null);
  const [saves, setSaves] = useState<Record<string, CoachSave>>({});
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("");
  const [campOnly, setCampOnly] = useState(false);
  const [filmOnly, setFilmOnly] = useState(false);
  const [position, setPosition] = useState<PositionCode | "">("");
  const [gradYear, setGradYear] = useState("");
  const [team, setTeam] = useState("");
  const [sort, setSort] = useState<SortKey>("team");
  const [showFilters, setShowFilters] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/coaches/athletes")
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body.error ?? "Couldn't load athletes.");
        setAthletes(body.athletes);
        setSaves(Object.fromEntries((body.saves as CoachSave[]).map((s) => [s.athleteId, s])));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const save = (id: string): CoachSave =>
    saves[id] ?? { athleteId: id, saved: false, note: "", contactRequestedAt: null };

  async function post(path: string, body: object) {
    const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(json.error ?? "Something went wrong.");
    return json;
  }

  function toggleStar(id: string) {
    const next = { ...save(id), saved: !save(id).saved };
    setSaves((s) => ({ ...s, [id]: next }));
    post("/api/coaches/saves", { athleteId: id, saved: next.saved }).catch(() =>
      setSaves((s) => ({ ...s, [id]: { ...next, saved: !next.saved } })),
    );
  }

  function saveNote(id: string, note: string) {
    if (note === save(id).note) return;
    setSaves((s) => ({ ...s, [id]: { ...save(id), note } }));
    post("/api/coaches/saves", { athleteId: id, note }).catch(() => undefined);
  }

  async function requestContact(a: PublicAthlete) {
    const ok = window.confirm(
      `Request contact with ${a.name}?\n\nWe'll email her parent or guardian your name, program and email so the family can reach out to you.`,
    );
    if (!ok) return;
    try {
      const res = await post("/api/coaches/contact", { athleteId: a.id });
      setSaves((s) => ({
        ...s,
        [a.id]: { ...save(a.id), saved: true, contactRequestedAt: res.at },
      }));
    } catch (e) {
      window.alert((e as Error).message);
    }
  }

  const filtered = useMemo(() => {
    if (!athletes) return [];
    // "c12" / "camp 12" = camp number; a bare number matches either number.
    const raw = query.toLowerCase().replace(/#/g, "").replace(/\bcamp\s+(\d+)/g, "c$1");
    const words = raw.split(/\s+/).filter(Boolean);
    return athletes.filter((a) => {
      if (division && a.division !== division) return false;
      if (campOnly && !a.camp) return false;
      if (filmOnly && !a.film) return false;
      if (position && !a.positionCodes?.includes(position)) return false;
      if (gradYear && String(a.gradYear ?? "") !== gradYear) return false;
      if (team && a.team !== team) return false;
      if (!words.length) return true;
      const hay = [a.name, a.team, a.club, a.positions, a.hometown, a.gradYear, a.school]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return words.every((w) => {
        const camp = w.match(/^c(\d{1,3})$/);
        if (camp) return String(a.campNumber ?? "") === camp[1];
        if (/^\d{1,3}$/.test(w))
          return a.jersey === w || String(a.campNumber ?? "") === w || (w.length === 4 && hay.includes(w));
        // "qb", "center", "safety", "cb"... match the standardized position.
        const pos = positionCode(w);
        if (pos && a.positionCodes?.includes(pos)) return true;
        return hay.includes(w);
      });
    });
  }, [athletes, query, division, campOnly, filmOnly, position, gradYear, team]);

  const sorted = useMemo(() => {
    const out = [...filtered];
    const by = {
      // athletes with no tournament team (camp only) go last
      team: (a: PublicAthlete, b: PublicAthlete) =>
        (a.team ? 0 : 1) - (b.team ? 0 : 1) ||
        (a.team ?? "").localeCompare(b.team ?? "") ||
        asc(num(a.jersey), num(b.jersey)),
      name: (a: PublicAthlete, b: PublicAthlete) => a.name.localeCompare(b.name),
      jersey: (a: PublicAthlete, b: PublicAthlete) => asc(num(a.jersey), num(b.jersey)),
      camp: (a: PublicAthlete, b: PublicAthlete) => asc(num(a.campNumber), num(b.campNumber)),
      class: (a: PublicAthlete, b: PublicAthlete) => asc(num(a.gradYear), num(b.gradYear)),
      height: (a: PublicAthlete, b: PublicAthlete) => asc(-(inches(a.height) ?? NaN) || null, -(inches(b.height) ?? NaN) || null),
      gpa: (a: PublicAthlete, b: PublicAthlete) => asc(a.gpa ? -a.gpa : null, b.gpa ? -b.gpa : null),
    }[sort];
    return out.sort((a, b) => by(a, b) || a.name.localeCompare(b.name));
  }, [filtered, sort]);

  const classes = useMemo(
    () => Array.from(new Set((athletes ?? []).map((a) => a.gradYear).filter(Boolean) as number[])).sort(),
    [athletes],
  );
  const teams = useMemo(
    () => Array.from(new Set((athletes ?? []).map((a) => a.team).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b)),
    [athletes],
  );
  const panelFilters = [division, position, gradYear, team, campOnly, filmOnly].filter(Boolean).length;
  const activeFilters = panelFilters + (query.trim() ? 1 : 0);
  function clearAll() {
    setQuery("");
    setDivision("");
    setPosition("");
    setGradYear("");
    setTeam("");
    setCampOnly(false);
    setFilmOnly(false);
  }

  const listed = useMemo(
    () => (athletes ?? []).filter((a) => save(a.id).saved || save(a.id).note || save(a.id).contactRequestedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [athletes, saves],
  );

  const card = (a: PublicAthlete) => {
    const s = save(a.id);
    const isOpen = open === a.id;
    const next = nextGame(a);
    return (
      <article key={a.id} className={`hub-ath${isOpen ? " open" : ""}`}>
        <div className="hub-ath-row">
          <button type="button" className="hub-ath-main" onClick={() => setOpen(isOpen ? null : a.id)} aria-expanded={isOpen}>
            <span className="hub-nums">
              {a.jersey && <span className="hub-num-t" title="Tournament number">#{a.jersey}</span>}
              {a.campNumber !== undefined && <span className="hub-num-c" title="Camp shirt number">Camp {a.campNumber}</span>}
            </span>
            <span className="hub-ath-id">
              <span className="hub-ath-name">
                {a.name}
                {a.film && <span className="hub-film">Film</span>}
              </span>
              <span className="hub-ath-sub">
                {[a.team ?? a.club, a.gradYear ? `Class of ${a.gradYear}` : null].filter(Boolean).join(" · ")}
              </span>
              {(a.school || a.height || a.gpa) && (
                <span className="hub-ath-info">
                  {[a.school, a.height, a.gpa ? `${a.gpa.toFixed(2).replace(/0$/, "")} GPA` : null].filter(Boolean).join(" · ")}
                </span>
              )}
              {next && (
                <span className="hub-ath-next">
                  Next game: {[when(next.start), next.field, `vs ${side(next.opponent)}`].filter(Boolean).join(" · ")}
                </span>
              )}
            </span>
          </button>
          <button
            type="button"
            className={`hub-star${s.saved ? " on" : ""}`}
            onClick={() => toggleStar(a.id)}
            aria-pressed={s.saved}
            aria-label={s.saved ? `Remove ${a.name} from my list` : `Save ${a.name} to my list`}
          >
            {s.saved ? "★" : "☆"}
          </button>
        </div>
        {isOpen && (
          <div className="hub-ath-body">
            <dl className="pool-facts">
              {(a.jersey || a.campNumber !== undefined) && (
                <div className="hub-numrow">
                  <div><dt>Tournament #</dt><dd>{a.jersey ?? "Not listed"}</dd></div>
                  <div><dt>Camp #</dt><dd>{a.campNumber ?? (a.camp ? "Assigned at check-in" : "Not in camp")}</dd></div>
                </div>
              )}
              {a.division && <div><dt>Division</dt><dd>{a.division}</dd></div>}
              {a.positions && <div><dt>Positions</dt><dd>{a.positions}</dd></div>}
              {a.club && <div><dt>Club</dt><dd>{a.club}</dd></div>}
              {a.hometown && <div><dt>Hometown</dt><dd>{a.hometown}</dd></div>}
              {a.camp && <div><dt>Showcase Combine &amp; Camp</dt><dd>Registered</dd></div>}
            </dl>
            {(a.games?.length > 0 || a.bracketFrom) && (
              <div className="hub-games">
                <h4>Games</h4>
                {a.games?.length > 0 && (
                  <ul>
                    {a.games.map((g) => (
                      <li key={g.start + g.opponent}>
                        <span className="hub-game-when">{when(g.start)}</span>
                        <span className="hub-game-vs">
                          vs {side(g.opponent)}
                          {(g.team || g.bracket) && <em>{[g.team, g.bracket ? "Bracket" : null].filter(Boolean).join(" · ")}</em>}
                        </span>
                        <span className="hub-game-field">{g.field}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {a.bracketFrom && (
                  <p>Bracket play starts {when(a.bracketFrom)}. Matchups show here once they are set.</p>
                )}
              </div>
            )}
            {(a.fff || a.instagram) && (
              <p className="hub-links">
                {a.fff && <a href={a.fff} target="_blank" rel="noopener">{a.film ? "Film & profile on Flag Football Finder" : "Flag Football Finder profile"}</a>}
                {a.instagram && (
                  <a href={`https://instagram.com/${encodeURIComponent(a.instagram)}`} target="_blank" rel="noopener">
                    @{a.instagram}
                  </a>
                )}
              </p>
            )}
            <label className="hub-note">
              <span>My private note</span>
              <textarea
                defaultValue={s.note}
                rows={3}
                placeholder="Only you can see this"
                onBlur={(e) => saveNote(a.id, e.target.value)}
              />
            </label>
            {s.contactRequestedAt ? (
              <p className="hub-done">
                Contact requested {new Date(s.contactRequestedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}. Her family has your details.
              </p>
            ) : (
              <button type="button" className="btn btn-red hub-contact" onClick={() => requestContact(a)}>
                Request Contact
              </button>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="hub">
      <div className="hub-tabs" role="tablist">
        {(
          [
            ["athletes", "Athletes"],
            ["list", `My List${listed.length ? ` (${listed.length})` : ""}`],
            ["schedule", "Schedule"],
          ] as [Tab, string][]
        ).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "schedule" && schedule}

      {tab !== "schedule" && error && <p className="reg-notice">{error}</p>}
      {tab !== "schedule" && !error && !athletes && <p className="reg-fineprint">Loading athletes…</p>}

      {tab === "athletes" && athletes && (
        <>
          <div className="hub-filters">
            <input
              type="search"
              inputMode="search"
              placeholder="Search name, school, team or number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search athletes"
            />
            <div className="hub-bar">
              <button
                type="button"
                className={`hub-filter-btn${showFilters ? " on" : ""}`}
                aria-expanded={showFilters}
                onClick={() => setShowFilters(!showFilters)}
              >
                Filters{panelFilters ? ` · ${panelFilters}` : ""}
              </button>
              <label className="hub-sort">
                <span>Sort</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                  {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </label>
            </div>
            <div className={`hub-panel${showFilters ? " open" : ""}`}>
            <div className="hub-selects">
              <label>
                <span>Division</span>
                <select value={division} onChange={(e) => setDivision(e.target.value)}>
                  <option value="">All</option>
                  {DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>
                <span>Position</span>
                <select value={position} onChange={(e) => setPosition(e.target.value as PositionCode | "")}>
                  <option value="">All</option>
                  {POSITIONS.map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
                </select>
              </label>
              <label>
                <span>Class</span>
                <select value={gradYear} onChange={(e) => setGradYear(e.target.value)}>
                  <option value="">All</option>
                  {classes.map((y) => <option key={y} value={String(y)}>{y}</option>)}
                </select>
              </label>
              <label>
                <span>Team</span>
                <select value={team} onChange={(e) => setTeam(e.target.value)}>
                  <option value="">All</option>
                  {teams.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
            </div>
            <div className="hub-toggles">
              <label className={campOnly ? "on" : ""}>
                <input type="checkbox" checked={campOnly} onChange={(e) => setCampOnly(e.target.checked)} />
                In camp
              </label>
              <label className={filmOnly ? "on" : ""}>
                <input type="checkbox" checked={filmOnly} onChange={(e) => setFilmOnly(e.target.checked)} />
                Has film
              </label>
            </div>
            </div>
            <p className="hub-count">
              {sorted.length === athletes.length
                ? `${athletes.length} athletes`
                : `${sorted.length} of ${athletes.length} athletes`}
              {activeFilters > 0 && (
                <button type="button" onClick={clearAll}>Clear</button>
              )}
            </p>
          </div>
          <div className="hub-list">{sorted.map(card)}</div>
        </>
      )}

      {tab === "list" && athletes && (
        listed.length ? (
          <div className="hub-list">{listed.map(card)}</div>
        ) : (
          <div className="reg-card">
            <p className="reg-fineprint">Tap ☆ on any athlete to save her here. Your list and notes are private to you.</p>
          </div>
        )
      )}
    </div>
  );
}
