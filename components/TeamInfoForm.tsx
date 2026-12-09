"use client";

import { useState } from "react";
import type { TeamAthlete } from "@/lib/teamLinks";
import { POSITIONS, type PositionCode } from "@/lib/positions";

type Status = "idle" | "saving" | "saved" | "error";

const FEET = [4, 5, 6];
const INCHES = Array.from({ length: 12 }, (_, i) => i);

function splitHeight(h?: string): [string, string] {
  const m = h?.match(/^(\d)'(\d{1,2})"$/);
  return m ? [m[1], m[2]] : ["", ""];
}

function Row({ token, a }: { token: string; a: TeamAthlete }) {
  const [school, setSchool] = useState(a.school ?? "");
  const [[ft, inch], setH] = useState(splitHeight(a.height));
  const [gpa, setGpa] = useState(a.gpa ? String(a.gpa) : "");
  const [saved, setSaved] = useState({ school: a.school ?? "", height: a.height ?? "", gpa: a.gpa ? String(a.gpa) : "" });
  const [positions, setPositions] = useState<PositionCode[]>(a.positions);
  const [status, setStatus] = useState<Status>("idle");
  const [msg, setMsg] = useState("");

  async function save(patch: Partial<Record<"school" | "height" | "gpa", string>> | { positions: PositionCode[] }) {
    if (!("positions" in patch)) {
      const changed = Object.entries(patch).some(([k, v]) => saved[k as keyof typeof saved] !== v);
      if (!changed) return;
    }
    setStatus("saving");
    try {
      const r = await fetch("/api/team-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, athleteId: a.id, ...patch }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json.error ?? "Couldn't save. Try again.");
      if (!("positions" in patch)) setSaved((s) => ({ ...s, ...patch }));
      setStatus("saved");
      setMsg("");
    } catch (e) {
      setStatus("error");
      setMsg((e as Error).message);
    }
  }

  function setHeight(nextFt: string, nextIn: string) {
    setH([nextFt, nextIn]);
    if (nextFt && nextIn !== "") save({ height: `${nextFt}'${nextIn}"` });
    else if (!nextFt && nextIn === "") save({ height: "" });
  }

  return (
    <article className="team-row">
      <div className="team-row-head">
        <span className="team-row-name">
          {a.jersey && <span className="team-row-num">#{a.jersey}</span>}
          {a.name}
        </span>
        <span className={`team-row-status ${status}`}>
          {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : status === "error" ? msg : a.gradYear ? `Class of ${a.gradYear}` : ""}
        </span>
      </div>
      <div className="team-row-fields">
        <label className="team-f school">
          <span>High school</span>
          <input
            type="text"
            value={school}
            maxLength={80}
            placeholder="e.g. Plano West"
            onChange={(e) => setSchool(e.target.value)}
            onBlur={() => save({ school: school.trim() })}
          />
        </label>
        <label className="team-f">
          <span>Height</span>
          <span className="team-h">
            <select value={ft} onChange={(e) => setHeight(e.target.value, inch === "" && e.target.value ? "0" : inch)} aria-label={`${a.name} height, feet`}>
              <option value="">ft</option>
              {FEET.map((f) => <option key={f} value={f}>{f} ft</option>)}
            </select>
            <select value={inch} onChange={(e) => setHeight(ft === "" && e.target.value !== "" ? "5" : ft, e.target.value)} aria-label={`${a.name} height, inches`}>
              <option value="">in</option>
              {INCHES.map((i) => <option key={i} value={i}>{i} in</option>)}
            </select>
          </span>
        </label>
        <label className="team-f gpa">
          <span>GPA</span>
          <input
            type="text"
            inputMode="decimal"
            value={gpa}
            maxLength={4}
            placeholder="e.g. 3.6"
            onChange={(e) => setGpa(e.target.value.replace(/[^0-9.]/g, ""))}
            onBlur={() => save({ gpa: gpa.trim() })}
          />
        </label>
      </div>
      <div className="team-f team-pos">
        <span>Positions</span>
        <div className="team-chips" role="group" aria-label={`${a.name} positions`}>
          {POSITIONS.map((p) => {
            const on = positions.includes(p.code);
            return (
              <button
                key={p.code}
                type="button"
                className={on ? "on" : ""}
                aria-pressed={on}
                onClick={() => {
                  const next = on ? positions.filter((c) => c !== p.code) : [...positions, p.code];
                  setPositions(next);
                  save({ positions: next });
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

export default function TeamInfoForm({ token, athletes }: { token: string; athletes: TeamAthlete[] }) {
  if (!athletes.length) {
    return (
      <div className="reg-card">
        <p className="reg-fineprint">No athletes are listed for this team yet.</p>
      </div>
    );
  }
  return (
    <div className="team-list">
      <p className="reg-fineprint">GPA: unweighted, if you know it. Positions: tap all that apply.</p>
      {athletes.map((a) => <Row key={a.id} token={token} a={a} />)}
    </div>
  );
}
