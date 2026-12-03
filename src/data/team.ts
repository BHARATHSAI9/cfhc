// checks team.json when the site builds. if a person is missing a field, has an
// empty one, or has a typo in a field name, the build stops and says exactly where.
// the order in team.json is the order on the page.
import { z } from 'astro/zod';
import raw from './team.json';

const person = z.strictObject({
  name: z.string().min(1),
  // optional small orange label above the name, like "Founder"
  tag: z.string().min(1).optional(),
  // where the photo lives inside public/, e.g. /people/coaches/Coach Akshit.jpeg
  photo: z.string().startsWith('/'),
  about: z.string().min(1),
});

const team = z.strictObject({
  coaches: z.array(person).min(1),
  // the support staff, shown under the coaches
  support: z.array(person),
});

export type Person = z.infer<typeof person>;

const result = team.safeParse(raw);
if (!result.success) {
  throw new Error(`src/data/team.json has a problem:\n${z.prettifyError(result.error)}`);
}

export const { coaches, support } = result.data;
