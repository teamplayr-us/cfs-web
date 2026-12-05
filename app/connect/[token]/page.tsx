import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import ConnectProfile from "@/components/ConnectProfile";
import { CONTACT_EMAIL } from "@/data/links";
import { parseConnectToken } from "@/lib/connectToken";
import { athleteForConnect } from "@/lib/eventAthletes";
import { getFffProfile, searchFffProfiles, type FffProfile } from "@/lib/fff";

// Family "Connect her profile" page. Each family gets a personal link
// (Connect Token field, lib/connectToken.ts) in our email; they pick her Flag Football Finder
// profile from public profiles that match her name, so linking works no
// matter which email they used on Flag Football Finder.

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Connect Her Profile | College Flag Showcase Series",
  robots: { index: false, follow: false },
};

const EYEBROW = "College Flag Showcase – Dallas · Dec 11–13, 2026";

export default async function ConnectPage({ params }: { params: { token: string } }) {
  const tok = parseConnectToken(params.token);
  const athlete = tok ? await athleteForConnect(tok.id, tok.secret).catch(() => null) : null;

  if (!athlete) {
    return (
      <>
        <Nav />
        <section className="section reg-section">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">{EYEBROW}</span>
              <h1 className="reg-title">Connect Her Profile</h1>
              <p>
                This link isn&apos;t working. Write to us at{" "}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and
                we&apos;ll send a new one.
              </p>
            </div>
          </div>
        </section>
        <Footer />
      </>
    );
  }

  const confirmed = athlete.fffId && athlete.fffMatch !== "Needs review";
  const [current, candidates] = await Promise.all([
    confirmed ? getFffProfile(athlete.fffId!).catch(() => null) : Promise.resolve(null),
    searchFffProfiles(athlete.first, athlete.last, athlete.gradYear).catch(() => [] as FffProfile[]),
  ]);

  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">{EYEBROW}</span>
            <h1 className="reg-title">Connect {athlete.first}&apos;s Profile</h1>
            <p>
              College coaches at College Flag Showcase &ndash; Dallas look up
              athletes in our coach hub. Connect {athlete.first}&apos;s Flag
              Football Finder profile so coaches can open her film and full
              profile from her card.
            </p>
          </div>
          <ConnectProfile
            token={params.token}
            first={athlete.first}
            last={athlete.last}
            current={current}
            candidates={candidates}
          />
          <p className="reg-fineprint pool-foot">
            Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}
