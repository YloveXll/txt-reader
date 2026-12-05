import test from 'node:test';
import assert from 'node:assert/strict';
import { SWITCH_SPEC, stretchFor, pulseScale } from '../src/switch.js';

test('开关规格：尺寸与上限按修复包', () => {
  assert.equal(SWITCH_SPEC.trackW, 52);
  assert.equal(SWITCH_SPEC.trackH, 32);
  assert.equal(SWITCH_SPEC.knob, 26);
  assert.equal(SWITCH_SPEC.maxStretch, 1.28);
});

test('拉伸：静止时为 1:1', () => {
  const a = stretchFor(0);
  assert.equal(a.sx, 1);
  assert.equal(a.sy, 1);
});

test('拉伸：随速度增大，但封顶 1.28', () => {
  const slow = stretchFor(0.1);
  const fast = stretchFor(0.6);
  const veryFast = stretchFor(9);
  assert.ok(slow.sx > 1 && slow.sx < fast.sx);
  assert.equal(veryFast.sx, 1.28);
});

test('拉伸：x 拉长时 y 反比补偿', () => {
  for (const v of [0, 0.2, 0.5, 2]) {
    const { sx, sy } = stretchFor(v);
    assert.ok(Math.abs(sx * sy - 1) < 1e-9, 'sx*sy 应为 1');
  }
});

test('拉伸：正负速度对称（左右拖动表现一致）', () => {
  const a = stretchFor(0.4);
  const b = stretchFor(-0.4);
  assert.equal(a.sx, b.sx);
  assert.equal(a.sy, b.sy);
});

/* ---------------- 轻点拉伸（第二批 B 项）：点按也要有拉伸 ---------------- */

test('轻点拉伸：起点与终点都是 1:1，中点达到上限', () => {
  assert.equal(pulseScale(0), 1);
  assert.equal(pulseScale(1), 1);
  assert.ok(Math.abs(pulseScale(0.5) - SWITCH_SPEC.maxStretch) < 1e-9);
});

test('轻点拉伸：全程在 [1, 上限] 之间且前半程单调升', () => {
  let prev = 1;
  for (let i = 1; i <= 50; i++) {
    const v = pulseScale(i / 100);
    assert.ok(v >= prev - 1e-9);
    prev = v;
  }
  for (let i = 0; i <= 100; i++) {
    const v = pulseScale(i / 100);
    assert.ok(v >= 1 && v <= SWITCH_SPEC.maxStretch + 1e-9);
  }
});

test('轻点拉伸：越界输入被夹住', () => {
  assert.equal(pulseScale(-1), 1);
  assert.equal(pulseScale(2), 1);
});