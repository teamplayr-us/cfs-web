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

// ── Full albums ───────────────────────────────────────────────────────────
// Every photo from a shoot, shown at /events/<slug>/photos. Full-size files
// sit beside the curated ones (dallas-NNN.jpg, 1800px); grid thumbnails are
// pre-sized in thumbs/ (720px) and served as-is, so the album doesn't run
// the whole album through the image optimizer. Dallas album = Friday's Showcase
// Combine & Camp only (all camp athletes, media release signed). The weekend
// shoot also covers non-series teams, so tournament photos get added only
// once the photographer shares the ISI games.

export interface AlbumPhoto {
  n: number;
  src: string;
  thumb: string;
  width: number;
  height: number;
  alt: string;
}

export interface EventAlbum {
  title: string;
  subtitle: string;
  photos: AlbumPhoto[];
}

/** [photo number, width, height] of the full-size file */
const DALLAS_FRIDAY: [number, number, number][] = [
    [1, 1440, 1800],
    [2, 1440, 1800],
    [3, 1440, 1800],
    [4, 1440, 1800],
    [5, 1800, 1200],
    [6, 1440, 1800],
    [7, 1440, 1800],
    [8, 1800, 1440],
    [9, 1440, 1800],
    [10, 1440, 1800],
    [11, 1440, 1800],
    [12, 1440, 1800],
    [13, 1440, 1800],
    [14, 1440, 1800],
    [15, 1440, 1800],
    [16, 1440, 1800],
    [17, 1440, 1800],
    [18, 1440, 1800],
    [19, 1440, 1800],
    [20, 1440, 1800],
    [21, 1440, 1800],
    [22, 1440, 1800],
    [23, 1800, 1200],
    [24, 1440, 1800],
    [25, 1440, 1800],
    [26, 1200, 1800],
    [27, 1440, 1800],
    [28, 1440, 1800],
    [29, 1200, 1800],
    [30, 1440, 1800],
    [31, 1440, 1800],
    [32, 1800, 1440],
    [33, 1440, 1800],
    [34, 1800, 1200],
    [35, 1200, 1800],
    [36, 1440, 1800],
    [37, 1440, 1800],
    [38, 1440, 1800],
    [131, 1440, 1800], // added Dec 16 (photographer's late add, shown next to its check-in neighbors)
    [39, 1440, 1800],
    [40, 1440, 1800],
    [41, 1440, 1800],
    [42, 1440, 1800],
    [43, 1800, 1440],
    [44, 1800, 1440],
    [45, 1440, 1800],
    [46, 1440, 1800],
    [47, 1440, 1800],
    [48, 1440, 1800],
    [49, 1800, 1200],
    [50, 1800, 1440],
    [51, 1440, 1800],
    [52, 1440, 1800],
    [53, 1440, 1800],
    [54, 1440, 1800],
    [55, 1440, 1800],
    [56, 1440, 1800],
    [57, 1440, 1800],
    [58, 1440, 1800],
    [59, 1440, 1800],
    [60, 1440, 1800],
    [61, 1440, 1800],
    [62, 1440, 1800],
    [63, 1440, 1800],
    [64, 1440, 1800],
    [65, 1440, 1800],
    [66, 1440, 1800],
    [67, 1440, 1800],
    [68, 1440, 1800],
    [69, 1440, 1800],
    [70, 1440, 1800],
    [71, 1200, 1800],
    [72, 1440, 1800],
    [73, 1440, 1800],
    [74, 1440, 1800],
    [75, 1440, 1800],
    [76, 1440, 1800],
    [77, 1440, 1800],
    [78, 1440, 1800],
    [79, 1200, 1800],
    [80, 1440, 1800],
    [81, 1440, 1800],
    [82, 1440, 1800],
    [83, 1440, 1800],
    [84, 1440, 1800],
    [85, 1440, 1800],
    [86, 1440, 1800],
    [87, 1440, 1800],
    [88, 1440, 1800],
    [89, 1440, 1800],
    [90, 1440, 1800],
    [91, 1440, 1800],
    [92, 1200, 1800],
    [93, 1440, 1800],
    [94, 1200, 1800],
    [95, 1200, 1800],
    [96, 1440, 1800],
    [97, 1440, 1800],
    [98, 1440, 1800],
    [99, 1440, 1800],
    [100, 1440, 1800],
    [101, 1440, 1800],
    [102, 1440, 1800],
    [103, 1440, 1800],
    [104, 1440, 1800],
    [105, 1440, 1800],
    [106, 1440, 1800],
    [107, 1440, 1800],
    [108, 1440, 1800],
    [109, 1440, 1800],
    [110, 1440, 1800],
    [111, 1440, 1800],
    [112, 1440, 1800],
    [113, 1440, 1800],
    [114, 1440, 1800],
    [115, 1440, 1800],
    [116, 1440, 1800],
    [117, 1440, 1800],
    [118, 1440, 1800],
    [119, 1440, 1800],
    [120, 1800, 1200],
    [121, 1200, 1800],
    [122, 1800, 1013],
    [123, 1440, 1800],
    [124, 1800, 1200],
    [125, 1800, 1200],
    [126, 1800, 1200],
    [127, 1800, 1440],
    [128, 1800, 1440],
    [129, 1800, 1440],
    [130, 1800, 1440],
];

const curatedAlt = new Map(
  (EVENT_PHOTOS["mckinney-tx"] ?? []).map((p) => [p.src, p.alt]),
);

const ALBUMS: Record<string, EventAlbum> = {
  "mckinney-tx": {
    title: "Showcase Combine & Camp",
    subtitle: "Friday, December 11, 2026 · Craig Ranch Sports Complex, McKinney",
    photos: DALLAS_FRIDAY.map(([n, width, height]) => {
      const id = String(n).padStart(3, "0");
      const src = `/photos/dallas-2026/dallas-${id}.jpg`;
      return {
        n,
        src,
        thumb: `/photos/dallas-2026/thumbs/dallas-${id}.jpg`,
        width,
        height,
        alt:
          curatedAlt.get(src) ??
          `Showcase Combine & Camp at College Flag Showcase – Dallas, photo ${n}`,
      };
    }),
  },
};

export const albumFor = (slug: string): EventAlbum | undefined => ALBUMS[slug];
export const albumSlugs = (): string[] => Object.keys(ALBUMS);
