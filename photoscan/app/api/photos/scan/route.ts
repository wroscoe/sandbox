import { NextRequest, NextResponse } from 'next/server';
import fg from 'fast-glob';
import { exiftool } from 'exiftool-vendored';
import fs from 'fs/promises';
import pLimit from 'p-limit';
import crypto from 'crypto';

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
      dot: false, // Skip hidden directories
      onlyFiles: true, 
      absolute: true,
      ignore: ['**/node_modules/**', '**/.git/**']
    });

    if (files.length === 0) {
      return NextResponse.json({ 
        message: 'No image files found in directory',
        photos: [],
        total: 0 
      });
    }

    const limit = pLimit(3); // Limit concurrency
    const photos: any[] = [];
    const errors: string[] = [];

    await Promise.all(
      files.slice(0, 500).map(file => // Limit to 500 files for performance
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
              stat.mtime;

            const lat = meta.GPSLatitude ?? meta.Composite?.GPSLatitude;
            const lon = meta.GPSLongitude ?? meta.Composite?.GPSLongitude;
            
            // Only include photos with GPS coordinates
            if (typeof lat === "number" && typeof lon === "number") {
              // Generate a unique ID based on file path
              const id = crypto.createHash('md5').update(file).digest('hex').substring(0, 8);
              
              photos.push({
                id,
                file_path: file,
                filename: file.split('/').pop(),
                size_bytes: stat.size,
                mime_type: meta.MIMEType ?? null,
                camera_make: meta.Make ?? null,
                camera_model: meta.Model ?? null,
                taken_at: takenAt ? new Date(takenAt).toISOString() : null,
                latitude: lat,
                longitude: lon,
                altitude: meta.GPSAltitude ?? null,
                image_width: meta.ImageWidth ?? null,
                image_height: meta.ImageHeight ?? null,
              });
            }
          } catch (err: any) {
            errors.push(`${file}: ${err?.message || String(err)}`);
          }
        })
      )
    );

    // Clean up exiftool
    await exiftool.end();

    return NextResponse.json({
      message: `Found ${photos.length} photos with GPS coordinates`,
      photos,
      total: files.length,
      scanned: Math.min(500, files.length),
      errors: errors.slice(0, 5) // Return first 5 errors if any
    });

  } catch (error: any) {
    console.error('Scan error:', error);
    return NextResponse.json({ 
      error: 'Scan failed', 
      details: error?.message 
    }, { status: 500 });
  }
}