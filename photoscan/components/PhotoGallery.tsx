'use client';

import { useState } from 'react';
import Image from 'next/image';

interface Photo {
  id: number;
  file_path: string;
  latitude: number;
  longitude: number;
  taken_at: string | null;
  camera_model: string | null;
  image_width: number | null;
  image_height: number | null;
}

interface PhotoGalleryProps {
  photos: Photo[];
}

export default function PhotoGallery({ photos }: PhotoGalleryProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 p-4">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="relative aspect-square cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => setSelectedPhoto(photo)}
          >
            <img
              src={`/api/photo-thumb/${photo.id}`}
              alt={photo.file_path.split('/').pop()}
              className="w-full h-full object-cover rounded"
              loading="lazy"
            />
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="relative max-w-7xl max-h-[90vh] w-full">
            <button
              className="absolute -top-10 right-0 text-white text-2xl hover:text-gray-300"
              onClick={() => setSelectedPhoto(null)}
            >
              ✕
            </button>
            
            <img
              src={`/api/photo-thumb/${selectedPhoto.id}`}
              alt={selectedPhoto.file_path.split('/').pop()}
              className="max-w-full max-h-[80vh] mx-auto"
            />
            
            <div className="mt-4 text-white text-sm">
              <p className="font-semibold">{selectedPhoto.file_path.split('/').pop()}</p>
              <p>Taken: {formatDate(selectedPhoto.taken_at)}</p>
              {selectedPhoto.camera_model && <p>Camera: {selectedPhoto.camera_model}</p>}
              <p>Location: {selectedPhoto.latitude.toFixed(6)}, {selectedPhoto.longitude.toFixed(6)}</p>
              {selectedPhoto.image_width && selectedPhoto.image_height && (
                <p>Dimensions: {selectedPhoto.image_width} × {selectedPhoto.image_height}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}