import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import sharp from 'sharp';
import crypto from 'crypto';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const filePath = searchParams.get('path');
    
    if (!filePath) {
      return new NextResponse('File path required', { status: 400 });
    }

    // Verify the ID matches the file path (security check)
    const expectedId = crypto.createHash('md5').update(filePath).digest('hex').substring(0, 8);
    if (params.id !== expectedId) {
      return new NextResponse('Invalid file ID', { status: 403 });
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return new NextResponse('File not found', { status: 404 });
    }

    // Create thumbnail
    const thumbnailBuffer = await sharp(filePath)
      .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();

    return new NextResponse(thumbnailBuffer, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error creating thumbnail:', error);
    return new NextResponse('Error processing image', { status: 500 });
  }
}