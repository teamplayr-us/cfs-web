import { NextResponse } from "next/server";
import { hubCoach } from "@/lib/coachHub";
import { upsertCoachSave } from "@/lib/eventAthletes";

export const runtime = "nodejs";

/** Star / unstar an athlete or update the coach's private note. */
export async function POST(req: Request) {
  const coach = await hubCoach();
  if (!coach) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  let body: { athleteId?: unknown; saved?: unknown; note?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const athleteId = String(body.athleteId ?? "");
  if (!/^rec[A-Za-z0-9]{14}$/.test(athleteId))
    return NextResponse.json({ error: "Invalid athlete." }, { status: 400 });
  const patch: { saved?: boolean; note?: string } = {};
  if (typeof body.saved === "boolean") patch.saved = body.saved;
  if (typeof body.note === "string") patch.note = body.note.slice(0, 2000);
  try {
    await upsertCoachSave(coach, athleteId, patch);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Coach save failed", err);
    return NextResponse.json({ error: "Couldn't save. Try again." }, { status: 500 });
  }
}
