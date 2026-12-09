"use client";

import { useEffect, useMemo, useState } from "react";
import type { CoachSave, PublicAthlete } from "@/lib/eventAthletes";
import { POSITIONS, positionCode, type PositionCode } from "@/lib/positions";

type Tab = "athletes" | "list" | "schedule";
const DIVISIONS = ["12U", "14U", "16U", "18U"];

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
  }, [athletes, query, division, campOnly, filmOnly, position]);

  const listed = useMemo(
    () => (athletes ?? []).filter((a) => save(a.id).saved || save(a.id).note || save(a.id).contactRequestedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [athletes, saves],
  );

  const card = (a: PublicAthlete) => {
    const s = save(a.id);
    const isOpen = open === a.id;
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
              placeholder="Search name, team, position or number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search athletes"
            />
            <div className="hub-chips">
              <button
                type="button"
                className={!division && !campOnly && !filmOnly && !position ? "on" : ""}
                onClick={() => {
                  setDivision("");
                  setCampOnly(false);
                  setFilmOnly(false);
                  setPosition("");
                }}
              >
                All
              </button>
              {DIVISIONS.map((d) => (
                <button key={d} type="button" className={division === d ? "on" : ""} onClick={() => setDivision(division === d ? "" : d)}>
                  {d}
                </button>
              ))}
              <button type="button" className={campOnly ? "on" : ""} onClick={() => setCampOnly(!campOnly)}>
                Camp
              </button>
              <button type="button" className={filmOnly ? "on" : ""} onClick={() => setFilmOnly(!filmOnly)}>
                Film
              </button>
            </div>
            <div className="hub-chips" aria-label="Position">
              {POSITIONS.map((p) => (
                <button
                  key={p.code}
                  type="button"
                  className={position === p.code ? "on" : ""}
                  onClick={() => setPosition(position === p.code ? "" : p.code)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="reg-fineprint">{filtered.length} athlete{filtered.length === 1 ? "" : "s"}</p>
          </div>
          <div className="hub-list">{filtered.map(card)}</div>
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
