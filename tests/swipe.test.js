import test from 'node:test';
import assert from 'node:assert/strict';
import { decideSwipe, SWIPE_DEFAULTS } from '../src/swipe.js';

test('触摸：阈值与默认参数', () => {
  assert.equal(SWIPE_DEFAULTS.minX, 40);
  assert.equal(SWIPE_DEFAULTS.ratio, 1.2);
});

test('触摸：左滑是下一页，右滑是上一页', () => {
  assert.equal(decideSwipe(-80, 3), 'next');
  assert.equal(decideSwipe(80, 3), 'prev');
});

test('触摸：轻点/小位移不当作滑动', () => {
  assert.equal(decideSwipe(0, 0), null);
  assert.equal(decideSwipe(12, 6), null);
  assert.equal(decideSwipe(-39, 0), null);   // 差 1px 到阈值
});

test('触摸：刚够阈值就算（含边界）', () => {
  assert.equal(decideSwipe(-40, 0), 'next');
  assert.equal(decideSwipe(40, 0), 'prev');
});

test('触摸：纵向主导不算滑动（避免滚动/竖划误翻）', () => {
  assert.equal(decideSwipe(-60, 70), null);      // 纵向更大
  assert.equal(decideSwipe(60, -70), null);
  assert.equal(decideSwipe(-50, 45), null);      // 50 < 45*1.2=54，不够主导
});

test('触摸：横向明显主导才算', () => {
  assert.equal(decideSwipe(-60, 40), 'next');    // 60 > 48
  assert.equal(decideSwipe(-50, 40), 'next');    // 50 > 48，勉强够
});

test('触摸：阈值可覆盖（真机调参用）', () => {
  assert.equal(decideSwipe(-30, 0, { minX: 20 }), 'next');
  assert.equal(decideSwipe(-60, 40, { minX: 40, ratio: 2 }), null);
});

test('触摸：脏输入不炸', () => {
  assert.equal(decideSwipe(undefined, undefined), null);
  assert.equal(decideSwipe(null, null), null);
  assert.equal(decideSwipe(NaN, 0), null);
});
