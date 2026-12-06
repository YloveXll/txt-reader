import test from 'node:test';
import assert from 'node:assert/strict';
import { TOCSIDE, sideWidthFor } from '../src/tocside.js';

/* 目录侧栏：数值取自定版原型 docs/prototype/目录侧栏-电脑.html */
test('侧栏柱宽：窗口 24%，夹在 210~300', () => {
  assert.equal(TOCSIDE.widthRatio, 0.24);
  assert.equal(TOCSIDE.minWidth, 210);
  assert.equal(TOCSIDE.maxWidth, 300);
  // 演示框 880 → 211（原型固定 210，产品按比例）
  assert.equal(sideWidthFor(880), 211);
  assert.equal(sideWidthFor(600), 210);   // 下限
  assert.equal(sideWidthFor(900), 216);
  assert.equal(sideWidthFor(1250), 300);  // 上限
  assert.equal(sideWidthFor(4000), 300);
});

test('侧栏尺寸：卡片＝柱宽−20（左 12 右 8）、上下 14、圆角 22', () => {
  assert.equal(TOCSIDE.cardInsetLeft, 12);
  assert.equal(TOCSIDE.cardInsetRight, 8);
  assert.equal(TOCSIDE.cardInsetY, 14);
  assert.equal(TOCSIDE.radius, 22);
  // 210 − 20 = 190，与原型 .card width:190px 一致
  assert.equal(TOCSIDE.minWidth - (TOCSIDE.cardInsetLeft + TOCSIDE.cardInsetRight), 190);
});

test('侧栏动画：柱宽 0.52s 同曲线、卡片 0.38s 延迟 0.05s、正文 0.22s', () => {
  assert.equal(TOCSIDE.widthMs, 520);
  assert.equal(TOCSIDE.curve, 'cubic-bezier(.32,.72,0,1)');
  assert.equal(TOCSIDE.fadeMs, 380);
  assert.equal(TOCSIDE.fadeDelay, 50);
  assert.equal(TOCSIDE.contentFadeMs, 220);
  assert.equal(TOCSIDE.openRestoreMs, 300);
  assert.equal(TOCSIDE.closeRestoreMs, 260);
});
