import { randomBytes, createHash } from "node:crypto";
import { redis } from "../../utils/redis.js";
import { HttpError } from "../../utils/httpError.js";
import { structurePlainText, splitMarkdownSections } from "../../utils/content/markdown.js";

const TTL = 60 * 60 * 24 * 7;
const key = (id) => `custom_material:${id}`;

export const CUSTOM_PREFIX = "cat-";
export const isCustomId = (id) => String(id).startsWith(CUSTOM_PREFIX);

/** Membersihkan teks catatan: tanpa tag skrip/HTML mentah. */
export const sanitizeNotes = (text = "") =>
  String(text)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/?[A-Za-z][^>]*>/g, "")
    .replace(new RegExp(String.fromCharCode(0), "g"), "")
    .trim();

export const buildCustomMaterial = ({ ownerId, title, text, id = `${CUSTOM_PREFIX}${randomBytes(8).toString("hex")}` }) => {
  const content = structurePlainText(sanitizeNotes(text));
  const firstLine = content.split("\n").find((l) => l.trim() && !l.startsWith("#")) || "";
  const safeTitle =
    sanitizeNotes(title || "").slice(0, 80) || firstLine.slice(0, 60).trim() || "Catatanku";

  return {
    id,
    ownerId: String(ownerId),
    title: safeTitle,
    content,
    format: "markdown",
    version: createHash("sha1").update(content).digest("hex").slice(0, 8),
    createdAt: new Date().toISOString(),
  };
};

export const createCustomMaterial = async ({ ownerId, title, text }) => {
  const material = buildCustomMaterial({ ownerId, title, text });
  await redis.set(key(material.id), material, { ex: TTL });

  return {
    id: material.id,
    title: material.title,
    sections: splitMarkdownSections(material.content, material.title).filter((s) => !s.intro).length,
    expiresInDays: TTL / 86400,
  };
};

export const getCustomMaterial = async (id) => {
  const data = await redis.get(key(id));
  if (!data?.content) throw new HttpError(404, "Catatan tidak ditemukan atau sudah kedaluwarsa.");
  return data;
};
