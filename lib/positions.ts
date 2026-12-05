// Flag football positions as coaches filter them in the hub. Rosters and
// camp forms spell them many ways ("C/RUSHER", "Center", "S", "CB"), so
// everything is mapped to these before it reaches the page.

export const POSITIONS = [
  { code: "QB", label: "QB" },
  { code: "WR", label: "WR" },
  { code: "C", label: "Center" },
  { code: "RB", label: "RB" },
  { code: "R", label: "Rusher" },
  { code: "DB", label: "DB" },
  { code: "S", label: "Safety" },
] as const;

export type PositionCode = (typeof POSITIONS)[number]["code"];

const ALIASES: Record<string, PositionCode> = {
  qb: "QB", quarterback: "QB",
  wr: "WR", receiver: "WR", "wide receiver": "WR",
  c: "C", center: "C", centre: "C",
  rb: "RB", "running back": "RB",
  rusher: "R", rush: "R", r: "R",
  db: "DB", cb: "DB", corner: "DB", cornerback: "DB", "defensive back": "DB",
  s: "S", safety: "S",
};

/** Position code for one word or phrase a coach types or a form stored. */
export const positionCode = (raw: string): PositionCode | undefined =>
  ALIASES[raw.trim().toLowerCase()];

/** "C/RUSHER" -> ["C", "R"]; unknown parts are dropped. Order kept, no repeats. */
export function parsePositions(raw: string | undefined): PositionCode[] {
  if (!raw) return [];
  const out: PositionCode[] = [];
  for (const part of raw.split(/[,/&;|]+|\band\b/i)) {
    const code = positionCode(part);
    if (code && !out.includes(code)) out.push(code);
  }
  return out;
}

export const positionLabel = (code: PositionCode) =>
  POSITIONS.find((p) => p.code === code)!.label;
