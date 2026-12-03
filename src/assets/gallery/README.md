# gallery photos

photos for the hero and the photo wall. these are already shrunk to web size, so never
drop a big camera photo in here directly.

to add photos:

1. put just the photos you want in a folder, anywhere on your computer.
2. run `npm run photos -- <that folder>`. it makes web-sized copies with clean names
   (like `cfhc-551.jpg`) right here, and strips the camera and location details.
3. add each one to `src/data/gallery.json`:

   ```json
   {"photo": "cfhc-551.jpg", "spot": "gallery", "alt": "An athlete sits deep in a front squat"}
   ```

   - `spot` is `hero` (one is picked at random for the top of the page on each visit),
     `gallery` (the photo wall) or `anywhere` (free for other sections).
   - `alt` says what's in the photo, for people using screen readers.
   - `focus` is optional, like `"50% 40%"` (across, then down). it's the spot that stays in
     view when the photo is cropped, so put it on the athlete's face. heroes need it most,
     because phones crop them a lot.

to remove a photo, delete it from `gallery.json` and from this folder.

if something in `gallery.json` is wrong, the build stops and says which one.
