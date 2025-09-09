'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import DirectoryBrowser from '@/components/DirectoryBrowser';

// Dynamic import for map to avoid SSR issues with Leaflet
const MapWithSelection = dynamic(() => import('@/components/MapWithSelection'), {
  ssr: false,
  loading: () => <div className="h-full flex items-center justify-center">Loading map...</div>
});

interface Bounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface Photo {
  id: string;
  file_path: string;
  filename: string;
  latitude: number;
  longitude: number;
  taken_at: string | null;
  camera_model: string | null;
  image_width: number | null;
  image_height: number | null;
}

export default function Home() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [filteredPhotos, setFilteredPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDirectory, setSelectedDirectory] = useState<string | null>(null);
  const [scanMessage, setScanMessage] = useState<string>('');

  const handleDirectorySelect = useCallback(async (directory: string) => {
    setLoading(true);
    setScanMessage('');
    setSelectedDirectory(directory);
    
    try {
      const response = await fetch('/api/photos/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ directory }),
      });
      
      const data = await response.json();
      
      if (data.photos) {
        setPhotos(data.photos);
        setFilteredPhotos(data.photos);
        setScanMessage(data.message || `Found ${data.photos.length} photos with GPS data`);
        
        if (data.total > data.scanned) {
          setScanMessage(prev => `${prev} (showing first ${data.scanned} of ${data.total} files)`);
        }
      }
    } catch (error) {
      console.error('Error scanning directory:', error);
      setScanMessage('Error scanning directory');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleBoundsSelect = useCallback((bounds: Bounds) => {
    const filtered = photos.filter(photo => 
      photo.latitude <= bounds.north &&
      photo.latitude >= bounds.south &&
      photo.longitude <= bounds.east &&
      photo.longitude >= bounds.west
    );
    setFilteredPhotos(filtered);
  }, [photos]);

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-gray-800 text-white p-4">
        <h1 className="text-2xl font-bold">Photo Map Viewer</h1>
        <div className="text-sm mt-1">
          {selectedDirectory ? (
            <div>
              <span>Directory: {selectedDirectory}</span>
              {scanMessage && <span className="ml-4">{scanMessage}</span>}
              {filteredPhotos.length !== photos.length && (
                <span className="ml-4">Showing {filteredPhotos.length} of {photos.length} photos in selected area</span>
              )}
            </div>
          ) : (
            <span>Select a directory to scan for photos</span>
          )}
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Directory Browser */}
        <div className="w-1/4 h-full border-r bg-gray-50 overflow-hidden">
          <DirectoryBrowser onDirectorySelect={handleDirectorySelect} />
        </div>

        {/* Map Section */}
        <div className="flex-1 h-full">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <p className="text-gray-500">Scanning directory for photos...</p>
            </div>
          ) : photos.length > 0 ? (
            <MapWithSelection 
              onBoundsSelect={handleBoundsSelect}
              photoMarkers={filteredPhotos.map(p => ({
                ...p,
                id: parseInt(p.id, 16) // Convert hex ID to number for compatibility
              }))}
            />
          ) : (
            <div className="h-full flex items-center justify-center">
              <p className="text-gray-500">
                {selectedDirectory 
                  ? 'No photos with GPS data found in this directory' 
                  : 'Select a directory from the left to scan for photos'}
              </p>
            </div>
          )}
        </div>

        {/* Photo Gallery Sidebar */}
        <div className="w-1/4 h-full border-l bg-white overflow-y-auto">
          <div className="p-4">
            <h3 className="font-semibold mb-3">
              Photos {filteredPhotos.length > 0 && `(${filteredPhotos.length})`}
            </h3>
            {filteredPhotos.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {filteredPhotos.map((photo) => (
                  <div key={photo.id} className="relative aspect-square">
                    <img
                      src={`/api/photo-file/${photo.id}?path=${encodeURIComponent(photo.file_path)}`}
                      alt={photo.filename}
                      className="w-full h-full object-cover rounded cursor-pointer hover:opacity-90"
                      loading="lazy"
                      title={photo.filename}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">
                {photos.length > 0 
                  ? 'Hold Shift and drag on the map to filter photos'
                  : 'No photos to display'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}