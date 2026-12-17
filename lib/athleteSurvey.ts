// Post-event athlete survey (College Flag Showcase – Dallas). Page:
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

/** Upcoming event cities, as stored in the table's choices. */
export const FUTURE_EVENTS = [
  "Charlotte, NC",
  "Phoenix, AZ",
  "Seattle, WA",
  "Southern California",
  "Ohio",
  "Boston, MA",
  "Tampa, FL",
  "Nashville, TN",
  "Atlanta, GA",
] as const;

export const RATINGS = [
  { key: "checkIn", label: "Check-in" },
  { key: "combine", label: "Combine testing" },
  { key: "camp", label: "Camp drills and coaching" },
  { key: "tournament", label: "ISI tournament organization" },
  { key: "communication", label: "Communication before the event" },
] as const;
export type RatingKey = (typeof RATINGS)[number]["key"];

export interface SurveyData {
  athlete: string;
  email: string;
  tookPartIn: string[];
  overall: number;
  recommend: number | null;
  ratings: Partial<Record<RatingKey, number>>;
  talkedWithCoaches: "" | "Yes" | "No";
  programs: string[];
  otherPrograms: string;
  contactedSince: "" | "Yes" | "No";
  offer: string;
  offerDetails: string;
  shareOk: string;
  bestPart: string;
  improve: string;
  futureEvents: string[];
  /** honeypot */
  website: string;
}

export const EMPTY_SURVEY: SurveyData = {
  athlete: "",
  email: "",
  tookPartIn: [],
  overall: 0,
  recommend: null,
  ratings: {},
  talkedWithCoaches: "",
  programs: [],
  otherPrograms: "",
  contactedSince: "",
  offer: "",
  offerDetails: "",
  shareOk: "",
  bestPart: "",
  improve: "",
  futureEvents: [],
  website: "",
};

export type SurveyErrors = Partial<Record<keyof SurveyData, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isRating = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;

export function validateSurvey(d: SurveyData): SurveyErrors {
  const e: SurveyErrors = {};
  if (!d.athlete?.trim()) e.athlete = "Required";
  if (!EMAIL_RE.test(d.email?.trim() ?? "")) e.email = "Enter a valid email";
  if (!d.tookPartIn?.length || d.tookPartIn.some((v) => !TOOK_PART.includes(v as never)))
    e.tookPartIn = "Choose at least one";
  if (!isRating(d.overall)) e.overall = "Choose a rating";
  if (
    d.recommend === null ||
    !Number.isInteger(d.recommend) ||
    d.recommend < 0 ||
    d.recommend > 10
  )
    e.recommend = "Choose a number";
  if (d.ratings && Object.values(d.ratings).some((v) => v !== undefined && !isRating(v)))
    e.ratings = "Invalid rating";
  if (d.talkedWithCoaches !== "Yes" && d.talkedWithCoaches !== "No")
    e.talkedWithCoaches = "Required";
  if (d.programs?.some((p) => !DALLAS_PROGRAMS.includes(p as never)))
    e.programs = "Invalid program";
  if (d.contactedSince !== "Yes" && d.contactedSince !== "No")
    e.contactedSince = "Required";
  if (!OFFER_OPTIONS.includes(d.offer as never)) e.offer = "Required";
  if (d.shareOk && !SHARE_OPTIONS.includes(d.shareOk as never)) e.shareOk = "Invalid";
  if (d.futureEvents?.some((c) => !FUTURE_EVENTS.includes(c as never)))
    e.futureEvents = "Invalid event";
  return e;
}
