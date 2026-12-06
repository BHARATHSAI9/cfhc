// the sitemap search engines read (robots.txt points them here). it's made at build time,
// so the date is always the day the site last went out. one entry per page: the home
// page and the gym clock. the 404 page stays out on purpose.
import type { APIRoute } from 'astro';

const PAGES = ['/', '/clock'];

export const GET: APIRoute = ({ site }) => {
  const built = new Date().toISOString().slice(0, 10);
  const entries = PAGES.map(
    (page) => `  <url>
    <loc>${new URL(page, site).href}</loc>
    <lastmod>${built}</lastmod>
  </url>`,
  ).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
