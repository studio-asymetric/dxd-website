import type { Job, Photo } from "@dxd/contract";
import { PROFESSIONS } from "./data.ts";

/**
 * Optional stock photos. With PHOTO_SOURCE=pexels + PEXELS_API_KEY, or PHOTO_SOURCE=unsplash +
 * UNSPLASH_ACCESS_KEY, each profession gets a small pool of photos fetched once at startup
 * and cached. Without keys, the curated DXD photos in apps/web/public/photos are used.
 */
const cache = new Map<string, Photo[]>();

async function fetchPool(query: string): Promise<Photo[]> {
  const src = process.env.PHOTO_SOURCE;
  if (src === "pexels" && process.env.PEXELS_API_KEY) {
    const r = await fetch(`https://api.pexels.com/v1/search?per_page=8&orientation=landscape&query=${encodeURIComponent(query)}`, {
      headers: { Authorization: process.env.PEXELS_API_KEY },
    });
    const d = (await r.json()) as { photos: { src: { large: string }; photographer: string; url: string }[] };
    return d.photos.map((p) => ({ url: p.src.large, credit: `${p.photographer} / Pexels`, creditUrl: p.url, source: "pexels" }));
  }
  if (src === "unsplash" && process.env.UNSPLASH_ACCESS_KEY) {
    const r = await fetch(`https://api.unsplash.com/search/photos?per_page=8&orientation=landscape&query=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` },
    });
    const d = (await r.json()) as { results: { urls: { regular: string }; user: { name: string; links: { html: string } } }[] };
    return d.results.map((p) => ({ url: p.urls.regular, credit: `${p.user.name} / Unsplash`, creditUrl: p.user.links.html, source: "unsplash" }));
  }
  return [];
}

export async function enrichPhotos(jobs: Job[]) {
  if (!process.env.PHOTO_SOURCE || process.env.PHOTO_SOURCE === "local") return;
  try {
    for (const p of PROFESSIONS) if (!cache.has(p.key)) cache.set(p.key, await fetchPool(p.photoQuery));
    jobs.forEach((j, i) => {
      const pool = cache.get(j.profession);
      if (pool?.length) j.photo = pool[i % pool.length];
    });
    console.log("stock photos loaded from", process.env.PHOTO_SOURCE);
  } catch (e) {
    console.error("stock photo fetch failed, keeping local photos", e);
  }
}
