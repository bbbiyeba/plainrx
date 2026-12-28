/** Vercel sets this to the site's public address, which link previews and the sitemap need. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = host ? `https://${host}` : "http://localhost:3000";
