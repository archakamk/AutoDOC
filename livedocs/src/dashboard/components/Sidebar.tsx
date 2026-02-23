import React, { useState } from 'react';
import { useFileTree } from '../hooks/useDocs';

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  language?: string;
  hasDoc?: boolean;
  children?: TreeNode[];
  docCoverage?: number;
}

interface SidebarProps {
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
}

export default function Sidebar({ selectedFile, onSelectFile }: SidebarProps) {
  const { tree, loading } = useFileTree();

  if (loading) {
    return (
      <div className="p-4 text-surface-500 text-sm">
        Loading file tree...
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <div className="p-4 text-surface-500 text-sm">
        No files found. Run <code className="text-accent">livedocs init</code> first.
      </div>
    );
  }

  return (
    <div className="text-sm">
      {tree.map((node) => (
        <TreeItem
          key={node.path}
          node={node}
          selectedFile={selectedFile}
          onSelectFile={onSelectFile}
          depth={0}
        />
      ))}
    </div>
  );
}

interface TreeItemProps {
  node: TreeNode;
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
  depth: number;
}

function TreeItem({ node, selectedFile, onSelectFile, depth }: TreeItemProps) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isDir = node.type === 'directory';
  const isSelected = node.path === selectedFile;

  const statusColor = isDir
    ? getCoverageColor(node.docCoverage ?? 0)
    : node.hasDoc
      ? 'bg-emerald-500'
      : 'bg-red-500';

  const langIcon = getLanguageIcon(node.language ?? '');

  if (isDir) {
    return (
      <div>
        <button
          onClick={() => setExpanded(!expanded)}
          className={`w-full flex items-center gap-1.5 px-2 py-1 hover:bg-surface-800 transition-colors`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          <span className="text-surface-500 w-4 text-center text-xs">
            {expanded ? '\u25BC' : '\u25B6'}
          </span>
          <span className={`w-2 h-2 rounded-full ${statusColor} flex-shrink-0`} />
          <span className="text-surface-300 truncate">{node.name}</span>
          {node.docCoverage !== undefined && (
            <span className="ml-auto text-xs text-surface-500">
              {Math.round(node.docCoverage)}%
            </span>
          )}
        </button>
        {expanded && node.children?.map((child) => (
          <TreeItem
            key={child.path}
            node={child}
            selectedFile={selectedFile}
            onSelectFile={onSelectFile}
            depth={depth + 1}
          />
        ))}
      </div>
    );
  }

  return (
    <button
      onClick={() => onSelectFile(node.path)}
      className={`w-full flex items-center gap-1.5 px-2 py-1 transition-colors ${
        isSelected
          ? 'bg-accent/20 text-accent-light'
          : 'hover:bg-surface-800 text-surface-300'
      }`}
      style={{ paddingLeft: `${depth * 16 + 8}px` }}
    >
      <span className="w-4 text-center text-xs opacity-0">.</span>
      <span className={`w-2 h-2 rounded-full ${statusColor} flex-shrink-0`} />
      <span className="text-xs text-surface-500 w-4">{langIcon}</span>
      <span className="truncate">{node.name}</span>
    </button>
  );
}

function getCoverageColor(pct: number): string {
  if (pct >= 80) return 'bg-emerald-500';
  if (pct >= 40) return 'bg-yellow-500';
  if (pct > 0) return 'bg-orange-500';
  return 'bg-surface-600';
}

function getLanguageIcon(language: string): string {
  const icons: Record<string, string> = {
    typescript: 'TS',
    python: 'PY',
    go: 'GO',
    rust: 'RS',
    java: 'JV',
    ruby: 'RB',
    c: 'C',
    cpp: 'C+',
  };
  return icons[language] || '';
}
