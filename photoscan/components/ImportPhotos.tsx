'use client';

import { useState } from 'react';

interface ImportResult {
  message: string;
  imported: number;
  total: number;
  photosWithGPS: number;
  errors?: string[];
}

export default function ImportPhotos({ onImportComplete }: { onImportComplete?: () => void }) {
  const [directory, setDirectory] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    if (!directory.trim()) {
      setError('Please enter a directory path');
      return;
    }

    setIsImporting(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/photos/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ directory: directory.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Import failed');
      } else {
        setResult(data);
        if (onImportComplete) {
          onImportComplete();
        }
      }
    } catch (err) {
      setError('Failed to import photos');
      console.error('Import error:', err);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4">Import Photos</h2>
      
      <div className="space-y-4">
        <div>
          <label htmlFor="directory" className="block text-sm font-medium text-gray-700 mb-2">
            Directory Path
          </label>
          <input
            type="text"
            id="directory"
            value={directory}
            onChange={(e) => setDirectory(e.target.value)}
            placeholder="/path/to/your/photos"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isImporting}
          />
          <p className="mt-1 text-sm text-gray-500">
            Enter the full path to the directory containing your photos
          </p>
        </div>

        <button
          onClick={handleImport}
          disabled={isImporting}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isImporting ? 'Importing...' : 'Import Photos'}
        </button>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {result && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-green-700 font-semibold">{result.message}</p>
            <ul className="mt-2 text-sm text-green-600 space-y-1">
              <li>• Imported: {result.imported} photos</li>
              <li>• Total files found: {result.total}</li>
              <li>• Photos with GPS: {result.photosWithGPS}</li>
            </ul>
            {result.errors && result.errors.length > 0 && (
              <div className="mt-3 pt-3 border-t border-green-200">
                <p className="text-orange-600 text-sm font-medium">Some files had errors:</p>
                <ul className="mt-1 text-xs text-orange-500">
                  {result.errors.map((err, i) => (
                    <li key={i} className="truncate">• {err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="text-sm text-gray-500 space-y-1">
          <p>Supported formats: JPEG, PNG, TIFF, HEIC, WebP, GIF</p>
          <p>RAW formats: CR2, CR3, NEF, ARW, RAF, RW2, ORF, DNG</p>
        </div>
      </div>
    </div>
  );
}