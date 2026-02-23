import { useState, useEffect, useCallback } from 'react';

const API_BASE = '/api';

/** Fetches data from the LiveDocs API */
async function fetchApi<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

interface FileDoc {
  file: {
    id: number;
    path: string;
    hash: string;
    last_parsed: string;
    language: string;
  } | null;
  docs: Array<{
    id: number;
    file_id: number;
    doc_type: string;
    content_markdown: string;
    generated_at: string;
    model_used: string;
    prompt_tokens: number;
    completion_tokens: number;
  }>;
}

/** Hook for fetching documentation for a specific file */
export function useFileDocs(filePath: string | null) {
  const [data, setData] = useState<FileDoc | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!filePath) {
      setData(null);
      return;
    }

    setLoading(true);
    setError(null);

    fetchApi<FileDoc>(`/docs/file?path=${encodeURIComponent(filePath)}`)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [filePath]);

  return { data, loading, error };
}

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  language?: string;
  hasDoc?: boolean;
  children?: TreeNode[];
  docCoverage?: number;
}

/** Hook for fetching the file tree */
export function useFileTree() {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchApi<TreeNode[]>('/docs/tree')
      .then(setTree)
      .catch(() => setTree([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { tree, loading, refresh };
}

interface SearchResult {
  filePath: string;
  docType: string;
  snippet: string;
  score: number;
}

/** Hook for searching documentation */
export function useSearch() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchApi<{ results: SearchResult[] }>(`/search?q=${encodeURIComponent(query)}`);
      setResults(data.results);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { results, loading, search };
}

interface ChangelogEntry {
  id: number;
  timestamp: string;
  files_changed: string;
  summary: string;
  diff_description: string;
}

/** Hook for fetching changelog entries */
export function useChangelog() {
  const [entries, setEntries] = useState<ChangelogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchApi<ChangelogEntry[]>('/docs/changelog')
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { entries, loading, refresh };
}

interface Stats {
  totalFiles: number;
  documentedFiles: number;
  staleFiles: number;
  undocumentedFiles: number;
  coveragePercent: number;
  lastUpdate: string | null;
  totalPrompt: number;
  totalCompletion: number;
  totalCost: number;
}

/** Hook for fetching analytics stats */
export function useStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchApi<Stats>('/analytics/stats')
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { stats, loading, refresh };
}

interface CoverageEntry {
  fileId: number;
  filePath: string;
  totalExports: number;
  documentedExports: number;
  coveragePercent: number;
}

/** Hook for fetching coverage data */
export function useCoverage() {
  const [data, setData] = useState<CoverageEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchApi<CoverageEntry[]>('/analytics/coverage')
      .then(setData)
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { data, loading, refresh };
}

interface GraphData {
  nodes: Array<{ id: string }>;
  links: Array<{ source: string; target: string; type: string }>;
}

/** Hook for fetching dependency graph data */
export function useGraph() {
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    fetchApi<GraphData>('/graph')
      .then(setGraph)
      .catch(() => setGraph(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { graph, loading, refresh };
}
