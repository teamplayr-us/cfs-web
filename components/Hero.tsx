import NextStopCard from "./NextStopCard";
import { ATHLETE_REG_URL } from "@/data/links";
import {
  ATHLETE_REG_LIVE,
  cityShort,
  combineDay,
  NEXT_STOP,
} from "@/data/events";

export default function Hero() {
  return (
    <header className="hero" id="top">
      <div className="wrap hero-inner">
        <div>
          <span className="hero-badge">Girls National Recruiting Series</span>
          <h1>
            Ball Out.
            <br />
            Get Seen.
            <br />
            <em>Get Recruited.</em>
          </h1>
          <p className="hero-tag">
            <strong>
              College coaches are recruiting girls flag football players —
              this series puts you in front of them.
            </strong>{" "}
            Show off your skills in a combine, compete with your travel team
            in a tournament, and leave with verified results and film coaches
            can trust.
          </p>
          {NEXT_STOP.completed ? (
            <div className="hero-ctas">
              <div className="cta-stack">
                <span className="cta-kicker">Upcoming Events</span>
                <a className="btn btn-red" href="/interest">
                  Get Notified
                </a>
              </div>
              <div className="cta-stack">
                <span className="cta-kicker">
                  College Flag Showcase – {cityShort(NEXT_STOP)}
                </span>
                <a
                  className="btn btn-ghost-light"
                  href={`/events/${NEXT_STOP.slug}#photos`}
                >
                  See the Photos
                </a>
              </div>
            </div>
          ) : (
            <div className="hero-ctas">
              <div className="cta-stack">
                <span className="cta-kicker">
                  {ATHLETE_REG_LIVE && combineDay(NEXT_STOP)
                    ? `Combine & Camp · ${combineDay(NEXT_STOP)}`
                    : "Showcase Combine & Camp"}
                </span>
                {NEXT_STOP.athleteReg?.closed ? (
                  <span className="btn btn-soon">Registration Closed</span>
                ) : ATHLETE_REG_LIVE ? (
                  <a className="btn btn-red" href={ATHLETE_REG_URL}>
                    Register for {cityShort(NEXT_STOP)}
                  </a>
                ) : (
                  <span className="btn btn-soon">Registration Coming Soon</span>
                )}
              </div>
              <div className="cta-stack">
                <span className="cta-kicker">Showcase Tournament</span>
                {NEXT_STOP.teamInviteClosed ? (
                  <span className="btn btn-soon">Registration Closed</span>
                ) : (
                  <a
                    className="btn btn-ghost-light"
                    href={`/events/${NEXT_STOP.slug}/invite`}
                  >
                    Request a Team Invite
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <NextStopCard />
      </div>
    </header>
  );
}
