import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DROPLET, velocityStretch, springStep, shapeFor, clampRatio, dropletCss
} from '../src/slider.js';
import { PANEL, dimOpacity, panelCss } from '../src/panels.js';

/* ---------------- 玻璃水滴滑钮 ---------------- */

test('水滴滑钮：尺寸与拉伸上限按规格', () => {
  assert.equal(DROPLET.size, 26);
  assert.equal(DROPLET.wideMax, 52);
  assert.equal(DROPLET.tallMax, 31);
  assert.equal(DROPLET.stretchMax, 0.34);
  assert.equal(DROPLET.shapeK, 190);
  assert.equal(DROPLET.shapeD, 16.5);
  assert.equal(DROPLET.stretchK, 240);
  assert.equal(DROPLET.stretchD, 20);
});

test('水滴滑钮：速度拉伸钳制在 ±0.34', () => {
  assert.equal(velocityStretch(0), 0);
  assert.ok(Math.abs(velocityStretch(1000) - 0.34) < 1e-9);
  assert.equal(velocityStretch(99999), 0.34);
  assert.equal(velocityStretch(-99999), -0.34);
});

test('水滴滑钮：形状插值 26↔52 / 26↔31', () => {
  const a = shapeFor(0);
  assert.equal(a.w, 26);
  assert.equal(a.h, 26);
  const b = shapeFor(1);
  assert.equal(b.w, 52);
  assert.equal(b.h, 31);
  const mid = shapeFor(0.5);
  assert.equal(mid.w, 39);
  assert.equal(mid.h, 28.5);
  assert.equal(shapeFor(2).w, 52);   // 越界夹住
  assert.equal(shapeFor(-1).w, 26);
});

test('水滴滑钮：弹簧单步收敛到目标且过冲可控', () => {
  let x = 0, v = 0;
  for (let i = 0; i < 400; i++) {
    const s = springStep(x, v, 1, DROPLET.shapeK, DROPLET.shapeD, 16);
    x = s.x; v = s.v;
  }
  assert.ok(Math.abs(x - 1) < 0.01, '应收敛到 1，实际 ' + x);
  // 过冲：过程中应出现过 >1 的值（略带过冲）
  let x2 = 0, v2 = 0, maxX = 0;
  for (let i = 0; i < 60; i++) {
    const s = springStep(x2, v2, 1, DROPLET.shapeK, DROPLET.shapeD, 16);
    x2 = s.x; v2 = s.v;
    if (x2 > maxX) maxX = x2;
  }
  assert.ok(maxX > 1 && maxX < 1.35, '应轻微过冲，实际峰值 ' + maxX);
});

test('水滴滑钮：比例夹取', () => {
  assert.equal(clampRatio(0.5), 0.5);
  assert.equal(clampRatio(-3), 0);
  assert.equal(clampRatio(9), 1);
  assert.equal(clampRatio('abc'), 0);
  assert.equal(clampRatio(NaN), 0);
});

test('水滴滑钮：样式包含玻璃材质与高光环', () => {
  const css = dropletCss();
  assert.ok(css.includes('backdrop-filter'));
  assert.ok(css.includes('inset 2px -2px 1px -1px'));
  assert.ok(css.includes('border-radius:13px'));
  assert.ok(css.includes('linear-gradient(155deg'));
});

/* ---------------- 底部面板 ---------------- */

test('面板：外壳尺寸与纸色按规格', () => {
  assert.equal(PANEL.topGap, 64);
  assert.equal(PANEL.radius, 28);
  assert.equal(PANEL.paper, '#FBF7EC');
  assert.equal(PANEL.grabber.w, 40);
  assert.equal(PANEL.enterMs, 380);
  assert.equal(PANEL.exitMs, 240);
});

test('面板：亮度遮罩 = (1 - 亮度) × 0.55', () => {
  assert.equal(PANEL.brightDim, 0.55);
  assert.ok(Math.abs(dimOpacity(1) - 0) < 1e-9);
  assert.ok(Math.abs(dimOpacity(0) - 0.55) < 1e-9);
  assert.ok(Math.abs(dimOpacity(0.4) - 0.33) < 1e-9);
  assert.equal(dimOpacity(-5), 0.55);   // 夹住
  assert.equal(dimOpacity(5), 0);
});

test('面板：仿真翻页参数按规格（700ms / 42°与30° / 亮度 0.8）', () => {
  assert.equal(PANEL.simMs, 700);
  assert.equal(PANEL.simRotateMobile, 42);
  assert.equal(PANEL.simRotateDesktop, 30);
  assert.equal(PANEL.simFromBrightness, 0.8);
});

test('面板：护眼层与样式注入', () => {
  assert.equal(PANEL.eyeTint, 'rgba(255,166,66,0.14)');
  const css = panelCss();
  assert.ok(css.includes('#FBF7EC'));
  assert.ok(css.includes('border-radius:28px'));
  assert.ok(css.includes('multiply'));
  assert.ok(css.includes('#B08D4F'));
});
