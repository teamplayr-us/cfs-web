import Image from "next/image";
import type { EventPhoto } from "@/data/photos";

/** Photo grid: portrait shots fill one cell, landscape shots span two.
 *  Each photo links to the full-size file. */
export default function PhotoGallery({
  photos,
  credit,
}: {
  photos: EventPhoto[];
  /** Photographer's Instagram handle, without the @ */
  credit?: string;
}) {
  return (
    <>
    <div className="photo-grid">
      {photos.map((p, i) => {
        const wide = p.width > p.height;
        return (
          <a
            key={p.src}
            href={p.src}
            target="_blank"
            rel="noreferrer"
            className={`photo-cell${wide ? " photo-wide" : ""}`}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes={
                wide
                  ? "(max-width: 640px) 100vw, (max-width: 1100px) 66vw, 760px"
                  : "(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 380px"
              }
              priority={i < 2}
            />
          </a>
        );
      })}
    </div>
    {credit && (
      <p className="photo-credit">
        Photos by{" "}
        <a
          href={`https://www.instagram.com/${credit}/`}
          target="_blank"
          rel="noreferrer"
        >
          @{credit}
        </a>
      </p>
    )}
    </>
  );
}
