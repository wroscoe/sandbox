import fg from "fast-glob";
import { exiftool } from "exiftool-vendored";
import fs from "node:fs/promises";
import os from "node:os";
import pLimit from "p-limit";
import Database from 'better-sqlite3';
import path from 'path';

const ROOT = process.argv[2] ?? ".";
const CONCURRENCY = Math.max(2, os.cpus().length - 1);
const IMAGE_EXTS = [
  "jpg","jpeg","png","tif","tiff","heic","heif","webp","gif",
  "cr2","cr3","nef","arw","raf","rw2","orf","dng"
];

const db = new Database('photos.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT UNIQUE NOT NULL,
    size_bytes INTEGER,
    mime_type TEXT,
    camera_make TEXT,
    camera_model TEXT,
    lens_model TEXT,
    taken_at DATETIME,
    created_fs DATETIME,
    modified_fs DATETIME,
    latitude REAL,
    longitude REAL,
    altitude REAL,
    orientation TEXT,
    image_width INTEGER,
    image_height INTEGER,
    raw_metadata TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_photos_location 
    ON photos(latitude, longitude) 
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
  
  CREATE INDEX IF NOT EXISTS idx_photos_taken_at 
    ON photos(taken_at);
`);

const insertPhoto = db.prepare(`
  INSERT OR REPLACE INTO photos (
    file_path, size_bytes, mime_type, camera_make, camera_model, lens_model,
    taken_at, created_fs, modified_fs, latitude, longitude, altitude,
    orientation, image_width, image_height, raw_metadata
  ) VALUES (
    @file_path, @size_bytes, @mime_type, @camera_make, @camera_model, @lens_model,
    @taken_at, @created_fs, @modified_fs, @latitude, @longitude, @altitude,
    @orientation, @image_width, @image_height, @raw_metadata
  )
`);

async function findImages(rootDir) {
  const patterns = IMAGE_EXTS.map(ext => `**/*.${ext}`);
  return fg(patterns, { cwd: rootDir, dot: true, onlyFiles: true, absolute: true });
}

function normalizeFields(meta, stat, filePath) {
  const takenAt =
    meta.DateTimeOriginal ??
    meta.CreateDate ??
    meta.SubSecCreateDate ??
    meta.MediaCreateDate ??
    stat.birthtime ??
    stat.mtime;

  const lat = meta.GPSLatitude ?? meta.Composite?.GPSLatitude;
  const lon = meta.GPSLongitude ?? meta.Composite?.GPSLongitude;
  const altitude = meta.GPSAltitude ?? meta.Composite?.GPSAltitude;

  const created = stat.birthtime;
  const modified = stat.mtime;

  return {
    file_path: filePath,
    size_bytes: stat.size,
    mime_type: meta.MIMEType ?? null,
    camera_make: meta.Make ?? null,
    camera_model: meta.Model ?? null,
    lens_model: meta.LensModel ?? null,
    taken_at: takenAt ? new Date(takenAt).toISOString() : null,
    created_fs: created ? created.toISOString() : null,
    modified_fs: modified ? modified.toISOString() : null,
    latitude: typeof lat === "number" ? lat : null,
    longitude: typeof lon === "number" ? lon : null,
    altitude: typeof altitude === "number" ? altitude : null,
    orientation: meta.Orientation ?? null,
    image_width: meta.ImageWidth ?? null,
    image_height: meta.ImageHeight ?? null,
    raw_metadata: JSON.stringify(meta)
  };
}

async function readOne(filePath) {
  const [meta, stat] = await Promise.all([
    exiftool.read(filePath),
    fs.stat(filePath)
  ]);
  return normalizeFields(meta, stat, filePath);
}

async function main() {
  console.log(`Scanning for images in: ${ROOT}`);
  const files = await findImages(ROOT);
  
  if (files.length === 0) {
    console.log("No image files found.");
    return;
  }

  console.log(`Found ${files.length} image files. Processing...`);

  const limit = pLimit(CONCURRENCY);
  let processed = 0;
  let imported = 0;
  const errors = [];

  const insertMany = db.transaction((photos) => {
    for (const photo of photos) {
      insertPhoto.run(photo);
    }
  });

  const batch = [];
  const BATCH_SIZE = 100;

  await Promise.all(
    files.map(file =>
      limit(async () => {
        try {
          const info = await readOne(file);
          batch.push(info);
          
          if (batch.length >= BATCH_SIZE) {
            const toInsert = [...batch];
            batch.length = 0;
            insertMany(toInsert);
            imported += toInsert.length;
          }
          
          processed++;
          if (processed % 100 === 0) {
            console.log(`Processed: ${processed}/${files.length}`);
          }
        } catch (err) {
          errors.push({ file, error: err?.message || String(err) });
        }
      })
    )
  );

  // Insert remaining batch
  if (batch.length > 0) {
    insertMany(batch);
    imported += batch.length;
  }

  console.log(`\nImport complete!`);
  console.log(`- Processed: ${processed} files`);
  console.log(`- Imported: ${imported} photos to database`);
  
  // Show how many have GPS data
  const gpsCount = db.prepare(
    'SELECT COUNT(*) as count FROM photos WHERE latitude IS NOT NULL AND longitude IS NOT NULL'
  ).get();
  console.log(`- Photos with GPS: ${gpsCount.count}`);

  if (errors.length) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors.slice(0, 10)) {
      console.error(`- ${e.file}: ${e.error}`);
    }
    if (errors.length > 10) console.error(`… ${errors.length - 10} more`);
  }
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => {
    exiftool.end();
    db.close();
  });