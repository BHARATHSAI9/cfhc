# team photos

photos for the team section. the site shrinks them and turns them into webp on its
own, so drop in the normal photo straight from the phone or camera.

to add someone:

1. put their photo in `coaches/` or `support-staff/`. use a short lowercase name
   with no spaces, like `rahul.jpeg`.
2. add them to `src/data/team.json`, with `"photo": "coaches/rahul.jpeg"`.

a few tips:

- square-ish photos look best. the cards crop them square, and on phones into a tall
  narrow strip, so keep the person in the middle of the frame.
- faces near the top third work well, the crop keeps a bit more of the top.
- jpg, png or webp are all fine.

if a photo path in `team.json` is wrong, the build stops and says which one.
