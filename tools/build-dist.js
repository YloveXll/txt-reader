#!/usr/bin/env node
/**
 * 打包「部署产物」：把 CloudBase 静态托管（或任何静态主机）需要上传的文件
 * 复制到 dist/，别的（tests / tools / docs / dev / HANDOFF）一律不进去。
 *
 * 用法：node tools/build-dist.js
 * 产物：dist/ —— 把 dist 里的**全部内容**上传到托管根目录即可。
 */
import { mkdir, rm, cp, readdir, stat, readFile, writeFile } from 'node:fs/promises';
import { join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = normalize(join(fileURLToPath(import.meta.url), '..', '..'));
// DIST_OUT 可改输出目录（在受限环境里跑自检时用）
const OUT = process.env.DIST_OUT ? normalize(process.env.DIST_OUT) : join(ROOT, 'dist');

/** 运行时需要的文件/目录（相对仓库根）。加东西前先想清楚是不是运行时要用的。 */
const ENTRIES = [
  'index.html',              // 根跳转页（/ → /app/index.html）
  'app',                     // 阅读器界面
  'src',                     // 七个 ES module（split/reader/decode/store/backup/snaps/rdcode）
  'sw.js',                   // Service Worker
  'manifest.json',           // PWA 清单（.json 比 .webmanifest 的 MIME 兼容性好）
  'manifest.webmanifest',    // 同内容备份，老链接不 404
  'icon-180.png',
  'icon-512.png'
];

/** 明确不打包的（防御性：即使有人往 src/ 里塞了测试） */
const SKIP = new Set(['.DS_Store', 'Thumbs.db', 'node_modules', '.git']);

async function walk(dir) {
  const out = [];
  const items = await readdir(dir, { withFileTypes: true });
  for (const it of items) {
    if (SKIP.has(it.name)) continue;
    const p = join(dir, it.name);
    if (it.isDirectory()) out.push(...await walk(p));
    else if (it.isFile()) out.push(p);
  }
  return out;
}

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  const files = [];
  for (const e of ENTRIES) {
    const src = join(ROOT, e);
    const st = await stat(src).catch(() => null);
    if (!st) { console.error('缺少 ' + e); process.exit(1); }
    const dst = join(OUT, e);
    if (st.isDirectory()) {
      await cp(src, dst, { recursive: true });
    } else {
      await mkdir(dirname(dst), { recursive: true });
      await cp(src, dst);
    }
  }

  // 文本文件统一成 LF：否则同一份代码在 CRLF 的 checkout 上会多出 1141 字节，
  // 报出来的体积对不上（Ren 2026-12-03 就抓到过 96,276 vs 95,135）。
  for (const f of await walk(OUT)) {
    if (!/\.(html|js|json|webmanifest|css|txt|md)$/.test(f)) continue;
    const buf = await readFile(f);
    const txt = buf.toString('utf8');
    if (txt.includes('\r\n')) await writeFile(f, txt.replace(/\r\n/g, '\n'), 'utf8');
  }

  for (const f of await walk(OUT)) files.push(f);

  let total = 0;
  const rows = [];
  for (const f of files) {
    const s = await stat(f);
    total += s.size;
    rows.push([f.slice(OUT.length + 1).replace(/\\/g, '/'), s.size]);
  }
  rows.sort((a, b) => a[0].localeCompare(b[0]));

  console.log('dist 产物：' + rows.length + ' 个文件，共 ' + total + ' 字节（' + (total / 1024).toFixed(1) + ' KB）');
  for (const [name, size] of rows) console.log('  ' + name.padEnd(28) + size);

  // 自检：不许有绝对路径引用（静态托管可能挂在子路径/自定义域名下）
  let bad = [];
  for (const f of files) {
    if (!/\.(html|js|json|webmanifest)$/.test(f)) continue;
    const txt = await readFile(f, 'utf8');
    const hits = txt.match(/(src|href)\s*=\s*["']\/[^/"']/g) || [];
    if (hits.length) bad.push(f.slice(OUT.length + 1) + ' → ' + hits.join(', '));
  }
  if (bad.length) {
    console.error('\n[失败] 发现根路径引用，部署到子路径会 404：');
    for (const b of bad) console.error('  ' + b);
    process.exit(1);
  }
  console.log('\n[通过] 无根路径引用，可整目录上传。');
}

main().catch((e) => { console.error(e); process.exit(1); });
