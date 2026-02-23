import React, { useState } from 'react';
import { useChangelog } from '../hooks/useDocs';

export default function ChangeTimeline() {
  const { entries, loading } = useChangelog();
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        Loading changelog...
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        <div className="text-center">
          <p className="text-lg mb-2">No changes recorded yet</p>
          <p className="text-sm">
            Changes will appear here as files are modified and documentation is regenerated.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h2 className="text-xl font-bold text-surface-50 mb-6">Change Timeline</h2>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-px bg-surface-700" />

        <div className="space-y-4">
          {entries.map((entry) => {
            const files = parseFiles(entry.files_changed);
            const isExpanded = expandedIds.has(entry.id);

            return (
              <div key={entry.id} className="relative pl-10">
                {/* Timeline dot */}
                <div className="absolute left-2.5 top-2 w-3 h-3 rounded-full bg-accent border-2 border-surface-950" />

                <div className="bg-surface-900 border border-surface-800 rounded-lg p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-surface-200 text-sm">{entry.summary}</p>
                      <p className="text-xs text-surface-500 mt-1">
                        {formatTimestamp(entry.timestamp)}
                      </p>
                    </div>
                    <span className="text-xs bg-surface-800 text-surface-400 px-2 py-0.5 rounded-full whitespace-nowrap">
                      {files.length} file{files.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* File list */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {files.slice(0, isExpanded ? undefined : 3).map((file) => (
                      <span
                        key={file}
                        className="text-xs font-mono text-accent bg-accent/10 px-2 py-0.5 rounded"
                      >
                        {file}
                      </span>
                    ))}
                    {!isExpanded && files.length > 3 && (
                      <button
                        onClick={() => toggleExpand(entry.id)}
                        className="text-xs text-surface-500 hover:text-surface-300 px-2 py-0.5"
                      >
                        +{files.length - 3} more
                      </button>
                    )}
                  </div>

                  {/* Diff description */}
                  {entry.diff_description && (
                    <button
                      onClick={() => toggleExpand(entry.id)}
                      className="mt-2 text-xs text-surface-500 hover:text-surface-300 flex items-center gap-1"
                    >
                      {isExpanded ? '\u25BC' : '\u25B6'} {isExpanded ? 'Hide' : 'Show'} details
                    </button>
                  )}
                  {isExpanded && entry.diff_description && (
                    <pre className="mt-2 text-xs text-surface-400 bg-surface-950 rounded p-3 overflow-x-auto whitespace-pre-wrap">
                      {entry.diff_description}
                    </pre>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function parseFiles(filesJson: string): string[] {
  try {
    return JSON.parse(filesJson);
  } catch {
    return [filesJson];
  }
}

function formatTimestamp(ts: string): string {
  try {
    const date = new Date(ts);
    return date.toLocaleString();
  } catch {
    return ts;
  }
}
