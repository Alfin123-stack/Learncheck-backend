// Menjalankan: npm run content:lint
import { loadLibrary } from "../src/services/content/contentLibrary.js";
import { lintLibrary } from "../src/services/content/lint.js";
import { env } from "../src/config/env.js";

const library = loadLibrary(env.contentDir);
const { errors, warnings } = lintLibrary(library);
const total = library.courses.reduce((n, c) => n + c.materials.length, 0);

console.log(`Memeriksa ${library.courses.length} kelas, ${total} materi di ${env.contentDir}\n`);
warnings.forEach((w) => console.warn(`  peringatan  ${w}`));
errors.forEach((e) => console.error(`  GALAT       ${e}`));
console.log(`\n${errors.length} galat, ${warnings.length} peringatan.`);

process.exit(errors.length ? 1 : 0);
