import React from 'react';
import { Pin, Plus, Sparkles, Folder, ArrowRight, Tag, FileText } from 'lucide-react';
import MarkdownText from './MarkdownText';

interface ProjectNode {
  name: string;
  path: string;
  hasMeta: boolean;
  yamlError?: string;
  title: string;
  description: string;
  notes?: string;
  icon: string;
  bgcolor: string;
  fgcolor: string;
  colorSource: string;
  status: string;
  tags: string[];
  pinned: boolean;
  order: number;
  hidden: boolean;
  children: ProjectNode[];
  files: any[];
}

interface IconGridProps {
  nodes: ProjectNode;
  currentPath: string;
  onSelectPath: (path: string) => void;
  onCreateMeta: (path: string, e: React.MouseEvent) => void;
  searchQuery: string;
  statusFilter: string;
  selectedTags: string[];
  cardSize: number;
}

export default function IconGrid({
  nodes,
  currentPath,
  onSelectPath,
  onCreateMeta,
  searchQuery,
  statusFilter,
  selectedTags,
  cardSize,
}: IconGridProps) {
  function findNodeByPath(root: ProjectNode, targetPath: string): ProjectNode | null {
    if (root.path === targetPath) return root;
    for (const child of root.children || []) {
      const found = findNodeByPath(child, targetPath);
      if (found) return found;
    }
    return null;
  }

  let displayNodes: ProjectNode[] = [];
  if (nodes) {
    if (currentPath === '') {
      displayNodes = nodes.children || [];
    } else {
      const currentFolder = findNodeByPath(nodes, currentPath);
      displayNodes = currentFolder?.children || [];
    }
  }

  const filteredNodes = displayNodes.filter((node) => {
    if (node.hidden) return false;
    const matchQuery =
      !searchQuery ||
      node.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchStatus = statusFilter === 'all' || node.status === statusFilter;
    const matchTag = selectedTags.length === 0 || node.tags.some((t) => selectedTags.includes(t));

    return matchQuery && matchStatus && matchTag;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30">Actif</span>;
      case 'paused':
        return <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-amber-500/20 text-amber-300 rounded-full border border-amber-500/30">En pause</span>;
      case 'archived':
        return <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-slate-500/20 text-slate-300 rounded-full border border-slate-500/30">Archivé</span>;
      case 'idea':
        return <span className="px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30">Idée</span>;
      default:
        return null;
    }
  };

  return (
    <div
      className="grid gap-5 p-6 overflow-y-auto flex-1 custom-scrollbar"
      style={{
        gridTemplateColumns: `repeat(auto-fill, minmax(${cardSize}px, 1fr))`,
      }}
    >
      {filteredNodes.length === 0 ? (
        <div className="col-span-full py-16 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-500 border border-slate-700">
            <Folder size={32} />
          </div>
          <h3 className="text-lg font-medium text-slate-300">Aucun projet trouvé</h3>
          <p className="text-sm text-slate-500 mt-1">Modifiez vos filtres de recherche ou déposez un dossier dans PROJECTS_ROOT.</p>
        </div>
      ) : (
        filteredNodes.map((node) => {
          const isUnconfigured = !node.hasMeta;

          return (
            <div
              key={node.path}
              onClick={() => onSelectPath(node.path)}
              className={`group relative rounded-2xl p-5 transition-all duration-200 cursor-pointer flex flex-col justify-between border overflow-hidden ${
                isUnconfigured
                  ? 'bg-slate-900/60 border-dashed border-slate-700 hover:border-indigo-500 hover:bg-slate-900 shadow-sm'
                  : 'shadow-lg hover:shadow-xl hover:-translate-y-1'
              }`}
              style={
                !isUnconfigured
                  ? {
                      backgroundColor: node.bgcolor,
                      color: node.fgcolor,
                      borderColor: 'rgba(255, 255, 255, 0.1)',
                    }
                  : {}
              }
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm transition-transform group-hover:scale-105 shrink-0 ${
                      isUnconfigured
                        ? 'bg-slate-800 text-slate-400 border border-slate-700'
                        : 'bg-white/10 backdrop-blur-md'
                    }`}
                  >
                    {node.icon || '📁'}
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-semibold text-base leading-tight truncate ${isUnconfigured ? 'text-slate-200' : ''}`}>
                      {node.title || node.name}
                    </h3>
                    <p className={`text-xs opacity-75 font-mono mt-0.5 truncate ${isUnconfigured ? 'text-slate-400' : ''}`}>
                      {node.name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  {node.pinned && (
                    <span className="p-1.5 rounded-lg bg-black/25 backdrop-blur-md text-amber-300" title="Épinglé">
                      <Pin size={14} />
                    </span>
                  )}
                  {!isUnconfigured && getStatusBadge(node.status)}
                </div>
              </div>

              {/* Description with Markdown support */}
              <div className="my-2 flex-1 min-w-0">
                <div className={`text-xs leading-relaxed opacity-90 line-clamp-3 ${isUnconfigured ? 'text-slate-400' : ''}`}>
                  <MarkdownText content={node.description || 'Aucune description.'} />
                </div>
                {node.yamlError && (
                  <div className="mt-2 text-[11px] bg-red-500/20 text-red-300 px-2 py-1 rounded border border-red-500/30">
                    ⚠️ YAML invalide dans _meta.md
                  </div>
                )}
              </div>

              {/* Memo Badge if notes exist - strictly constrained to parent width */}
              {node.notes && (
                <div className="my-2 max-w-full overflow-hidden">
                  <span
                    title={node.notes}
                    className="inline-flex items-center space-x-1 px-2 py-1 rounded-md bg-black/30 backdrop-blur-md text-[11px] font-medium opacity-90 hover:opacity-100 cursor-help max-w-full truncate"
                  >
                    <FileText size={12} className="text-amber-400 shrink-0" />
                    <span className="truncate">Mémo : {node.notes}</span>
                  </span>
                </div>
              )}

              {/* Tags & Action footer */}
              <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between text-xs min-w-0">
                <div className="flex flex-wrap gap-1 max-w-[70%] overflow-hidden">
                  {node.tags && node.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium truncate ${
                        isUnconfigured ? 'bg-slate-800 text-slate-300' : 'bg-white/15'
                      }`}
                    >
                      #{tag}
                    </span>
                  ))}
                  {node.tags && node.tags.length > 2 && (
                    <span className="text-[10px] opacity-70 self-center">+{node.tags.length - 2}</span>
                  )}
                </div>

                {isUnconfigured ? (
                  <button
                    type="button"
                    onClick={(e) => onCreateMeta(node.path, e)}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-sm transition-all hover:scale-105 shrink-0"
                    title="Créer un fichier _meta.md pour ce dossier"
                  >
                    <Plus size={14} />
                    <span>Configurer</span>
                  </button>
                ) : (
                  <div className="flex items-center space-x-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                    <span>Ouvrir</span>
                    <ArrowRight size={14} />
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
