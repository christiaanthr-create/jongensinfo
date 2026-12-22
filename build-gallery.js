// Runs on every Netlify build. Lists the pictures in the "fotos" folder,
// newest first, and writes fotos/fotos.json, which the "Sien Wat Ons Doen" page reads.
// Order: 1) date uploaded to GitHub (newest first), 2) name (for files uploaded together):
// WhatsApp names by the date and time in the name, "strand-NN" photos by number.
const fs = require("fs");
const { execFileSync } = require("child_process");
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
function nameCmp(a, b) {
  const x = key(a), y = key(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return a.localeCompare(b, undefined, { numeric: true });
}

function git(args) {
  return execFileSync("git", args, { cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 20000 });
}
// Netlify may give a shallow clone; try to get the full history so upload dates are right.
try {
  if (git(["rev-parse", "--is-shallow-repository"]).trim() === "true") git(["fetch", "--unshallow", "--quiet"]);
} catch (e) {}

// When the file was first added to the repository (Unix seconds); falls back to the file's own date.
function uploaded(name) {
  const rel = "fotos/" + name;
  try {
    const out = git(["log", "--follow", "--diff-filter=A", "--format=%ct", "--", rel]).trim().split("\n").filter(Boolean);
    if (out.length) return +out[out.length - 1];
  } catch (e) {}
  try { return Math.floor(fs.statSync(path.join(dir, name)).mtimeMs / 1000); } catch (e) { return 0; }
}
function sortNewest(list) {
  const up = {};
  list.forEach((n) => {
    try { up[n] = uploaded(n); } catch (e) { up[n] = 0; }
  });
  // newest upload first; same upload -> name order, newest name first
  return list.sort((a, b) => up[b] - up[a] || nameCmp(b, a));
}

const all = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
const names = sortNewest(all.filter((f) => isPhoto.test(f)));
const videos = sortNewest(all.filter((f) => isVideo.test(f)));
fs.writeFileSync(path.join(dir, "fotos.json"), JSON.stringify(names, null, 2) + "\n");
fs.writeFileSync(path.join(dir, "videos.json"), JSON.stringify(videos, null, 2) + "\n");
console.log(`fotos.json: ${names.length} photo(s), videos.json: ${videos.length} video(s)`);
