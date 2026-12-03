// astro settings for the site
import { defineConfig } from 'astro/config';

export default defineConfig({
  // the real domain, used for things like canonical links and the sitemap later
  site: 'https://crossfithiteccity.com',
  // keeps each component's styles to that component without making its selectors
  // any stronger, so css rules win or lose exactly like they would in a plain css file
  scopedStyleStrategy: 'where',
});
