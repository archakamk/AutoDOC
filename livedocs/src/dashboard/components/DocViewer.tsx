import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { useFileDocs } from '../hooks/useDocs';

interface DocViewerProps {
  filePath: string | null;
}

export default function DocViewer({ filePath }: DocViewerProps) {
  const { data, loading, error } = useFileDocs(filePath);

  if (!filePath) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        <div className="text-center">
          <div className="text-4xl mb-4 opacity-30">&#128196;</div>
          <p className="text-lg">Select a file from the sidebar to view its documentation</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        <div className="animate-pulse">Loading documentation...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-red-400">
        Error loading documentation: {error}
      </div>
    );
  }

  if (!data || data.docs.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        <div className="text-center">
          <p className="text-lg mb-2">No documentation generated yet</p>
          <p className="text-sm">
            Run <code className="text-accent bg-surface-800 px-2 py-0.5 rounded">livedocs generate {filePath}</code> to generate docs for this file.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 pb-20">
      {/* File header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-surface-50 mb-1 font-mono">{filePath}</h1>
        {data.file && (
          <div className="flex gap-4 text-xs text-surface-500">
            <span>Language: <span className="text-surface-300">{data.file.language}</span></span>
            <span>Last parsed: <span className="text-surface-300">{formatDate(data.file.last_parsed)}</span></span>
          </div>
        )}
      </div>

      {/* Documentation sections */}
      {data.docs.map((doc) => (
        <div key={doc.id} className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-accent uppercase tracking-wider">
              {formatDocType(doc.doc_type)}
            </h2>
            <div className="flex gap-3 text-xs text-surface-500">
              <span>Model: {doc.model_used}</span>
              <span>Tokens: {(doc.prompt_tokens + doc.completion_tokens).toLocaleString()}</span>
              <span>{formatDate(doc.generated_at)}</span>
            </div>
          </div>
          <div className="doc-content bg-surface-900/50 rounded-lg border border-surface-800 p-6">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
            >
              {doc.content_markdown}
            </ReactMarkdown>
          </div>
        </div>
      ))}
    </div>
  );
}

function formatDocType(type: string): string {
  const labels: Record<string, string> = {
    overview: 'File Overview',
    functions: 'API Reference',
    relationships: 'Module Relationships',
  };
  return labels[type] ?? type;
}

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString();
  } catch {
    return dateStr;
  }
}
