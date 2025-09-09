import { NextRequest, NextResponse } from 'next/server';
import fg from 'fast-glob';
import { exiftool } from 'exiftool-vendored';
import fs from 'fs/promises';
import db from '@/lib/db';
import pLimit from 'p-limit';

const IMAGE_EXTS = [
  "jpg","jpeg","png","tif","tiff","heic","heif","webp","gif",
  "cr2","cr3","nef","arw","raf","rw2","orf","dng"
];

export async function POST(request: NextRequest) {
  const { directory } = await request.json();
  
  if (!directory) {
    return NextResponse.json({ error: 'Directory path is required' }, { status: 400 });
  }

  try {
    // Check if directory exists
    const stats = await fs.stat(directory).catch(() => null);
    if (!stats || !stats.isDirectory()) {
      return NextResponse.json({ error: 'Invalid directory path' }, { status: 400 });
    }

    // Find all image files
    const patterns = IMAGE_EXTS.map(ext => `**/*.${ext}`);
    const files = await fg(patterns, { 
      cwd: directory, 
      dot: true, 
      onlyFiles: true, 
      absolute: true 
    });

    if (files.length === 0) {
      return NextResponse.json({ 
        message: 'No image files found in directory',
        imported: 0,
        total: 0 
      });
    }

    // Prepare database statement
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

    const limit = pLimit(2); // Limit concurrency for API endpoint
    let imported = 0;
    const errors: string[] = [];

    // Process files in batches
    const BATCH_SIZE = 50;
    const batch: any[] = [];

    const insertMany = db.transaction((photos: any[]) => {
      for (const photo of photos) {
        insertPhoto.run(photo);
      }
    });

    await Promise.all(
      files.map(file =>
        limit(async () => {
          try {
            const [meta, stat] = await Promise.all([
              exiftool.read(file),
              fs.stat(file)
            ]);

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

            const photo = {
              file_path: file,
              size_bytes: stat.size,
              mime_type: meta.MIMEType ?? null,
              camera_make: meta.Make ?? null,
              camera_model: meta.Model ?? null,
              lens_model: meta.LensModel ?? null,
              taken_at: takenAt ? new Date(takenAt).toISOString() : null,
              created_fs: stat.birthtime ? stat.birthtime.toISOString() : null,
              modified_fs: stat.mtime ? stat.mtime.toISOString() : null,
              latitude: typeof lat === "number" ? lat : null,
              longitude: typeof lon === "number" ? lon : null,
              altitude: typeof altitude === "number" ? altitude : null,
              orientation: meta.Orientation ?? null,
              image_width: meta.ImageWidth ?? null,
              image_height: meta.ImageHeight ?? null,
              raw_metadata: JSON.stringify(meta)
            };

            batch.push(photo);
            
            if (batch.length >= BATCH_SIZE) {
              const toInsert = [...batch];
              batch.length = 0;
              insertMany(toInsert);
              imported += toInsert.length;
            }
          } catch (err: any) {
            errors.push(`${file}: ${err?.message || String(err)}`);
          }
        })
      )
    );

    // Insert remaining batch
    if (batch.length > 0) {
      insertMany(batch);
      imported += batch.length;
    }

    // Get count of photos with GPS
    const gpsCount = db.prepare(
      'SELECT COUNT(*) as count FROM photos WHERE latitude IS NOT NULL AND longitude IS NOT NULL'
    ).get() as { count: number };

    // Clean up exiftool
    await exiftool.end();

    return NextResponse.json({
      message: 'Import completed',
      imported,
      total: files.length,
      photosWithGPS: gpsCount.count,
      errors: errors.slice(0, 10) // Return first 10 errors if any
    });

  } catch (error: any) {
    console.error('Import error:', error);
    return NextResponse.json({ 
      error: 'Import failed', 
      details: error?.message 
    }, { status: 500 });
  }
}