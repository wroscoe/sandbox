import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const north = searchParams.get('north');
  const south = searchParams.get('south');
  const east = searchParams.get('east');
  const west = searchParams.get('west');

  if (!north || !south || !east || !west) {
    return NextResponse.json({ error: 'Missing bounds parameters' }, { status: 400 });
  }

  try {
    const photos = db.prepare(`
      SELECT id, file_path, latitude, longitude, taken_at, camera_model, image_width, image_height
      FROM photos
      WHERE latitude IS NOT NULL 
        AND longitude IS NOT NULL
        AND latitude <= ?
        AND latitude >= ?
        AND longitude <= ?
        AND longitude >= ?
      ORDER BY taken_at DESC
      LIMIT 1000
    `).all(
      parseFloat(north),
      parseFloat(south),
      parseFloat(east),
      parseFloat(west)
    );

    return NextResponse.json({ photos });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}