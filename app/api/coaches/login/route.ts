import { NextResponse } from "next/server";
import { findCoachByEmail } from "@/lib/coachRsvp";
import { hubLinkToken } from "@/lib/coachHub";
import {
  emailLayout,
  escapeHtml,
  NOTIFY_EMAIL,
  sendEmail,
} from "@/lib/email";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Always answers the same way so the form can't be used to probe which
// emails are registered. Only registered college coaches get a link.
export async function POST(req: Request) {
  let email = "";
  try {
    email = String((await req.json()).email ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const coach = await findCoachByEmail(email).catch((err) => {
    console.error("Coach hub lookup failed", err);
    return null;
  });
  const token = coach ? hubLinkToken(coach.email) : null;

  if (coach && token) {
    const origin = new URL(req.url).origin;
    const link = `${origin}/api/coaches/session?t=${encodeURIComponent(token)}`;
    await sendEmail({
      to: coach.email,
      subject: "Your College Coach Hub sign-in link",
      html: emailLayout(
        "College Coach Hub",
        `<p>Coach ${escapeHtml(coach.last || coach.first)}, use the button below to open the College Coach Hub for College Flag Showcase &ndash; Dallas. The link works for 24 hours; after you sign in, this device stays signed in for 30 days.</p>
         <p style="margin:22px 0;"><a href="${link}" style="display:inline-block;background:#FF2D8E;color:#FFFFFF;padding:14px 28px;font-weight:bold;text-decoration:none;text-transform:uppercase;letter-spacing:1px;">Open the College Coach Hub</a></p>
         <p style="font-size:13px;color:#5C5A5E;">Didn&rsquo;t ask for this? You can ignore this email.</p>`,
      ),
    });
    await sendEmail({
      to: NOTIFY_EMAIL,
      subject: `College Coach Hub sign-in — ${coach.email}`,
      html: emailLayout(
        "College Coach Hub Sign-In",
        `<p><b>${escapeHtml(`${coach.first} ${coach.last}`.trim())}</b> (${escapeHtml(coach.program)}, ${escapeHtml(coach.email)}) requested a College Coach Hub sign-in link.</p>`,
      ),
    });
  }

  return NextResponse.json({ ok: true });
}
