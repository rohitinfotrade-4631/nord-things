import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://nord-things.vercel.app";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/menu`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/reservation`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/our-story`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/gallery`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_URL}/qr-menu`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
  ];

  try {
    const db = getDb();
    const dishes = db
      .prepare("SELECT slug, created_at FROM menu_items WHERE is_available = 1")
      .all() as { slug: string; created_at: string }[];

    const dishEntries: MetadataRoute.Sitemap = dishes.map((d) => ({
      url: `${SITE_URL}/dish/${encodeURIComponent(d.slug)}`,
      lastModified: d.created_at ? new Date(d.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticPages, ...dishEntries];
  } catch {
    return staticPages;
  }
}
