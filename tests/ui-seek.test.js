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

/* 回归：滑钮两端贴合（0% 左缘贴轨道左、100% 右缘贴轨道右 + 填充满格） */
import { knobCenterFor, fillWidthFor, DROPLET } from '../src/slider.js';

test('滑钮几何：任何轨道宽下 0% 左缘贴左、100% 右缘贴右', () => {
  const size = DROPLET.size;
  // 与具体环境无关的断言：遍历多种轨道宽，含 iPhone 414 实测轨道宽 299/354 与本机 480 环境的 389
  for (const W of [299, 354, 389, 444, 480]) {
    const c0 = knobCenterFor(0, W);
    assert.equal(c0, size / 2, 'W=' + W + ' 时 0% 圆心应为半径');
    assert.equal(c0 - size / 2, 0, 'W=' + W + ' 时 0% 左缘应为 0');
    const c1 = knobCenterFor(1, W);
    assert.equal(c1 + size / 2, W, 'W=' + W + ' 时 100% 右缘应等于轨道宽');
    const mid = knobCenterFor(0.5, W);
    assert.ok(mid > c0 && mid < c1, 'W=' + W + ' 时中点应落于两端之间');
  }
});

test('滑钮几何：100% 填充满格，其余到圆心（与宽度无关）', () => {
  for (const W of [299, 354, 480]) {
    assert.equal(fillWidthFor(1, W), W, 'W=' + W + ' 时 100% 应填满');
    assert.equal(fillWidthFor(0, W), DROPLET.size / 2);
    assert.ok(fillWidthFor(0.5, W) < W);
  }
});
