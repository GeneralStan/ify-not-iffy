/**
 * Sitemap for search engines (listed in public/robots.txt): Home, Playground, About and every
 * published case study. Coming Soon studies have no page, so they are left out, as are /work/
 * (a redirect to Home) and /tokens/ (internal).
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const studies = (await getCollection('work')).filter((s) => !s.data.comingSoon);
  const paths = ['/', '/playground/', '/about/', ...studies.map((s) => `/work/${s.id}/`)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
