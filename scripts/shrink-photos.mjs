// shrinks big camera photos into web-sized copies the site can use.
//
//   npm run photos -- <folder with the big photos> [where to put the copies]
//
// the copies go to src/assets/gallery unless you say otherwise. for each photo it:
// - turns it the right way up (cameras often save sideways photos with a "rotate me" note)
// - caps the longest side at 2400px. astro makes the smaller webp versions from this
//   when the site builds, so this only needs to be big enough for the largest screen
// - drops the camera details and gps location, so we never publish where a photo was taken
// - gives it a clean name, like "CFHC (144).jpg" -> "cfhc-144.jpg"
// the originals are never touched.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const LONGEST_SIDE = 2400;
// 82 looks the same as the original to the eye at a fraction of the size
const QUALITY = 82;

const [from, to = 'src/assets/gallery'] = process.argv.slice(2);
if (!from || !fs.existsSync(from)) {
  console.error('usage: npm run photos -- <folder with the big photos> [where to put the copies]');
  process.exit(1);
}

// "CFHC (144).jpg" -> "cfhc-144.jpg"
const cleanName = (file) =>
  path.parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.jpg';

const photos = fs.readdirSync(from).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
if (photos.length === 0) {
  console.error(`no jpg, png or webp photos in ${from}`);
  process.exit(1);
}

// two different photos could end up with the same clean name, so stop before overwriting one
const names = new Map();
for (const file of photos) {
  const name = cleanName(file);
  if (names.has(name)) {
    console.error(`"${names.get(name)}" and "${file}" would both become ${name}, rename one first`);
    process.exit(1);
  }
  names.set(name, file);
}

fs.mkdirSync(to, { recursive: true });
const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1) + ' MB';
let before = 0;
let after = 0;

for (const [name, file] of names) {
  const input = path.join(from, file);
  const output = path.join(to, name);
  const info = await sharp(input)
    .rotate()
    .resize(LONGEST_SIDE, LONGEST_SIDE, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(output);
  const oldSize = fs.statSync(input).size;
  before += oldSize;
  after += info.size;
  console.log(`${file.padEnd(24)} -> ${name.padEnd(20)} ${info.width}x${info.height}  ${mb(oldSize)} -> ${mb(info.size)}`);
}

console.log(`\n${names.size} photos, ${mb(before)} -> ${mb(after)}, saved in ${to}`);
