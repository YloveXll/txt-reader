import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chapterAt, absToPos, windowRange, WINDOW_SIZE, TITLE_MIN_BODY_LINES
} from '../src/reader.js';

// 构造一段「章首偏移表」，第 i 章占 len 个字元，章与章之间留 1 个换行（真实切章就是这样）
function book(lens) {
  const chs = [];
  let acc = 0;
  for (let i = 0; i < lens.length; i++) {
    chs.push({ start: acc, end: acc + lens[i], title: '第' + (i + 1) + '章', num: i + 1 });
    acc += lens[i] + 1;
  }
  return chs;
}

test('章末无缝：窗口常量符合 Ren 裁定', () => {
  assert.equal(WINDOW_SIZE, 3, '窗口 3 章定死');
  assert.equal(TITLE_MIN_BODY_LINES, 2, '标题必须与至少 2 行正文同页');
});

test('chapterAt：章首、章中、章末都落在同一章', () => {
  const chs = book([10, 20, 30]);
  assert.equal(chapterAt(chs, 0), 0);
  assert.equal(chapterAt(chs, 5), 0);
  assert.equal(chapterAt(chs, 9), 0);
  assert.equal(chapterAt(chs, 11), 1);   // 第 0 章 end=10，换行在 10，第 1 章 start=11
  assert.equal(chapterAt(chs, 21), 1);
  assert.equal(chapterAt(chs, 32), 2);
  assert.equal(chapterAt(chs, 62), 2);
});

test('chapterAt：越界不炸，早于首章贴首章、晚于末章贴末章', () => {
  const chs = book([10, 20]);
  assert.equal(chapterAt(chs, -5), 0);
  assert.equal(chapterAt(chs, -0.5), 0);
  assert.equal(chapterAt(chs, 9999), 1);
  assert.equal(chapterAt([], 5), -1);
});

test('chapterAt：章间空隙（换行位）归前一章，不产生空洞', () => {
  const chs = book([10, 20]);
  assert.equal(chapterAt(chs, 10), 0);   // end=10 的边界
  assert.equal(chapterAt(chs, 10.5), 0);
});

test('absToPos：跨章映射成 章 idx + 章内偏移', () => {
  const chs = book([10, 20, 30]);
  assert.deepEqual(absToPos(chs, 0), { idx: 0, off: 0 });
  assert.deepEqual(absToPos(chs, 7), { idx: 0, off: 7 });
  assert.deepEqual(absToPos(chs, 11), { idx: 1, off: 0 });
  assert.deepEqual(absToPos(chs, 25), { idx: 1, off: 14 });
  assert.deepEqual(absToPos(chs, 32), { idx: 2, off: 0 });
  assert.deepEqual(absToPos(chs, 61), { idx: 2, off: 29 });
});

test('absToPos：末字不越界（off 不超过章长）', () => {
  const chs = book([10, 20]);
  const p = absToPos(chs, 1000);
  assert.equal(p.idx, 1);
  assert.equal(p.off, 20);
});

test('absToPos 往返：章内任意偏移回到同一章同一字', () => {
  const chs = book([13, 7, 41, 2]);
  for (let i = 0; i < chs.length; i++) {
    for (let off = 0; off < chs[i].end - chs[i].start; off += 3) {
      const abs = chs[i].start + off;
      const pos = absToPos(chs, abs);
      assert.equal(pos.idx, i, '章下标');
      assert.equal(chs[pos.idx].start + pos.off, abs, '还原绝对偏移');
    }
  }
});

test('windowRange：3 章窗口居中，两端贴边收', () => {
  assert.deepEqual(windowRange(10, 0), { start: 0, end: 2 });
  assert.deepEqual(windowRange(10, 1), { start: 0, end: 2 });
  assert.deepEqual(windowRange(10, 5), { start: 4, end: 6 });
  assert.deepEqual(windowRange(10, 8), { start: 7, end: 9 });
  assert.deepEqual(windowRange(10, 9), { start: 7, end: 9 });
});

test('windowRange：章数不足 3 与单章书', () => {
  assert.deepEqual(windowRange(1, 0), { start: 0, end: 0 });
  assert.deepEqual(windowRange(2, 0), { start: 0, end: 1 });
  assert.deepEqual(windowRange(2, 1), { start: 0, end: 1 });
  assert.deepEqual(windowRange(3, 1), { start: 0, end: 2 });
  assert.deepEqual(windowRange(0, 0), { start: 0, end: 0 });
});

test('windowRange：窗口永远包含目标章，且不越界', () => {
  for (let n = 1; n <= 20; n++) {
    for (let idx = 0; idx < n; idx++) {
      const r = windowRange(n, idx);
      assert.ok(r.start >= 0 && r.end <= n - 1, '越界: n=' + n + ' idx=' + idx);
      assert.ok(r.start <= idx && idx <= r.end, '不含目标章: n=' + n + ' idx=' + idx);
      assert.ok(r.end - r.start + 1 === Math.min(WINDOW_SIZE, n), '窗口章数不对: n=' + n);
    }
  }
});
