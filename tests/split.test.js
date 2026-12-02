import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { splitChapters, normalizeTitle, headingNum } from '../src/split.js';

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

/* ---------- 超长章切分 ---------- */

test('超长章按段落边界切成伪子章，且不超上限太多', () => {
  const para = '这是一段很长的小说正文，用来把单章撑过上限。'.repeat(4) + '\n';
  const huge = '第一章　巨章\n\n' + para.repeat(800); // 约 20 万字
  const { chapters, diag } = splitChapters(huge, { maxChapterLen: 20000 });
  assert.ok(diag.pseudoChapters > 1, '应切成多个伪子章');
  for (const c of chapters) {
    assert.ok(c.end - c.start <= 20000 + 500, `伪子章超上限: ${c.title} len=${c.end - c.start}`);
    assert.ok(c.pseudo, '应标记 pseudo');
    assert.ok(c.title.includes('/'), `伪子章标题应带 (i/n): ${c.title}`);
  }
  // 伪子章必须首尾相接、无缝隙无重叠（标题行不算在 start 之前，这是设计如此）
  for (let i = 0; i + 1 < chapters.length; i++) {
    assert.equal(chapters[i].end, chapters[i + 1].start, `伪子章之间有空隙: ${chapters[i].title}`);
  }
  const first = chapters[0].start;
  const last = chapters[chapters.length - 1].end;
  assert.equal(huge.slice(first, last).length, chapters.reduce((a, c) => a + (c.end - c.start), 0));
});

test('伪子章不切断段落', () => {
  const para = '段落内容。'.repeat(50) + '\n';
  const huge = '第一章　巨章\n\n' + para.repeat(400);
  const { chapters } = splitChapters(huge, { maxChapterLen: 20000 });
  for (const c of chapters.slice(0, -1)) {
    assert.equal(huge[c.end - 1], '\n', `切点应落在换行处: ${c.title}`);
  }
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
