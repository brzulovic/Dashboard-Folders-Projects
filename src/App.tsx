import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, FolderTree, PanelLeftClose, PanelLeft, LayoutGrid, Kanban as KanbanIcon, Filter } from 'lucide-react';
import TreePane from './components/TreePane';
import IconGrid from './components/IconGrid';
import KanbanBoard from './components/KanbanBoard';
import DetailPane from './components/DetailPane';
import FileViewerModal from './components/FileViewerModal';

export default function App() {
  const [tree, setTree] = useState<any>(null);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'kanban'>('grid');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [scanning, setScanning] = useState<boolean>(false);
  const [sseConnected, setSseConnected] = useState<boolean>(false);

  const fetchTree = async () => {
    try {
      const res = await fetch('/api/tree');
      const data = await res.json();
      if (!data.error) {
        setTree(data);
      }
    } catch (e) {
      console.error('Failed to fetch tree:', e);
    }
  };

  useEffect(() => {
    fetchTree();

    const eventSource = new EventSource('/api/events');

    eventSource.onopen = () => {
      setSseConnected(true);
    };

    eventSource.addEventListener('folder:updated', () => {
      fetchTree();
    });

    eventSource.addEventListener('meta:created', () => {
      fetchTree();
    });

    eventSource.addEventListener('meta:updated', () => {
      fetchTree();
    });

    eventSource.addEventListener('meta:deleted', () => {
      fetchTree();
    });

    eventSource.addEventListener('scan:done', () => {
      fetchTree();
    });

    eventSource.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleRescan = async () => {
    setScanning(true);
    try {
      await fetch('/api/scan', { method: 'POST' });
      await fetchTree();
    } catch (e) {
      console.error('Rescan failed:', e);
    } finally {
      setScanning(false);
    }
  };

  const handleCreateMeta = async (path: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/meta/${path}`, { method: 'POST' });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || 'Erreur');
      }
      fetchTree();
      setCurrentPath(path);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdateKanban = async (path: string, newKanban: string) => {
    try {
      const res = await fetch(`/api/meta/${path}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kanban: newKanban }),
      });
      if (!res.ok) throw new Error('Erreur lors de la mise à jour du kanban');
      fetchTree();
    } catch (e: any) {
      alert(e.message);
    }
  };

  // Collect all unique tags for filter
  const allTags: string[] = [];
  function collectTags(node: any) {
    if (node?.tags) {
      for (const t of node.tags) {
        if (!allTags.includes(t)) allTags.push(t);
      }
    }
    if (node?.children) {
      for (const c of node.children) collectTags(c);
    }
  }
  if (tree) collectTags(tree);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Sidebar / TreePane */}
      <TreePane
        tree={tree}
        currentPath={currentPath}
        onSelectPath={(path) => setCurrentPath(path)}
        collapsed={sidebarCollapsed}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        {/* Top Navigation & Toolbar */}
        <header className="h-16 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between shrink-0 gap-4">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Basculer l'arborescence"
            >
              {sidebarCollapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
            </button>

            <div className="flex items-center space-x-2 truncate">
              <span className="font-bold text-slate-100 tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                Dashboard Projets
              </span>
              <span className="text-slate-600">/</span>
              <span className="text-sm text-slate-400 font-mono truncate">
                {currentPath ? currentPath : 'Racine (~/projects)'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* View Mode Switcher (Grid vs Kanban) */}
            <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Vue Grille"
              >
                <LayoutGrid size={14} />
                <span className="hidden sm:inline">Grille</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Vue Tableau Kanban"
              >
                <KanbanIcon size={14} />
                <span className="hidden sm:inline">Kanban</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-56">
              <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Status Filter (only in grid mode) */}
            {viewMode === 'grid' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">Tous statuts</option>
                <option value="active">Actif</option>
                <option value="paused">En pause</option>
                <option value="archived">Archivé</option>
                <option value="idea">Idée</option>
              </select>
            )}

            {/* Rescan Button */}
            <button
              type="button"
              onClick={handleRescan}
              disabled={scanning}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors shadow-sm"
              title="Rescanner le disque"
            >
              <RefreshCw size={14} className={scanning ? 'animate-spin text-indigo-400' : ''} />
              <span className="hidden sm:inline">Rescanner</span>
            </button>
          </div>
        </header>

        {/* Tag filter bar if tags exist */}
        {allTags.length > 0 && viewMode === 'grid' && (
          <div className="bg-slate-900/50 border-b border-slate-800 px-6 py-2 flex items-center space-x-2 overflow-x-auto shrink-0">
            <span className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1 mr-1">
              <Filter size={12} /> Tags:
            </span>
            <button
              type="button"
              onClick={() => setTagFilter('')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                tagFilter === '' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              Tous
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tagFilter === tag ? '' : tag)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  tagFilter === tag ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Main View Area */}
        {tree && (
          viewMode === 'grid' ? (
            <IconGrid
              nodes={tree}
              currentPath={currentPath}
              onSelectPath={(path) => setCurrentPath(path)}
              onCreateMeta={handleCreateMeta}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              tagFilter={tagFilter}
            />
          ) : (
            <KanbanBoard
              tree={tree}
              onSelectPath={(path) => setCurrentPath(path)}
              onCreateMeta={handleCreateMeta}
              onUpdateKanban={handleUpdateKanban}
              searchQuery={searchQuery}
            />
          )
        )}
      </div>

      {/* Right Detail Pane */}
      <DetailPane
        currentPath={currentPath}
        onClose={() => setCurrentPath('')}
        onRefresh={fetchTree}
        onOpenFile={(filePath) => setSelectedFile(filePath)}
      />

      {/* File Viewer Modal */}
      <FileViewerModal filePath={selectedFile} onClose={() => setSelectedFile(null)} />
    </div>
  );
}
