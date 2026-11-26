import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, relative, extname, isAbsolute } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const at = process.argv.indexOf('--port');
const port = at >= 0 ? Number(process.argv[at + 1]) : Number(process.env.MVL_PORT || 5198);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('Invalid port');
}

const htmlPath = resolve(root, 'toy-slice.html');
await stat(htmlPath);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
};

createServer(async (req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  let filePath;
  if (urlPath === '/' || urlPath === '/play.html' || urlPath === '/toy-slice.html') {
    filePath = htmlPath;
  } else if (urlPath.startsWith('/public/assets/paper/')) {
    filePath = resolve(root, '.' + urlPath);
    const rel = relative(root, filePath);
    if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
  } else {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  try {
    await stat(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`喵村来信玩具切片：http://127.0.0.1:${port}`);
});
