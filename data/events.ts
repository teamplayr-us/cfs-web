// Tour event data for the 2026–27 season.
// Edit this file to add/update stops — the tour list, the hero "Next Stop"
// card, and each /events/[slug] page render whatever is here. Shaped so it
// can later be swapped for an Airtable API call returning TourEvent[].

export interface TourEvent {
  /** URL slug for the event page, e.g. "mckinney-tx" → /events/mckinney-tx */
  slug: string;
  /** Two-digit stop number as displayed, e.g. "01" */
  number: string;
  city: string;
  venue: string;
  /** Full street address — shown in confirmation emails and pages */
  venueAddress?: string;
  /** Display date for the tour list, e.g. "DEC 2026" */
  date: string;
  /** Status tag label, e.g. "Registration Open" / "Announcing" */
  tag: string;
  /** Renders the tag in the live (red) style when true */
  live?: boolean;
  /** The event has happened. Registration buttons become "Event Completed",
   * the event drops out of sign-up forms (coach credentials, guest pool,
   * interest), and the home page points people to the next event list. */
  completed?: boolean;
  /** Showcase Tournament team invite requests have closed for this stop
   * (buttons read "Registration Closed"; the invite page and API refuse it). */
  teamInviteClosed?: boolean;
  /** PRIVATE Zorts registration URL for this stop's Showcase Tournament.
   * The tournament is invite-only: this link is sent directly to approved
   * teams and is never rendered on the public site. */
  zortsUrl?: string;
  /** Record ID of this event in the Airtable Events table — ties CRM
   * Opportunities (coach access) to this site event (guest pool). */
  airtableEventId?: string;
  /** Native athlete (Combine & Camp) registration for this stop.
   * Omit until the stop takes athlete registrations. `open: false` shows a
   * "registration opens soon" page at /events/[slug]/register. */
  athleteReg?: {
    open: boolean;
    /** Registration has ended for this stop (shows "Registration Closed"
     * instead of "opens soon"). Set together with open: false. */
    closed?: boolean;
    /** Price in cents, charged via Stripe Checkout */
    priceCents: number;
    /** The day(s) the Combine & Camp actually runs — often a subset of the
     * full stop dates (e.g. combine Dec 11 within a Dec 11–13 stop). Shown
     * in the registration flow instead of the full stop dates. */
    combineDate?: string;
    /** Combine start/end times, e.g. "9:00 AM". Registration shows
     * "TBD" until both are set. */
    combineStartTime?: string;
    combineEndTime?: string;
    /** Optional cap on paid registrations; checkout closes when reached */
    capacity?: number;
  };
  /** Proof line for an established event this one runs alongside.
   * NOTE: anchor events are separate events CFS layers on top of. The
   * International Superflag Invitational is operated by 5v5 Sports
   * (founded by CFS team members Monty Holloway and Amanda Newman), but
   * the series itself is independent — copy may credit 5v5 Sports as the
   * anchor event's operator, never as the producer of CFS. */
  anchorEvent?: {
    name: string;
    /** Approved short form for second mentions — e.g. "the ISI" for the
     * International Superflag Invitational. Never "the Invitational". */
    abbr: string;
    /** e.g. "60+ elite teams in 2025" */
    stat: string;
  };
  /** Full event details — omit until announced; the event page and the
   * Next Stop card show them when present */
  details?: {
    /** Full stop dates, e.g. "Dec 11–13, 2026" */
    dates: string;
    /** The days the tournament runs, when it differs from the full stop
     * dates (e.g. tournament Dec 12–13 within a Dec 11–13 stop). Falls
     * back to `dates` on the event page schedule. */
    tournamentDates?: string;
    /** Tournament game hours, e.g. "Sat 8 AM–4 PM · Sun 8 AM–4 PM" */
    gameHours?: string;
    divisions: string;
    teamEntry: string;
    regDeadline: string;
    /** Set when the Friday-night Coaches Welcome Event is confirmed for
     * this event; shown on the event page weekend agenda. */
    coachWelcome?: { time: string; venue: string };
  };
}

export const EVENTS: TourEvent[] = [
  {
    slug: "mckinney-tx",
    number: "01",
    city: "Dallas, TX",
    venue: "Craig Ranch Sports Complex",
    // ISI travel packet (agents/ISI-DALLAS.md)
    venueAddress: "6375 Collin McKinney Parkway, McKinney, TX 75070",
    airtableEventId: "recYOOvpLUVQqCLWj",
    date: "DEC 2026",
    // Completed Dec 13, 2026 (founder, Dec 15 2026)
    tag: "Completed",
    completed: true,
    teamInviteClosed: true, // founder, Dec 10 2026
    athleteReg: {
      // Closed then re-opened Dec 10, 2026; closed for good after the event
      open: false,
      closed: true,
      // $175 standard; TOURNAMENT_DISCOUNT_CODE takes $50 off for athletes
      // on Showcase Tournament teams (validated server-side in /api/checkout)
      priceCents: 17500,
      combineDate: "Dec 11, 2026",
      combineStartTime: "3:00 PM",
      combineEndTime: "5:30 PM",
    },
    anchorEvent: {
      name: "International Superflag Invitational",
      abbr: "the ISI",
      stat: "60+ elite teams in 2025",
    },
    details: {
      dates: "Dec 11–13, 2026",
      // Confirmed by the ISI travel packet (agents/ISI-DALLAS.md)
      tournamentDates: "Dec 12–13, 2026",
      // Founder, Oct 16 2026
      gameHours: "Sat 8 AM–4 PM · Sun 8 AM–4 PM",
      divisions: "12U · 14U · 16U · 18U",
      teamEntry: "$550",
      regDeadline: "Nov 22, 2026",
      // Founder, Oct 16 2026
      coachWelcome: { time: "7:00–8:30 PM", venue: "Sheraton McKinney Hotel" },
    },
  },
  {
    slug: "charlotte-nc",
    number: "02",
    city: "Charlotte, NC",
    venue: "Venue announcing soon",
    date: "JAN 2027",
    tag: "Announcing",
  },
  {
    slug: "phoenix-az",
    number: "03",
    city: "Phoenix, AZ",
    venue: "Venue announcing soon",
    date: "FEB 2027",
    tag: "Announcing",
  },
  {
    slug: "seattle-wa",
    number: "04",
    city: "Seattle, WA",
    venue: "Venue announcing soon",
    date: "APR 2027",
    tag: "Announcing",
  },
  {
    slug: "southern-california",
    number: "05",
    city: "Southern California",
    venue: "Venue announcing soon",
    date: "MAY 2027",
    tag: "Announcing",
  },
  {
    slug: "ohio",
    number: "06",
    city: "Ohio",
    venue: "Venue announcing soon",
    date: "JUN 2027",
    tag: "Announcing",
  },
  {
    slug: "boston-ma",
    number: "07",
    city: "Boston, MA",
    venue: "Venue announcing soon",
    date: "JUL 2027",
    tag: "Announcing",
  },
  {
    slug: "tampa-fl",
    number: "08",
    city: "Tampa, FL",
    venue: "Venue announcing soon",
    date: "SEP 2027",
    tag: "Announcing",
  },
  {
    slug: "nashville-tn",
    number: "09",
    city: "Nashville, TN",
    venue: "Venue announcing soon",
    date: "OCT 2027",
    tag: "Announcing",
  },
  {
    slug: "atlanta-ga",
    number: "10",
    city: "Atlanta, GA",
    venue: "Venue announcing soon",
    date: "DEC 2027",
    tag: "Announcing",
  },
];

/** Public athlete-registration switch. While false, every "Register as an
 * Athlete" button renders as a disabled "Registration Coming Soon" state so
 * the site can take traffic without taking registrations. The
 * /events/[slug]/register pages themselves stay live (they're noindex and
 * not in the sitemap) so checkout can still be tested by direct URL.
 * Flip to true to open registration publicly. */
export const ATHLETE_REG_LIVE = true;

/** Tournament-team athlete discount, in cents — $50 off the Combine & Camp
 * price with the code from a team's tournament invite (validated against
 * TOURNAMENT_DISCOUNT_CODE in /api/checkout). Display copy shows the
 * discounted price as "Starting at …". */
export const TOURNAMENT_DISCOUNT_CENTS = 5000;

// Which event the hero "Next Stop" card features.
export const NEXT_STOP_SLUG = "mckinney-tx";

export const NEXT_STOP: TourEvent = EVENTS.find(
  (e) => e.slug === NEXT_STOP_SLUG,
)!;

export function getEvent(slug: string): TourEvent | undefined {
  return EVENTS.find((e) => e.slug === slug);
}

/** Display label like "Event 01" */
export function stopLabel(event: TourEvent): string {
  return `Event ${event.number}`;
}

/** Short city for buttons: "Dallas, TX" → "Dallas". */
export function cityShort(event: TourEvent): string {
  return event.city.split(",")[0];
}

/** Combine day without the year for buttons: "Dec 11, 2026" → "Dec 11". */
export function combineDay(event: TourEvent): string | undefined {
  return event.athleteReg?.combineDate?.replace(/,\s*\d{4}$/, "");
}

/** Status tag as displayed: an event whose registration is configured open
 * still shows "Coming Soon" until ATHLETE_REG_LIVE flips on. */
export function displayTag(event: TourEvent): string {
  if (event.athleteReg?.open && !ATHLETE_REG_LIVE) return "Coming Soon";
  return event.tag;
}
