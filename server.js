import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const WEB_ROOT = path.join(__dirname, 'web');

const MIME_OVERRIDES = new Map([
  ['.epk', 'application/octet-stream'],
  ['.lang', 'text/plain; charset=utf-8'],
  ['.wasm', 'application/wasm'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.htm', 'text/html; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.png', 'image/png'],
  ['.webm', 'video/webm'],
]);

const CACHE_MAX_AGE = new Map([
  ['.epk', 14400],
  ['.png', 14400],
  ['.lang', 3600],
  ['.wasm', 3600],
  ['.js', 3600],
  ['.map', 3600],
  ['.html', 0],
  ['.htm', 0],
]);

const app = express();
app.disable('x-powered-by');

app.get(['/health', '/api/health'], (_req, res) => {
  res.json({
    status: 'ok',
    client: 'EaglercraftX 1.8',
    mode: 'static-web',
    javaBackendAvailable: false,
  });
});

// Serve EaglercraftX static client with explicit MIME types and cache rules
app.use(
  express.static(WEB_ROOT, {
    index: ['index.html', 'index.htm'],
    fallthrough: true,
    setHeaders(res, filePath) {
      const ext = path.extname(filePath).toLowerCase();
      const base = path.basename(filePath).toLowerCase();

      const mime = MIME_OVERRIDES.get(ext);
      if (mime) {
        res.setHeader('Content-Type', mime);
      }

      if (base === 'eaglercraft_opts.js' || ext === '.html' || ext === '.htm') {
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        const maxAge = CACHE_MAX_AGE.get(ext);
        if (typeof maxAge === 'number') {
          res.setHeader('Cache-Control', `public, max-age=${maxAge}`);
        }
      }
    },
  }),
);

// Return 404 for missing static assets instead of serving index.html
app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ext = path.extname(req.path);
  if (ext) {
    return res.status(404).type('text/plain').send('Not found');
  }

  const indexPath = path.join(WEB_ROOT, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }

  return res.status(404).type('text/plain').send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`EaglercraftX 1.8 web server listening on http://${HOST}:${PORT}`);
});
