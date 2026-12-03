// 首屏排版耗时测量用的静态服务器（零依赖，只读）。
// 目的：把 perf 页面、项目 src、真书放到同一个 origin —— ES module 不能走 file://。
// 用法：node tools/perf/server.js [port]
//       BOOK_PATH 或 argv[3] 指定真书；默认读 Miyazaki 机器上的《龙族》全本。
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = normalize(join(fileURLToPath(import.meta.url), '..', '..', '..')); // 仓库根
const HERE = normalize(join(fileURLToPath(import.meta.url), '..'));
const PORT = Number(process.argv[2] || 8110);
const BOOK = process.argv[3] || process.env.BOOK_PATH ||
  'C:\\Users\\hongyuan\\Downloads\\龙族全本（龙族Ⅰ-龙族Ⅳ+龙族前传）江南.txt';
const OUT = process.env.PERF_OUT || join(HERE, 'result.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const server = createServer(async function (req, res) {
  try {
    if (req.method === 'POST' && req.url === '/result') {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      await writeFile(OUT, Buffer.concat(chunks));
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('ok');
      console.log('[result received] -> ' + OUT);
      return;
    }

    const p = decodeURIComponent((req.url || '/').split('?')[0]);
    console.log(req.method + ' ' + p);
    let file, type;
    if (p === '/' || p === '/index.html') { file = join(HERE, 'index.html'); type = MIME['.html']; }
    else if (p === '/book.txt') { file = BOOK; type = MIME['.txt']; }
    else if (p.startsWith('/src/') || p.startsWith('/tests/')) { file = normalize(join(ROOT, p)); type = MIME[extname(file)] || MIME['.js']; }
    else { file = normalize(join(HERE, p)); type = MIME[extname(file)] || 'application/octet-stream'; }

    const buf = await readFile(file);
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(buf);
  } catch (e) {
    console.error('404 ' + req.method + ' ' + JSON.stringify(req.url) + ' : ' + e.message);
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('404 ' + e.message);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('perf harness on http://127.0.0.1:' + PORT + '/');
  console.log('book: ' + BOOK);
});
