import { NextResponse } from "next/server";
import { findTeamLink, HEIGHT_RE, saveAthleteInfo } from "@/lib/teamLinks";

export const runtime = "nodejs";

// Club coach team link save (page: /teams/[token]).
// Body: { token, athleteId, school?, height?, gpa? } — present keys are saved.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const link = await findTeamLink(String(body.token ?? "")).catch(() => null);
  if (!link) return NextResponse.json({ error: "This link isn't valid." }, { status: 403 });

  const patch: { school?: string | null; height?: string | null; gpa?: number | null } = {};
  if ("school" in body) patch.school = String(body.school ?? "").trim().slice(0, 80) || null;
  if ("height" in body) {
    const h = String(body.height ?? "").trim();
    if (h && !HEIGHT_RE.test(h)) return NextResponse.json({ error: "Pick feet and inches." }, { status: 400 });
    patch.height = h || null;
  }
  if ("gpa" in body) {
    const raw = String(body.gpa ?? "").trim();
    const g = raw ? Number(raw) : NaN;
    if (raw && !(g > 0 && g <= 5)) return NextResponse.json({ error: "GPA should be a number like 3.6." }, { status: 400 });
    patch.gpa = raw ? Math.round(g * 100) / 100 : null;
  }

  try {
    await saveAthleteInfo(link, String(body.athleteId ?? ""), patch);
  } catch (err) {
    console.error("Team info save failed", err);
    return NextResponse.json({ error: "Couldn't save. Try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
