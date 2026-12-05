import { NextResponse } from "next/server";
import { hubCoach } from "@/lib/coachHub";
import {
  athleteContact,
  listCoachSaves,
  upsertCoachSave,
} from "@/lib/eventAthletes";
import {
  emailLayout,
  escapeHtml,
  NOTIFY_EMAIL,
  sendEmail,
  TRAIL_BCC,
} from "@/lib/email";

export const runtime = "nodejs";

// Approved compliance line (agents/SUPPORT.md), used verbatim.
const COMPLIANCE =
  "Coaches are responsible for ensuring compliance with their respective governing bodies' recruiting rules.";

/** Request Contact: email the athlete's parent/guardian the coach's details.
 * The coach never sees the family's contact info; the family decides
 * whether to reach out. Once per coach per athlete. */
export async function POST(req: Request) {
  const coach = await hubCoach();
  if (!coach) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  let athleteId = "";
  try {
    athleteId = String((await req.json()).athleteId ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const athlete = await athleteContact(athleteId).catch(() => null);
  if (!athlete) return NextResponse.json({ error: "Athlete not found." }, { status: 404 });

  const existing = (await listCoachSaves(coach.email).catch(() => [])).find(
    (s) => s.athleteId === athleteId,
  );
  if (existing?.contactRequestedAt) {
    return NextResponse.json({ ok: true, already: true, at: existing.contactRequestedAt });
  }

  const coachName = `${coach.first} ${coach.last}`.trim();
  const coachLine = [coachName, coach.role, coach.program].filter(Boolean).join(", ");
  const greeting = athlete.guardianName && !/parent|guardian/i.test(athlete.guardianName)
    ? `Hi ${escapeHtml(athlete.guardianName.split(" ")[0])},`
    : "Hello,";

  if (athlete.guardianEmail) {
    const coachRef = `Coach ${coach.last || coachName}`;
    const mailto = `mailto:${coach.email}?subject=${encodeURIComponent(
      `${athlete.name} – College Flag Showcase – Dallas`,
    )}`;
    await sendEmail({
      to: athlete.guardianEmail,
      // Replies go straight to the coach, not to us.
      replyTo: coach.email,
      bcc: TRAIL_BCC,
      subject: `${coachRef} from ${coach.program} would like to connect about ${athlete.first}`,
      html: emailLayout(
        "A College Coach Would Like to Connect",
        `<p>${greeting}</p>
         <p><b>${escapeHtml(coachLine)}</b> is attending College Flag Showcase &ndash; Dallas as a registered college coach and would like to connect with your family about ${escapeHtml(athlete.first)}.</p>
         <p>If you&rsquo;re interested, email ${escapeHtml(coachRef)} directly. You or ${escapeHtml(athlete.first)} can write; replying to this email also goes straight to the coach.</p>
         <p style="margin:22px 0;"><a href="${escapeHtml(mailto)}" style="display:inline-block;background:#FF2D8E;color:#FFFFFF;padding:14px 28px;font-weight:bold;text-decoration:none;text-transform:uppercase;letter-spacing:1px;">Email ${escapeHtml(coachRef)}</a></p>
         <p><a href="mailto:${escapeHtml(coach.email)}">${escapeHtml(coach.email)}</a></p>
         <p>Whether and when you respond is entirely your choice.</p>
         <p style="font-size:13px;color:#5C5A5E;">${COMPLIANCE}</p>`,
      ),
    });
  }

  await sendEmail({
    to: NOTIFY_EMAIL,
    subject: `Contact request — ${coach.program}: ${athlete.name}`,
    html: emailLayout(
      "Coach Contact Request",
      `<p><b>${escapeHtml(coachLine)}</b> (${escapeHtml(coach.email)}) requested contact with <b>${escapeHtml(athlete.name)}</b>${athlete.team ? ` (${escapeHtml(athlete.team)})` : ""}.</p>
       <p>${athlete.guardianEmail ? `The family was emailed at ${escapeHtml(athlete.guardianEmail)} with the coach's details.` : "<b>No parent/guardian email on file</b>, so nothing was sent to the family. Please connect them manually."}</p>`,
    ),
  });

  const at = new Date().toISOString();
  await upsertCoachSave(coach, athleteId, { saved: true, contactRequestedAt: at }).catch((err) =>
    console.error("Contact stamp failed", err),
  );
  return NextResponse.json({ ok: true, at, familyNotified: Boolean(athlete.guardianEmail) });
}
