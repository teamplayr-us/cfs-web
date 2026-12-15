import type { MetadataRoute } from "next";
import { EVENTS } from "@/data/events";
import { albumSlugs } from "@/data/photos";

const BASE = "https://collegeflagshowcase.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE}/sponsors`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${BASE}/colleges`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${BASE}/guest-players`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${BASE}/terms`,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    },
    {
      url: `${BASE}/about`,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE}/film`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${BASE}/faq`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    ...EVENTS.map((event) => ({
      url: `${BASE}/events/${event.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...albumSlugs().map((slug) => ({
      url: `${BASE}/events/${slug}/photos`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
