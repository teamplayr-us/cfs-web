import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import RegistrationForm from "@/components/RegistrationForm";
import { countRegistrationsBySize } from "@/lib/airtable";
import { soldOutSizes } from "@/lib/registration";
import {
  EVENTS,
  getEvent,
  stopLabel,
  cityShort,
} from "@/data/events";

interface Props {
  params: { slug: string };
}

// Live shirt inventory: re-render at most once a minute.
export const revalidate = 60;

export function generateStaticParams() {
  return EVENTS.map((event) => ({ slug: event.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const event = getEvent(params.slug);
  if (!event) return {};
  const title = `Athlete Registration — ${event.city} | College Flag Showcase Series`;
  const description = `Register an athlete for the Showcase Combine & Camp at ${event.city} (${stopLabel(event)}).`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/events/${event.slug}/register`,
      images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
    robots: { index: false },
  };
}

export default async function RegisterPage({ params }: Props) {
  const event = getEvent(params.slug);
  if (!event) notFound();
  const soldOut = soldOutSizes(
    event.athleteReg?.open
      ? await countRegistrationsBySize(event.slug).catch(() => null)
      : null,
  );

  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">
              {stopLabel(event)} — {event.city}
            </span>
            <h1 className="reg-title">
              Athlete Registration — {event.city.split(",")[0]}
            </h1>
            <p>
              Showcase Combine &amp; Camp at {event.venue},{" "}
              {event.athleteReg?.combineDate ?? event.details?.dates}
              {event.athleteReg?.combineStartTime &&
              event.athleteReg?.combineEndTime
                ? `, ${event.athleteReg.combineStartTime} – ${event.athleteReg.combineEndTime}`
                : ""}
              . This registration is for {stopLabel(event)} in {event.city}{" "}
              only. Individual registration, no team required. Takes about two
              minutes.
            </p>
          </div>

          {event.athleteReg?.open ? (
            <RegistrationForm
              eventSlug={event.slug}
              city={event.city}
              stopLabel={stopLabel(event)}
              venue={event.venue}
              dates={
                event.athleteReg.combineDate ??
                event.details?.dates ??
                event.date
              }
              time={
                event.athleteReg.combineStartTime &&
                event.athleteReg.combineEndTime
                  ? `${event.athleteReg.combineStartTime} – ${event.athleteReg.combineEndTime}`
                  : "TBD"
              }
              priceCents={event.athleteReg.priceCents}
              soldOut={soldOut}
            />
          ) : event.athleteReg?.closed ? (
            <div className="reg-card">
              <p className="reg-step-kicker">Registration is closed</p>
              <p className="reg-fineprint">
                Registration for the Showcase Combine &amp; Camp at College
                Flag Showcase &ndash; {cityShort(event)} is closed. Questions? Email{" "}
                <a href="mailto:info@collegeflagshowcase.com">
                  info@collegeflagshowcase.com
                </a>
                .
              </p>
            </div>
          ) : (
            <div className="reg-card">
              <p className="reg-step-kicker">Registration opens soon</p>
              <p className="reg-fineprint">
                Athlete registration for this stop isn&apos;t open yet. Want a
                heads-up when it is?{" "}
                <a href="/interest">Get on the list</a>.
              </p>
            </div>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
