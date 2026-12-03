// checks team.json when the site builds. if a person is missing a field, has an
// empty one, has a typo in a field name, or points at a photo that isn't there,
// the build stops and says exactly where. the order in team.json is the order on the page.
import type { ImageMetadata } from 'astro';
import { z } from 'astro/zod';
import raw from './team.json';

// every photo in src/assets/people, keyed like "coaches/akshit.jpeg"
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/people/**/*.{jpg,jpeg,png,webp}', { eager: true });
const photos = new Map(Object.entries(files).map(([path, mod]) => [path.replace('../assets/people/', ''), mod.default]));

const person = z
  .strictObject({
    name: z.string().min(1),
    // optional small orange label above the name, like "Founder"
    tag: z.string().min(1).optional(),
    // the photo inside src/assets/people, e.g. "coaches/akshit.jpeg"
    photo: z.string().refine((p) => photos.has(p), {
      error: (issue) => `no photo at src/assets/people/${issue.input}`,
    }),
    about: z.string().min(1),
  })
  // swap the photo path for the real image, so the page can resize it
  .transform(({ photo, ...rest }) => ({ ...rest, photo: photos.get(photo)! }));

const team = z.strictObject({
  coaches: z.array(person).min(1),
  // the support staff, shown under the coaches
  support: z.array(person),
});

export type Person = z.output<typeof person>;

const result = team.safeParse(raw);
if (!result.success) {
  throw new Error(`src/data/team.json has a problem:\n${z.prettifyError(result.error)}`);
}

export const { coaches, support } = result.data;
