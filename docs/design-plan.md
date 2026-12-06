# design plan

the plan for the redesign, approved on 3 december 2026. every build step follows this.
if something here changes, change this file in the same commit.

## who it's for

- mostly people who work in the tech park (itph), curious about crossfit but a bit nervous.
- second, members checking the timetable.

the page's main job is to get a free trial booked (instagram dm, whatsapp or a call).
its second job is to answer "when are classes?" in a couple of seconds.

## the theme stays

colours (unchanged, just named):

| name        | light     | dark      |
| ----------- | --------- | --------- |
| orange      | `#E87722` | `#E87722` |
| background  | `#EEE8DF` | `#070707` |
| surface     | `#FFFFFF` | `#111111` |
| text        | `#151515` | `#F2F2F2` |
| quiet text  | `#666666` | `#888888` |

- the site always opens in light. dark only when someone taps the switch.
- fonts, each with one job:
  - bebas neue: headings only, and big. the hero headline goes up to about 8rem on desktop.
  - barlow condensed: buttons, class times, numbers, small labels.
  - barlow: paragraphs, at most about 65 characters a line.

## the one bold thing: the slash

the hero photo is cut by a diagonal edge with the same lean as the slanted buttons. that's
the thing people remember, so everything else stays calm:

- the faint diagonal lines in the background stay as texture.
- the orange glow blob goes.
- no other big decorative effects.

the slash and the phone crop both cut off the left edge of the photos, which is where the
"26.3" badge sits, so the badge drops out of the heroes on its own.

## hero

desktop:

```
┌──────────────────────────────────────────────────────────────┐
│ ▓▓▓ ticker ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ [logo]   Classes  Coaches  Schedule  Visit     ◐  [FREE TRIAL]│
├──────────────────────────────┬───────────────────────────────┤
│                              ╱                               │
│  FITNESS FOR                ╱      one of the 5 heroes,      │
│  EVERYONE.                 ╱       picked at random on       │
│  EXCUSES FOR              ╱        every load, cut by the    │
│  N̶O̶ ̶O̶N̶E̶.                  ╱         slash                   │
│                         ╱                                    │
│  Official CrossFit     ╱                                     │
│  affiliate, inside    ╱                                      │
│  ITPH HITEC City     ╱                                       │
│ [DM FOR FREE TRIAL] [CALL]                                   │
└────────────────────╱─────────────────────────────────────────┘
```

phone:

```
┌──────────────────────┐
│▓▓▓ ticker ▓▓▓▓▓▓▓▓▓▓▓│
│[logo]           ◐    │
│  photo, cropped to   │
│  the athlete's face  │
│▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁╱   │  slanted bottom edge
│ FITNESS FOR          │
│ EVERYONE.            │
│ EXCUSES FOR N̶O̶ ̶O̶N̶E̶.  │
│ Official affiliate…  │
├──────────────────────┤
│[FREE TRIAL][WA][CALL]│  sticky action bar
└──────────────────────┘
```

- the hero photo comes from the 5 `hero` photos in `src/data/gallery.json`, chosen at random
  on every page load (never the same one twice in a row), and cropped around each photo's
  `focus` point. (first planned as once per browser session, changed on 2026-12-03.)
- the stats bar (∞ burpees, 0 excuses) is dropped.
- the big logo moves into the nav, small.

## sections, top to bottom

everything is left aligned unless it says otherwise.

1. hero, as above.
2. what you get: "what we offer" and "more than a gym" merged into one, because they repeat
   each other. the five offerings become a plain list with real photos (from the `anywhere`
   photos) instead of emoji cards. the old "more than a gym" points move to where they fit:
   all levels into the class description, strong saturdays onto the saturday schedule card,
   official affiliate into the hero line, prime location into visit.
3. coaches: the grey cards that turn colour on hover (or on scroll on phones) stay, tightened.
4. schedule: same data, plus today highlighted and a "next class" badge worked out in
   indian time.
5. gallery: the 11 `gallery` photos as a photo wall. tap one to see it full screen, with
   arrow keys or swipe to move through. a photographer credit once we have the name.
6. wod generator with a timer for the workout it rolls, and the excuse buster as it is.
7. questions: a few short answers, including "how much?" which says just ask us, with
   whatsapp and dm buttons. no prices on the site.
8. visit: address, hours (from `src/data/schedule.json`), a google map that loads by itself as you scroll near it,
   and directions. careers becomes a short line under it.
9. footer.

the nav keeps four links (classes, coaches, schedule, visit), the theme switch and the free
trial button. the theme switch moves inside the nav, so it stops covering the links.

## motion

- one moment: the slash wipes the hero photo in when the page loads. nothing else animates
  on its own.
- the section fade-ins go.
- the ticker and the sweat drops stay, they're part of the theme.
- motion that answers a tap (opening the photo viewer, rolling a wod) is fine.
- people who ask their device for less motion get none of the automatic motion.

## writing

- no small caps labels above headings ("what we offer", "the team"). the heading is enough.
- no "→" on buttons.
- buttons say exactly what happens: "dm for free trial", "call us", "get directions".
- plain, friendly, short. no prices, "just ask us" instead.

## quality floor, every step

- works on phones first, then desktop.
- light and dark both look right.
- visible keyboard focus, and everything works with a keyboard.
- reduced motion respected.
- photos go through astro's image handling (webp, right size for the screen).

## build order

| step | what |
| ---- | ---- |
| 24 | nav: logo in, four links, theme switch inside the nav |
| 25 | hero: headline and random slash-cut photo, stats and logo out, the load moment, section fade-ins out |
| 26 | what you get: the merged section with photos |
| 27 | coaches: tightened cards |
| 28 | schedule: today highlighted and the next class badge |
| 29 | gallery: photo wall and full-screen viewer |
| 30 | wod timer |
| 31 | questions, with "just ask us" for prices |
| 32 | visit: map, directions, hours, careers line |
| 33 | sticky action bar on phones |
