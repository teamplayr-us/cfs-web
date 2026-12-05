import { NextResponse } from "next/server";
import { hubCoach } from "@/lib/coachHub";
import { listCoachSaves, listEventAthletes } from "@/lib/eventAthletes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Athlete directory + this coach's saves. Signed-in college coaches only. */
export async function GET() {
  const coach = await hubCoach();
  if (!coach) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  try {
    const [athletes, saves] = await Promise.all([
      listEventAthletes("mckinney-tx"),
      listCoachSaves(coach.email),
    ]);
    return NextResponse.json({ athletes, saves });
  } catch (err) {
    console.error("Coach hub athletes failed", err);
    return NextResponse.json({ error: "Couldn't load athletes. Try again." }, { status: 500 });
  }
}
