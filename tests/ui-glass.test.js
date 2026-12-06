import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLASS, edgeStrength, buildDisplacementData, isChromium, pointerRatio, tiltFor, glassCss
} from '../src/glass.js';
import { TOOLBAR, toolbarCss } from '../src/toolbar.js';

/* ---------------- 玻璃 A 档：数值照抄规格 ---------------- */

test('玻璃：A 档底色/模糊/饱和度与规格一致', () => {
  assert.equal(GLASS.bg, 'rgba(255,255,255,0.08)');
  assert.equal(GLASS.blurPx, 3);
  assert.equal(GLASS.saturate, 160);
  const css = glassCss();
  assert.ok(css.includes('blur(3px) saturate(160%)'));
  assert.ok(css.includes('rgba(255,255,255,0.08)'));
});

test('玻璃：镜面环渐变与对角高光按规格', () => {
  assert.ok(GLASS.ringGradient.includes('linear-gradient(155deg'));
  assert.ok(GLASS.ringGradient.includes('rgba(255,255,255,.95) 0%'));
  assert.ok(GLASS.ringGradient.includes('rgba(255,255,255,.18) 32%'));
  assert.ok(GLASS.ringGradient.includes('rgba(255,255,255,.04) 58%'));
  assert.ok(GLASS.ringGradient.includes('rgba(255,255,255,.55) 100%'));
  assert.ok(GLASS.diagGradient.includes('linear-gradient(45deg'));
});

test('玻璃：五条内阴影与外阴影一字不差', () => {
  assert.deepEqual(GLASS.innerShadows, [
    'inset 2px -2px 1px -1px rgba(255,255,255,.8)',
    'inset -2px 2px 1px -1px rgba(255,255,255,.8)',
    'inset 6px -6px 1px -6px rgba(255,255,255,.45)',
    'inset -6px 6px 1px -6px rgba(255,255,255,.45)',
    'inset 0 0 3px rgba(96,74,32,.2)'
  ]);
  assert.equal(GLASS.outerShadow, '0 10px 28px rgba(90,70,30,.16)');
  const css = glassCss();
  for (const s of GLASS.innerShadows) assert.ok(css.includes(s), '缺内阴影: ' + s);
});

/* ---------------- 玻璃 B 档：位移图与判定 ---------------- */

test('折射：边缘强度 (1-t)^3，t=0 最强、t=1 归零', () => {
  assert.equal(edgeStrength(0), 1);
  assert.equal(edgeStrength(1), 0);
  assert.ok(Math.abs(edgeStrength(0.5) - 0.125) < 1e-9);
  assert.equal(edgeStrength(-1), 1);   // 夹住
  assert.equal(edgeStrength(2), 0);
});

test('折射：位移图 4 通道、中央中性 128、边缘有位移', () => {
  const w = 20, h = 20;
  const d = buildDisplacementData(w, h, { top: 10, bottom: 12 });
  assert.equal(d.length, w * h * 4);
  // 中央（10,10）应接近中性
  const ci = (10 * w + 10) * 4;
  assert.ok(Math.abs(d[ci] - 128) <= 2, '中央 R 应接近 128');
  assert.ok(Math.abs(d[ci + 1] - 128) <= 2, '中央 G 应接近 128');
  // 上边缘（x=10,y=0）：G 应 > 128（向下推）
  const ti = (0 * w + 10) * 4;
  assert.ok(d[ti + 1] > 200, '上边缘 G 应明显大于 128');
  // 下边缘：G 应 < 128
  const bi = ((h - 1) * w + 10) * 4;
  assert.ok(d[bi + 1] < 60, '下边缘 G 应明显小于 128');
  // 左边缘：R > 128
  const li = (10 * w + 0) * 4;
  assert.ok(d[li] > 200, '左边缘 R 应明显大于 128');
  // alpha 全 255
  for (let i = 3; i < d.length; i += 4) assert.equal(d[i], 255);
});

test('折射：只认 userAgentData.brands，不认其它线索', () => {
  assert.equal(isChromium({ brands: [{ brand: 'Chromium', version: '120' }] }), true);
  assert.equal(isChromium({ brands: [{ brand: 'Google Chrome', version: '120' }] }), true);
  assert.equal(isChromium({ brands: [{ brand: 'Microsoft Edge', version: '120' }] }), true);
  assert.equal(isChromium({ brands: [{ brand: 'Safari', version: '17' }] }), false);
  assert.equal(isChromium({ brands: [] }), false);
  assert.equal(isChromium(null), false);
  assert.equal(isChromium(undefined), false);
});

test('折射：三通道 scale 与基准值按规格（不许加大）', () => {
  assert.equal(GLASS.scaleBase, 12);
  assert.equal(GLASS.scales.r, 14.2);
  assert.equal(GLASS.scales.g, 12);
  assert.equal(GLASS.scales.b, 9.8);
  assert.equal(GLASS.edgeTopPx, 10);
  assert.equal(GLASS.edgeBottomPx, 12);
});

/* ---------------- 玻璃 C 档：互动 ---------------- */

test('互动：指针位置归一化到 0..1 与 -1..1', () => {
  const rect = { left: 100, top: 50, width: 200, height: 100 };
  const a = pointerRatio(rect, 200, 100);   // 正中心
  assert.ok(Math.abs(a.x - 0.5) < 1e-9);
  assert.ok(Math.abs(a.cx) < 1e-9);
  const b = pointerRatio(rect, 100, 50);    // 左上角
  assert.equal(b.x, 0);
  assert.equal(b.cx, -1);
  const c = pointerRatio(rect, 999, 999);   // 越界夹住
  assert.equal(c.x, 1);
  assert.equal(c.cy, 1);
});

test('互动：倾斜 ±4/±2，缩放最大 1.025（中心最大）', () => {
  assert.equal(GLASS.tiltX, 4);
  assert.equal(GLASS.tiltY, 2);
  assert.equal(GLASS.maxScale, 1.025);
  const mid = tiltFor(0, 0);
  assert.ok(Math.abs(mid.scale - 1.025) < 1e-9, '中心应放大到上限');
  const corner = tiltFor(1, 1);
  assert.equal(corner.tx, 4);
  assert.equal(corner.ty, 2);
  assert.ok(corner.scale < mid.scale, '角落缩放应小于中心');
});

test('互动：按压与回弹参数按规格', () => {
  assert.equal(GLASS.pressScale, 0.96);
  assert.equal(GLASS.pressMs, 120);
  assert.equal(GLASS.releaseMs, 500);
  assert.equal(GLASS.releaseCurve, 'cubic-bezier(.34,1.56,.64,1)');
  assert.equal(GLASS.leaveMs, 450);
});

/* ---------------- 工具栏 ---------------- */

test('工具栏：手机/电脑尺寸与配色按规格', () => {
  assert.equal(TOOLBAR.topH, 52);
  assert.equal(TOOLBAR.topRadius, 26);
  assert.equal(TOOLBAR.bottomRadius, 24);
  assert.equal(TOOLBAR.margin, 12);
  assert.equal(TOOLBAR.bottomGap, 14);
  assert.equal(TOOLBAR.accent, '#B08D4F');
  assert.equal(TOOLBAR.track, 'rgba(120,95,50,.22)');
  assert.equal(TOOLBAR.thumb, 13);
  assert.equal(TOOLBAR.iconPx, 21);
  assert.equal(TOOLBAR.labelPx, 10);
  assert.equal(TOOLBAR.itemW, 52);
  assert.equal(TOOLBAR.desktopTopW, 560);
  assert.equal(TOOLBAR.desktopBottomW, 520);
});

test('工具栏：行为时长按规格（自动隐藏 2.5s、进场 380、出场 240）', () => {
  assert.equal(TOOLBAR.autoHideMs, 2500);
  assert.equal(TOOLBAR.enterMs, 380);
  assert.equal(TOOLBAR.exitMs, 240);
  assert.equal(TOOLBAR.curve, 'cubic-bezier(.32,.72,0,1)');
  const css = toolbarCss();
  assert.ok(css.includes('380ms') || css.includes(TOOLBAR.enterMs + 'ms'));
  assert.ok(css.includes('var(--accent)'));   // 强调色走主题变量，可被设置页切换
  assert.ok(css.includes('1.5px solid'));
});
