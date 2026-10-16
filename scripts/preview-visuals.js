#!/usr/bin/env node
'use strict';

// Static visual iteration only. Never start or proxy an agent runtime here.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const port = Number(process.env.STARNET_VISUAL_PORT || 8087);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('STARNET_VISUAL_PORT must be an integer between 1 and 65535.');
  process.exit(1);
}

const frontend = path.resolve(__dirname, '../frontend');
const shared = path.resolve(__dirname, '../shared');
const fixture = require('../dev/hearthstead-preview.cjs')();
// User-owned art stays outside the public checkout. Only an explicit manifest
// of image files is available through this loopback preview.
const privateArtRoot = path.resolve(process.env.STARNET_VISUAL_ART_DIR || path.join(__dirname, '../../starnet-visual-local-art'));
const privateArt = { backgrounds: [], icons: [] };
const privateFiles = new Map();
async function readPrivateArt() {
  try {
    const manifest = JSON.parse(await fs.readFile(path.join(privateArtRoot, 'catalog.json'), 'utf8'));
    for (const group of ['backgrounds', 'icons']) for (const item of (Array.isArray(manifest[group]) ? manifest[group] : [])) {
      if (!item || !/^[\w-]+$/.test(item.id) || typeof item.label !== 'string' || typeof item.file !== 'string' || !/^[\w.-]+\.(png|jpe?g|webp)$/i.test(item.file)) continue;
      const file = await fs.realpath(path.join(privateArtRoot, item.file));
      if (!file.startsWith(privateArtRoot + path.sep)) continue;
      privateFiles.set(item.file, file);
      privateArt[group].push({ id: item.id, label: item.label.slice(0, 60), url: '/__hearthstead-art__/' + item.file });
    }
  } catch (_) { /* The public fork also works without private asset packs. */ }
}
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm'
};
const previewNotice = '<aside id="hs-preview-notice" aria-label="Visual preview" style="zoom:var(--sn-unzoom,1);box-sizing:border-box;position:fixed;bottom:4px;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:calc(100vw - 8px);width:max-content;text-align:center;padding:5px 12px;border:1px solid #a5ad86;border-radius:16px;background:#f8f0db;color:#3f5636;font:11px system-ui;box-shadow:0 2px 8px #263e2420">Sample world · Agent actions off <a href="/?scene=workspace" style="color:inherit;margin-left:10px">Workspace</a> <a href="/?scene=welcome" style="color:inherit;margin-left:8px">Welcome</a> <a href="/dev/hearthstead-villagers.html" style="color:inherit;margin-left:8px">Villagers</a></aside>';

function reply(req, res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type, 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN'
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return reply(req, res, 405, 'Visual preview: agent actions are off.');
  }
  let pathname;
  try { pathname = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch { return reply(req, res, 400, 'Invalid URL.'); }
  if (pathname === '/__hearthstead-art__/catalog.json') return reply(req, res, 200, JSON.stringify(privateArt), 'application/json');
  if (pathname.startsWith('/__hearthstead-art__/')) {
    const name = pathname.slice('/__hearthstead-art__/'.length), file = privateFiles.get(name);
    if (!file) return reply(req, res, 404, 'Not found.');
    try { return reply(req, res, 200, await fs.readFile(file), mime[path.extname(file).toLowerCase()] || 'application/octet-stream'); }
    catch (_) { return reply(req, res, 404, 'Not found.'); }
  }
  if (pathname === '/api/save' || pathname === '/api/roster') {
    let welcome = false;
    try { welcome = new URL(req.headers.referer).searchParams.get('scene') === 'welcome'; } catch (_) {}
    const body = pathname === '/api/save'
      ? { ok: true, preview: true, save: welcome ? null : fixture.save, lineage: { priorInstallEvidence: false } }
      : { ok: true, preview: true, agents: fixture.roster };
    return reply(req, res, 200, JSON.stringify(body), 'application/json');
  }
  if (pathname === '/health' || /^\/(api|v1)(\/|$)/.test(pathname)) {
    return reply(req, res, 503, JSON.stringify({ ok: false, error: 'visual_preview_only' }), 'application/json');
  }
  const isShared = pathname.startsWith('/shared/');
  const root = isShared ? shared : frontend;
  const relative = isShared ? pathname.slice('/shared/'.length) : pathname.replace(/^\/+/, '');
  const file = path.resolve(root, relative || 'index.html');
  if (!file.startsWith(root + path.sep) || (isShared && path.extname(file) !== '.js')) {
    return reply(req, res, 403, 'Forbidden.');
  }
  try {
    const realFile = await fs.realpath(file);
    if (!realFile.startsWith(root + path.sep)) return reply(req, res, 403, 'Forbidden.');
    let data = await fs.readFile(realFile);
    if (file === path.join(frontend, 'index.html')) {
      data = Buffer.from(data.toString('utf8')
        .replace('<script src="app/bootguard.js"></script>', '<script src="app/bootguard.js"></script>\n<script src="/dev/hearthstead-preview-boot.js"></script>')
        .replace('</body>', previewNotice + '\n</body>'));
    }
    reply(req, res, 200, data, mime[path.extname(file).toLowerCase()] || 'application/octet-stream');
  } catch { reply(req, res, 404, 'Not found.'); }
});

server.on('error', error => {
  console.error('Visual preview could not start: ' + error.message);
  process.exitCode = 1;
});
readPrivateArt().then(() => server.listen(port, '127.0.0.1', () => {
  console.log('Visual preview: http://127.0.0.1:' + port);
  console.log('Synthetic sample world only. Agent actions are off. Refresh after editing frontend/.');
}));
