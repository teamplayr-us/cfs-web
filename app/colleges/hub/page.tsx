import type { Metadata } from "next";
import { cookies } from "next/headers";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import GuestPoolSignIn from "@/components/GuestPoolSignIn";
import CoachHubTabs from "@/components/CoachHubTabs";
import { EVENTS } from "@/data/events";
import { CONTACT_EMAIL } from "@/data/links";
import { findCoachByEmail, RSVP_EVENTS } from "@/lib/coachRsvp";
import { HUB_COOKIE, verifyHubToken } from "@/lib/coachHub";

// College Coach Hub (collegeflagshowcase.com/colleges/hub; /coaches
// redirects here). For registered college coaches only. Registered college
// coaches sign in by emailed link, then browse the event's athletes (Event
// Athletes table), star them, keep private notes and request contact (the
// family is emailed the coach's details; coaches never see family contacts).

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "College Coach Hub | College Flag Showcase Series",
  robots: { index: false, follow: false },
};

const EVENT = EVENTS.find((e) => e.slug === "mckinney-tx")!;
const EYEBROW = "College Flag Showcase – Dallas · Dec 11–13, 2026";

const mapLink = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

function whereLink(where: string) {
  return where === EVENT.venue && EVENT.venueAddress
    ? { label: `${where} · ${EVENT.venueAddress}`, href: mapLink(EVENT.venueAddress) }
    : { label: where, href: mapLink(`${where}, McKinney, TX`) };
}

interface Props {
  searchParams: { expired?: string };
}

export default async function CoachHubPage({ searchParams }: Props) {
  const email = verifyHubToken(cookies().get(HUB_COOKIE)?.value);
  const coach = email ? await findCoachByEmail(email).catch(() => null) : null;

  if (!coach) {
    return (
      <>
        <Nav />
        <section className="section reg-section">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">{EYEBROW}</span>
              <h1 className="reg-title">College Coach Hub</h1>
              <p>
                For college coaches registered for College Flag Showcase
                &ndash; Dallas: look up the athletes at the event, save the
                ones you like and request contact with their families. Sign
                in with the email you registered with and we&apos;ll send
                you a link.
              </p>
            </div>
            <GuestPoolSignIn
              expired={searchParams.expired === "1"}
              endpoint="/api/coaches/login"
              label="Your email"
              hint={
                <>
                  Not registered yet?{" "}
                  <a href="/colleges/register">Register as a college coach</a>.
                </>
              }
              sentNote={
                <>
                  is on a college coach registration, a sign-in link is on its
                  way. It works for 24 hours. No email after a few minutes?
                  Check spam, or write to {CONTACT_EMAIL}.
                </>
              }
            />
          </div>
        </section>
        <Footer />
      </>
    );
  }

  const going = RSVP_EVENTS.filter((e) => coach[e.key]);

  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">{EYEBROW}</span>
            <h1 className="reg-title">College Coach Hub</h1>
            <p>
              Coach {coach.first} {coach.last} · {coach.program}
            </p>
          </div>

          <CoachHubTabs
            schedule={
              <>
          <div className="pool-event">
            <p className="reg-step-kicker">Weekend schedule · All times Central</p>
            <div className="pool-grid">
              {RSVP_EVENTS.map((e) => {
                const w = whereLink(e.where);
                return (
                  <article key={e.key} className="pool-card">
                    <div className="pool-card-top">
                      <span>{e.when.split(" · ")[0]}</span>
                      <span>{e.when.split(" · ")[1]}</span>
                    </div>
                    {coach[e.key] && <span className="pool-badge">You&apos;re attending</span>}
                    <h2 className="pool-name">{e.label}</h2>
                    <dl className="pool-facts">
                      <div>
                        <dt>Where</dt>
                        <dd>
                          <a href={w.href} target="_blank" rel="noopener">
                            {w.label}
                          </a>
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="pool-event">
            <p className="reg-step-kicker">Your RSVP</p>
            <div className="reg-card">
              <p className="reg-fineprint">
                {coach.rsvpAt === null
                  ? "You haven't told us which events you're attending yet."
                  : going.length
                    ? `You're attending: ${going.map((e) => e.label).join(", ")}.`
                    : "You told us you can't make any of the weekend events."}
              </p>
              {coach.token && (
                <p style={{ marginTop: 16 }}>
                  <a className="btn btn-red" href={`/colleges/rsvp/${coach.token}`}>
                    {coach.rsvpAt === null ? "RSVP Now" : "Change My RSVP"}
                  </a>
                </p>
              )}
            </div>
          </div>

              </>
            }
          />

          <p className="reg-fineprint pool-foot">
            Questions on site? Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Signed in
            as {coach.email}. <a href="/api/coaches/logout">Sign out</a>.
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}
