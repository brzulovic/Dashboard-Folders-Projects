import React from 'react';
import { Pin, ArrowRight, ArrowLeft, Plus, Folder, Sparkles, FileText } from 'lucide-react';
import MarkdownText from './MarkdownText';

interface ProjectNode {
  name: string;
  path: string;
  hasMeta: boolean;
  title: string;
  description: string;
  notes?: string;
  icon: string;
  bgcolor: string;
  fgcolor: string;
  status: string;
  kanban: string;
  tags: string[];
  pinned: boolean;
  hidden: boolean;
  children: ProjectNode[];
}

interface KanbanBoardProps {
  tree: ProjectNode | null;
  onSelectPath: (path: string) => void;
  onCreateMeta: (path: string, e: React.MouseEvent) => void;
  onUpdateKanban: (path: string, newKanban: string) => void;
  searchQuery: string;
  selectedTags: string[];
}

const COLUMNS = [
  { id: 'backlog', label: 'Backlog / Idées', color: 'border-purple-500/30 bg-purple-950/10' },
  { id: 'todo', label: 'À faire', color: 'border-slate-700 bg-slate-900/40' },
  { id: 'in_progress', label: 'En cours', color: 'border-indigo-500/30 bg-indigo-950/10' },
  { id: 'review', label: 'En revue', color: 'border-amber-500/30 bg-amber-950/10' },
  { id: 'done', label: 'Terminé', color: 'border-emerald-500/30 bg-emerald-950/10' },
];

export default function KanbanBoard({
  tree,
  onSelectPath,
  onCreateMeta,
  onUpdateKanban,
  searchQuery,
  selectedTags,
}: KanbanBoardProps) {
  const projects: ProjectNode[] = [];

  function collectProjects(node: ProjectNode) {
    if (!node || node.hidden) return;
    if (node.path !== '') {
      projects.push(node);
    }
    if (node.children) {
      for (const child of node.children) {
        collectProjects(child);
      }
    }
  }

  if (tree) {
    collectProjects(tree);
  }

  const filteredProjects = projects.filter((p) => {
    if (p.kanban === 'off') return false;
    const matchTag = selectedTags.length === 0 || p.tags.some((t) => selectedTags.includes(t));
    if (!matchTag) return false;

    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex-1 flex overflow-x-auto p-6 gap-5 bg-slate-950 custom-scrollbar">
      {COLUMNS.map((col) => {
        const colProjects = filteredProjects.filter((p) => (p.kanban || 'todo') === col.id);

        return (
          <div
            key={col.id}
            className={`w-80 shrink-0 flex flex-col rounded-2xl border ${col.color} backdrop-blur-md max-h-full overflow-hidden shadow-lg`}
          >
            {/* Column Header */}
            <div className="p-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/60">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-sm text-slate-200">{col.label}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-xs font-mono">
                  {colProjects.length}
                </span>
              </div>
            </div>

            {/* Column Cards */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
              {colProjects.length === 0 ? (
                <div className="text-center py-10 text-slate-600 text-xs italic">
                  Aucun projet
                </div>
              ) : (
                colProjects.map((project) => {
                  const isUnconfigured = !project.hasMeta;

                  return (
                    <div
                      key={project.path}
                      onClick={() => onSelectPath(project.path)}
                      className="group relative rounded-xl p-4 transition-all duration-200 cursor-pointer flex flex-col justify-between border shadow-md hover:shadow-xl hover:-translate-y-0.5 overflow-hidden"
                      style={
                        !isUnconfigured
                          ? {
                              backgroundColor: project.bgcolor,
                              color: project.fgcolor,
                              borderColor: 'rgba(255, 255, 255, 0.1)',
                            }
                          : {
                              backgroundColor: '#0f172a',
                              color: '#f8fafc',
                              borderColor: 'rgba(255, 255, 255, 0.1)',
                            }
                      }
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <span className="text-xl shrink-0">{project.icon || '📁'}</span>
                          <h4 className="font-semibold text-sm leading-tight truncate">
                            {project.title || project.name}
                          </h4>
                        </div>
                        {project.pinned && <Pin size={12} className="text-amber-400 shrink-0" />}
                      </div>

                      <div className="text-xs opacity-80 line-clamp-2 my-1.5 leading-relaxed min-w-0">
                        <MarkdownText content={project.description || 'Aucune description.'} />
                      </div>

                      {/* Memo Badge if notes exist */}
                      {project.notes && (
                        <div className="my-1.5 max-w-full overflow-hidden">
                          <span
                            title={project.notes}
                            className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-black/30 text-[10px] font-medium opacity-90 cursor-help max-w-full truncate"
                          >
                            <FileText size={10} className="text-amber-400 shrink-0" />
                            <span className="truncate">Mémo : {project.notes}</span>
                          </span>
                        </div>
                      )}

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1 my-2 overflow-hidden">
                        {project.tags && project.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-black/20 truncate"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      {/* Footer Actions / Column Switcher */}
                      <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between text-[11px] min-w-0">
                        {isUnconfigured ? (
                          <button
                            type="button"
                            onClick={(e) => onCreateMeta(project.path, e)}
                            className="px-2 py-1 rounded bg-indigo-600 text-white font-medium flex items-center space-x-1 hover:bg-indigo-500 shrink-0"
                          >
                            <Plus size={12} />
                            <span>Configurer</span>
                          </button>
                        ) : (
                          <div className="flex items-center space-x-1 opacity-75 group-hover:opacity-100 w-full justify-between min-w-0">
                            <select
                              value={project.kanban || 'todo'}
                              onChange={(e) => {
                                e.stopPropagation();
                                onUpdateKanban(project.path, e.target.value);
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="bg-black/30 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none cursor-pointer shrink-0"
                            >
                              <option value="backlog" className="bg-slate-900 text-white">Backlog</option>
                              <option value="todo" className="bg-slate-900 text-white">À faire</option>
                              <option value="in_progress" className="bg-slate-900 text-white">En cours</option>
                              <option value="review" className="bg-slate-900 text-white">En revue</option>
                              <option value="done" className="bg-slate-900 text-white">Terminé</option>
                              <option value="off" className="bg-slate-900 text-white">Masquer Kanban</option>
                            </select>

                            <span className="font-mono opacity-60 text-[10px] truncate">{project.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
