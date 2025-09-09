import fg from "fast-glob";
import { exiftool } from "exiftool-vendored";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import pLimit from "p-limit";

/**
 * Config
 */
const ROOT = process.argv[2] ?? ".";              // directory to scan, default current folder
const CONCURRENCY = Math.max(2, os.cpus().length - 1);
const IMAGE_EXTS = [
  "jpg","jpeg","png","tif","tiff","heic","heif","webp","gif",
  "cr2","cr3","nef","arw","raf","rw2","orf","dng"
];

/**
 * Find all candidate image files recursively.
 */
async function findImages(rootDir) {
  const patterns = IMAGE_EXTS.map(ext => `**/*.${ext}`);
  // dot: true → include dotfolders (adjust if you want to skip)
  return fg(patterns, { cwd: rootDir, dot: true, onlyFiles: true, absolute: true });
}

/**
 * Extract useful fields with graceful fallbacks.
 */
function normalizeFields(meta, stat, filePath) {
  // Many cameras store original capture date in DateTimeOriginal; fallback to CreateDate / file times
  const takenAt =
    meta.DateTimeOriginal ??
    meta.CreateDate ??
    meta.SubSecCreateDate ??
    meta.MediaCreateDate ??
    stat.birthtime ??
    stat.mtime;

  // exiftool-vendored will usually give decimal GPS lat/long as GPSLatitude / GPSLongitude
  const lat = meta.GPSLatitude ?? meta.Composite?.GPSLatitude;
  const lon = meta.GPSLongitude ?? meta.Composite?.GPSLongitude;
  const altitude = meta.GPSAltitude ?? meta.Composite?.GPSAltitude;

  // File-system dates (not the same as capture time; birthtime can be unreliable on some filesystems)
  const created = stat.birthtime;
  const modified = stat.mtime;

  return {
    file: filePath,
    sizeBytes: stat.size,
    mime: meta.MIMEType ?? null,
    cameraMake: meta.Make ?? null,
    cameraModel: meta.Model ?? null,
    lensModel: meta.LensModel ?? null,
    // Dates
    takenAt: takenAt ? new Date(takenAt) : null,
    createdFS: created ?? null,
    modifiedFS: modified ?? null,
    // GPS
    latitude: typeof lat === "number" ? lat : null,
    longitude: typeof lon === "number" ? lon : null,
    altitude: typeof altitude === "number" ? altitude : null,
    // Extras that are often handy
    orientation: meta.Orientation ?? null,
    imageWidth: meta.ImageWidth ?? null,
    imageHeight: meta.ImageHeight ?? null,
    // Raw metadata if you want to inspect later:
    _raw: meta
  };
}

/**
 * Read metadata for a single file.
 */
async function readOne(filePath) {
  const [meta, stat] = await Promise.all([
    exiftool.read(filePath),
    fs.stat(filePath)
  ]);
  return normalizeFields(meta, stat, filePath);
}

async function main() {
  const files = await findImages(ROOT);
  if (files.length === 0) {
    console.log("No image files found.");
    return;
  }

  const limit = pLimit(CONCURRENCY);
  const results = [];
  const errors = [];

  await Promise.all(
    files.map(file =>
      limit(async () => {
        try {
          const info = await readOne(file);
          results.push(info);
        } catch (err) {
          errors.push({ file, error: err?.message || String(err) });
        }
      })
    )
  );

  // Print results as JSON lines (easy to pipe to jq) — change as needed.
  for (const r of results) {
    console.log(JSON.stringify(r));
  }

  if (errors.length) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors.slice(0, 10)) {
      console.error(`- ${e.file}: ${e.error}`);
    }
    if (errors.length > 10) console.error(`… ${errors.length - 10} more`);
  }
}

// Ensure the exiftool child process is closed on exit.
main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => exiftool.end());