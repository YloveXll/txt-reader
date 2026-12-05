import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPEC, relativeTime, isOnline, defaultDeviceName, deviceKind,
  rubberBand, maskAlpha, shouldCloseByDrag, hintVisible, statusText,
  DOT, sheetCss
} from '../src/syncdlg.js';

test('规格常量：与 v3.7 定稿数值一致', () => {
  assert.equal(SPEC.sheetRadius, 44);
  assert.equal(SPEC.breatheMs, 3200);
  assert.equal(SPEC.breathUp, 0.45);
  assert.equal(SPEC.onlineWindowMs, 120000);
  assert.equal(SPEC.heartbeatMs, 60000);
  assert.equal(SPEC.dragClosePx, 110);
  assert.equal(SPEC.dragFastPx, 40);
  assert.equal(SPEC.dragFastV, 0.45);
  assert.equal(SPEC.maskFadePx, 340);
  assert.equal(SPEC.enterMs, 550);
  assert.equal(SPEC.exitMs, 280);
  assert.equal(SPEC.springMs, 320);
  assert.equal(SPEC.hintLimit, 5);
  assert.equal(SPEC.primaryH, 50);
  assert.equal(SPEC.secondaryH, 42);
});

test('相对时间：沿用阅读器现行规则', () => {
  const now = 1796400000000;
  assert.equal(relativeTime(now, now), '刚才');
  assert.equal(relativeTime(now - 20 * 1000, now), '刚才');   // round(0.33)=0
  assert.equal(relativeTime(now - 40 * 1000, now), '1 分钟前'); // round(0.67)=1
  assert.equal(relativeTime(now - 13 * 60 * 1000, now), '13 分钟前');
  assert.equal(relativeTime(now - 2 * 60 * 60 * 1000, now), '2 小时前');
});

test('在线判定：120s 内算在线，边界外算离线', () => {
  const now = 1796400000000;
  assert.equal(isOnline(now - 119000, now), true);
  assert.equal(isOnline(now - 120000, now), false);
  assert.equal(isOnline(now - 3 * 3600 * 1000, now), false);
  assert.equal(isOnline(0, now), false);
});

test('默认设备名：iOS→iPhone、Windows→Windows、其他兜底', () => {
  assert.equal(defaultDeviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'iPhone');
  assert.equal(defaultDeviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'Windows');
  assert.equal(defaultDeviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'), 'Mac');
  assert.equal(defaultDeviceName('Mozilla/5.0 (Linux; Android 14)'), 'Android');
  assert.equal(defaultDeviceName(''), '这台设备');
});

test('设备大类：决定弹窗与行内图标', () => {
  assert.equal(deviceKind('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), 'phone');
  assert.equal(deviceKind('Mozilla/5.0 (Windows NT 10.0)'), 'desktop');
});

test('橡皮筋：向上拖动 0.25 倍，向下 1:1', () => {
  assert.equal(rubberBand(80), 80);
  assert.equal(rubberBand(-100), -25);
  assert.equal(rubberBand(0), 0);
});

test('遮罩：下拖线性变淡，340px 全透', () => {
  assert.ok(Math.abs(maskAlpha(0) - 0.34) < 1e-9);
  assert.ok(Math.abs(maskAlpha(170) - 0.17) < 1e-9);
  assert.equal(maskAlpha(340), 0);
  assert.equal(maskAlpha(999), 0);
  assert.equal(maskAlpha(-50), 0.34);   // 上拖不变淡
});

test('拖动松手判定：110px 或（40px 且速度 >0.45）', () => {
  assert.equal(shouldCloseByDrag(120, 0), true);
  assert.equal(shouldCloseByDrag(110, 0), false);   // 严格大于
  assert.equal(shouldCloseByDrag(111, 0), true);
  assert.equal(shouldCloseByDrag(45, 0.46), true);
  assert.equal(shouldCloseByDrag(45, 0.44), false);
  assert.equal(shouldCloseByDrag(30, 3), false);    // 位移不够
  assert.equal(shouldCloseByDrag(-200, 2), false);  // 向上不关闭
});

test('首次提示：前五次出现，第六次起不再出现', () => {
  assert.equal(hintVisible(0), true);
  assert.equal(hintVisible(4), true);
  assert.equal(hintVisible(5), false);
  assert.equal(hintVisible(9), false);
});

test('副文文案：在线/离线两套模板', () => {
  const now = 1796400000000;
  assert.equal(statusText(true, now - 13 * 60 * 1000, now), '在线 · 13 分钟前读到这里');
  assert.equal(statusText(false, now - 2 * 3600 * 1000, now), '离线 · 上次在线 2 小时前');
});

/* ---------------- 呼吸灯：颜色与离线不透明度（v3.7 §4，防回归） ---------------- */

test('呼吸灯：在线/离线颜色与离线不透明度按规格', () => {
  assert.equal(DOT.online, '#5CC471');
  assert.equal(DOT.offline, '#DD6A5F');
  assert.equal(DOT.offCoreOpacity, 0.6);
  assert.equal(DOT.offGlowOpacity, 0.18);
  assert.equal(DOT.glowBlur, 5);
  assert.equal(DOT.coreSize, 8);
  assert.equal(DOT.slotSize, 14);
});

test('呼吸灯：样式里真的有 .dot.off 规则（此前缺失导致离线灯不可见）', () => {
  const css = sheetCss();
  assert.ok(css.includes('.rdss .dot.off .core'), '缺 .dot.off .core');
  assert.ok(css.includes('.rdss .dot.off .glow'), '缺 .dot.off .glow');
  assert.ok(css.includes(DOT.offline), '离线色没进样式');
  assert.ok(css.includes('opacity:' + DOT.offCoreOpacity), '离线灯体 opacity 没进样式');
  assert.ok(css.includes('opacity:' + DOT.offGlowOpacity), '离线扩散层 opacity 没进样式');
  assert.ok(css.includes('.rdss .dot.on .core'), '在线规则丢了');
});

test('呼吸灯：离线为静态（animation:none），在线才挂动画', () => {
  const css = sheetCss();
  const offBlock = css.slice(css.indexOf('.rdss .dot.off .core'));
  assert.ok(offBlock.startsWith('.rdss .dot.off .core'), '定位失败');
  assert.ok(/\.rdss \.dot\.off \.core\{[^}]*animation:none/.test(css), '离线灯体没关闭动画');
  assert.ok(/\.rdss \.dot\.off \.glow\{[^}]*animation:none/.test(css), '离线扩散层没关闭动画');
  assert.ok(/\.rdss \.dot\.on \.core\{[^}]*animation:rdss-breathe/.test(css), '在线灯体没挂呼吸动画');
});