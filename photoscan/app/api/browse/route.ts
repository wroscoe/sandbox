import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const dirPath = searchParams.get('path') || os.homedir();

  try {
    // Ensure the path exists and is a directory
    const stats = await fs.stat(dirPath);
    if (!stats.isDirectory()) {
      return NextResponse.json({ error: 'Not a directory' }, { status: 400 });
    }

    // Read directory contents
    const items = await fs.readdir(dirPath, { withFileTypes: true });
    
    // Filter and map to get directories only (and hidden folders if needed)
    const directories = await Promise.all(
      items
        .filter(item => item.isDirectory())
        .map(async (item) => {
          const fullPath = path.join(dirPath, item.name);
          let hasPhotos = false;
          
          try {
            // Quick check if directory might contain photos
            const subItems = await fs.readdir(fullPath);
            hasPhotos = subItems.some(file => 
              /\.(jpg|jpeg|png|heic|heif|tiff?|webp|gif|cr2|cr3|nef|arw|raf|rw2|orf|dng)$/i.test(file)
            );
          } catch {
            // Can't read subdirectory (permissions)
          }

          return {
            name: item.name,
            path: fullPath,
            hasPhotos
          };
        })
    );

    // Get parent directory
    const parentDir = path.dirname(dirPath);
    const hasParent = dirPath !== '/' && dirPath !== os.homedir();

    return NextResponse.json({
      currentPath: dirPath,
      parentPath: hasParent ? parentDir : null,
      directories: directories.sort((a, b) => a.name.localeCompare(b.name))
    });

  } catch (error: any) {
    console.error('Browse error:', error);
    return NextResponse.json({ 
      error: 'Failed to browse directory', 
      details: error?.message 
    }, { status: 500 });
  }
}