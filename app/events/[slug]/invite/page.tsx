import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import TeamInviteForm from "@/components/TeamInviteForm";
import { cityShort, EVENTS, getEvent, stopLabel } from "@/data/events";

interface Props {
  params: { slug: string };
}

export function generateStaticParams() {
  return EVENTS.map((event) => ({ slug: event.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const event = getEvent(params.slug);
  if (!event) return {};
  const title = `Request a Team Invite — ${event.city} | College Flag Showcase Series`;
  const description = `The Showcase Tournament is invite-only. Tell us about your program to request an invite for ${event.city} (${stopLabel(event)}).`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/events/${event.slug}/invite`,
      images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
    robots: { index: false },
  };
}

export default function TeamInvitePage({ params }: Props) {
  const event = getEvent(params.slug);
  if (!event) notFound();
  const nextOpen = EVENTS.find((e) => !e.teamInviteClosed);

  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">
              {stopLabel(event)} — {event.city}
            </span>
            <h1 className="reg-title">Request a Team Invite</h1>
            <p>
              The Showcase Tournament is invite-only — a curated field so
              you&apos;re competing at the highest levels. Tell us about your
              program and we&apos;ll follow up by email.
            </p>
          </div>

          {event.teamInviteClosed ? (
            <div className="reg-card">
              <p className="reg-step-kicker">Registration is closed</p>
              <p className="reg-fineprint">
                Team invite requests for the Showcase Tournament at College
                Flag Showcase &ndash; {cityShort(event)} are closed.
                {nextOpen && (
                  <>
                    {" "}
                    To request an invite for a future event,{" "}
                    <a href={`/events/${nextOpen.slug}/invite`}>
                      start here
                    </a>
                    .
                  </>
                )}{" "}
                Questions? Email{" "}
                <a href="mailto:info@collegeflagshowcase.com">
                  info@collegeflagshowcase.com
                </a>
                .
              </p>
            </div>
          ) : (
          <TeamInviteForm
            events={EVENTS.filter((e) => !e.teamInviteClosed).map((e) => ({
              slug: e.slug,
              label: `${stopLabel(e)} — ${e.city}`,
            }))}
            defaultEventSlug={event.slug}
          />
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
