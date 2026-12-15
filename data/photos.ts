// Event photography shown on the site. Files live in public/photos/<event>/
// (resized to 1800px on the long edge, metadata stripped). The full shoot
// stays in the photographer's Drive folder; only a curated set ships here.
//
// Dallas photos are from Friday's Showcase Combine & Camp — every athlete
// pictured signed the camp waiver's media release. Don't add tournament-only
// athletes' close-ups without confirming their release, and never name
// athletes in alt text or captions here.

export interface EventPhoto {
  src: string;
  width: number;
  height: number;
  alt: string;
}

const d = (n: string, width: number, height: number, alt: string): EventPhoto => ({
  src: `/photos/dallas-2026/dallas-${n}.jpg`,
  width,
  height,
  alt,
});

export const EVENT_PHOTOS: Record<string, EventPhoto[]> = {
  "mckinney-tx": [
    d("126", 1800, 1200, "Showcase Combine & Camp athletes and staff together on the field under the lights"),
    d("120", 1800, 1200, "Quarterback releasing a pass during the evening session as spectators watch"),
    d("110", 1440, 1800, "Receiver extending for a high catch near the sideline"),
    d("029", 1200, 1800, "Athlete on the testing platform during combine performance testing"),
    d("112", 1440, 1800, "Athlete cutting during a drill as others wait their turn"),
    d("097", 1440, 1800, "College coaches with event credentials talking on the sideline"),
    d("118", 1440, 1800, "Ball carrier running upfield during the evening session"),
    d("037", 1440, 1800, "Athlete being measured for height at combine check-in"),
    d("062", 1440, 1800, "Athlete driving out of a drill in front of the International Superflag Invitational banner"),
    d("105", 1440, 1800, "College coach in a red polo watching athletes on the field"),
    d("114", 1440, 1800, "Athlete setting up over the ball in a drill as a coach looks on"),
    d("054", 1440, 1800, "Testing staff reviewing results with an athlete at a timing station"),
    d("074", 1440, 1800, "Athlete sprinting through a timed run"),
    d("101", 1440, 1800, "College coach with an event credential following the action"),
    d("096", 1440, 1800, "Black-and-white motion shot of an athlete exploding out of a sprint start"),
    d("023", 1800, 1200, "Three athletes holding their camp bags in front of the event banner"),
    d("025", 1440, 1800, "College Flag Showcase Series lanyards ready at check-in"),
    d("128", 1800, 1440, "Top performer award presented on the field after the evening session"),
    d("125", 1800, 1200, "Athletes gathered on the field under the lights at the close of the night"),
  ],
};

export const photosFor = (slug: string): EventPhoto[] => EVENT_PHOTOS[slug] ?? [];

/** Photographer credit per event (Instagram handle, no @). Founder, Dec 15 2026. */
export const PHOTO_CREDIT: Record<string, string> = {
  "mckinney-tx": "hmskcontent",
};
