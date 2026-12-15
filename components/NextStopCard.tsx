import { NEXT_STOP, stopLabel, TOURNAMENT_DISCOUNT_CENTS } from "@/data/events";
import { formatPrice } from "@/lib/format";

export default function NextStopCard() {
  return (
    <aside className="stop-card" aria-label="Next event">
      <div className="stop-card-top">
        <span>{NEXT_STOP.completed ? "Latest Event" : "Next Event"}</span>
        <span>{stopLabel(NEXT_STOP)}</span>
      </div>
      <div className="stop-card-body">
        {/* non-breaking spaces keep the city + state on one line, matching the source design */}
        <div className="stop-city">{NEXT_STOP.city.replace(/ /g, "\u00A0")}</div>
        <p className="stop-venue">{NEXT_STOP.venue}</p>
        {NEXT_STOP.details && (
          <dl className="stop-grid">
            <div className="stop-cell">
              <dt>Dates</dt>
              <dd>{NEXT_STOP.details.dates}</dd>
            </div>
            <div className="stop-cell">
              <dt>Divisions</dt>
              <dd>{NEXT_STOP.details.divisions}</dd>
            </div>
            {NEXT_STOP.completed ? (
              <div className="stop-cell" style={{ gridColumn: "1 / -1" }}>
                <dt>Status</dt>
                <dd>{NEXT_STOP.tag}</dd>
              </div>
            ) : NEXT_STOP.athleteReg ? (
              <>
                <div className="stop-cell">
                  <dt>Athlete Entry</dt>
                  {/* tournament-team discount floor — full price applies without a code */}
                  <dd>
                    Starting at{" "}
                    {formatPrice(
                      NEXT_STOP.athleteReg.priceCents -
                        TOURNAMENT_DISCOUNT_CENTS,
                    )}
                  </dd>
                </div>
                <div className="stop-cell">
                  <dt>Team Entry</dt>
                  <dd>{NEXT_STOP.details.teamEntry}</dd>
                </div>
              </>
            ) : (
              <>
                <div className="stop-cell">
                  <dt>Team Entry</dt>
                  <dd>{NEXT_STOP.details.teamEntry}</dd>
                </div>
                <div className="stop-cell">
                  <dt>Reg. Deadline</dt>
                  <dd>{NEXT_STOP.details.regDeadline}</dd>
                </div>
              </>
            )}
          </dl>
        )}
        <a
          className="btn btn-red"
          href={`/events/${NEXT_STOP.slug}${NEXT_STOP.completed ? "#photos" : ""}`}
        >
          {NEXT_STOP.completed ? "See the Photos" : "Event Details"}
        </a>
      </div>
    </aside>
  );
}
