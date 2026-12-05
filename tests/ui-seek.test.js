import test from 'node:test';
import assert from 'node:assert/strict';
import { absToPos, chapterAt } from '../src/reader.js';
import { PANEL } from '../src/panels.js';

/* 回归：进度跳转曾把 chapterAt 的返回值当对象用（它返回索引），导致 seekRatio 里
   `book.chapters[at.idx]` 为 undefined 并静默抛错 —— 滑杆只变数字不跳。
   这里钉住两个函数的契约，防止再用错。 */
test('进度跳转：chapterAt 返回索引，absToPos 返回 {idx, off}', () => {
  const chs = [
    { start: 0, end: 100 },
    { start: 100, end: 300 },
    { start: 300, end: 450 }
  ];
  assert.equal(chapterAt(chs, 0), 0);
  assert.equal(chapterAt(chs, 150), 1);
  assert.equal(chapterAt(chs, 999), 2);
  const p = absToPos(chs, 150);
  assert.equal(typeof p, 'object');
  assert.equal(p.idx, 1);
  assert.equal(p.off, 50);
  // 章内偏移必须落在本章长度内
  const q = absToPos(chs, 9999);
  assert.equal(q.idx, 2);
  assert.equal(q.off, 150);
});

test('悬浮面板：手机边距 12、电脑居中 440', () => {
  assert.equal(PANEL.margin, 12);
  assert.equal(PANEL.floatWidthPx, 440);
});
