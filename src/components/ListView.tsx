import React from 'react';
import { Pin, Plus, ArrowRight, Folder, Tag, FileText } from 'lucide-react';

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
  status: string;
  tags: string[];
  pinned: boolean;
  order: number;
  hidden: boolean;
  children: ProjectNode[];
  files: any[];
}

interface ListViewProps {
  nodes: ProjectNode;
  currentPath: string;
  onSelectPath: (path: string) => void;
  onCreateMeta: (path: string, e: React.MouseEvent) => void;
  searchQuery: string;
  statusFilter: string;
  selectedTags: string[];
}

export default function ListView({
  nodes,
  currentPath,
  onSelectPath,
  onCreateMeta,
  searchQuery,
  statusFilter,
  selectedTags,
}: ListViewProps) {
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
    <div className="flex-1 overflow-y-auto p-6 space-y-2 custom-scrollbar">
      {filteredNodes.length === 0 ? (
        <div className="py-16 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-500 border border-slate-700">
            <Folder size={32} />
          </div>
          <h3 className="text-lg font-medium text-slate-300">Aucun projet trouvé</h3>
          <p className="text-sm text-slate-500 mt-1">Modifiez vos filtres de recherche.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl divide-y divide-slate-800">
          {filteredNodes.map((node) => {
            const isUnconfigured = !node.hasMeta;

            return (
              <div
                key={node.path}
                onClick={() => onSelectPath(node.path)}
                className="group flex items-center justify-between px-5 py-3.5 hover:bg-slate-800/60 cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl shrink-0 shadow-sm">
                    {node.icon || '📁'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-semibold text-sm text-slate-100 truncate">{node.title || node.name}</h4>
                      {node.pinned && <Pin size={12} className="text-amber-400 shrink-0" />}
                      {node.notes && (
                        <span title={node.notes} className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-medium cursor-help">
                          <FileText size={10} />
                          <span>Mémo</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {node.description || 'Aucune description'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 shrink-0">
                  <div className="hidden sm:flex flex-wrap gap-1 max-w-xs justify-end">
                    {node.tags && node.tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {!isUnconfigured && getStatusBadge(node.status)}

                  {isUnconfigured ? (
                    <button
                      type="button"
                      onClick={(e) => onCreateMeta(node.path, e)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-sm transition-all flex items-center space-x-1"
                    >
                      <Plus size={14} />
                      <span>Configurer</span>
                    </button>
                  ) : (
                    <ArrowRight size={16} className="text-slate-500 group-hover:text-white transition-colors" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
