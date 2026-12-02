/**
 * 用真实全书跑一遍切章，输出诊断数字。
 * 真书不在仓库里（版权 + 体积），路径从环境变量读，缺省用本地路径。
 *   node tools/diag-split.js
 */
import { readFileSync } from 'node:fs';
import { splitChapters } from '../src/split.js';

const BOOK = process.env.BOOK_PATH
  || 'C:\\Users\\hongyuan\\Downloads\\龙族全本（龙族Ⅰ-龙族Ⅳ+龙族前传）江南.txt';

const raw = readFileSync(BOOK, 'utf8').replace(/\r\n/g, '\n');
const t0 = Date.now();
const { chapters, diag } = splitChapters(raw);
const ms = Date.now() - t0;

const lens = chapters.map((c) => c.end - c.start);
const over = chapters.filter((c) => c.end - c.start > 20000);

console.log('=== 诊断 ===');
console.log('文件       ', BOOK.split('\\').pop());
console.log('字符数     ', raw.length);
console.log('行数       ', diag.lines);
console.log('候选标题   ', diag.candidates);
console.log('判为目录   ', diag.tocLines);
console.log('成章       ', diag.chapters, '（其中伪子章', diag.pseudoChapters, '）');
console.log('分部       ', diag.volumes);
console.log('最长章     ', diag.maxChapterLen);
console.log('超过 2 万字', over.length);
console.log('耗时       ', ms + ' ms');

console.log('\n=== 各部长章数 ===');
const byVol = new Map();
for (const c of chapters) {
  const v = c.vol || '(未分部)';
  const s = byVol.get(v) || { n: 0, pseudo: 0 };
  s.n++;
  if (c.pseudo) s.pseudo++;
  byVol.set(v, s);
}
for (const [v, s] of byVol) console.log(`  ${v.padEnd(24)} ${String(s.n).padStart(3)} 章  伪子章 ${s.pseudo}`);

console.log('\n=== 前 6 章 ===');
for (const c of chapters.slice(0, 6)) {
  console.log(`  [${(c.vol || '').slice(0, 12).padEnd(12)}] ${c.title.slice(0, 36).padEnd(36)} ${c.end - c.start}`);
}

console.log('\n=== 仍超 2 万字的章 ===');
for (const c of over.slice(0, 10)) {
  console.log(`  [${(c.vol || '').slice(0, 12)}] ${c.title.slice(0, 36)} ${c.end - c.start}`);
}
