// Incrémente le dernier chiffre de la version dans version.js et met à jour CHANGELOG.md.
// Usage : node scripts/bump-version.mjs "Titre de la modification"
import { readFileSync, writeFileSync } from "node:fs";

const file = "version.js";
const src = readFileSync(file, "utf8");
const m = src.match(/APP_VERSION = "(\d+)\.(\d+)\.(\d+)"/);
if (!m) throw new Error("APP_VERSION introuvable dans version.js");
const next = `${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
writeFileSync(file, src.replace(m[0], `APP_VERSION = "${next}"`));

// Pour un merge de PR, la 1re ligne est « Merge pull request #N … » et le titre de la PR suit.
const lines = (process.argv[2] || "").split("\n").map((l) => l.trim()).filter(Boolean);
const title = /^Merge pull request/.test(lines[0] || "") && lines[1] ? lines[1] : lines[0];
const date = new Date().toISOString().slice(0, 10);
const log = readFileSync("CHANGELOG.md", "utf8");
const entry = `## ${next} · ${date}\n\n- ${title || "Mise à jour"}\n\n`;
writeFileSync("CHANGELOG.md", log.replace(/(# Historique des versions\n\n)/, `$1${entry}`));

console.log(next);
