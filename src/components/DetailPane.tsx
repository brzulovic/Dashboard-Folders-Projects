import React, { useState, useEffect } from 'react';
import { X, Save, Trash2, Pin, Tag, FileText, Folder, Sparkles, ExternalLink, AlertCircle, Smile } from 'lucide-react';

interface DetailPaneProps {
  currentPath: string;
  onClose: () => void;
  onRefresh: () => void;
  onOpenFile: (filePath: string) => void;
}

const EXTENDED_EMOJIS = [
  '🚀', '💻', '📊', '🎨', '⚡', '🛒', '📱', '🌐', 
  '🔒', '🛠️', '💡', '🤖', '📁', '🔥', '☕', '🎮', 
  '📦', '📈', '📝', '⭐', '🧪', '⚙️', '🎯', '🔮',
  '🐳', '🐧', '🍎', '🍓', '📂', '📚', '✏️', '📌',
  '🔑', '🏷️', '📢', '🔔', '💬', '👥', '👤', '🛡️',
  '🔍', '⏱️', '📅', '🏆', '🥇', '💡', '💬', '💬',
  '🌐', '🌍', '🏠', '🏗️', '🧩', '⚡', '💡', '🔥'
];

export default function DetailPane({ currentPath, onClose, onRefresh, onOpenFile }: DetailPaneProps) {
  const [folderData, setFolderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [icon, setIcon] = useState('');
  const [bgcolor, setBgcolor] = useState('');
  const [fgcolor, setFgcolor] = useState('');
  const [status, setStatus] = useState('active');
  const [kanban, setKanban] = useState('todo');
  const [tagsStr, setTagsStr] = useState('');
  const [pinned, setPinned] = useState(false);
  const [order, setOrder] = useState(0);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!currentPath) {
      setFolderData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch(`/api/folder/${currentPath}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error.message);
        } else {
          setFolderData(data);
          setName(data.title || data.name);
          setDescription(data.description || '');
          setNotes(data.notes || '');
          setIcon(data.icon || '');
          setBgcolor(data.bgcolor || '');
          setFgcolor(data.fgcolor || '');
          setStatus(data.status || 'active');
          setKanban(data.kanban || 'todo');
          setTagsStr(Array.isArray(data.tags) ? data.tags.join(', ') : '');
          setPinned(!!data.pinned);
          setOrder(typeof data.order === 'number' ? data.order : 0);
          setHidden(!!data.hidden);
          setError(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [currentPath]);

  if (!currentPath) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const tags = tagsStr
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        name: name || null,
        description: description || null,
        notes: notes || null,
        icon: icon || null,
        bgcolor: bgcolor || null,
        fgcolor: fgcolor || null,
        status,
        kanban,
        tags,
        pinned,
        order: Number(order),
        hidden,
      };

      const res = await fetch(`/api/meta/${currentPath}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || 'Erreur lors de la sauvegarde');
      }

      onRefresh();
      setSaving(false);
    } catch (e: any) {
      alert(e.message);
      setSaving(false);
    }
  };

  const handleCreateMeta = async () => {
    try {
      const res = await fetch(`/api/meta/${currentPath}`, { method: 'POST' });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error?.message || 'Erreur');
      }
      onRefresh();
      const updated = await (await fetch(`/api/folder/${currentPath}`)).json();
      setFolderData(updated);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleDeleteMeta = async () => {
    if (!confirm('Voulez-vous supprimer le fichier _meta.md de ce dossier ?')) return;
    try {
      const res = await fetch(`/api/meta/${currentPath}?backup=1`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Erreur lors de la suppression');
      onRefresh();
      const updated = await (await fetch(`/api/folder/${currentPath}`)).json();
      setFolderData(updated);
    } catch (e: any) {
      alert(e.message);
    }
  };

  if (loading) {
    return (
      <div className="w-96 bg-slate-900 border-l border-slate-800 p-6 flex items-center justify-center text-slate-400">
        Chargement...
      </div>
    );
  }

  return (
    <div className="w-96 bg-slate-900 border-l border-slate-800 flex flex-col h-full shrink-0 shadow-2xl">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80 backdrop-blur-md">
        <div className="flex items-center space-x-2 truncate">
          <span className="text-xl">{folderData?.icon || '📁'}</span>
          <h2 className="font-semibold text-slate-100 text-sm truncate">{folderData?.title || currentPath}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-300 text-xs rounded-xl flex items-center space-x-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!folderData?.hasMeta ? (
          <div className="p-6 bg-slate-800/50 rounded-2xl border border-dashed border-slate-700 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-xl bg-slate-800 flex items-center justify-center text-slate-400">
              <Sparkles size={24} />
            </div>
            <h3 className="text-sm font-medium text-slate-200">Dossier non configuré</h3>
            <p className="text-xs text-slate-400">Ce dossier ne possède pas de fichier _meta.md.</p>
            <button
              type="button"
              onClick={handleCreateMeta}
              className="w-full py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-sm transition-all"
            >
              Créer _meta.md
            </button>
          </div>
        ) : (
          <>
            {/* Meta form */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Métadonnées (_meta.md)</span>
                <button
                  type="button"
                  onClick={handleDeleteMeta}
                  className="text-xs text-red-400 hover:text-red-300 flex items-center space-x-1"
                >
                  <Trash2 size={12} />
                  <span>Supprimer _meta.md</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nom du projet</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description courte</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 custom-scrollbar resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Mémo personnel (Notes)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="En attente du brief client..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 custom-scrollbar resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-300">Icône (Emoji)</label>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                    >
                      <Smile size={12} /> Choisir ({EXTENDED_EMOJIS.length})
                    </button>
                  </div>
                  <input
                    type="text"
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 text-center focus:outline-none focus:border-indigo-500"
                  />

                  {/* Expanded Emoji Picker Popup */}
                  {showEmojiPicker && (
                    <div className="absolute left-0 top-16 z-20 w-72 p-3 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl grid grid-cols-8 gap-1.5 backdrop-blur-md max-h-56 overflow-y-auto custom-scrollbar">
                      {EXTENDED_EMOJIS.map((em, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setIcon(em);
                            setShowEmojiPicker(false);
                          }}
                          className="w-7 h-7 rounded-lg hover:bg-slate-700 flex items-center justify-center text-base transition-colors"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Statut</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="active">Actif</option>
                    <option value="paused">En pause</option>
                    <option value="archived">Archivé</option>
                    <option value="idea">Idée</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Colonne Kanban</label>
                  <select
                    value={kanban}
                    onChange={(e) => setKanban(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="backlog">Backlog</option>
                    <option value="todo">À faire</option>
                    <option value="in_progress">En cours</option>
                    <option value="review">En revue</option>
                    <option value="done">Terminé</option>
                    <option value="off">Masquer (off)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Ordre de tri</label>
                  <input
                    type="number"
                    value={order}
                    onChange={(e) => setOrder(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Couleur fond</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={bgcolor.startsWith('#') ? bgcolor : '#1e293b'}
                      onChange={(e) => setBgcolor(e.target.value)}
                      className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={bgcolor}
                      onChange={(e) => setBgcolor(e.target.value)}
                      className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-slate-100 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Couleur texte</label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={fgcolor.startsWith('#') ? fgcolor : '#f8fafc'}
                      onChange={(e) => setFgcolor(e.target.value)}
                      className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={fgcolor}
                      onChange={(e) => setFgcolor(e.target.value)}
                      className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-slate-100 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Tags (séparés par des virgules)</label>
                <input
                  type="text"
                  value={tagsStr}
                  onChange={(e) => setTagsStr(e.target.value)}
                  placeholder="web, client, react"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0"
                  />
                  <span className="text-xs text-slate-300">Épingler en tête</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hidden}
                    onChange={(e) => setHidden(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0"
                  />
                  <span className="text-xs text-slate-300">Masquer</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm shadow-sm transition-all flex items-center justify-center space-x-2"
              >
                <Save size={16} />
                <span>{saving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
              </button>
            </div>
          </>
        )}

        {/* Files list */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fichiers du dossier</span>
            <span className="text-xs text-slate-500">{folderData?.files?.length || 0} fichiers</span>
          </div>

          <div className="space-y-1">
            {folderData?.files && folderData.files.length > 0 ? (
              folderData.files.map((file: any) => (
                <div
                  key={file.path}
                  onClick={() => onOpenFile(file.path)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer transition-colors group"
                >
                  <div className="flex items-center space-x-2 truncate">
                    <FileText size={14} className="text-indigo-400 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </div>
                  <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 text-slate-400 transition-opacity" />
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-500 italic py-2">Aucun fichier textuel à la racine.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
