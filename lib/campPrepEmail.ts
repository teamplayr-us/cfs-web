// Friday Combine & Camp details email to camp families (College Flag
// Showcase – Dallas), sent via MailerSend from info@collegeflagshowcase.com —
// one email per parent/guardian email, naming every camp athlete on it.
// Template: /email-templates/camp-prep-dallas.html ({{GREETING}}, {{ATHLETES}}).
//
// Flow mirrors lib/coachCampaigns.ts: open /api/send-camp-prep?key=
// INVITE_SEND_KEY. GET lists every camp family not yet sent (never sends);
// the SEND button POSTs back, sends one email per family and stamps "Camp
// Prep Email Sent At" on each of that family's athlete rows. Re-open later to
// catch new registrants; clear the field to re-send.

import { NextResponse } from "next/server";
import { escapeHtml } from "@/lib/email";
import { CONTACT_EMAIL } from "@/data/links";

const API = "https://api.airtable.com/v0";
const TABLE = "tblPrD8mP1KrSCYDC"; // Event Athletes
const F = {
  name: "fldugKEvRrh9cpdhu",
  first: "fldGBbkHXljsLvLLa",
  camp: "fldKqy92A1FlP0MGv",
  guardianName: "fldkJXbyum5vqe4p3",
  guardianEmail: "fldIDb3MSNb0eqqvj",
  eventSlug: "fldeSLLQTZRnSSdhU",
  hidden: "fldgFaMgXq1L1PNI7",
  sentAt: "flda6Pfe8VE2SmmNy", // Camp Prep Email Sent At
} as const;
const SLUG = "mckinney-tx";
const TEMPLATE_URL =
  "https://www.collegeflagshowcase.com/email-templates/camp-prep-dallas.html";
const FROM = { email: CONTACT_EMAIL, name: "College Flag Showcase Series" };

interface Family {
  email: string;
  parentName: string;
  greeting: string;
  /** athlete first names, in registration order */
  athletes: string[];
  recordIds: string[];
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** "Ana" · "Ana and Sofia" · "Ana, Sofia and Mia" */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function subjectFor(f: Family): string {
  const verb = f.athletes.length > 1 ? "need" : "needs";
  return `College Flag Showcase – Dallas: what ${joinNames(f.athletes)} ${verb} for Friday's Combine & Camp (arrive by 2:30)`;
}

function athletesLine(f: Family): string {
  return `${joinNames(f.athletes)} ${f.athletes.length > 1 ? "are" : "is"}`;
}

function greetingFor(parentName: string): string {
  const first = parentName.split(/\s+/)[0] ?? "";
  if (!first || /^(parent|guardian|mom|dad|n\/?a|test)$/i.test(first)) return "Hi there,";
  const nice = first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  return `Hi ${nice},`;
}

async function pendingFamilies(): Promise<Family[]> {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!key || !baseId) throw new Error("Airtable isn't configured in Vercel.");
  const rows: { id: string; fields: Record<string, unknown> }[] = [];
  let offset = "";
  do {
    const p = new URLSearchParams({
      returnFieldsByFieldId: "true",
      pageSize: "100",
      filterByFormula: `AND({Event Slug} = '${SLUG}', NOT({Hidden}))`,
    });
    for (const f of Object.values(F)) p.append("fields[]", f);
    if (offset) p.set("offset", offset);
    const res = await fetch(`${API}/${baseId}/${TABLE}?${p}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Airtable read failed: ${res.status}`);
    const body = (await res.json()) as { records: typeof rows; offset?: string };
    rows.push(...body.records);
    offset = body.offset ?? "";
  } while (offset);

  const sent = new Set(
    rows.filter((r) => r.fields[F.sentAt]).map((r) => str(r.fields[F.guardianEmail]).toLowerCase()),
  );
  const byEmail = new Map<string, Family>();
  for (const r of rows) {
    if (r.fields[F.camp] !== true || r.fields[F.hidden] === true) continue;
    const email = str(r.fields[F.guardianEmail]);
    const lc = email.toLowerCase();
    if (!email || sent.has(lc)) continue;
    const first = str(r.fields[F.first]) || str(r.fields[F.name]).split(/\s+/)[0] || "Your athlete";
    const fam = byEmail.get(lc);
    if (fam) {
      if (!fam.athletes.includes(first)) fam.athletes.push(first);
      fam.recordIds.push(r.id);
      continue;
    }
    const parentName = str(r.fields[F.guardianName]);
    byEmail.set(lc, {
      email,
      parentName,
      greeting: greetingFor(parentName),
      athletes: [first],
      recordIds: [r.id],
    });
  }
  return Array.from(byEmail.values()).sort((a, b) => a.athletes[0].localeCompare(b.athletes[0]));
}

function page(title: string, bodyHtml: string, status = 200) {
  return new NextResponse(
    `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#0A0A0B;font-family:Arial,Helvetica,sans-serif;color:#F7F5F6;">
  <div style="max-width:620px;margin:0 auto;padding:32px 20px;">
    <div style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#FF2D8E;text-transform:uppercase;">College Flag Showcase Series</div>
    <h1 style="font-size:26px;text-transform:uppercase;margin:10px 0 22px;">${escapeHtml(title)}</h1>
    ${bodyHtml}
  </div>
</body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

function authorized(req: Request): NextResponse | null {
  const sendKey = process.env.INVITE_SEND_KEY;
  if (!sendKey) return page("Not Configured", `<p>INVITE_SEND_KEY isn't set in Vercel.</p>`, 500);
  if (new URL(req.url).searchParams.get("key") !== sendKey)
    return page("Not Authorized", `<p>This link isn't valid.</p>`, 403);
  return null;
}

const li = (f: Family) =>
  `<li>${escapeHtml(joinNames(f.athletes))} <span style="color:#8A848C;">— ${escapeHtml(f.email)} · “${escapeHtml(f.greeting)}”${f.athletes.length > 1 ? ` · <b style="color:#FF8DC1;">${f.athletes.length} athletes</b>` : ""}</span></li>`;

/** Confirmation page — never sends anything. */
export async function GET(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  try {
    const fams = await pendingFamilies();
    if (!fams.length)
      return page("All Caught Up", `<p style="color:#C9C4C9;">Every camp family has already been sent this email.</p>`);
    const athletes = fams.reduce((n, f) => n + f.athletes.length, 0);
    const url = new URL(req.url);
    return page(
      "Confirm Camp Families Email",
      `<p style="color:#C9C4C9;line-height:1.6;">Ready to send the Friday Combine &amp; Camp details from <b style="color:#F7F5F6;">${escapeHtml(FROM.email)}</b> to <b style="color:#F7F5F6;">${fams.length} families</b> (${athletes} athletes) — one email each, so no family sees another's address.</p>
       <p style="color:#C9C4C9;line-height:1.6;">Subject example: <b style="color:#F7F5F6;">${escapeHtml(subjectFor(fams[0]))}</b></p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${fams.map(li).join("")}</ul>
       <p style="color:#C9C4C9;"><a href="${TEMPLATE_URL}" style="color:#FF2D8E;">Preview the email</a> · a copy of the first email goes to ${escapeHtml(CONTACT_EMAIL)}.</p>
       <form method="post" action="${escapeHtml(url.pathname + url.search)}">
         <button type="submit" style="background:#FF2D8E;color:#fff;border:0;padding:14px 34px;font-size:16px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;cursor:pointer;">Send to ${fams.length} Families</button>
       </form>`,
    );
  } catch (err) {
    return page("Can't Send Yet", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}

/** Executes the send — one MailerSend email per family. */
export async function POST(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  const mailKey = process.env.MAILERSEND_API_TOKEN;
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!mailKey) return page("Not Configured", `<p>MAILERSEND_API_TOKEN isn't set in Vercel.</p>`, 500);
  try {
    const fams = await pendingFamilies();
    if (!fams.length) return page("All Caught Up", `<p style="color:#C9C4C9;">Nothing left to send.</p>`);
    const tpl = await fetch(TEMPLATE_URL, { cache: "no-store" });
    if (!tpl.ok) throw new Error(`Template fetch failed: ${tpl.status}`);
    const html = await tpl.text();
    if (!html.includes("{{GREETING}}") || !html.includes("{{ATHLETES}}"))
      throw new Error("Template is missing a placeholder.");

    const sentTo: Family[] = [];
    const failed: { fam: Family; why: string }[] = [];
    for (let i = 0; i < fams.length; i++) {
      const fam = fams[i];
      const res = await fetch("https://api.mailersend.com/v1/email", {
        method: "POST",
        headers: { Authorization: `Bearer ${mailKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: FROM,
          to: [{ email: fam.email, ...(fam.parentName ? { name: fam.parentName } : {}) }],
          reply_to: FROM,
          ...(i === 0 ? { bcc: [{ email: CONTACT_EMAIL }] } : {}),
          subject: subjectFor(fam),
          html: html
            .split("{{GREETING}}").join(escapeHtml(fam.greeting))
            .split("{{ATHLETES}}").join(escapeHtml(athletesLine(fam))),
        }),
      });
      if (!res.ok) {
        failed.push({ fam, why: `${res.status} ${(await res.text()).slice(0, 160)}` });
        continue;
      }
      const stamp = await fetch(`${API}/${baseId}/${TABLE}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          records: fam.recordIds.map((id) => ({ id, fields: { [F.sentAt]: new Date().toISOString() } })),
        }),
      });
      if (!stamp.ok)
        failed.push({ fam, why: `SENT, but stamping Airtable failed (${stamp.status}) — fill in "Camp Prep Email Sent At" by hand so it can't send twice.` });
      else sentTo.push(fam);
    }
    return page(
      failed.length ? "Sent — With Issues" : "Camp Families Email Sent",
      `<p style="color:#C9C4C9;line-height:1.6;">Sent to <b style="color:#F7F5F6;">${sentTo.length}</b> of ${fams.length} families from ${escapeHtml(FROM.email)}; each is stamped in Airtable.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${sentTo.map(li).join("")}</ul>
       ${failed.length ? `<p style="color:#FF2D8E;font-weight:bold;">Not sent:</p><ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${failed.map((f) => `<li>${escapeHtml(joinNames(f.fam.athletes))} <span style="color:#8A848C;">— ${escapeHtml(f.why)}</span></li>`).join("")}</ul><p style="color:#C9C4C9;">Open the link again to retry only the remaining families.</p>` : ""}`,
    );
  } catch (err) {
    return page("Send Failed", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}
