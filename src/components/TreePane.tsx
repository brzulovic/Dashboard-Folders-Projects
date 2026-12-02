import React, { useState } from 'react';
import { Folder, FolderOpen, ChevronRight, ChevronDown, FileText, Sparkles, Pin } from 'lucide-react';

interface TreeNode {
  name: string;
  path: string;
  hasMeta: boolean;
  title: string;
  description: string;
  icon: string;
  status: string;
  pinned: boolean;
  hidden: boolean;
  children: TreeNode[];
  files: any[];
}

interface TreePaneProps {
  tree: TreeNode | null;
  currentPath: string;
  onSelectPath: (path: string) => void;
  collapsed: boolean;
}

function TreeNodeItem({
  node,
  currentPath,
  onSelectPath,
  depth = 0,
}: {
  node: TreeNode;
  currentPath: string;
  onSelectPath: (path: string) => void;
  depth?: number;
}) {
  const [isOpen, setIsOpen] = useState(depth < 2);
  const isSelected = currentPath === node.path;
  const hasChildren = node.children && node.children.length > 0;

  if (node.hidden) return null;

  return (
    <div className="select-none">
      <div
        onClick={() => onSelectPath(node.path)}
        className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-sm cursor-pointer transition-colors ${
          isSelected
            ? 'bg-indigo-600 text-white font-medium shadow-sm'
            : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
        }`}
        style={{ paddingLeft: `${Math.max(8, depth * 16 + 8)}px` }}
      >
        <div className="flex items-center space-x-2 truncate">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(!isOpen);
              }}
              className="p-0.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-white"
            >
              {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <span className="w-3.5 inline-block" />
          )}

          <span className="text-base">{node.icon || '📁'}</span>
          <span className="truncate">{node.title || node.name}</span>
        </div>

        <div className="flex items-center space-x-1.5 opacity-80 group-hover:opacity-100">
          {node.pinned && <Pin size={12} className={isSelected ? 'text-white' : 'text-amber-400'} />}
          {node.hasMeta ? (
            <span
              className={`w-2 h-2 rounded-full ${
                isSelected ? 'bg-white' : node.status === 'paused' ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              title="Configuré (_meta.md)"
            />
          ) : (
            <span
              className="w-2 h-2 rounded-full border border-dashed border-slate-400"
              title="Sans _meta.md (cliquer pour configurer)"
            />
          )}
        </div>
      </div>

      {isOpen && hasChildren && (
        <div className="space-y-0.5 mt-0.5">
          {node.children.map((child) => (
            <TreeNodeItem
              key={child.path}
              node={child}
              currentPath={currentPath}
              onSelectPath={onSelectPath}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TreePane({ tree, currentPath, onSelectPath, collapsed }: TreePaneProps) {
  if (collapsed) return null;

  return (
    <div className="w-72 bg-slate-900 border-r border-slate-800 flex flex-col h-full shrink-0">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FolderOpen className="text-indigo-400" size={20} />
          <h2 className="font-semibold text-slate-100 text-sm tracking-wide">Explorateur</h2>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
          Racine
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
        <div
          onClick={() => onSelectPath('')}
          className={`flex items-center space-x-2 px-2 py-2 rounded-lg text-sm cursor-pointer transition-colors ${
            currentPath === ''
              ? 'bg-indigo-600 text-white font-medium shadow-sm'
              : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
          }`}
        >
          <Folder size={16} className="text-indigo-400" />
          <span className="font-medium">Tous les projets</span>
        </div>

        <div className="pt-2 pb-1 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Dossiers
        </div>

        {tree && tree.children && tree.children.length > 0 ? (
          tree.children.map((child) => (
            <TreeNodeItem
              key={child.path}
              node={child}
              currentPath={currentPath}
              onSelectPath={onSelectPath}
            />
          ))
        ) : (
          <div className="text-xs text-slate-500 px-3 py-4 text-center">
            Aucun projet trouvé dans PROJECTS_ROOT
          </div>
        )}
      </div>
    </div>
  );
}
