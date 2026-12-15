"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AlbumPhoto } from "@/data/photos";

/** Full-album grid with a tap-to-open viewer (arrows, swipe, Esc).
 *  Thumbnails are pre-sized files, loaded lazily. */
export default function PhotoAlbum({ photos }: { photos: AlbumPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const total = photos.length;

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) =>
      setOpen((i) => (i === null ? i : (i + d + total) % total)),
    [total],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, step]);

  // Warm the neighbors so next/previous feel instant.
  useEffect(() => {
    if (open === null) return;
    [1, -1].forEach((d) => {
      const img = new window.Image();
      img.src = photos[(open + d + total) % total].src;
    });
  }, [open, photos, total]);

  const cur = open === null ? null : photos[open];

  return (
    <>
      <div className="album-grid">
        {photos.map((p, i) => (
          <button
            key={p.n}
            type="button"
            className="album-cell"
            onClick={() => setOpen(i)}
            aria-label={`Open photo ${i + 1} of ${total}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.thumb}
              alt={p.alt}
              width={p.width > p.height ? 720 : Math.round((720 * p.width) / p.height)}
              height={p.width > p.height ? Math.round((720 * p.height) / p.width) : 720}
              loading={i < 8 ? "eager" : "lazy"}
              decoding="async"
            />
          </button>
        ))}
      </div>

      {cur && open !== null && (
        <div
          className="album-viewer"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo ${open + 1} of ${total}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
          }}
        >
          <div className="album-bar">
            <span className="album-count">
              {open + 1} / {total}
            </span>
            <a className="album-full" href={cur.src} target="_blank" rel="noreferrer">
              Full Size
            </a>
            <button type="button" className="album-close" onClick={close} aria-label="Close">
              ✕
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={cur.src} className="album-photo" src={cur.src} alt={cur.alt} />
          <button
            type="button"
            className="album-nav album-prev"
            onClick={() => step(-1)}
            aria-label="Previous photo"
          >
            ‹
          </button>
          <button
            type="button"
            className="album-nav album-next"
            onClick={() => step(1)}
            aria-label="Next photo"
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
