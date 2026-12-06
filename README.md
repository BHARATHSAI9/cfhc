# cfhc

the website for crossfit hitec city, live at [crossfithiteccity.com](https://crossfithiteccity.com).

it's a one page site built with [astro](https://astro.build), plain css and a little typescript,
hosted on cloudflare workers.

## run it on your laptop

you need node 24 (the version is in `.node-version`).

```sh
npm install
npm run dev      # the site at http://localhost:4321, updates as you save
npm run check    # type checks everything
npm run build    # builds the real site into dist/
npm run preview  # serves dist/ so you can check the build
```

## where to change things

most changes are a data file, not code. when the site builds it checks these files, and if
something is off (a missing photo, a typo in a field name, a badly written time) the build
stops and says exactly where.

| to change | edit |
| --- | --- |
| class times, box hours | `src/data/schedule.json` |
| coaches and staff | `src/data/team.json`, photos in `src/assets/people` (see its readme) |
| hero, gallery and section photos | `src/data/gallery.json`, photos in `src/assets/gallery` (see its readme) |
| questions and answers | `src/data/questions.ts` |
| workouts for the wod generator | `src/data/wods.ts` |
| excuses and comebacks | `src/data/excuses.ts` |
| colours | `src/styles/global.css` |
| fonts | `astro.config.mjs` |

each section of the page is its own file in `src/components`, and `src/pages/index.astro`
lists them in order.

the gym clock for the tv at the box is its own page, `/clock`. the page is
`src/pages/clock.astro` and the clock itself is `src/scripts/gym-clock.ts`. it opens as a
clock showing indian time and the next class (from `src/data/schedule.json`, so change class
times there and the clock follows). its background is any photo from `src/data/gallery.json`.
the 🎉 holiday button on the clock lists the days the box is closed. add a day or a run of
days, and edit or delete them. that's saved in that browser only (the gym laptop), so it
shows on that screen and not on the website.

## adding photos

camera photos are huge, so shrink them first:

```sh
npm run photos -- ~/Downloads/new-photos
```

that puts web sized copies in `src/assets/gallery`. then add each one to
`src/data/gallery.json` with a short description, and say where it goes: `hero`, `gallery`
or `anywhere`.

## putting it live

push to github. cloudflare builds the site and puts it live on its own, usually within a
minute or two. the cloudflare settings are in `wrangler.jsonc`, and `public/_headers` tells
browsers how long to keep files.

## good to know

- the site always opens in light mode. dark mode only comes on when someone taps the switch,
  and it's remembered.
- visits are counted with cloudflare web analytics, which uses no cookies. it only runs on the
  live site, not on your laptop.
- prices never go on the site. the questions section says "just ask us" instead.
- the design and the reasons behind it are in `docs/design-plan.md`.
