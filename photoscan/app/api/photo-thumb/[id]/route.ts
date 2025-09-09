import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import fs from 'fs';
import sharp from 'sharp';

// Install sharp for image processing
// npm install sharp

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const photo = db.prepare('SELECT file_path FROM photos WHERE id = ?').get(params.id) as { file_path: string } | undefined;
    
    if (!photo) {
      return new NextResponse('Photo not found', { status: 404 });
    }

    // Check if file exists
    if (!fs.existsSync(photo.file_path)) {
      return new NextResponse('File not found', { status: 404 });
    }

    // Create thumbnail
    const thumbnailBuffer = await sharp(photo.file_path)
      .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    return new NextResponse(thumbnailBuffer, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000',
      },
    });
  } catch (error) {
    console.error('Error creating thumbnail:', error);
    return new NextResponse('Error processing image', { status: 500 });
  }
}