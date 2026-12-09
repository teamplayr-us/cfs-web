// Club coach team-link email (Dallas): each Showcase Tournament team's
// coaches get their private /teams/<token> link to add their athletes'
// high school, height and GPA for the College Coach Hub.
//
// Open /api/send-team-links?key=<INVITE_SEND_KEY>: GET lists every team in
// "Team Links" with coach emails and no "Email Sent At", shows the email,
// and never sends. The SEND button POSTs back: one MailerSend email per team
// (To: that team's coaches) from info@, stamping "Email Sent At" right after
// each send. Re-open later to catch teams added since; clear the stamp to
// re-send one team.

import { NextResponse } from "next/server";
import { emailLayout, escapeHtml } from "@/lib/email";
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
  names: string;
  emails: string[];
}

const subject = (t: Team) => `Action needed: Add high school, height and GPA for ${t.team}`;

function emailHtml(t: Team) {
  const btn = `display:inline-block;background:#FF2D8E;color:#FFFFFF;padding:14px 28px;font-weight:bold;text-decoration:none;text-transform:uppercase;letter-spacing:1px;`;
  return emailLayout(
    "Your Athletes' Info",
    `<p>Hi Coach,</p>
     <p>More than 20 college coaches are registered for College Flag Showcase &ndash; Dallas this weekend, and they&rsquo;ll look up your athletes in our College Coach Hub.</p>
     <p>Please add each athlete&rsquo;s <b>high school, height and GPA</b> so it shows on her card. It takes a few minutes, and everything saves as you go. Please finish by <b>Thursday, December 10</b>.</p>
     <p style="margin:22px 0;"><a href="${t.link}" style="${btn}">Add ${escapeHtml(t.team)} Info</a></p>
     <p style="font-size:13px;color:#5C5A5E;">This link is private to your team&rsquo;s coaches. Leave anything you don&rsquo;t know blank. GPA: unweighted, if you know it.</p>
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

/** Teams with coach emails, not yet sent. Also returns teams missing emails. */
async function pendingTeams(): Promise<{ ready: Team[]; noEmail: string[] }> {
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
    const emails = str(r.fields[L.emails]).split(/[,;\s]+/).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
    if (!emails.length) {
      noEmail.push(team);
      continue;
    }
    ready.push({ id: r.id, team, link: `${SITE}/teams/${token}`, names: str(r.fields[L.names]), emails });
  }
  ready.sort((a, b) => a.team.localeCompare(b.team));
  return { ready, noEmail: noEmail.sort() };
}

/** Confirmation page — never sends anything. */
export async function GET(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  try {
    const { ready, noEmail } = await pendingTeams();
    const missing = noEmail.length
      ? `<p style="color:#FF2D8E;">No coach email yet (add one in Airtable "Team Links" to include): ${noEmail.map(escapeHtml).join(", ")}</p>`
      : "";
    if (!ready.length) return page("All Caught Up", `<p style="color:#C9C4C9;">Every team with a coach email has been sent.</p>${missing}`);
    const url = new URL(req.url);
    const sample = ready[0];
    return page(
      "Confirm Team Info Email",
      `<p style="color:#C9C4C9;line-height:1.6;">Ready to send from <b style="color:#F7F5F6;">${escapeHtml(FROM.email)}</b> to <b style="color:#F7F5F6;">${ready.length} team${ready.length === 1 ? "" : "s"}</b>: one email per team, to that team's coaches, each with its own private link.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${ready
         .map((t) => `<li>${escapeHtml(t.team)} <span style="color:#8A848C;">— ${escapeHtml(t.names || "")} · ${t.emails.map(escapeHtml).join(", ")}</span></li>`)
         .join("")}</ul>
       ${missing}
       <p style="color:#C9C4C9;">Subject: <b style="color:#F7F5F6;">${escapeHtml(subject(sample))}</b> (team name varies). A copy of the first goes to ${escapeHtml(CONTACT_EMAIL)}.</p>
       <div style="background:#F7F5F6;border-radius:4px;overflow:hidden;margin:16px 0;">${emailHtml(sample)}</div>
       <form method="post" action="${escapeHtml(url.pathname + url.search)}">
         <button type="submit" style="background:#FF2D8E;color:#fff;border:0;padding:14px 34px;font-size:16px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;cursor:pointer;">Send to ${ready.length} Team${ready.length === 1 ? "" : "s"}</button>
       </form>`,
    );
  } catch (err) {
    return page("Can't Send Yet", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}

/** Executes the send — one MailerSend email per team. */
export async function POST(req: Request) {
  const denied = authorized(req);
  if (denied) return denied;
  const mailKey = process.env.MAILERSEND_API_TOKEN;
  const key = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!mailKey) return page("Not Configured", `<p>MAILERSEND_API_TOKEN isn't set in Vercel.</p>`, 500);
  try {
    const { ready } = await pendingTeams();
    if (!ready.length) return page("All Caught Up", `<p style="color:#C9C4C9;">Nothing left to send.</p>`);
    const sent: Team[] = [];
    const failed: { t: Team; why: string }[] = [];
    for (let i = 0; i < ready.length; i++) {
      const t = ready[i];
      const res = await fetch("https://api.mailersend.com/v1/email", {
        method: "POST",
        headers: { Authorization: `Bearer ${mailKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: FROM,
          to: t.emails.map((email) => ({ email })),
          reply_to: FROM,
          ...(i === 0 ? { bcc: [{ email: CONTACT_EMAIL }] } : {}),
          subject: subject(t),
          html: emailHtml(t),
        }),
      });
      if (!res.ok) {
        failed.push({ t, why: `${res.status} ${(await res.text()).slice(0, 160)}` });
        continue;
      }
      const stamp = await fetch(`${API}/${baseId}/${LINKS_TABLE}/${t.id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { [L.sentAt]: new Date().toISOString() } }),
      });
      if (!stamp.ok) failed.push({ t, why: `SENT, but stamping Airtable failed (${stamp.status}); fill in "Email Sent At" by hand.` });
      else sent.push(t);
    }
    return page(
      failed.length ? "Sent — With Issues" : "Team Info Email Sent",
      `<p style="color:#C9C4C9;">Sent to <b style="color:#F7F5F6;">${sent.length}</b> of ${ready.length} teams from ${escapeHtml(FROM.email)}.</p>
       <ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${sent.map((t) => `<li>${escapeHtml(t.team)}</li>`).join("")}</ul>
       ${failed.length ? `<p style="color:#FF2D8E;font-weight:bold;">Not sent:</p><ul style="color:#F7F5F6;line-height:1.7;padding-left:18px;">${failed.map((f) => `<li>${escapeHtml(f.t.team)} <span style="color:#8A848C;">— ${escapeHtml(f.why)}</span></li>`).join("")}</ul><p style="color:#C9C4C9;">Open the link again to retry only the remaining teams.</p>` : ""}`,
    );
  } catch (err) {
    return page("Send Failed", `<p style="color:#C9C4C9;">${escapeHtml((err as Error).message)}</p>`, 400);
  }
}
