'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface Bounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface MapWithSelectionProps {
  onBoundsSelect: (bounds: Bounds) => void;
  photoMarkers?: Array<{
    id: number;
    latitude: number;
    longitude: number;
    file_path: string;
  }>;
}

export default function MapWithSelection({ onBoundsSelect, photoMarkers = [] }: MapWithSelectionProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const rectangleRef = useRef<L.Rectangle | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState<L.LatLng | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Initialize map
    const map = L.map(mapContainerRef.current).setView([40.7128, -74.0060], 5);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    mapRef.current = map;

    // Selection handling
    const handleMouseDown = (e: L.LeafletMouseEvent) => {
      if (e.originalEvent.shiftKey) {
        setIsSelecting(true);
        setSelectionStart(e.latlng);
        
        // Remove existing rectangle
        if (rectangleRef.current) {
          rectangleRef.current.remove();
        }
      }
    };

    const handleMouseMove = (e: L.LeafletMouseEvent) => {
      if (isSelecting && selectionStart) {
        // Remove existing rectangle
        if (rectangleRef.current) {
          rectangleRef.current.remove();
        }

        // Create new rectangle
        const bounds = L.latLngBounds(selectionStart, e.latlng);
        rectangleRef.current = L.rectangle(bounds, {
          color: '#3b82f6',
          weight: 2,
          fillOpacity: 0.2
        }).addTo(map);
      }
    };

    const handleMouseUp = (e: L.LeafletMouseEvent) => {
      if (isSelecting && selectionStart) {
        setIsSelecting(false);
        
        const bounds = L.latLngBounds(selectionStart, e.latlng);
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();
        
        onBoundsSelect({
          north: ne.lat,
          south: sw.lat,
          east: ne.lng,
          west: sw.lng
        });
        
        setSelectionStart(null);
      }
    };

    map.on('mousedown', handleMouseDown);
    map.on('mousemove', handleMouseMove);
    map.on('mouseup', handleMouseUp);

    return () => {
      map.off('mousedown', handleMouseDown);
      map.off('mousemove', handleMouseMove);
      map.off('mouseup', handleMouseUp);
    };
  }, []);

  // Update markers when photoMarkers change
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers
    photoMarkers.forEach(photo => {
      const marker = L.marker([photo.latitude, photo.longitude])
        .bindPopup(`<img src="/api/photo-thumb/${photo.id}" style="max-width: 200px;" /><br/>${photo.file_path.split('/').pop()}`)
        .addTo(mapRef.current!);
      
      markersRef.current.push(marker);
    });

    // Fit bounds if we have markers
    if (photoMarkers.length > 0) {
      const group = L.featureGroup(markersRef.current);
      mapRef.current.fitBounds(group.getBounds().pad(0.1));
    }
  }, [photoMarkers]);

  return (
    <div className="relative h-full w-full">
      <div ref={mapContainerRef} className="h-full w-full" />
      <div className="absolute top-4 left-4 bg-white p-2 rounded shadow-md z-[1000]">
        <p className="text-sm">Hold Shift + drag to select area</p>
      </div>
    </div>
  );
}