import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, parseBackup, BackupError, BACKUP_FORMAT, BACKUP_SCHEMA } from '../src/backup.js';

function fixture(over = {}) {
  const text = '第一章　开始\n\n' + '正文内容。'.repeat(60) + '\n第二章　继续\n\n' + '更多正文。'.repeat(60);
  const ch1 = text.indexOf('第一章');
  const ch2 = text.indexOf('第二章');
  const chapters = [
    { title: '第一章　开始', vol: '测试部', start: ch1 + 8, end: ch2, num: 1, norm: '第1章开始' },
    { title: '第二章　继续', vol: '测试部', start: ch2 + 8, end: text.length, num: 2, norm: '第2章继续' }
  ];
  return {
    book: { name: 'a.txt', encoding: 'utf-8', text, chapters },
    pos: { chapterIndex: 1, offset: 12, offsetGranularity: 'char', at: 1764700000000 },
    cfg: { fs: 21, lh: 1.6, font: 'kai', theme: 'night' },
    app: '0.3.1',
    origin: 'http://127.0.0.1:8099',
    now: 1764700000001,
    ...over
  };
}

test('打包→解析：正文、章节、进度、设置全部还原', () => {
  const src = fixture();
  const dumped = JSON.stringify(buildBackup(src));
  const out = parseBackup(dumped);

  assert.equal(out.book.text, src.book.text);
  assert.equal(out.book.chapters.length, 2);
  assert.deepEqual(out.book.chapters.map((c) => c.title), src.book.chapters.map((c) => c.title));
  assert.equal(out.pos.chapterIndex, 1);
  assert.equal(out.pos.offset, 12);
  assert.equal(out.pos.offsetGranularity, 'char');
  assert.deepEqual(out.cfg, src.cfg);
  assert.equal(out.meta.schema, BACKUP_SCHEMA);
  assert.equal(out.meta.origin, 'http://127.0.0.1:8099');
});

test('打包附带 format / schema / 字数，供导入方先判版本', () => {
  const b = buildBackup(fixture());
  assert.equal(b.format, BACKUP_FORMAT);
  assert.equal(b.schema, BACKUP_SCHEMA);
  assert.equal(b.books[0].chars, b.books[0].text.length);
  assert.equal(b.books[0].chapters.length, 2);
});

test('拒收：不是本应用的导出文件', () => {
  assert.throws(() => parseBackup(JSON.stringify({ hello: 1 })), BackupError);
  assert.throws(() => parseBackup('不是 JSON'), BackupError);
});

test('拒收：schema 比应用新，明确报错而不是瞎读', () => {
  const b = buildBackup(fixture());
  b.schema = BACKUP_SCHEMA + 1;
  assert.throws(() => parseBackup(JSON.stringify(b)), /比当前应用新/);
});

test('拒收：章节区间越界 / 重叠', () => {
  const b = buildBackup(fixture());
  b.books[0].chapters[0].end = b.books[0].text.length + 10;
  assert.throws(() => parseBackup(JSON.stringify(b)), /区间不合法/);

  const c = buildBackup(fixture());
  c.books[0].chapters[1].start = c.books[0].chapters[0].start + 1;
  assert.throws(() => parseBackup(JSON.stringify(c)), /重叠/);
});

test('旧存档没有 offsetGranularity：按 para 解释并归一成 char', () => {
  const b = buildBackup(fixture());
  delete b.progress.offsetGranularity;
  const out = parseBackup(JSON.stringify(b));
  assert.equal(out.pos.offsetGranularity, 'char');
});

test('缺设置/缺进度时给默认值，不抛异常', () => {
  const b = buildBackup(fixture());
  delete b.settings;
  delete b.progress;
  const out = parseBackup(JSON.stringify(b));
  assert.equal(out.cfg.fs, 19);
  assert.equal(out.cfg.theme, 'day');
  assert.equal(out.pos.chapterIndex, 0);
  assert.equal(out.pos.offset, 0);
});

test('进度超界的脏数据被夹到合法范围', () => {
  const b = buildBackup(fixture());
  b.progress.chapterIndex = 99;
  b.progress.offset = 999999;
  const out = parseBackup(JSON.stringify(b));
  assert.equal(out.pos.chapterIndex, 1);
  assert.ok(out.pos.offset <= out.book.chapters[1].end - out.book.chapters[1].start);
});

test('没有正文/没有章节时拒绝打包', () => {
  assert.throws(() => buildBackup({ book: { text: '', chapters: [] } }), BackupError);
  assert.throws(() => buildBackup({}), BackupError);
});
