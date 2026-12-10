// Club coach team-link email (Dallas): each Showcase Tournament team's
// coaches get their private /teams/<token> link to add their athletes'
// high school, height and GPA for the College Coach Hub.
//
// Open /api/send-team-links?key=<INVITE_SEND_KEY>: GET lists every team in
// "Team Links" with coach emails and no "Email Sent At", shows the email,
// and never sends. The SEND button POSTs back: one MailerSend email per
// coach (listing each of their teams) from info@, stamping each team's
// "Email Sent At" once all its coaches' emails were accepted. Re-open later
// to catch teams added since; clear a team's stamp to re-send it.

import { NextResponse } from "next/server";
import { emailButton, emailLayout, escapeHtml } from "@/lib/email";
import { CONTACT_EMAIL } from "@/data/links";

export const runtime = "nodejs";

const API = "https://api.airtable.com/v0";
const LINKS_TABLE = "tblVBxJDgn6pKxsnj";
const L = {
  team: "fldoFdBFexZ8TFfcZ",
  token: "fldRpJ4qPqv7TQA04",
  names: "fldW6RfLzL2gfzk0w",
  emails: "fldkXjHgpMESihnrR",
  sentAt: "fldmsxyZjYh7eb61C",
} as const;
const SITE = "https://www.collegeflagshowcase.com";
const FROM = { email: CONTACT_EMAIL, name: "College Flag Showcase Series" };

interface Team {
  id: string;
  team: string;
  link: string;
  names: string[];
  emails: string[];
}

/** One email per coach, listing every pending team they're on. */
interface Coach {
  email: string;
  name: string;
  teams: Team[];
}

const subject = (c: Coach) =>
  c.teams.length === 1
    ? `Action needed: Help your ${c.teams[0].team} athletes get seen by college coaches – College Flag Showcase – Dallas`
    : `Action needed: Help your athletes get seen by college coaches – College Flag Showcase – Dallas`;

const H = (t: string) =>
  `<p style="margin:22px 0 8px;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#FF2D8E;">${t}</p>`;
const LI = (items: string[]) =>
  `<ul style="margin:0 0 14px;padding-left:20px;">${items.map((i) => `<li style="margin:0 0 6px;">${i}</li>`).join("")}</ul>`;

const greeting = (c: Coach) => {
  const last = c.name.trim().split(/\s+/).slice(1).join(" ").replace(/[\s,]+(jr\.?|sr\.?|ii|iii|iv)$/i, "");
  return last ? `Hi Coach ${escapeHtml(last)},` : "Hi Coach,";
};

function emailHtml(c: Coach) {
  const many = c.teams.length > 1;
  return emailLayout(
    "Help Your Athletes Get Seen",
    `<p>${greeting(c)}</p>
     <p>More than 20 college coaches are registered for College Flag Showcase &ndash; Dallas this weekend. This is your opportunity to help your athletes get seen.</p>
     <p>College coaches use our College Coach Hub to look up every athlete at the event. Each athlete has her own card, and coaches can save athletes and request contact with families. The more complete her card, the easier she is to find and evaluate.</p>
     ${H("1. Check your Zorts roster")}
     <p>Your athletes are added to the hub automatically from your team&rsquo;s Zorts roster. Please make sure it&rsquo;s up to date: every athlete listed, names spelled correctly, and <b>jersey numbers filled in</b>. Jersey numbers are how college coaches match the athlete on the field to her card.</p>
     ${H("2. Add your athletes&rsquo; details")}
     <p>Use your team&rsquo;s private link to add each athlete&rsquo;s <b>high school, GPA, positions and height</b>. We share this with college coaches on her card. It takes a few minutes${many ? " per team" : ""}, and everything saves as you go. Please finish <b>before the tournament starts on Saturday, December 12</b>.</p>
     ${many ? `<p style="margin-bottom:0;">You&rsquo;re listed as a coach for ${c.teams.length} teams. Each has its own link:</p>` : ""}
     ${c.teams.map((t) => emailButton(t.link, `Add ${t.team} Info`)).join("")}
     <p style="font-size:13px;color:#5C5A5E;">${many ? "These links are" : "This link is"} private to your team&rsquo;s coaches. Leave anything you don&rsquo;t know blank. GPA: unweighted, if you know it.</p>
     ${H("Games")}
     ${LI([
       "Saturday, Dec 12 and Sunday, Dec 13, 8:00 AM&ndash;4:00 PM",
       "Craig Ranch Sports Complex, 6375 Collin McKinney Parkway, McKinney, TX 75070",
       "The game schedule will be sent on Thursday, December 10.",
     ])}
     ${H("Arrival")}
     ${LI([
       "Team check-in opens Saturday at 8:00 AM, next to the main gate.",
       `Parking is in the main lot off Collin McKinney Parkway. <a href="${SITE}/venue-map-dallas.pdf" style="color:#FF2D8E;font-weight:bold;">Field map</a>`,
     ])}
     ${H("Friday")}
     ${LI([
       "Showcase Combine &amp; Camp, 3:00&ndash;5:30 PM at Field 9. Families of registered athletes have already received the camp details.",
       "Coaches Welcome Event, 7:00&ndash;8:30 PM at the Sheraton McKinney Hotel, 1900 Gateway Blvd, McKinney, TX 75070. Club coaches are welcome.",
     ])}
     ${H("Questions")}
     <p>Reply to this email, or call or text 817-938-4280 during the event.</p>
     <p>Thank you,<br>Allen Hamilton<br>College Flag Showcase Series</p>`,
  );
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

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** ?only=Team A,Team B limits a send to those teams (used for test sends).
 * Without it, "Test Team …" rows are always skipped. */
const onlyTeams = (req: Request) =>
  (new URL(req.url).searchParams.get("only") ?? "").split(",").map((t) => t.trim()).filter(Boolean);

/** Teams with coach emails, not yet sent. Also returns teams missing emails. */
async function pendingTeams(only: string[] = []): Promise<{ ready: Team[]; noEmail: string[] }> {
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!key || !baseId) throw new Error("Airtable isn't configured in Vercel.");
  const params = new URLSearchParams({ returnFieldsByFieldId: "true", pageSize: "100" });
  const res = await fetch(`${API}/${baseId}/${LINKS_TABLE}?${params}`, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Airtable read failed: ${res.status}`);
  const rows = ((await res.json()) as { records: { id: string; fields: Record<string, unknown> }[] }).records;
  const ready: Team[] = [];
  const noEmail: string[] = [];
  for (const r of rows) {
    const team = str(r.fields[L.team]);
    const token = str(r.fields[L.token]);
    if (!team || !token || r.fields[L.sentAt]) continue;
    if (only.length ? !only.includes(team) : /^test team/i.test(team)) continue;
    const emails = str(r.fields[L.emails]).split(/[,;\s]+/).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
    if (!emails.length) {
      noEmail.push(team);
      continue;
    }
    const names = str(r.fields[L.names]).split(/\s*,\s*/);
    ready.push({ id: r.id, team, link: `${SITE}/teams/${token}`, names, emails });
  }
  ready.sort((a, b) => a.team.localeCompare(b.team));
  return { ready, noEmail: noEmail.sort() };
}

/** Group pending teams by coach email (names and emails are parallel lists). */
function byCoach(teams: Team[]): Coach[] {
  const map = new Map<string, Coach>();
  for (const t of teams)
    t.emails.forEach((email, i) => {
      const lc = email.toLowerCase();
      const c = map.get(lc) ?? { email, name: t.names[i] ?? "", teams: [] };
      c.teams.push(t);
      map.set(lc, c);
    });
  return Array.from(map.values()).sort((a, b) => a.teams[0].team.localeCompare(b.teams[0].team) || a.name.localeCompare(b.name));
}

/** Confirmation page — never sends anything. */
export async function GET(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  try {
    const { ready, noEmail } = await pendingTeams(onlyTeams(req));
    const missing = noEmail.length
      ? `<p style="color:#FF2D8E;">No coach email yet (add one in Airtable "Team Links" to include): ${noEmail.map(escapeHtml).join(", ")}</p>`
      : "";
    if (!ready.length) return page("All Caught Up", `<p style="color:#C9C4C9;">Every team with a coach email has been sent.</p>${missing}`);
    const coaches = byCoach(ready);
    const url = new URL(req.url);
    const single = coaches.find((c) => c.teams.length === 1);
    const multi = coaches.find((c) => c.teams.length > 1);
    const preview = (c: Coach | undefined, label: string) =>
      c
        ? `<p style="color:#C9C4C9;margin-top:22px;">${label} — subject: <b style="color:#F7F5F6;">${escapeHtml(subject(c))}</b></p>
           <div style="background:#F7F5F6;border-radius:4px;overflow:hidden;margin:8px 0 16px;">${emailHtml(c)}</div>`
        : "";
    return page(
      "Confirm Team Info Email",
      `<p style="color:#C9C4C9;line-height:1.6;">Ready to send from <b style="color:#F7F5F6;">${escapeHtml(FROM.email)}</b> to <b style="color:#F7F5F6;">${coaches.length} club coach${coaches.length === 1 ? "" : "es"}</b> covering ${ready.length} team${ready.length === 1 ? "" : "s"}: one email per coach, with a private link for each of their teams.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${coaches
         .map((c) => `<li>${escapeHtml(c.name || c.email)} <span style="color:#8A848C;">— ${c.teams.map((t) => escapeHtml(t.team)).join(", ")} · ${escapeHtml(c.email)}</span></li>`)
         .join("")}</ul>
       ${missing}
       ${preview(single, "One-team coach")}
       ${preview(multi, "Coach with several teams")}
       <p style="color:#C9C4C9;">A copy of the first email goes to ${escapeHtml(CONTACT_EMAIL)}.</p>
       <form method="post" action="${escapeHtml(url.pathname + url.search)}">
         <button type="submit" style="background:#FF2D8E;color:#fff;border:0;padding:14px 34px;font-size:16px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;cursor:pointer;">Send to ${coaches.length} Coach${coaches.length === 1 ? "" : "es"}</button>
       </form>`,
    );
  } catch (err) {
    return page("Can't Send Yet", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}

/** Executes the send — one MailerSend email per coach. A team is stamped
 * "Email Sent At" once every one of its coaches' emails was accepted. */
export async function POST(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  const mailKey = process.env.MAILERSEND_API_TOKEN;
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!mailKey) return page("Not Configured", `<p>MAILERSEND_API_TOKEN isn't set in Vercel.</p>`, 500);
  try {
    const { ready } = await pendingTeams(onlyTeams(req));
    if (!ready.length) return page("All Caught Up", `<p style="color:#C9C4C9;">Nothing left to send.</p>`);
    const coaches = byCoach(ready);
    const sent: Coach[] = [];
    const failed: { c: Coach; why: string }[] = [];
    const teamFailed = new Set<string>();
    for (let i = 0; i < coaches.length; i++) {
      const c = coaches[i];
      const res = await fetch("https://api.mailersend.com/v1/email", {
        method: "POST",
        headers: { Authorization: `Bearer ${mailKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: FROM,
          to: [{ email: c.email, ...(c.name ? { name: c.name } : {}) }],
          reply_to: FROM,
          ...(i === 0 ? { bcc: [{ email: CONTACT_EMAIL }] } : {}),
          subject: subject(c),
          html: emailHtml(c),
        }),
      });
      if (res.ok) sent.push(c);
      else {
        failed.push({ c, why: `${res.status} ${(await res.text()).slice(0, 160)}` });
        c.teams.forEach((t) => teamFailed.add(t.id));
      }
    }
    const done = ready.filter((t) => !teamFailed.has(t.id));
    const stampIssues: string[] = [];
    for (let i = 0; i < done.length; i += 10) {
      const stamp = await fetch(`${API}/${baseId}/${LINKS_TABLE}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          records: done.slice(i, i + 10).map((t) => ({ id: t.id, fields: { [L.sentAt]: new Date().toISOString() } })),
        }),
      });
      if (!stamp.ok) stampIssues.push(...done.slice(i, i + 10).map((t) => t.team));
    }
    return page(
      failed.length || stampIssues.length ? "Sent — With Issues" : "Team Info Email Sent",
      `<p style="color:#C9C4C9;">Sent to <b style="color:#F7F5F6;">${sent.length}</b> of ${coaches.length} coaches from ${escapeHtml(FROM.email)}.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${sent.map((c) => `<li>${escapeHtml(c.name || c.email)} <span style="color:#8A848C;">— ${c.teams.map((t) => escapeHtml(t.team)).join(", ")}</span></li>`).join("")}</ul>
       ${failed.length ? `<p style="color:#FF2D8E;font-weight:bold;">Not sent:</p><ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${failed.map((f) => `<li>${escapeHtml(f.c.name || f.c.email)} <span style="color:#8A848C;">— ${escapeHtml(f.why)}</span></li>`).join("")}</ul><p style="color:#C9C4C9;">Their teams stay unstamped; open the link again to retry them.</p>` : ""}
       ${stampIssues.length ? `<p style="color:#FF2D8E;">Sent, but couldn't stamp "Email Sent At" for: ${stampIssues.map(escapeHtml).join(", ")}. Fill it in by hand so they aren't sent twice.</p>` : ""}`,
    );
  } catch (err) {
    return page("Send Failed", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}
