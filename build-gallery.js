// Runs on every Netlify build. Lists the pictures in the "fotos" folder
// (newest first: the highest-numbered name comes first) and writes fotos/fotos.json, which the "Sien Wat Ons Doen" page reads.
const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "fotos");
const isPhoto = /\.(jpe?g|png|webp|gif|avif)$/i;
const names = fs.existsSync(dir)
  ? fs.readdirSync(dir).filter((f) => isPhoto.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .reverse() // newest (highest number / latest name) first
  : [];
fs.writeFileSync(path.join(dir, "fotos.json"), JSON.stringify(names, null, 2) + "\n");
console.log(`fotos.json: ${names.length} photo(s)`);
