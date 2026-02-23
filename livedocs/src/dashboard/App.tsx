import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import DocViewer from './components/DocViewer';
import DependencyGraph from './components/DependencyGraph';
import SearchBar from './components/SearchBar';
import ChangeTimeline from './components/ChangeTimeline';
import CoverageReport from './components/CoverageReport';
import LiveIndicator from './components/LiveIndicator';
import { useWebSocket } from './hooks/useWebSocket';

export default function App() {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'docs' | 'graph' | 'timeline' | 'coverage'>('docs');
  const { status, lastUpdate, updates } = useWebSocket();

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <div className="w-72 flex-shrink-0 bg-surface-900 border-r border-surface-700 flex flex-col">
        <div className="p-4 border-b border-surface-700">
          <h1 className="text-lg font-bold text-surface-50 flex items-center gap-2">
            <span className="text-accent">LiveDocs</span>
            <LiveIndicator status={status} lastUpdate={lastUpdate} />
          </h1>
        </div>
        <div className="p-3">
          <SearchBar />
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar
            selectedFile={selectedFile}
            onSelectFile={(path) => {
              setSelectedFile(path);
              setActiveTab('docs');
            }}
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab Bar */}
        <div className="flex items-center bg-surface-900 border-b border-surface-700 px-4">
          <nav className="flex gap-1">
            {(['docs', 'graph', 'timeline', 'coverage'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-3 text-sm font-medium capitalize transition-colors ${
                  activeTab === tab
                    ? 'text-accent border-b-2 border-accent'
                    : 'text-surface-400 hover:text-surface-200'
                }`}
              >
                {tab === 'docs' ? 'Documentation' : tab === 'graph' ? 'Dependencies' : tab === 'timeline' ? 'Changes' : 'Coverage'}
              </button>
            ))}
          </nav>
          <div className="flex-1" />
          <div className="text-xs text-surface-500">
            {selectedFile && activeTab === 'docs' && (
              <span className="font-mono">{selectedFile}</span>
            )}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'docs' && (
            <DocViewer filePath={selectedFile} />
          )}
          {activeTab === 'graph' && (
            <DependencyGraph highlightFile={selectedFile} onSelectFile={(p) => { setSelectedFile(p); setActiveTab('docs'); }} />
          )}
          {activeTab === 'timeline' && (
            <ChangeTimeline />
          )}
          {activeTab === 'coverage' && (
            <CoverageReport />
          )}
        </div>
      </div>
    </div>
  );
}
