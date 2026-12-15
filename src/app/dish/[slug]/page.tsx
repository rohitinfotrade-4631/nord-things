import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb, mapMenuItemRow } from "@/lib/db";
import { PageShell } from "@/components/PageShell";
import { DishPageClient } from "@/components/DishPageClient";

export const dynamic = "force-dynamic";

function findDishBySlug(slug: string) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT m.*, c.name as category_name, c.slug as category_slug
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       WHERE m.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? mapMenuItemRow(row) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dish = findDishBySlug(slug);
  if (!dish) {
    return { title: "Dish Not Found" };
  }

  const priceText = `₹${Math.round(dish.price).toLocaleString("en-IN")}`;
  const title = `${dish.name} (${priceText}) — NORD THINGS`;
  const description = dish.full_description || dish.description;
  const imageUrl = dish.image_url || "/opengraph-image";

  return {
    title,
    description,
    openGraph: {
      type: "website",
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 900,
          alt: dish.name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function DishDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dish = findDishBySlug(slug);
  if (!dish) notFound();

  return (
    <PageShell>
      <DishPageClient dish={dish} />
    </PageShell>
  );
}
