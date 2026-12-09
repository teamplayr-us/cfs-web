import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { EVENTS } from "@/data/events";
import { CONTACT_EMAIL } from "@/data/links";

// Field map + weekend agenda for College Flag Showcase – Dallas
// (collegeflagshowcase.com/colleges/dallas). The QR code on the back of the
// coach credentials points here. Facts: data/events.ts, lib/coachRsvp.ts,
// founder Dec 9 2026 (credential pickup, Field 9 + Camp Check-in, Sheraton
// address, tent rules, credential covers the gate fee).

export const metadata: Metadata = {
  title: "Field Map & Weekend Agenda – Dallas | College Flag Showcase Series",
  robots: { index: false, follow: false },
};

const EVENT = EVENTS.find((e) => e.slug === "mckinney-tx")!;
const VENUE = EVENT.venue;
const VENUE_ADDRESS = EVENT.venueAddress ?? "";
const SHERATON = "Sheraton McKinney Hotel";
const SHERATON_ADDRESS = "1900 Gateway Blvd, McKinney, TX 75070";

const mapLink = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

const AGENDA = [
  {
    day: "Friday, Dec 11",
    time: "3:00–5:30 PM",
    name: "Showcase Combine & Camp",
    where: `${VENUE} · Field 9`,
    address: VENUE_ADDRESS,
  },
  {
    day: "Friday, Dec 11",
    time: "7:00–8:30 PM",
    name: "Coaches Welcome Event",
    where: SHERATON,
    address: SHERATON_ADDRESS,
  },
  {
    day: "Saturday, Dec 12",
    time: "8:00 AM–4:00 PM",
    name: "Showcase Tournament",
    where: VENUE,
    address: VENUE_ADDRESS,
  },
  {
    day: "Sunday, Dec 13",
    time: "8:00 AM–4:00 PM",
    name: "Showcase Tournament",
    where: VENUE,
    address: VENUE_ADDRESS,
  },
];

export default function DallasWeekendPage() {
  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">College Flag Showcase – Dallas · Dec 11–13, 2026</span>
            <h1 className="reg-title">Field Map &amp; Weekend Agenda</h1>
            <p>
              Everything for the weekend at {VENUE} in McKinney. All times
              Central.
            </p>
          </div>

          <div className="pool-event">
            <p className="reg-step-kicker">Weekend agenda · All times Central</p>
            <div className="pool-grid">
              {AGENDA.map((a) => (
                <article key={a.day + a.time} className="pool-card">
                  <div className="pool-card-top">
                    <span>{a.day}</span>
                    <span>{a.time}</span>
                  </div>
                  <h2 className="pool-name">{a.name}</h2>
                  <dl className="pool-facts">
                    <div>
                      <dt>Where</dt>
                      <dd>
                        <a href={mapLink(a.address)} target="_blank" rel="noopener">
                          {a.where} · {a.address}
                        </a>
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </div>

          <div className="pool-event">
            <p className="reg-step-kicker">Field map</p>
            <a href="/venue-map-dallas.pdf" className="venue-map-link">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/venue-map-dallas.png"
                alt={`Venue map of ${VENUE}: parking, Camp Check-in at the Field 9 west-side gate, Team Check-in by the main gate, Fields 9 to 12, the Fan Zone and College Row`}
                className="venue-map-img"
              />
            </a>
            <p className="reg-fineprint" style={{ marginTop: 10 }}>
              Tap the map to open the full-size PDF.
            </p>
          </div>

          <div className="pool-event">
            <p className="reg-step-kicker">College coach credentials</p>
            <div className="reg-card">
              <ul className="weekend-list">
                <li>
                  <b>Friday from 2:00 PM</b> at Camp Check-in, the west-side gate
                  at Field 9.
                </li>
                <li>
                  <b>Saturday from 8:00 AM</b> at Team Check-in, next to the main
                  gate.
                </li>
              </ul>
              <p className="reg-fineprint" style={{ marginTop: 12 }}>
                Your credential gives you sideline access all weekend and covers
                the venue gate fee.
              </p>
            </div>
          </div>

          <div className="pool-event">
            <p className="reg-step-kicker">College Row</p>
            <div className="reg-card">
              <p className="reg-fineprint">
                If you requested College Row tent space, please bring your own
                tent, chairs, tables and weights to secure your tent. Stakes are
                not allowed.
              </p>
            </div>
          </div>

          <div className="pool-event">
            <p className="reg-step-kicker">Your athlete recruiting package</p>
            <div className="reg-card">
              <p className="reg-fineprint">
                Look up the athletes at the event, save the ones you like and
                request contact with their families in the College Coach Hub.
              </p>
              <p style={{ marginTop: 16 }}>
                <a className="btn btn-red" href="/colleges/hub">
                  Open the College Coach Hub
                </a>
              </p>
            </div>
          </div>

          <p className="reg-fineprint pool-foot">
            Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}
