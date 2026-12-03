// astro settings for the site. for now everything lives in public/ and gets
// copied to the build as is, so the site looks exactly like before.
import { defineConfig } from 'astro/config';

export default defineConfig({
  // the real domain, used for things like canonical links and the sitemap later
  site: 'https://crossfithiteccity.com',
});
