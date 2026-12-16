// College-coach email campaigns (Dallas), sent via MailerSend from
// info@collegeflagshowcase.com — one email per coach (To: the coach).
// Each campaign = a template under /email-templates/ with a {{GREETING}}
// placeholder, a subject, and its own "… Sent At" field on Coach
// Registrations. Routes: /api/send-coach-hotel, /api/send-coach-whatsapp,
// /api/send-coach-prep (adds a personal RSVP link via {{RSVP}}).
//
// Flow: open the route with ?key=INVITE_SEND_KEY. GET lists every Dallas
// coach registration that hasn't been sent this campaign yet (deduped by
// email, Declined skipped) and never sends. The SEND button POSTs back,
// which sends one email per coach and stamps the campaign's Sent At field
// on each of that coach's rows right after its send is accepted. Re-open
// the link later to catch up new registrants; clear the field to re-send.

import { NextResponse } from "next/server";
import { escapeHtml } from "@/lib/email";
import { CONTACT_EMAIL } from "@/data/links";
import { hubLinkTokenUntil } from "@/lib/coachHub";

const API = "https://api.airtable.com/v0";
const COACH_TABLE = "tblCZuBfVMjkEo5c5";
const F = {
  program: "fld6cOxBJa4pxIYwt",
  first: "fldNjZFox9FVxi5cZ",
  last: "fldoe7n1csAhlHNo6",
  email: "fld4L5p35saiU7wPw",
  events: "fldsQJxM4a1XoPhTE", // multiline text, e.g. "Event 01 — Dallas, TX, …"
  status: "fldEKThYRZujXW7Ow", // New | Credentialed | Declined
  rsvpToken: "fldqEf9SnAuTXTZfh", // personal /colleges/rsvp/<token> link
  rsvpAt: "fldrNqmYpmDAPHvl6",
} as const;

const SITE = "https://www.collegeflagshowcase.com";

/** Optional {{RSVP}} block: a nudge with the coach's personal RSVP link,
 *  only for coaches who haven't sent their RSVP yet (else removed). */
function rsvpBlock(co: { rsvpToken: string; rsvpDone: boolean }): string {
  if (co.rsvpDone || !co.rsvpToken) return "";
  const href = `${SITE}/colleges/rsvp/${encodeURIComponent(co.rsvpToken)}`;
  return `<p style="margin:22px 0 10px;font-family:Courier New,monospace;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#FF2D87;font-weight:bold;">One more thing: your RSVP</p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#0A0A0B;">We don&rsquo;t have your RSVP yet. It takes a minute and tells us which weekend events you&rsquo;ll attend.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;"><tr><td bgcolor="#0A0A0B" style="background:#0A0A0B;">
<a href="${href}" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;">Send My RSVP</a></td></tr></table>`;
}

export interface CoachCampaign {
  /** e.g. "Coach Hotel Email" — used in page titles */
  label: string;
  templateUrl: string;
  subject: string;
  /** dateTime field on Coach Registrations stamped per send */
  sentAtField: string;
  /** Field name as shown in Airtable, for the manual-fix message */
  sentAtName: string;
  /** Fill the template's {{RSVP}} placeholder for coaches without an RSVP */
  rsvpNudge?: boolean;
  /** Fill {{HUB}} with the coach's personal hub sign-in link, valid until this date */
  hubLinkUntil?: string;
}

/** Personal College Coach Hub sign-in link (falls back to the sign-in page). */
function hubLink(email: string, until: string): string {
  const t = hubLinkTokenUntil(email, new Date(until));
  return t ? `${SITE}/api/coaches/session?t=${encodeURIComponent(t)}` : `${SITE}/colleges/hub`;
}

export const CAMPAIGNS = {
  hotel: {
    label: "Coach Hotel Email",
    templateUrl:
      "https://www.collegeflagshowcase.com/email-templates/coach-hotel-dallas.html",
    subject: "College Coach Hotel for Dallas — Sheraton McKinney Group Rate",
    sentAtField: "fldz2iSD9yQ6rj2Ov",
    sentAtName: "Dallas Hotel Email Sent At",
  },
  whatsapp: {
    label: "WhatsApp Group Invite",
    templateUrl:
      "https://www.collegeflagshowcase.com/email-templates/coach-whatsapp-dallas.html",
    subject: "Join the College Coach WhatsApp Group — College Flag Showcase – Dallas",
    sentAtField: "fldVvLH8sECwjH4YN",
    sentAtName: "WhatsApp Invite Sent At",
  },
  prep: {
    label: "Weekend Prep Email",
    templateUrl:
      "https://www.collegeflagshowcase.com/email-templates/coach-prep-dallas.html",
    subject: "Your weekend guide: College Flag Showcase – Dallas, Dec 11–13",
    sentAtField: "fldHkCt5BL3rGp4jl",
    sentAtName: "Prep Email Sent At",
    rsvpNudge: true,
  },
  schedule: {
    label: "Hub Schedule Email",
    templateUrl:
      "https://www.collegeflagshowcase.com/email-templates/coach-schedule-dallas.html",
    subject: "Athlete game schedules are now in the College Coach Hub – College Flag Showcase – Dallas",
    sentAtField: "fldmjHLgKbxjkOF2u",
    sentAtName: "Schedule Email Sent At",
    hubLinkUntil: "2026-12-14T06:00:00Z", // Sunday night, Central
  },
  hubDayOf: {
    label: "Day-Of Hub Link Email",
    templateUrl:
      "https://www.collegeflagshowcase.com/email-templates/coach-hub-dayof-dallas.html",
    subject: "Your College Coach Hub link – College Flag Showcase – Dallas",
    sentAtField: "fld2Wm6bLFfn5dpog",
    sentAtName: "Day-Of Hub Email Sent At",
    hubLinkUntil: "2026-12-14T06:00:00Z", // Sunday night, Central
  },
  photos: {
    label: "Thank-You + Photos Email",
    templateUrl:
      "https://www.collegeflagshowcase.com/email-templates/coach-photos-dallas.html",
    subject: "College Flag Showcase – Dallas: photos, combine results and your Coach Hub",
    sentAtField: "fldTs4tdU1DbeZk6K",
    sentAtName: "Photos Email Sent At",
    hubLinkUntil: "2027-01-16T06:00:00Z", // through Jan 15, Central (template says so)
  },
} satisfies Record<string, CoachCampaign>;

const FROM = { email: CONTACT_EMAIL, name: "College Flag Showcase Series" };

interface Coach {
  email: string;
  name: string;
  /** "Coach Hastings," — the email's greeting */
  greeting: string;
  program: string;
  recordIds: string[];
  /** first RSVP token found on any of the coach's rows */
  rsvpToken: string;
  /** true if any of the coach's rows has an RSVP */
  rsvpDone: boolean;
}

function page(title: string, bodyHtml: string, status = 200) {
  return new NextResponse(
    `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#0A0A0B;font-family:Arial,Helvetica,sans-serif;color:#F7F5F6;">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px;">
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
  if (!sendKey)
    return page("Not Configured", `<p>INVITE_SEND_KEY isn't set in Vercel.</p>`, 500);
  if (new URL(req.url).searchParams.get("key") !== sendKey)
    return page("Not Authorized", `<p>This link isn't valid.</p>`, 403);
  return null;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const selectName = (v: unknown) =>
  typeof v === "string" ? v : str((v as { name?: unknown })?.name);

/** Dallas coaches not yet sent, deduped by email (case-insensitive). */
async function pendingCoaches(sentAtField: string): Promise<Coach[]> {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!key || !baseId) throw new Error("Airtable isn't configured in Vercel.");

  const rows: { id: string; fields: Record<string, unknown> }[] = [];
  let offset = "";
  do {
    const params = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100" });
    if (offset) params.set("offset", offset);
    const res = await fetch(`${API}/${baseId}/${COACH_TABLE}?${params}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Airtable read failed: ${res.status}`);
    const body = (await res.json()) as { records: typeof rows; offset?: string };
    rows.push(...body.records);
    offset = body.offset ?? "";
  } while (offset);

  // Anyone already sent (on any of their rows) is done.
  const sent = new Set(
    rows
      .filter((r) => r.fields[sentAtField])
      .map((r) => str(r.fields[F.email]).toLowerCase()),
  );
  const byEmail = new Map<string, Coach>();
  for (const r of rows) {
    const email = str(r.fields[F.email]);
    const lc = email.toLowerCase();
    if (!email || sent.has(lc)) continue;
    if (!str(r.fields[F.events]).includes("Event 01")) continue;
    if (selectName(r.fields[F.status]) === "Declined") continue;
    const c = byEmail.get(lc);
    if (c) {
      c.recordIds.push(r.id);
      if (!c.rsvpToken) c.rsvpToken = str(r.fields[F.rsvpToken]);
      if (r.fields[F.rsvpAt]) c.rsvpDone = true;
      continue;
    }
    const last = str(r.fields[F.last]);
    byEmail.set(lc, {
      email,
      name: `${str(r.fields[F.first])} ${last}`.trim(),
      // "Brownfield IV" → "Coach Brownfield"; "JONES" → "Coach Jones"
      greeting: last
        ? `Coach ${last
            .replace(/[\s,]+(jr\.?|sr\.?|ii|iii|iv|v)$/i, "")
            .replace(/^[A-Z][A-Z'-]+$/, (w) =>
              w.toLowerCase().replace(/(^|['-])[a-z]/g, (m) => m.toUpperCase()),
            )},`
        : "Dear College Coach,",
      program: str(r.fields[F.program]),
      recordIds: [r.id],
      rsvpToken: str(r.fields[F.rsvpToken]),
      rsvpDone: Boolean(r.fields[F.rsvpAt]),
    });
  }
  return Array.from(byEmail.values()).sort((a, b) =>
    a.program.localeCompare(b.program),
  );
}

export function coachCampaignHandlers(c: CoachCampaign) {
  const TEMPLATE_URL = c.templateUrl;
  const SUBJECT = c.subject;
/** Confirmation page — never sends anything. */
async function GET(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  try {
    const coaches = await pendingCoaches(c.sentAtField);
    if (coaches.length === 0)
      return page(
        "All Caught Up",
        `<p style="color:#C9C4C9;line-height:1.6;">Every Dallas college coach registration has already been sent this email.</p>`,
      );
    const url = new URL(req.url);
    return page(
      `Confirm ${c.label}`,
      `<p style="color:#C9C4C9;line-height:1.6;">Ready to send <b style="color:#F7F5F6;">${escapeHtml(SUBJECT)}</b> from <b style="color:#F7F5F6;">${escapeHtml(FROM.email)}</b> to <b style="color:#F7F5F6;">${coaches.length} college coach${coaches.length === 1 ? "" : "es"}</b> — one email each, so no coach sees another's address.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${coaches
         .map(
           (co) =>
             `<li>${escapeHtml(co.name || co.email)} <span style="color:#8A848C;">— ${escapeHtml(co.program)} · ${escapeHtml(co.email)} · greeting “${escapeHtml(co.greeting)}”${c.rsvpNudge ? (co.rsvpDone ? " · RSVP done" : co.rsvpToken ? ` · <b style="color:#FF8DC1;">adds RSVP link</b>` : ` · <b style="color:#FF8DC1;">no RSVP yet, no link on file</b>`) : ""}</span></li>`,
         )
         .join("")}</ul>
       <p style="color:#C9C4C9;"><a href="${TEMPLATE_URL}" style="color:#FF2D8E;">Preview the email</a> ({{GREETING}} becomes each coach's greeting) · a copy goes to ${escapeHtml(CONTACT_EMAIL)}.</p>
       <form method="post" action="${escapeHtml(url.pathname + url.search)}">
         <button type="submit" style="background:#FF2D8E;color:#fff;border:0;padding:14px 34px;font-size:16px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;cursor:pointer;">Send to ${coaches.length} Coach${coaches.length === 1 ? "" : "es"}</button>
       </form>`,
    );
  } catch (err) {
    return page("Can't Send Yet", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}

/** Executes the send — one MailerSend email per coach. */
async function POST(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  const mailKey = process.env.MAILERSEND_API_TOKEN;
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!mailKey)
    return page("Not Configured", `<p>MAILERSEND_API_TOKEN isn't set in Vercel.</p>`, 500);

  try {
    const coaches = await pendingCoaches(c.sentAtField);
    if (coaches.length === 0)
      return page("All Caught Up", `<p style="color:#C9C4C9;">Nothing left to send.</p>`);
    const tpl = await fetch(TEMPLATE_URL, { cache: "no-store" });
    if (!tpl.ok) throw new Error(`Template fetch failed: ${tpl.status}`);
    const html = await tpl.text();
    if (!html.includes("{{GREETING}}"))
      throw new Error("Template is missing its {{GREETING}} placeholder.");

    const sentTo: Coach[] = [];
    const failed: { coach: Coach; why: string }[] = [];
    for (let i = 0; i < coaches.length; i++) {
      const co = coaches[i];
      const res = await fetch("https://api.mailersend.com/v1/email", {
        method: "POST",
        headers: { Authorization: `Bearer ${mailKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: FROM,
          to: [{ email: co.email, ...(co.name ? { name: co.name } : {}) }],
          reply_to: FROM,
          // One delivery-trail copy to the inbox, not one per coach.
          ...(i === 0 ? { bcc: [{ email: CONTACT_EMAIL }] } : {}),
          subject: SUBJECT,
          html: html
            .split("{{GREETING}}").join(escapeHtml(co.greeting))
            .split("{{RSVP}}").join(c.rsvpNudge ? rsvpBlock(co) : "")
            .split("{{HUB}}").join(c.hubLinkUntil ? escapeHtml(hubLink(co.email, c.hubLinkUntil)) : `${SITE}/colleges/hub`),
        }),
      });
      if (!res.ok) {
        failed.push({ coach: co, why: `${res.status} ${(await res.text()).slice(0, 160)}` });
        continue;
      }
      // Stamp right away so a later failure never causes a double-send.
      const stamp = await fetch(`${API}/${baseId}/${COACH_TABLE}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          records: co.recordIds.map((id) => ({
            id,
            fields: { [c.sentAtField]: new Date().toISOString() },
          })),
        }),
      });
      if (!stamp.ok)
        failed.push({
          coach: co,
          why: `SENT, but stamping Airtable failed (${stamp.status}) — fill in "${c.sentAtName}" by hand so it can't send twice.`,
        });
      else sentTo.push(co);
    }

    const list = (cs: Coach[]) =>
      cs.map((co) => `<li>${escapeHtml(co.name || co.email)} <span style="color:#8A848C;">— ${escapeHtml(co.program)}</span></li>`).join("");
    return page(
      failed.length ? "Sent — With Issues" : `${c.label} Sent`,
      `<p style="color:#C9C4C9;line-height:1.6;">Sent to <b style="color:#F7F5F6;">${sentTo.length}</b> of ${coaches.length} coaches from ${escapeHtml(FROM.email)}; each is stamped in Airtable.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${list(sentTo)}</ul>
       ${
         failed.length
           ? `<p style="color:#FF2D8E;font-weight:bold;">Not sent:</p><ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${failed
               .map((f) => `<li>${escapeHtml(f.coach.name || f.coach.email)} <span style="color:#8A848C;">— ${escapeHtml(f.why)}</span></li>`)
               .join("")}</ul><p style="color:#C9C4C9;">Open the link again to retry only the remaining coaches.</p>`
           : ""
       }`,
    );
  } catch (err) {
    return page("Send Failed", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}

  return { GET, POST };
}
