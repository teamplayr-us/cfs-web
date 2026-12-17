// Post-event recruiting check-in (Dallas) → Airtable "Dallas Athlete Survey".
// Emails the team only when a family reports an offer or a visit/camp invite.
import { NextResponse } from "next/server";
import { createSurveyResponse } from "@/lib/airtable";
import {
  SURVEY_FIELD as F,
  SURVEY_TABLE,
  SurveyData,
  validateSurvey,
} from "@/lib/athleteSurvey";
import { detailRows, emailLayout, NOTIFY_CC, NOTIFY_EMAIL, sendEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let data: SurveyData;
  try {
    data = (await req.json()).data;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!data) return NextResponse.json({ error: "Missing form data." }, { status: 400 });

  // Honeypot: silently accept but drop bot submissions.
  if (data.website?.trim()) return NextResponse.json({ ok: true });

  const errors = validateSurvey(data);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { error: "Some answers need attention.", fields: errors },
      { status: 400 },
    );
  }

  const clip = (s: string | undefined, n = 200) => (s ?? "").trim().slice(0, n) || undefined;

  try {
    await createSurveyResponse(SURVEY_TABLE, {
      [F.athlete]: clip(data.athlete, 120),
      [F.email]: clip(data.email, 200),
      [F.tookPartIn]: data.tookPartIn,
      [F.talkedWithCoaches]: data.talkedWithCoaches,
      [F.programs]: data.programs?.length ? data.programs : undefined,
      [F.otherPrograms]: clip(data.otherPrograms),
      [F.contactedSince]: data.contactedSince,
      [F.offer]: data.offer,
      [F.offerDetails]: clip(data.offerDetails, 1000),
      [F.shareOk]: data.shareOk || undefined,
      [F.submittedAt]: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Survey write failed", err);
    return NextResponse.json(
      { error: "Couldn't save your answers. Please try again." },
      { status: 500 },
    );
  }

  if (data.offer !== "Not yet") {
    await sendEmail({
      to: NOTIFY_EMAIL,
      cc: NOTIFY_CC,
      subject: `Dallas survey: ${data.offer} — ${data.athlete.trim()}`,
      html: emailLayout(
        "Offer Reported in Dallas Survey",
        detailRows([
          ["Athlete", data.athlete.trim()],
          ["Offer", data.offer],
          ["Details", data.offerDetails?.trim() ?? ""],
          ["Programs talked with", [...(data.programs ?? []), data.otherPrograms?.trim()].filter(Boolean).join(", ")],
          ["OK to share", data.shareOk || "Not answered"],
          ["Email", data.email.trim()],
        ]),
      ),
      replyTo: data.email.trim(),
    }).catch((e) => console.error("Survey notify failed", e));
  }

  return NextResponse.json({ ok: true });
}
