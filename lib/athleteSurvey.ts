// Post-event recruiting check-in (College Flag Showcase – Dallas): who talked
// with college coaches, coach contact since, and offers. Page:
// /survey/dallas → POST /api/survey → Airtable "Dallas Athlete Survey".
// Option strings must match the table's select choices exactly.

export const SURVEY_TABLE = "tblKRMor2jQEjgZtw";

export const SURVEY_FIELD = {
  athlete: "fldaYK6HtDEI1itIp",
  email: "fldWqdnamjzwA2xrG",
  tookPartIn: "fldVABmPDZdlUbRKt",
  overall: "fldTZtevcbcBLYCKB",
  recommend: "fldqQWl8fY6oKQC8b",
  checkIn: "fldoCg5c0ETrfe1YR",
  combine: "fldKqqcRuLUB8967h",
  camp: "flduJ93NnOzGvd1I2",
  tournament: "fldMapGIATW9x3SZE",
  communication: "fldqU4strT2MI69N4",
  talkedWithCoaches: "fldSqHrriqefp1GLF",
  programs: "fld54fuPfenkP5m87",
  otherPrograms: "fld0p1R7xRSlUU11a",
  contactedSince: "fldzp9h4G2DQnQJBv",
  offer: "fldl1y3HHdthqMtCu",
  offerDetails: "fldZeV1AO5qmcWBQ2",
  shareOk: "flddqNlsfeB6H4N68",
  bestPart: "fldUhOxAGLCbVxzwk",
  improve: "fldNPW5TcTgBXyFCF",
  futureEvents: "fldhpP1iBPFpzVUc3",
  submittedAt: "fldEvXIxeOsEVU5Pr",
} as const;

export const TOOK_PART = [
  "Showcase Combine & Camp (Friday)",
  "ISI tournament (Saturday–Sunday)",
] as const;

/** Colleges at Dallas: the site's committed list plus registered programs. */
export const DALLAS_PROGRAMS = [
  "Binghamton University",
  "Cairn University",
  "Dallas College Cedar Valley",
  "Dallas College North Lake",
  "Dallas College Richland",
  "East Texas Baptist University",
  "Eastern Connecticut State University",
  "Hardin-Simmons University",
  "Henderson State University",
  "Hendrix College",
  "Illinois Wesleyan University",
  "Lawrence University",
  "McMurry University",
  "Midland University",
  "Missouri Valley College",
  "Olivet Nazarene University",
  "Our Lady of the Lake University",
  "Radford University",
  "Randolph College",
  "Texas Wesleyan University",
  "University of Mary Hardin-Baylor",
  "University of Sioux Falls",
] as const;

export const OFFER_OPTIONS = [
  "Yes – scholarship offer",
  "Yes – roster spot (no scholarship)",
  "Invited to visit or to a camp",
  "Not yet",
] as const;

export const SHARE_OPTIONS = ["Yes", "Ask me first", "No"] as const;

export interface SurveyData {
  athlete: string;
  email: string;
  tookPartIn: string[];
  talkedWithCoaches: "" | "Yes" | "No";
  programs: string[];
  otherPrograms: string;
  contactedSince: "" | "Yes" | "No";
  offer: string;
  offerDetails: string;
  shareOk: string;
  /** honeypot */
  website: string;
}

export const EMPTY_SURVEY: SurveyData = {
  athlete: "",
  email: "",
  tookPartIn: [],
  talkedWithCoaches: "",
  programs: [],
  otherPrograms: "",
  contactedSince: "",
  offer: "",
  offerDetails: "",
  shareOk: "",
  website: "",
};

export type SurveyErrors = Partial<Record<keyof SurveyData, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSurvey(d: SurveyData): SurveyErrors {
  const e: SurveyErrors = {};
  if (!d.athlete?.trim()) e.athlete = "Required";
  if (!EMAIL_RE.test(d.email?.trim() ?? "")) e.email = "Enter a valid email";
  if (!d.tookPartIn?.length || d.tookPartIn.some((v) => !TOOK_PART.includes(v as never)))
    e.tookPartIn = "Choose at least one";
  if (d.talkedWithCoaches !== "Yes" && d.talkedWithCoaches !== "No")
    e.talkedWithCoaches = "Required";
  if (d.programs?.some((p) => !DALLAS_PROGRAMS.includes(p as never)))
    e.programs = "Invalid program";
  if (d.contactedSince !== "Yes" && d.contactedSince !== "No")
    e.contactedSince = "Required";
  if (!OFFER_OPTIONS.includes(d.offer as never)) e.offer = "Required";
  if (d.shareOk && !SHARE_OPTIONS.includes(d.shareOk as never)) e.shareOk = "Invalid";
  return e;
}
