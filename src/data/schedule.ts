// checks schedule.json when the site builds, and formats its times for the page.
// schedule.json is the one place for the box hours and class times: the schedule
// section, its intro sentence and the hours search engines see all come from it.
import { z } from 'astro/zod';
import raw from './schedule.json';

// times are 24 hour "HH:MM" so code can compare them, e.g. "18:00" is 6 PM
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'use 24 hour "HH:MM", like "06:00" or "18:30"');
const day = z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);

const boxHours = z.strictObject({
  days: z.array(day).min(1),
  // how these days read in the intro sentence, e.g. "Monday to Friday" or "on Saturday"
  when: z.string().min(1),
  opens: time,
  closes: time,
});

const group = z
  .strictObject({
    // optional small orange heading, like "Morning"
    label: z.string().min(1).optional(),
    classes: z.array(z.strictObject({ time, name: z.string().min(1).optional() })).min(1),
  })
  .refine((g) => g.classes.every((c) => c.name) || g.classes.every((c) => !c.name), {
    message: 'give every class in a group a name, or none of them',
  });

// a normal day card lists its classes, a rest day card just has a note.
// "days" says which days a card covers, so the page can mark today's card
const dayCard = z.strictObject({
  title: z.string().min(1),
  days: z.array(day).min(1),
  groups: z.array(group).min(1),
  openGym: z.strictObject({ from: time, to: time }).optional(),
  // optional line at the bottom of the card, like the strong saturdays one
  note: z.string().min(1).optional(),
});
const restCard = z.strictObject({
  title: z.string().min(1),
  days: z.array(day).min(1),
  rest: z.string().min(1),
});

const schedule = z.strictObject({
  boxHours: z.array(boxHours).min(1),
  cards: z
    .array(z.union([dayCard, restCard]))
    .min(1)
    .refine((list) => {
      const days = list.flatMap((c) => c.days);
      return new Set(days).size === days.length;
    }, 'a day is on more than one card'),
});

const result = schedule.safeParse(raw);
if (!result.success) {
  throw new Error(`src/data/schedule.json has a problem:\n${z.prettifyError(result.error)}`);
}

export const { boxHours: hours, cards } = result.data;

// "18:00" -> "6:00 PM". with short, whole hours drop the minutes: "18:00" -> "6 PM"
export function formatTime(hhmm: string, { short = false } = {}) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return short && m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

// the opening hours as a sentence, e.g. "6 AM to 9 PM Monday to Friday, and 8 AM to 6 PM
// on Saturday". the schedule section and the questions both use it
export const openHours = hours
  .map((h) => `${formatTime(h.opens, { short: true })} to ${formatTime(h.closes, { short: true })} ${h.when}`)
  .join(', and ');
