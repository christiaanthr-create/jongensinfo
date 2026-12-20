// Runs on every Netlify build. Lists the pictures in the "fotos" folder,
// newest first, and writes fotos/fotos.json, which the "Sien Wat Ons Doen" page reads.
// Order: WhatsApp names are sorted by the date and time in the name;
// "strand-NN" photos (the first batch) count as older than all of those, by number.
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "fotos");
const isPhoto = /\.(jpe?g|png|webp|gif|avif)$/i;
const isVideo = /\.(mp4|mov|webm|m4v)$/i;

function key(name) {
  const w = name.match(/(\d{4})-(\d{2})-(\d{2}) at (\d{2})\.(\d{2})\.(\d{2})(?: \((\d+)\))?/);
  if (w) {
    const t = Date.UTC(+w[1], +w[2] - 1, +w[3], +w[4], +w[5], +w[6]) / 1000;
    return [1, t, w[7] ? +w[7] : 0];
  }
  const n = name.match(/(\d+)/);
  return [0, n ? +n[1] : 0, 0];
}
function cmp(a, b) {
  const x = key(a), y = key(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return a.localeCompare(b, undefined, { numeric: true });
}

const all = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
const names = all.filter((f) => isPhoto.test(f)).sort(cmp).reverse(); // newest first
const videos = all.filter((f) => isVideo.test(f)).sort(cmp).reverse(); // newest first
fs.writeFileSync(path.join(dir, "fotos.json"), JSON.stringify(names, null, 2) + "\n");
fs.writeFileSync(path.join(dir, "videos.json"), JSON.stringify(videos, null, 2) + "\n");
console.log(`fotos.json: ${names.length} photo(s), videos.json: ${videos.length} video(s)`);
