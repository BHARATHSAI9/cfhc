// the box is in hyderabad, so "now" is always indian time, whatever time zone the phone
// or laptop is set to. the schedule section and the gym clock both use this.
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const indiaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

// the date as "2026-12-07", for saving and comparing days (canada writes dates that way)
const indiaDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });

// today as a number (0 is sunday), the time as "HH:MM" like schedule.json, the hour,
// minute and second as numbers, the date as words, like "Saturday, 6 December", and the
// date as "2026-12-06"
export function indiaNow(at = new Date()) {
  const parts = indiaClock.formatToParts(at);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    day: DAYS.indexOf(part('weekday')),
    time: `${part('hour')}:${part('minute')}`,
    hour: Number(part('hour')),
    minute: Number(part('minute')),
    second: Number(part('second')),
    date: `${part('weekday')}, ${part('day')} ${part('month')}`,
    iso: indiaDay.format(at),
  };
}

// the same, so many days from now. india has no daylight saving, so a day is always 24 hours
export const indiaDaysAhead = (days: number, from = new Date()) => indiaNow(new Date(from.getTime() + days * 86_400_000));
