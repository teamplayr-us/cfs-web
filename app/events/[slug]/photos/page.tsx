import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import InterestCTA from "@/components/InterestCTA";
import PhotoAlbum from "@/components/PhotoAlbum";
import { albumFor, albumSlugs, PHOTO_CREDIT } from "@/data/photos";
import { cityShort, getEvent } from "@/data/events";

interface Props {
  params: { slug: string };
}

export const dynamicParams = false;

export function generateStaticParams() {
  return albumSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const event = getEvent(params.slug);
  const album = albumFor(params.slug);
  if (!event || !album) return {};
  const title = `${cityShort(event)} Photos — ${album.title} | College Flag Showcase Series`;
  const description = `${album.photos.length} photos from the ${album.title} at College Flag Showcase – ${cityShort(event)}. ${album.subtitle}.`;
  const cover = album.photos.find((p) => p.width > p.height) ?? album.photos[0];
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/events/${event.slug}/photos`,
      images: [{ url: cover.src, width: cover.width, height: cover.height }],
    },
    twitter: { title, description, images: [cover.src] },
  };
}

export default function AlbumPage({ params }: Props) {
  const event = getEvent(params.slug);
  const album = albumFor(params.slug);
  if (!event || !album) notFound();
  const city = cityShort(event);
  const credit = PHOTO_CREDIT[event.slug];

  return (
    <>
      <Nav />
      <section className="section album-head">
        <div className="wrap">
          <a className="album-back" href={`/events/${event.slug}`}>
            ← College Flag Showcase – {city}
          </a>
          <div className="section-head">
            <span className="eyebrow">
              College Flag Showcase – {city} · Full Album
            </span>
            <h2>{album.title}</h2>
            <p>
              {album.subtitle}. {album.photos.length} photos. Tap any photo to
              view it larger.
            </p>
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
          </div>
          <PhotoAlbum photos={album.photos} />
        </div>
      </section>
      <InterestCTA />
      <Footer />
    </>
  );
}
