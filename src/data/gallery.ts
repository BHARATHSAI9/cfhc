// checks gallery.json when the site builds. if a photo is missing, listed twice, has no
// alt text, a typo in a field name or a badly written focus point, the build stops and
// says exactly where. the order in gallery.json is the order on the page.
import type { ImageMetadata } from 'astro';
import { z } from 'astro/zod';
import raw from './gallery.json';

// every photo in src/assets/gallery, keyed by file name like "cfhc-551.jpg"
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/gallery/*.{jpg,jpeg,png,webp}', { eager: true });
const images = new Map(Object.entries(files).map(([path, mod]) => [path.replace('../assets/gallery/', ''), mod.default]));

// "50% 40%" means the important bit is halfway across and 40% of the way down.
// when a photo gets cropped (like a wide photo on a tall phone screen) that spot stays in view.
const percent = '(100|[1-9]?[0-9])%';
const focusPoint = new RegExp(`^${percent} ${percent}$`);

const photo = z
  .strictObject({
    // the file inside src/assets/gallery
    photo: z.string().refine((p) => images.has(p), {
      error: (issue) => `no photo at src/assets/gallery/${issue.input}`,
    }),
    // hero: one of these is picked at random for the top of the page, a different one each load
    // gallery: the photo wall
    // anywhere: free for the design to use in other sections
    spot: z.enum(['hero', 'gallery', 'anywhere']),
    // what's in the photo, for screen readers and when it can't load
    alt: z.string().min(10, 'describe the photo in a few words, for people who can\'t see it'),
    focus: z
      .string()
      .regex(focusPoint, 'write the focus like "50% 40%" (across, then down)')
      .default('50% 50%'),
    // only for the photo wall: "big" takes 2 x 2 tiles, "wide" takes 2 tiles across.
    // leave it out for a normal single tile
    size: z.enum(['big', 'wide']).optional(),
  })
  // swap the file name for the real image, so the page can resize it
  .transform(({ photo, ...rest }) => ({ ...rest, file: photo, image: images.get(photo)! }));

const gallery = z.strictObject({
  photos: z
    .array(photo)
    .refine((list) => list.some((p) => p.spot === 'hero'), 'mark at least one photo as "hero"')
    .refine((list) => new Set(list.map((p) => p.file)).size === list.length, 'a photo is listed more than once'),
});

export type Photo = z.output<typeof photo>;

const result = gallery.safeParse(raw);
if (!result.success) {
  throw new Error(`src/data/gallery.json has a problem:\n${z.prettifyError(result.error)}`);
}

export const { photos } = result.data;
export const heroes = photos.filter((p) => p.spot === 'hero');
export const galleryPhotos = photos.filter((p) => p.spot === 'gallery');
export const anywherePhotos = photos.filter((p) => p.spot === 'anywhere');

// for a section that wants one particular photo, like findPhoto('cfhc-551.jpg').
// a wrong name stops the build instead of quietly leaving a gap on the page.
export function findPhoto(file: string): Photo {
  const found = photos.find((p) => p.file === file);
  if (!found) throw new Error(`there's no "${file}" in src/data/gallery.json`);
  return found;
}
