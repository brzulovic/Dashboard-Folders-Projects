import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import matter from 'gray-matter';
import chokidar from 'chokidar';

const app = express();
app.use(express.json());

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Parse PROJECTS_DIRS (comma or space separated list of paths)
const PROJECTS_DIRS_ENV = process.env.PROJECTS_DIRS || process.env.PROJECTS_ROOT || path.resolve(process.cwd(), 'projects');
const rootPaths = PROJECTS_DIRS_ENV
  .split(/[,;\s]+/)
  .filter(Boolean)
  .map((p) => path.resolve(p.trim()));

// Ensure root paths exist and create sample projects in the first one if empty
function ensureProjectsRoots() {
  for (const rootPath of rootPaths) {
    if (!fs.existsSync(rootPath)) {
      try {
        fs.mkdirSync(rootPath, { recursive: true });
      } catch {}
    }
  }

  const primaryRoot = rootPaths[0] || path.resolve(process.cwd(), 'projects');
  if (!fs.existsSync(primaryRoot)) {
    fs.mkdirSync(primaryRoot, { recursive: true });
  }

  const sampleProjects = [
    {
      dir: 'projet-alpha',
      meta: {
        name: 'Projet Alpha',
        description: 'Refonte complète du portail client [Figma](https://figma.com) ![Preview](https://picsum.photos/seed/alpha/80/50)',
        notes: 'En attente du brief final du client pour le design system.',
        status: 'active',
        kanban: 'in_progress',
        tags: ['web', 'client', 'graphql'],
        icon: '🚀',
        bgcolor: '#1e293b',
        fgcolor: '#f8fafc',
        pinned: true,
        order: 10,
      },
      readme: '# Projet Alpha\n\nRefonte du portail client avec React et Tailwind.',
    },
    {
      dir: 'refonte-ecommerce',
      meta: {
        name: 'Refonte E-Commerce',
        description: 'Migration panier et checkout vers Stripe [Dashboard](https://stripe.com) ![Stripe](https://picsum.photos/seed/stripe/80/50)',
        notes: 'Release prévue pour le 15 du mois prochain.',
        status: 'active',
        kanban: 'todo',
        tags: ['ecommerce', 'stripe', 'react'],
        icon: '🛒',
        bgcolor: '#0f172a',
        fgcolor: '#38bdf8',
        pinned: true,
        order: 20,
      },
      readme: '# Refonte E-Commerce\n\nCheckout ultra rapide avec Stripe.',
    },
    {
      dir: 'api-backend-go',
      meta: {
        name: 'API Microservices Go',
        description: 'Service d’authentification JWT [Spécifications](https://github.com) ![Go](https://picsum.photos/seed/go/80/50)',
        notes: 'Optimisation de la mémoire en cours.',
        status: 'paused',
        kanban: 'review',
        tags: ['backend', 'go', 'grpc'],
        icon: '⚡',
        bgcolor: '#0284c7',
        fgcolor: '#ffffff',
        pinned: false,
        order: 30,
      },
      readme: '# API Microservices Go\n\nHaute performance et faible empreinte.',
    },
    {
      dir: 'design-system',
      meta: {
        name: 'Design System UI',
        description: 'Bibliothèque de composants [Storybook](https://storybook.js.org) ![UI](https://picsum.photos/seed/ui/80/50)',
        notes: '',
        status: 'active',
        kanban: 'done',
        tags: ['ui', 'design', 'tailwind'],
        icon: '🎨',
        bgcolor: '#7c3aed',
        fgcolor: '#f3e8ff',
        pinned: false,
        order: 40,
      },
      readme: '# Design System UI\n\nComposants réutilisables.',
    },
    {
      dir: 'scripts-python',
      meta: {
        name: 'Scripts Automatisation',
        description: 'Extraction de données [Rapports](https://jupyter.org) ![Python](https://picsum.photos/seed/python/80/50)',
        notes: 'Exécution quotidienne par cron.',
        status: 'idea',
        kanban: 'backlog',
        tags: ['python', 'automation', 'data'],
        icon: '🐍',
        bgcolor: '#047857',
        fgcolor: '#ecfdf5',
        pinned: false,
        order: 50,
      },
      readme: '# Scripts Python\n\nAutomatisation des tâches répétitives.',
    },
  ];

  try {
    const entries = fs.readdirSync(primaryRoot);
    if (entries.length === 0) {
      for (const sample of sampleProjects) {
        const p = path.join(primaryRoot, sample.dir);
        if (!fs.existsSync(p)) {
          fs.mkdirSync(p, { recursive: true });
          const frontmatterStr = matter.stringify(sample.readme, sample.meta);
          fs.writeFileSync(path.join(p, '_meta.md'), frontmatterStr, 'utf-8');
          fs.writeFileSync(path.join(p, 'README.md'), sample.readme, 'utf-8');
        }
      }
    }
  } catch {}
}

ensureProjectsRoots();

// Helper: FNV-1a hash for deterministic colors
function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return hash >>> 0;
}

function getDerivedColors(relPath: string) {
  const hash = fnv1aHash(relPath || 'root');
  const hue = hash % 360;
  return {
    bgcolor: `hsl(${hue}, 45%, 18%)`,
    fgcolor: `hsl(${hue}, 85%, 90%)`,
    colorSource: 'derived',
  };
}

// Security check: ensure path is within any of the rootPaths
function resolveSafePath(userPath: string): { safePath?: string; error?: string; code?: string } {
  try {
    const cleanPath = (userPath || '').replace(/^\/+/, '');
    
    if (!cleanPath) {
      return { safePath: rootPaths[0] };
    }

    for (const rootPath of rootPaths) {
      const rootBase = path.basename(rootPath);
      
      let targetRel = cleanPath;
      if (cleanPath === rootBase) {
        return { safePath: rootPath };
      }
      if (cleanPath.startsWith(rootBase + '/')) {
        targetRel = cleanPath.substring(rootBase.length + 1);
      }

      const resolved = path.resolve(rootPath, targetRel);
      let realRoot: string;
      let realResolved: string;
      try {
        realRoot = fs.realpathSync(rootPath);
        realResolved = fs.existsSync(resolved) ? fs.realpathSync(resolved) : path.resolve(realRoot, targetRel);
      } catch {
        realRoot = rootPath;
        realResolved = resolved;
      }

      if (realResolved.startsWith(realRoot)) {
        return { safePath: resolved };
      }
    }

    return { error: 'Path outside root directories', code: 'PATH_OUTSIDE_ROOT' };
  } catch (e: any) {
    return { error: e.message || 'Invalid path', code: 'INVALID_PATH' };
  }
}

// Default exclusions
const DEFAULT_EXCLUDES = ['node_modules', '.git', '.next', 'dist', 'build', '.cache', '.turbo'];

function isExcluded(name: string): boolean {
  if (name.startsWith('.')) return true;
  return DEFAULT_EXCLUDES.includes(name);
}

// Read and parse _meta.md in a directory
function readFolderMeta(dirPath: string, relPath: string) {
  const metaFilePath = path.join(dirPath, '_meta.md');
  const readmePath = path.join(dirPath, 'README.md');
  const folderName = path.basename(dirPath);

  let meta: any = {};
  let body = '';
  let hasMeta = false;
  let yamlError = null;

  if (fs.existsSync(metaFilePath)) {
    try {
      const content = fs.readFileSync(metaFilePath, 'utf-8');
      const parsed = matter(content);
      meta = parsed.data || {};
      body = parsed.content || '';
      hasMeta = true;
    } catch (e: any) {
      yamlError = e.message;
    }
  }

  let readmeDesc = '';
  if (fs.existsSync(readmePath)) {
    try {
      const readmeContent = fs.readFileSync(readmePath, 'utf-8');
      const lines = readmeContent.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          readmeDesc = trimmed;
          break;
        }
      }
    } catch {}
  }

  const derived = getDerivedColors(relPath);
  const title = meta.name || folderName;
  const description = meta.description || readmeDesc || '';
  const icon = meta.icon || (title ? title.charAt(0).toUpperCase() : '📁');
  const bgcolor = meta.bgcolor || derived.bgcolor;
  const fgcolor = meta.fgcolor || derived.fgcolor;
  const colorSource = meta.bgcolor ? 'frontmatter' : 'derived';
  const status = meta.status || 'active';
  const kanban = meta.kanban || (status === 'paused' ? 'paused' : status === 'archived' ? 'done' : 'todo');
  const tags = Array.isArray(meta.tags) ? meta.tags : [];
  const pinned = !!meta.pinned;
  const order = typeof meta.order === 'number' ? meta.order : 0;
  const hidden = !!meta.hidden;

  return {
    name: folderName,
    path: relPath,
    hasMeta,
    yamlError,
    title,
    description,
    body,
    notes: meta.notes || '',
    status,
    kanban,
    tags,
    icon,
    bgcolor,
    fgcolor,
    colorSource,
    pinned,
    order,
    hidden,
    rawMeta: meta,
  };
}

// Scan tree recursively for a given directory up to depth 16
function buildTreeForRoot(currentDir: string, relPath: string = '', maxDepth: number = 16, currentDepth: number = 0): any {
  const folderName = path.basename(currentDir) || 'root';
  const metaInfo = readFolderMeta(currentDir, relPath);

  let children: any[] = [];
  let files: any[] = [];

  if (currentDepth < maxDepth && fs.existsSync(currentDir)) {
    try {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (isExcluded(entry.name)) continue;

        const entryRel = relPath ? path.join(relPath, entry.name) : entry.name;
        const entryAbs = path.join(currentDir, entry.name);

        if (entry.isDirectory()) {
          const subTree = buildTreeForRoot(entryAbs, entryRel, maxDepth, currentDepth + 1);
          if (!subTree.hidden) {
            children.push(subTree);
          }
        } else if (entry.isFile() && entry.name !== '_meta.md') {
          const stats = fs.statSync(entryAbs);
          files.push({
            name: entry.name,
            path: entryRel,
            size: stats.size,
            updatedAt: stats.mtime,
          });
        }
      }
    } catch {}
  }

  children.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.title.localeCompare(b.title, 'fr');
  });

  return {
    ...metaInfo,
    path: relPath,
    children,
    files,
  };
}

// Build master tree treating each rootPath as a top-level folder node
function buildMasterTree(depth: number = 16): any {
  const allChildren: any[] = [];

  for (const rootPath of rootPaths) {
    if (fs.existsSync(rootPath)) {
      try {
        const rootBaseName = path.basename(rootPath);
        const subTree = buildTreeForRoot(rootPath, rootBaseName, depth, 0);
        if (subTree && !subTree.hidden) {
          allChildren.push(subTree);
        }
      } catch {}
    }
  }

  allChildren.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.title.localeCompare(b.title, 'fr');
  });

  return {
    name: 'root',
    path: '',
    hasMeta: false,
    title: 'Racine',
    description: 'Toutes les racines de projets',
    icon: '🏠',
    children: allChildren,
    files: [],
  };
}

// SSE Clients
let sseClients: any[] = [];

function broadcastEvent(event: string, data: any) {
  for (const client of sseClients) {
    client.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }
}

// Chokidar watcher for all rootPaths
const watcher = chokidar.watch(rootPaths, {
  ignored: /(^|[/\\])\../,
  persistent: true,
  ignoreInitial: true,
  usePolling: process.env.CHOKIDAR_USEPOLLING === '1',
});

watcher.on('all', (event, filePath) => {
  let rel = filePath;
  for (const rp of rootPaths) {
    if (filePath.startsWith(rp)) {
      const rootBase = path.basename(rp);
      const sub = path.relative(rp, filePath);
      rel = sub ? path.join(rootBase, sub) : rootBase;
      break;
    }
  }
  broadcastEvent('folder:updated', { event, path: rel });
});

// --- API ROUTES ---

app.get('/api/health', (req, res) => {
  const ok = rootPaths.some((rp) => fs.existsSync(rp));
  if (!ok) {
    return res.status(503).json({ ok: false, roots: rootPaths, uptime: process.uptime(), error: 'ROOTS_NOT_FOUND' });
  }
  res.json({ ok: true, roots: rootPaths, uptime: process.uptime() });
});

app.get('/api/tree', (req, res) => {
  const depth = req.query.depth ? parseInt(req.query.depth as string, 10) : 16;
  try {
    const masterTree = buildMasterTree(depth);
    res.json(masterTree);
  } catch (e: any) {
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: e.message } });
  }
});

app.get('/api/folder/*', (req, res) => {
  const subPath = (req.params as Record<string, string>)[0] || '';
  const validation = resolveSafePath(subPath);
  if (validation.error || !validation.safePath) {
    return res.status(403).json({ error: { code: validation.code || 'INVALID_PATH', message: validation.error } });
  }

  if (!fs.existsSync(validation.safePath) || !fs.statSync(validation.safePath).isDirectory()) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Folder not found' } });
  }

  try {
    // Determine relPath for validation
    let relPath = subPath;
    const info = buildTreeForRoot(validation.safePath, relPath, 16, 0);
    res.json(info);
  } catch (e: any) {
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: e.message } });
  }
});

app.get('/api/meta/*', (req, res) => {
  const subPath = (req.params as Record<string, string>)[0] || '';
  const validation = resolveSafePath(subPath);
  if (validation.error || !validation.safePath) {
    return res.status(403).json({ error: { code: validation.code || 'INVALID_PATH', message: validation.error } });
  }

  if (!fs.existsSync(validation.safePath)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Path not found' } });
  }

  const metaInfo = readFolderMeta(validation.safePath, subPath);
  res.json(metaInfo);
});

app.post('/api/meta/*', (req, res) => {
  const subPath = (req.params as Record<string, string>)[0] || '';
  const validation = resolveSafePath(subPath);
  if (validation.error || !validation.safePath) {
    return res.status(403).json({ error: { code: validation.code || 'INVALID_PATH', message: validation.error } });
  }

  if (!fs.existsSync(validation.safePath) || !fs.statSync(validation.safePath).isDirectory()) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Directory not found' } });
  }

  const metaFilePath = path.join(validation.safePath, '_meta.md');
  if (fs.existsSync(metaFilePath)) {
    return res.status(409).json({ error: { code: 'META_EXISTS', message: '_meta.md already exists' } });
  }

  const folderName = path.basename(validation.safePath);
  const readmePath = path.join(validation.safePath, 'README.md');
  let readmeDesc = '';
  let readmeBody = '';
  if (fs.existsSync(readmePath)) {
    try {
      const content = fs.readFileSync(readmePath, 'utf-8');
      readmeBody = content;
      const lines = content.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          readmeDesc = trimmed;
          break;
        }
      }
    } catch {}
  }

  const defaultMeta = {
    name: folderName,
    description: readmeDesc || `Projet ${folderName}`,
    status: 'active',
    kanban: 'todo',
    tags: [],
    icon: folderName.charAt(0).toUpperCase(),
    pinned: false,
    order: 0,
    hidden: false,
  };

  const fileContent = matter.stringify(readmeBody || '# ' + folderName, defaultMeta);
  const tmpPath = `${metaFilePath}.${Date.now()}.tmp`;

  try {
    fs.writeFileSync(tmpPath, fileContent, 'utf-8');
    fs.renameSync(tmpPath, metaFilePath);
    broadcastEvent('meta:created', { path: subPath });
    res.status(201).json({ ok: true, meta: readFolderMeta(validation.safePath, subPath) });
  } catch (e: any) {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    res.status(500).json({ error: { code: 'WRITE_FAILED', message: e.message } });
  }
});

app.patch('/api/meta/*', (req, res) => {
  const subPath = (req.params as Record<string, string>)[0] || '';
  const validation = resolveSafePath(subPath);
  if (validation.error || !validation.safePath) {
    return res.status(403).json({ error: { code: validation.code || 'INVALID_PATH', message: validation.error } });
  }

  if (!fs.existsSync(validation.safePath) || !fs.statSync(validation.safePath).isDirectory()) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Directory not found' } });
  }

  const metaFilePath = path.join(validation.safePath, '_meta.md');
  if (!fs.existsSync(metaFilePath)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: '_meta.md does not exist' } });
  }

  try {
    const raw = fs.readFileSync(metaFilePath, 'utf-8');
    const parsed = matter(raw);
    const data = parsed.data || {};
    const body = parsed.content || '';

    const updates = req.body || {};
    for (const [key, val] of Object.entries(updates)) {
      if (val === null) {
        delete data[key];
      } else {
        data[key] = val;
      }
    }

    const newContent = matter.stringify(body, data);
    const tmpPath = `${metaFilePath}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, newContent, 'utf-8');
    fs.renameSync(tmpPath, metaFilePath);

    broadcastEvent('meta:updated', { path: subPath });
    res.json({ ok: true, meta: readFolderMeta(validation.safePath, subPath) });
  } catch (e: any) {
    res.status(500).json({ error: { code: 'WRITE_FAILED', message: e.message } });
  }
});

app.delete('/api/meta/*', (req, res) => {
  const subPath = (req.params as Record<string, string>)[0] || '';
  const backup = req.query.backup === '1';
  const validation = resolveSafePath(subPath);
  if (validation.error || !validation.safePath) {
    return res.status(403).json({ error: { code: validation.code || 'INVALID_PATH', message: validation.error } });
  }

  const metaFilePath = path.join(validation.safePath, '_meta.md');
  if (!fs.existsSync(metaFilePath)) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: '_meta.md does not exist' } });
  }

  try {
    if (backup) {
      const backupPath = `${metaFilePath}.${Date.now()}.bak`;
      fs.copyFileSync(metaFilePath, backupPath);
    }
    fs.unlinkSync(metaFilePath);
    broadcastEvent('meta:deleted', { path: subPath });
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: { code: 'WRITE_FAILED', message: e.message } });
  }
});

app.post('/api/scan', (req, res) => {
  broadcastEvent('scan:done', { timestamp: Date.now() });
  res.json({ ok: true, timestamp: Date.now() });
});

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(`event: hello\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  sseClients.push(res);

  const hb = setInterval(() => {
    res.write(`event: heartbeat\ndata: ${JSON.stringify({ time: Date.now() })}\n\n`);
  }, 15000);

  req.on('close', () => {
    clearInterval(hb);
    sseClients = sseClients.filter((c) => c !== res);
  });
});

app.get('/api/search', (req, res) => {
  const q = ((req.query.q as string) || '').toLowerCase().trim();
  if (!q) {
    return res.json({ results: [] });
  }

  try {
    const masterTree = buildMasterTree(16);
    const results: any[] = [];

    function searchNode(node: any) {
      const matchTitle = (node.title || '').toLowerCase().includes(q);
      const matchDesc = (node.description || '').toLowerCase().includes(q);
      const matchNotes = (node.notes || '').toLowerCase().includes(q);
      const matchTags = (node.tags || []).some((t: string) => t.toLowerCase().includes(q));

      if (matchTitle || matchDesc || matchNotes || matchTags) {
        results.push({
          path: node.path,
          title: node.title,
          description: node.description,
          icon: node.icon,
          status: node.status,
          tags: node.tags,
          pinned: node.pinned,
        });
      }

      if (node.children) {
        for (const child of node.children) {
          searchNode(child);
        }
      }
    }

    searchNode(masterTree);
    res.json({ results });
  } catch (e: any) {
    res.status(500).json({ error: { code: 'SEARCH_FAILED', message: e.message } });
  }
});

app.get('/api/file/*', (req, res) => {
  const subPath = (req.params as Record<string, string>)[0] || '';
  const validation = resolveSafePath(subPath);
  if (validation.error || !validation.safePath) {
    return res.status(403).json({ error: { code: validation.code || 'INVALID_PATH', message: validation.error } });
  }

  if (!fs.existsSync(validation.safePath) || !fs.statSync(validation.safePath).isFile()) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found' } });
  }

  try {
    const stats = fs.statSync(validation.safePath);
    if (stats.size > 5 * 1024 * 1024) {
      return res.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: 'File exceeds 5MB limit' } });
    }

    const content = fs.readFileSync(validation.safePath, 'utf-8');
    res.json({ content, size: stats.size, path: subPath });
  } catch (e: any) {
    res.status(500).json({ error: { code: 'READ_FAILED', message: e.message } });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dashboard Projets server running at http://localhost:${PORT}`);
    console.log(`Projects roots: ${rootPaths.join(', ')}`);
  });
}

startServer();
