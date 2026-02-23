import React from 'react';
import { useStats, useCoverage } from '../hooks/useDocs';

export default function CoverageReport() {
  const { stats, loading: statsLoading } = useStats();
  const { data: coverage, loading: covLoading } = useCoverage();

  if (statsLoading || covLoading) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        Loading coverage data...
      </div>
    );
  }

  // Group coverage by directory
  const dirGroups = new Map<string, typeof coverage>();
  for (const entry of coverage) {
    const dir = entry.filePath.split('/').slice(0, -1).join('/') || '.';
    if (!dirGroups.has(dir)) dirGroups.set(dir, []);
    dirGroups.get(dir)!.push(entry);
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-xl font-bold text-surface-50 mb-6">Coverage Report</h2>

      {/* Summary cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Files" value={stats.totalFiles} />
          <StatCard
            label="Documented"
            value={stats.documentedFiles}
            color="text-emerald-400"
          />
          <StatCard
            label="Undocumented"
            value={stats.undocumentedFiles}
            color="text-red-400"
          />
          <StatCard
            label="Coverage"
            value={`${stats.coveragePercent.toFixed(1)}%`}
            color={stats.coveragePercent >= 80 ? 'text-emerald-400' : stats.coveragePercent >= 50 ? 'text-yellow-400' : 'text-red-400'}
          />
        </div>
      )}

      {/* Token usage */}
      {stats && (
        <div className="bg-surface-900 border border-surface-800 rounded-lg p-4 mb-8">
          <h3 className="text-sm font-semibold text-surface-300 mb-3">API Usage</h3>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-surface-500">Prompt Tokens</div>
              <div className="text-surface-200 font-mono">{stats.totalPrompt.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-surface-500">Completion Tokens</div>
              <div className="text-surface-200 font-mono">{stats.totalCompletion.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-surface-500">Estimated Cost</div>
              <div className="text-surface-200 font-mono">${stats.totalCost.toFixed(4)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Overall progress bar */}
      {stats && (
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-surface-300">Overall Coverage</span>
            <span className="text-surface-400">{stats.documentedFiles}/{stats.totalFiles} files</span>
          </div>
          <div className="w-full bg-surface-800 rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all ${
                stats.coveragePercent >= 80 ? 'bg-emerald-500' : stats.coveragePercent >= 50 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(100, stats.coveragePercent)}%` }}
            />
          </div>
        </div>
      )}

      {/* Per-directory breakdown */}
      <h3 className="text-lg font-semibold text-surface-100 mb-4">Per-Directory Coverage</h3>
      <div className="space-y-3">
        {[...dirGroups.entries()].map(([dir, files]) => {
          const totalExports = files.reduce((s, f) => s + f.totalExports, 0);
          const docExports = files.reduce((s, f) => s + f.documentedExports, 0);
          const pct = totalExports > 0 ? (docExports / totalExports) * 100 : 0;

          return (
            <div key={dir} className="bg-surface-900 border border-surface-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-sm text-surface-200">{dir}/</span>
                <span className={`text-sm font-medium ${pct >= 80 ? 'text-emerald-400' : pct >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {pct.toFixed(0)}%
                </span>
              </div>
              <div className="w-full bg-surface-800 rounded-full h-1.5 mb-3">
                <div
                  className={`h-1.5 rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>

              {/* File list */}
              <div className="space-y-1">
                {files.map((file) => (
                  <div key={file.filePath} className="flex items-center text-xs">
                    <span className={`w-2 h-2 rounded-full mr-2 ${
                      file.coveragePercent >= 80 ? 'bg-emerald-500' : file.coveragePercent >= 50 ? 'bg-yellow-500' : file.coveragePercent > 0 ? 'bg-orange-500' : 'bg-red-500'
                    }`} />
                    <span className="font-mono text-surface-400 flex-1 truncate">
                      {file.filePath.split('/').pop()}
                    </span>
                    <span className="text-surface-500">
                      {file.documentedExports}/{file.totalExports} exports
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {dirGroups.size === 0 && (
        <div className="text-center text-surface-500 py-12">
          No coverage data available yet.
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color = 'text-surface-100',
}: {
  label: string;
  value: string | number;
  color?: string;
}) {
  return (
    <div className="bg-surface-900 border border-surface-800 rounded-lg p-4">
      <div className="text-xs text-surface-500 uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
