// astro settings for the site
import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
  // the real domain, used for things like canonical links and the sitemap later
  site: 'https://crossfithiteccity.com',
  // pages come out as clock.html instead of clock/index.html, so cloudflare serves
  // crossfithiteccity.com/clock as it is, without bouncing it to /clock/ first
  build: { format: 'file' },
  trailingSlash: 'never',
  // keeps each component's styles to that component without making its selectors
  // any stronger, so css rules win or lose exactly like they would in a plain css file
  scopedStyleStrategy: 'where',
  // the three fonts. astro downloads them from google when the site builds and serves
  // them from our own site, so visitors never wait on google. the css uses the
  // variables (var(--font-display) and friends), not the font names.
  fonts: [
    {
      // the big tall headings
      provider: fontProviders.google(),
      name: 'Bebas Neue',
      cssVariable: '--font-display',
      weights: [400],
      styles: ['normal'],
    },
    {
      // labels, buttons, the ticker and most short text
      provider: fontProviders.google(),
      name: 'Barlow Condensed',
      cssVariable: '--font-condensed',
      weights: [400, 600, 700],
      styles: ['normal', 'italic'],
      // the → arrows on the buttons aren't in this font. without this, astro's resized
      // arial stand-in draws them small and thin. with it, they come from the normal
      // system font like before.
      optimizedFallbacks: false,
    },
    {
      // longer body text
      provider: fontProviders.google(),
      name: 'Barlow',
      cssVariable: '--font-body',
      weights: [400],
      styles: ['normal'],
    },
  ],
});
