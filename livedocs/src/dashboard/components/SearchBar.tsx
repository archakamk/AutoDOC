import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useSearch } from '../hooks/useDocs';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const { results, loading, search } = useSearch();
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const containerRef = useRef<HTMLDivElement>(null);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setQuery(value);

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        search(value);
        setIsOpen(value.length > 0);
      }, 250);
    },
    [search]
  );

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={handleInput}
          onFocus={() => query && setIsOpen(true)}
          placeholder="Search docs..."
          className="w-full bg-surface-800 border border-surface-700 rounded-lg px-3 py-2 pl-8 text-sm text-surface-200 placeholder-surface-500 focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30 transition-colors"
        />
        <svg
          className="absolute left-2.5 top-2.5 w-4 h-4 text-surface-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        {loading && (
          <div className="absolute right-2.5 top-2.5 w-4 h-4 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        )}
      </div>

      {/* Search results dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-surface-800 border border-surface-700 rounded-lg shadow-xl max-h-80 overflow-y-auto">
          {results.map((result, i) => (
            <button
              key={`${result.filePath}-${result.docType}-${i}`}
              onClick={() => {
                setIsOpen(false);
                // Navigate to file (would need parent callback)
                window.location.hash = `#/file/${encodeURIComponent(result.filePath)}`;
              }}
              className="w-full text-left px-3 py-2 hover:bg-surface-700 transition-colors border-b border-surface-700/50 last:border-0"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-accent font-mono truncate flex-1">
                  {result.filePath}
                </span>
                <span className="text-xs text-surface-500 bg-surface-900 px-1.5 py-0.5 rounded">
                  {result.docType}
                </span>
              </div>
              <div
                className="text-xs text-surface-400 mt-1 line-clamp-2"
                dangerouslySetInnerHTML={{ __html: result.snippet }}
              />
            </button>
          ))}
        </div>
      )}

      {isOpen && query && results.length === 0 && !loading && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-surface-800 border border-surface-700 rounded-lg p-3 text-sm text-surface-500">
          No results found
        </div>
      )}
    </div>
  );
}
