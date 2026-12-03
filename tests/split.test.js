import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { splitChapters, normalizeTitle, headingNum, normalizeVolume, renderChunks } from '../src/split.js';

const here = dirname(fileURLToPath(import.meta.url));
const slice = readFileSync(join(here, 'fixtures/lufei-slice.txt'), 'utf8');

/* ---------- 基础不变量 ---------- */

test('每个章节的区间都落在正文范围内，且不重叠', () => {
  const { chapters } = splitChapters(slice);
  assert.ok(chapters.length > 0, '至少要切出一章');
  let prevEnd = -1;
  for (const c of chapters) {
    assert.ok(c.start >= 0 && c.end <= slice.length, `区间越界: ${c.title}`);
    assert.ok(c.start < c.end, `空区间: ${c.title}`);
    assert.ok(c.start >= prevEnd - 1, `区间重叠: ${c.title}`);
    assert.ok(c.title && c.title.length > 0, '标题不能为空');
    prevEnd = c.end;
  }
});

test('不产生空壳章（长度 < 20）', () => {
  const { chapters } = splitChapters(slice);
  for (const c of chapters) {
    assert.ok(c.end - c.start >= 20, `空壳章: [${c.title}] len=${c.end - c.start}`);
  }
});

/* ---------- 目录页剔除 ---------- */

test('连续成串的目录页标题不会被当成正文章节', () => {
  // 造一个 12 行紧挨着的目录（章号 1..12 递增），后面才是正文（章号退回 1）
  const toc = Array.from({ length: 12 }, (_, i) => `第${i + 1}章　目录条目`).join('\n\n');
  const body = '第一章　真正的开始\n\n' + '正文内容。'.repeat(60) + '\n';
  const { chapters, diag } = splitChapters(toc + '\n\n' + body);
  assert.ok(diag.tocLines >= 12, `应识别出目录行，实际 ${diag.tocLines}`);
  const titles = chapters.map((c) => c.title);
  assert.ok(titles.includes('第一章　真正的开始'), '正文第一章应保留');
  assert.ok(!titles.some((t) => t.includes('目录条目')), '目录条目不应成章');
});

test('目录判据是参数：调到 4 时更激进', () => {
  const toc = Array.from({ length: 5 }, (_, i) => `第${i + 1}章　条目`).join('\n\n');
  const body = '第一章　开始\n\n' + '正文。'.repeat(80);
  const strict = splitChapters(toc + '\n\n' + body, { tocRunMin: 8 });
  const loose = splitChapters(toc + '\n\n' + body, { tocRunMin: 4 });
  assert.ok(loose.diag.tocLines > strict.diag.tocLines, '阈值调小后应识别出更多目录行');
});

test('目录末尾的「尾声」不能阻断断串：正文「第一章」必须成章（2026-12-03 回归）', () => {
  // 真书前传的真实形态：目录 1..8 + 尾声，紧接着正文从「第一章」重新开始。
  // 旧判据比的是「上一个章号」，尾声(num=-1)把 prevNum 覆盖成 -1，断串不触发，
  // 正文第一章被并进目录串（串长 >= 8）当目录行丢掉；改为比「串内最大正章号」后恢复。
  const tocLines = [];
  for (let i = 1; i <= 8; i++) tocLines.push(`第${i}章　条目${i}`);
  tocLines.push('尾声');
  const body = '第一章　下午茶\n\n' + '正文内容。'.repeat(200) + '\n';
  const { chapters, diag } = splitChapters(tocLines.join('\n\n') + '\n\n' + body);
  const titles = chapters.map((c) => c.title);
  assert.ok(titles.some((t) => t.includes('下午茶')), `正文第一章应保留，实际：${titles.join(' | ')}`);
  assert.ok(diag.tocLines >= 9, `目录行应含尾声，实际 ${diag.tocLines}`);
  assert.ok(!titles.some((t) => t.trim() === '尾声'), '目录里的尾声不应被单独切成章');
});

/* ---------- 渲染分段（Ren 裁定 A：章不切碎，2 万字只作渲染阈值） ---------- */

test('超长章不再切碎进目录，目录里就是一个章', () => {
  const para = '这是一段很长的小说正文，用来把单章撑过上限。'.repeat(4) + '\n';
  const huge = '第一章　巨章\n\n' + para.repeat(800); // 约 20 万字
  const { chapters } = splitChapters(huge);
  assert.equal(chapters.length, 1, '超长章不应被切成多个目录条目');
  assert.ok(!chapters[0].title.includes('/'), '标题不应带 (1/n) 后缀');
});

test('renderChunks 按段落边界分段，且拼回无损', () => {
  const para = '段落内容。'.repeat(60) + '\n';
  const huge = '第一章　巨章\n\n' + para.repeat(400);
  const { chapters } = splitChapters(huge);
  const chunks = renderChunks(huge, chapters[0], 20000);
  assert.ok(chunks.length > 1, '应切成多段');
  for (let i = 0; i + 1 < chunks.length; i++) {
    assert.equal(chunks[i].end, chunks[i + 1].start, '分段之间必须首尾相接');
    assert.equal(huge[chunks[i].end - 1], '\n', '切点应落在行首');
  }
  const joined = chunks.map((c) => huge.slice(c.start, c.end)).join('');
  assert.equal(joined, huge.slice(chapters[0].start, chapters[0].end), '分段拼回必须无损');
});

test('renderChunks 对短章返回单段', () => {
  const text = '第一章　短\n\n很短的一段正文。';
  const { chapters } = splitChapters(text);
  const chunks = renderChunks(text, chapters[0], 20000);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].start, chapters[0].start);
  assert.equal(chunks[0].end, chapters[0].end);
});

/* ---------- 卷名归一化（只用于 UI 分组） ---------- */

test('卷名归一化：同一部的三种写法合成一个', () => {
  assert.equal(normalizeVolume('龙族Ⅲ·黑月之潮（上）'), '龙族·黑月之潮（上）');
  assert.equal(normalizeVolume('龙族III·黑月之潮（上）'), '龙族·黑月之潮（上）');
  assert.equal(normalizeVolume('龙族 IV ·奥丁之渊'), '龙族·奥丁之渊');
  assert.equal(normalizeVolume('龙族·火之晨曦'), '龙族·火之晨曦');
  assert.equal(normalizeVolume('龙族前传·哀悼之翼'), '龙族前传·哀悼之翼');
});

/* ---------- 兜底 ---------- */

test('完全切不出章时走兜底，不返回空数组', () => {
  const plain = '没有任何章节标题的一段文字。'.repeat(500);
  const { chapters, diag } = splitChapters(plain);
  assert.ok(chapters.length > 0, '兜底应有章节');
  assert.equal(diag.candidates, 0);
});

test('空字符串不抛异常', () => {
  const { chapters } = splitChapters('');
  assert.ok(Array.isArray(chapters));
});

/* ---------- v3.1 条7 / 条10 / 条11：章号与标题归一化 ---------- */

test('条11：真书样式标题归一化', () => {
  assert.equal(normalizeTitle('第一章　钦差大臣 Imperial Envoy'), '第1章钦差大臣');
  assert.equal(normalizeTitle('第七章　樱花与红莲 The Cherry Blossom and the Red Lotus'), '第7章樱花与红莲');
  assert.equal(normalizeTitle('第十五章　潜龙升空之海 Dragon Sea'), '第15章潜龙升空之海');
  assert.equal(normalizeTitle('第四十五章　迷途'), '第45章迷途');
  assert.equal(normalizeTitle('第一幕　卡塞尔之门 The Gate to Cassell'), '第1幕卡塞尔之门');
});

test('条11：中文数字统一转阿拉伯', () => {
  assert.equal(normalizeTitle('第十章'), '第10章');
  assert.equal(normalizeTitle('第二十三章'), '第23章');
  assert.equal(normalizeTitle('第九十九章'), '第99章');
  assert.equal(normalizeTitle('第45章'), '第45章');
});

test('条10：全角空格与英文副题都要丢掉', () => {
  const a = normalizeTitle('第三章　　零号    No.Zero');
  assert.equal(a, '第3章零号');
  assert.ok(!/[A-Za-z]/.test(normalizeTitle('第六章　王的裁决 The King’s Judgement')));
});

test('条7：序章=0、尾声=-1，不参与数字对齐（num<=0）', () => {
  assert.equal(headingNum('序 章　白帝城'), 0);
  assert.equal(headingNum('序章'), 0);
  assert.equal(headingNum('楔子'), 0);
  assert.equal(headingNum('尾声'), -1);
  assert.equal(headingNum('后记'), -1);
  assert.equal(headingNum('第一章'), 1);
  assert.equal(headingNum('第十二章'), 12);
  assert.equal(headingNum('正文的一句话'), null);
});

test('章节对象带 num / norm 字段', () => {
  const { chapters } = splitChapters(slice);
  for (const c of chapters) {
    assert.ok('num' in c, '缺 num 字段');
    assert.equal(typeof c.norm, 'string', '缺 norm 字段');
    assert.ok(c.norm.length > 0, 'norm 不能为空');
    assert.ok(!/[A-Za-z]/.test(c.norm), `norm 不应含英文: ${c.norm}`);
  }
});

/* ---------- 真书切片（回归样本） ---------- */

test('真书切片：章节数与标题符合预期', () => {
  const { chapters, diag } = splitChapters(slice);
  assert.ok(chapters.length >= 1, `切片至少 1 章，实际 ${chapters.length}`);
  assert.ok(diag.candidates >= 1, `候选标题至少 1 个，实际 ${diag.candidates}`);
  // 切片里出现了「第一章　钦差大臣」，标题应拼出来
  const hit = chapters.find((c) => c.title.includes('钦差大臣'));
  assert.ok(hit, `应切出「第一章 钦差大臣」，实际标题：${chapters.map((c) => c.title).join(' | ')}`);
});

test('诊断信息齐全（Ren 要求回传的四项）', () => {
  const { diag } = splitChapters(slice);
  for (const k of ['candidates', 'tocLines', 'chapters', 'maxChapterLen']) {
    assert.equal(typeof diag[k], 'number', `诊断字段缺失: ${k}`);
  }
});
