import React, { useState, useEffect, useRef } from 'react';
import { Search, RefreshCw, PanelLeftClose, PanelLeft, LayoutGrid, List as ListIcon, Kanban as KanbanIcon, Filter, Plus, SlidersHorizontal, Check, Sun, Moon } from 'lucide-react';
import TreePane from './components/TreePane';
import IconGrid from './components/IconGrid';
import ListView from './components/ListView';
import KanbanBoard from './components/KanbanBoard';
import DetailPane from './components/DetailPane';
import FileViewerModal from './components/FileViewerModal';

export default function App() {
  const [tree, setTree] = useState<any>(null);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showTagDropdown, setShowTagDropdown] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'kanban'>('grid');
  const [cardSize, setCardSize] = useState<number>(260);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [scanning, setScanning] = useState<boolean>(false);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const tagDropdownRef = useRef<HTMLDivElement>(null);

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

    const handleClickOutside = (e: MouseEvent) => {
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(e.target as Node)) {
        setShowTagDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      eventSource.close();
      document.removeEventListener('mousedown', handleClickOutside);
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

  const toggleTagSelection = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`flex h-screen font-sans overflow-hidden transition-colors duration-200 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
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
        <header className={`h-16 border-b px-6 flex items-center justify-between shrink-0 gap-4 transition-colors ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
          <div className="flex items-center space-x-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className={`p-2 rounded-xl transition-colors ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
              title="Basculer l'arborescence"
            >
              {sidebarCollapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
            </button>

            <div className="flex items-center space-x-2 truncate">
              <span className={`font-bold tracking-tight flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                Dashboard Projets
              </span>
              <span className={isDark ? 'text-slate-600' : 'text-slate-400'}>/</span>
              <span className={`text-sm font-mono truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {currentPath ? currentPath : 'Racine (~/projects)'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Theme Switcher */}
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className={`p-2 rounded-xl transition-colors border ${isDark ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'}`}
              title={isDark ? 'Passer au mode clair' : 'Passer au mode sombre'}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* View Mode Switcher */}
            <div className={`flex items-center border rounded-xl p-1 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Vue Grille (Cards)"
              >
                <LayoutGrid size={14} />
                <span className="hidden sm:inline">Grille</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Vue Liste (Colonnes)"
              >
                <ListIcon size={14} />
                <span className="hidden sm:inline">Liste</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Vue Tableau Kanban"
              >
                <KanbanIcon size={14} />
                <span className="hidden sm:inline">Kanban</span>
              </button>
            </div>

            {/* Card Size Slider */}
            {viewMode === 'grid' && (
              <div className={`hidden md:flex items-center space-x-2 border px-3 py-1.5 rounded-xl ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                <SlidersHorizontal size={14} className="text-slate-400 shrink-0" />
                <input
                  type="range"
                  min="160"
                  max="380"
                  step="10"
                  value={cardSize}
                  onChange={(e) => setCardSize(Number(e.target.value))}
                  className="w-24 accent-indigo-500 cursor-pointer"
                  title="Agrandir / Réduire les tuiles"
                />
              </div>
            )}

            {/* Search Input */}
            <div className="relative w-48 lg:w-56">
              <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full border rounded-xl pl-9 pr-4 py-2 text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-100 border-slate-200 text-slate-900'}`}
              />
            </div>

            {/* Status Filter */}
            {viewMode !== 'kanban' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-800'}`}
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
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors shadow-sm ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'}`}
              title="Rescanner le disque"
            >
              <RefreshCw size={14} className={scanning ? 'animate-spin text-indigo-400' : ''} />
              <span className="hidden sm:inline">Rescanner</span>
            </button>
          </div>
        </header>

        {/* Multi-Tag Filter Bar */}
        {allTags.length > 0 && (
          <div className={`relative border-b px-6 py-2 flex items-center space-x-2 overflow-x-auto shrink-0 transition-colors ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
            <span className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1 mr-1">
              <Filter size={12} /> Tags:
            </span>

            {/* Add Tag Filter Button (+) */}
            <div className="relative" ref={tagDropdownRef}>
              <button
                type="button"
                onClick={() => setShowTagDropdown(!showTagDropdown)}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-sm"
                title="Filtrer par tags multiples"
              >
                <Plus size={14} />
                <span>Tags</span>
                {selectedTags.length > 0 && (
                  <span className="ml-1 w-4 h-4 rounded-full bg-white text-indigo-900 text-[10px] font-bold flex items-center justify-center">
                    {selectedTags.length}
                  </span>
                )}
              </button>

              {/* Tag Selection Dropdown */}
              {showTagDropdown && (
                <div className={`absolute left-0 top-9 z-30 w-56 p-3 border rounded-2xl shadow-2xl space-y-2 backdrop-blur-md ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                  <div className={`flex items-center justify-between pb-2 border-b ${isDark ? 'border-slate-800 text-slate-300' : 'border-slate-100 text-slate-700'}`}>
                    <span className="text-xs font-semibold">Sélectionner des tags</span>
                    {selectedTags.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedTags([])}
                        className="text-[11px] text-indigo-500 hover:underline"
                      >
                        Effacer
                      </button>
                    )}
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
                    {allTags.map((tag) => {
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <div
                          key={tag}
                          onClick={() => toggleTagSelection(tag)}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer transition-colors ${
                            isSelected ? 'bg-indigo-600 text-white font-medium' : isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>#{tag}</span>
                          {isSelected && <Check size={14} />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Selected Tags Badges */}
            {selectedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTagSelection(tag)}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 transition-colors"
                title="Retirer ce filtre"
              >
                <span>#{tag}</span>
                <span className="text-[10px] opacity-75">✕</span>
              </button>
            ))}

            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTags([])}
                className="text-xs text-indigo-500 hover:underline ml-2 font-medium"
              >
                Tout réinitialiser
              </button>
            )}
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
              selectedTags={selectedTags}
              cardSize={cardSize}
            />
          ) : viewMode === 'list' ? (
            <ListView
              nodes={tree}
              currentPath={currentPath}
              onSelectPath={(path) => setCurrentPath(path)}
              onCreateMeta={handleCreateMeta}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              selectedTags={selectedTags}
            />
          ) : (
            <KanbanBoard
              tree={tree}
              onSelectPath={(path) => setCurrentPath(path)}
              onCreateMeta={handleCreateMeta}
              onUpdateKanban={handleUpdateKanban}
              searchQuery={searchQuery}
              selectedTags={selectedTags}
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
