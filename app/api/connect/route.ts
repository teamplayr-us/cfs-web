import { NextResponse } from "next/server";
import { parseConnectToken } from "@/lib/connectToken";
import { athleteForConnect, setFffLink } from "@/lib/eventAthletes";
import { getFffProfile, searchFffProfiles } from "@/lib/fff";

export const runtime = "nodejs";

// Family "Connect her profile" actions (page: /connect/[token]).
//   { token, search: { first, last } }  -> public FFF profiles to choose from
//   { token, fffId }                    -> link that profile to her
export async function POST(req: Request) {
  let body: { token?: string; fffId?: string; search?: { first?: string; last?: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const tok = parseConnectToken(body.token);
  const athlete = tok ? await athleteForConnect(tok.id, tok.secret).catch(() => null) : null;
  if (!athlete) return NextResponse.json({ error: "This link isn't valid." }, { status: 403 });
  const athleteId = athlete.id;

  if (body.search) {
    const first = String(body.search.first ?? "").slice(0, 60);
    const last = String(body.search.last ?? "").slice(0, 60);
    let reason = "";
    const profiles = await searchFffProfiles(first, last, athlete.gradYear).catch((err: Error) => {
      console.error("FFF search failed", err);
      reason = err.message; // e.g. "FFF search: 403" (no secrets)
      return null;
    });
    if (!profiles)
      return NextResponse.json({ error: "Search isn't working right now. Try again shortly.", code: reason }, { status: 502 });
    return NextResponse.json({ profiles });
  }

  const profile = body.fffId ? await getFffProfile(body.fffId).catch(() => null) : null;
  if (!profile) {
    return NextResponse.json(
      { error: "That profile isn't public, so coaches couldn't open it. Set it to public on Flag Football Finder, then try again." },
      { status: 400 },
    );
  }
  try {
    await setFffLink(athleteId, { fffId: profile.id, url: profile.url, film: profile.film, match: "Family confirmed" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Couldn't save. Try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, profile });
}
