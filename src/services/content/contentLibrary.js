import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { env } from "../../config/env.js";
import {
  countWords,
  extractToc,
  parseFrontMatter,
  readMinutes,
} from "../../utils/content/markdown.js";

const MATERIAL_FILE = /^(\d+)-(.+)\.md$/;

export const buildMaterial = ({ course, file, raw }) => {
  const { meta, body } = parseFrontMatter(raw);
  const m = file.match(MATERIAL_FILE);
  const content = body.trim();
  const wordCount = countWords(content);

  return {
    file: `${course}/${file}`,
    course,
    slug: String(meta.slug || m?.[2] || file.replace(/\.md$/, "")),
    title: String(meta.title || ""),
    summary: String(meta.summary || ""),
    order: Number(meta.order ?? m?.[1] ?? 0),
    lang: String(meta.lang || "id"),
    source: String(meta.source || ""),
    content,
    format: "markdown",
    version: createHash("sha1").update(content).digest("hex").slice(0, 8),
    toc: extractToc(content),
    wordCount,
    readMinutes: readMinutes(wordCount),
  };
};

export const loadLibrary = (dir) => {
  const courses = [];

  if (fs.existsSync(dir)) {
    const folders = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();

    for (const slug of folders) {
      const cdir = path.join(dir, slug);
      const introPath = path.join(cdir, "kelas.md");
      const intro = fs.existsSync(introPath)
        ? parseFrontMatter(fs.readFileSync(introPath, "utf8"))
        : { meta: {}, body: "" };

      const materials = fs
        .readdirSync(cdir)
        .filter((f) => MATERIAL_FILE.test(f))
        .map((file) =>
          buildMaterial({ course: slug, file, raw: fs.readFileSync(path.join(cdir, file), "utf8") })
        )
        .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

      courses.push({
        slug,
        title: String(intro.meta.title || ""),
        summary: String(intro.meta.summary || ""),
        description: intro.body.trim(),
        order: Number(intro.meta.order ?? 0),
        materials,
      });
    }
  }

  courses.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  const bySlug = new Map(courses.flatMap((c) => c.materials.map((m) => [m.slug, m])));
  return { courses, bySlug };
};

let cached = null;
export const getLibrary = () => (cached ??= loadLibrary(env.contentDir));
export const resetLibrary = () => {
  cached = null;
};

const listItem = (m) => ({
  slug: m.slug,
  title: m.title,
  summary: m.summary,
  order: m.order,
  wordCount: m.wordCount,
  readMinutes: m.readMinutes,
  // Jumlah bagian (judul ##): dasar penghitungan progres baca di klien.
  sectionCount: m.toc.filter((t) => t.level === 2).length,
});

export const courseView = (c) => ({
  slug: c.slug,
  title: c.title,
  summary: c.summary,
  description: c.description,
  materialCount: c.materials.length,
  materials: c.materials.map(listItem),
});

export const listCourses = () => getLibrary().courses.map(courseView);

export const getCourse = (slug) => {
  const c = getLibrary().courses.find((x) => x.slug === slug);
  return c ? courseView(c) : null;
};

/** Materi lengkap + tetangga (sebelumnya/berikutnya) dalam kelas yang sama. */
export const getMaterial = (slug) => {
  const lib = getLibrary();
  const m = lib.bySlug.get(slug);
  if (!m) return null;

  const course = lib.courses.find((c) => c.slug === m.course);
  const i = course.materials.findIndex((x) => x.slug === slug);
  const near = (x) => (x ? { slug: x.slug, title: x.title } : null);

  return {
    ...listItem(m),
    course: m.course,
    courseTitle: course.title,
    lang: m.lang,
    source: m.source,
    version: m.version,
    content: m.content,
    format: m.format,
    toc: m.toc,
    prev: near(course.materials[i - 1]),
    next: near(course.materials[i + 1]),
  };
};
