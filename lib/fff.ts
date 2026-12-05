// Reads from the Flag Football Finder Airtable base (Athletes table) for the
// family "Connect her profile" page (/connect/[token]). Only PUBLIC
// profiles are ever returned: coaches must be able to open what we link.
//
// Env: FFF_AIRTABLE_BASE_ID (default: the FFF base), FFF_AIRTABLE_API_KEY
// (falls back to AIRTABLE_API_KEY — that token must have read access to
// the FFF base).

const API = "https://api.airtable.com/v0";
const ATHLETES = "tblSEmqDDqubYIssB";

const F = {
  first: "fldcgp3FPPp2MW4WC",
  last: "fldFZ5GX5f6IgRU7w",
  grad: "fldJAc4Y0Nli28oo2",
  city: "fldqG3UQy731OyH3b",
  state: "fldA3oPz8vyXlv4WF",
  visibility: "fldM3Q5ATLCQrT8e7",
  url: "fldJSYdIvmZMZVgqL",
  film: "fldng2rjEHzxpTOy2",
  positions: "flduPXtXsDshXUBM7",
} as const;

export interface FffProfile {
  id: string;
  name: string;
  first: string;
  last: string;
  gradYear?: string;
  place?: string;
  positions?: string;
  film: boolean;
  url: string;
}

function cfg() {
  const key = process.env.FFF_AIRTABLE_API_KEY ?? process.env.AIRTABLE_API_KEY;
  const baseId = process.env.FFF_AIRTABLE_BASE_ID ?? "app1Y8WGtH7kbtTWS";
  if (!key) throw new Error("Airtable is not configured");
  return { key, baseId };
}

const txt = (v: unknown): string => {
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map(txt).filter(Boolean).join(", ");
  if (v && typeof v === "object" && "name" in v) return txt((v as { name: unknown }).name);
  return "";
};
const q = (s: string) => s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
const norm = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

function toProfile(id: string, f: Record<string, unknown>): FffProfile | null {
  if (txt(f[F.visibility]) !== "Public") return null;
  const url = txt(f[F.url]);
  if (!/^https:\/\/www\.flagfootballfinder\.com\//.test(url)) return null;
  const first = txt(f[F.first]);
  const last = txt(f[F.last]);
  return {
    id,
    first,
    last,
    name: `${first} ${last}`.trim(),
    gradYear: txt(f[F.grad]) || undefined,
    place: [txt(f[F.city]), txt(f[F.state])].filter(Boolean).join(", ") || undefined,
    positions: txt(f[F.positions]) || undefined,
    film: txt(f[F.film]) === "Yes",
    url,
  };
}

/** One public profile by FFF record id, or null. */
export async function getFffProfile(id: string): Promise<FffProfile | null> {
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) return null;
  const { key, baseId } = cfg();
  const p = new URLSearchParams({ returnFieldsByFieldId: "true" });
  const res = await fetch(`${API}/${baseId}/${ATHLETES}/${id}?${p}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const rec = (await res.json()) as { id: string; fields?: Record<string, unknown> };
  return toProfile(rec.id, rec.fields ?? {});
}

/** Public profiles that could be her: same last name, or same first name
 * and grad year (covers a changed or hyphenated last name). Best first. */
export async function searchFffProfiles(
  first: string,
  last: string,
  gradYear?: number | string,
): Promise<FffProfile[]> {
  const fn = first.trim().toLowerCase();
  const ln = last.trim().toLowerCase();
  if (!fn && !ln) return [];
  const ors = [];
  if (ln) ors.push(`LOWER(TRIM({Ath - Athlete Last Name}))='${q(ln)}'`);
  if (fn && gradYear)
    ors.push(`AND(LOWER(TRIM({Ath - Athlete First Name}))='${q(fn)}',{Ath - Grad Year}='${q(String(gradYear))}')`);
  if (fn && ln)
    ors.push(`LOWER(TRIM({Ath - Athlete First Name})&' '&TRIM({Ath - Athlete Last Name}))='${q(`${fn} ${ln}`)}'`);
  const { key, baseId } = cfg();
  const p = new URLSearchParams({
    returnFieldsByFieldId: "true",
    filterByFormula: `AND({Ath - Visibility}='Public',OR(${ors.join(",")}))`,
    maxRecords: "40",
  });
  for (const f of Object.values(F)) p.append("fields[]", f);
  const res = await fetch(`${API}/${baseId}/${ATHLETES}?${p}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`FFF search: ${res.status}`);
  const page = (await res.json()) as { records: { id: string; fields: Record<string, unknown> }[] };
  const nf = norm(first);
  const nl = norm(last);
  const score = (p: FffProfile) =>
    (norm(p.first) === nf ? 4 : norm(p.first).startsWith(nf.slice(0, 1)) ? 1 : 0) +
    (norm(p.last) === nl ? 2 : 0) +
    (gradYear && p.gradYear === String(gradYear) ? 2 : 0);
  return page.records
    .map((r) => toProfile(r.id, r.fields))
    .filter((p): p is FffProfile => p !== null)
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))
    .slice(0, 12);
}
