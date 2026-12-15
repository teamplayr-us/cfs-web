import PhotoGallery from "./PhotoGallery";
import { PHOTO_CREDIT, photosFor } from "@/data/photos";
import { EVENTS } from "@/data/events";

// Homepage photo band: a few frames from the most recent event, linking to
// its full gallery on the event page.
const SLUG = "mckinney-tx";
const PICKS = [
  "/photos/dallas-2026/dallas-126.jpg",
  "/photos/dallas-2026/dallas-110.jpg",
  "/photos/dallas-2026/dallas-029.jpg",
  "/photos/dallas-2026/dallas-097.jpg",
  "/photos/dallas-2026/dallas-120.jpg",
  "/photos/dallas-2026/dallas-118.jpg",
];

export default function FromTheField() {
  const event = EVENTS.find((e) => e.slug === SLUG);
  const photos = photosFor(SLUG).filter((p) => PICKS.includes(p.src));
  if (!event || photos.length === 0) return null;
  photos.sort((a, b) => PICKS.indexOf(a.src) - PICKS.indexOf(b.src));

  return (
    <section className="section" id="photos">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">From the Field</span>
          <h2>College Flag Showcase – Dallas</h2>
          <p>
            The Showcase Combine &amp; Camp at {event.venue},{" "}
            {event.athleteReg?.combineDate}.
          </p>
        </div>
        <PhotoGallery photos={photos} credit={PHOTO_CREDIT[SLUG]} />
        <p className="photo-more">
          <a className="btn btn-ghost" href={`/events/${SLUG}#photos`}>
            See the Dallas Photos
          </a>
        </p>
      </div>
    </section>
  );
}
