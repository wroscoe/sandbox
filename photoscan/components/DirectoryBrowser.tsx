'use client';

import { useState, useEffect } from 'react';

interface Directory {
  name: string;
  path: string;
  hasPhotos: boolean;
}

interface DirectoryBrowserProps {
  onDirectorySelect: (path: string) => void;
}

export default function DirectoryBrowser({ onDirectorySelect }: DirectoryBrowserProps) {
  const [currentPath, setCurrentPath] = useState<string>('');
  const [parentPath, setParentPath] = useState<string | null>(null);
  const [directories, setDirectories] = useState<Directory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDirectories = async (path?: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const url = path 
        ? `/api/browse?path=${encodeURIComponent(path)}`
        : '/api/browse';
        
      const response = await fetch(url);
      const data = await response.json();
      
      if (!response.ok) {
        setError(data.error || 'Failed to browse directory');
      } else {
        setCurrentPath(data.currentPath);
        setParentPath(data.parentPath);
        setDirectories(data.directories);
      }
    } catch (err) {
      setError('Failed to fetch directories');
      console.error('Browse error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectories();
  }, []);

  const handleDirectoryClick = (dir: Directory) => {
    fetchDirectories(dir.path);
  };

  const handleParentClick = () => {
    if (parentPath) {
      fetchDirectories(parentPath);
    }
  };

  const handleSelectCurrent = () => {
    onDirectorySelect(currentPath);
  };

  return (
    <div className="bg-white rounded-lg shadow-md h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-2">Browse Server Directories</h2>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-600">Current:</span>
          <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded flex-1 truncate">
            {currentPath}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="text-center text-gray-500">Loading...</div>
        ) : error ? (
          <div className="text-red-500">{error}</div>
        ) : (
          <div className="space-y-1">
            {parentPath && (
              <button
                onClick={handleParentClick}
                className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded flex items-center gap-2"
              >
                <span className="text-gray-500">↑</span>
                <span>..</span>
              </button>
            )}
            
            {directories.map((dir) => (
              <button
                key={dir.path}
                onClick={() => handleDirectoryClick(dir)}
                className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className="text-blue-500">📁</span>
                  <span className="truncate">{dir.name}</span>
                </div>
                {dir.hasPhotos && (
                  <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                    has photos
                  </span>
                )}
              </button>
            ))}
            
            {directories.length === 0 && !parentPath && (
              <div className="text-gray-500 text-center py-4">
                No subdirectories found
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-4 border-t">
        <button
          onClick={handleSelectCurrent}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
        >
          Scan This Directory for Photos
        </button>
      </div>
    </div>
  );
}