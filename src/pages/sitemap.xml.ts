import type { APIRoute } from 'astro';
import { MAP_PATH, places } from '../game/places';

/** Every page, for search engines (public/robots.txt points here). */
export const GET: APIRoute = ({ site }) => {
  const urls = [...places.map((p) => p.path), MAP_PATH].map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
