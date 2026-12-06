import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SET, FONTS7, UI_FONTS5, THEMES_DAY8, THEMES_NIGHT3, ACCENTS5, INK5, MARGIN_PRESETS,
  CATEGORIES, contrastRatio, filterCategories
} from '../src/settings.js';

test('设置页：外壳数值按原型（留白 26/34、圆角 24、顶栏 52、导航 224）', () => {
  assert.equal(SET.marginTop, 26);
  assert.equal(SET.marginX, 34);
  assert.equal(SET.radius, 24);
  assert.equal(SET.topH, 52);
  assert.equal(SET.navW, 224);
  assert.equal(SET.curve, 'cubic-bezier(.32,.72,0,1)');
  assert.equal(SET.enterMs, 420);
  assert.equal(SET.fadeMs, 380);
});

test('设置页：五类导航与字体/主题/强调色数量', () => {
  assert.deepEqual(CATEGORIES.map((c) => c.name), ['阅读排版', '主题外观', '翻页体验', '工具栏与显示', '其他设置']);
  assert.equal(FONTS7.length, 7);
  assert.equal(UI_FONTS5.length, 5);
  assert.equal(THEMES_DAY8.length, 8);
  assert.equal(THEMES_NIGHT3.length, 3);
  assert.equal(ACCENTS5.length, 5);
  assert.equal(INK5.length, 5);
  // 原型强调色默认金
  assert.equal(ACCENTS5[0].value, '#B08D4F');
});

test('设置页：边距三档数值按原型', () => {
  assert.deepEqual(MARGIN_PRESETS.small, { side: 40, vgap: 28, label: '小' });
  assert.deepEqual(MARGIN_PRESETS.medium, { side: 64, vgap: 44, label: '中' });
  assert.deepEqual(MARGIN_PRESETS.large, { side: 96, vgap: 64, label: '大' });
});

test('设置页：主题色值与原型一致', () => {
  const warm = THEMES_DAY8[0];
  assert.deepEqual([warm.bg, warm.paper, warm.ink, warm.body], ['#F7F2E7', '#FBF7EC', '#3B2F22', '#4A3D2B']);
  const night = THEMES_NIGHT3[0];
  assert.deepEqual([night.bg, night.paper, night.ink, night.body], ['#26262A', '#2C2C30', '#D9D5CC', '#C9C5BC']);
});

test('设置页：对比度警告阈值 3:1', () => {
  // 墨黑 vs 暖米 paper 对比很高
  assert.ok(contrastRatio('#2E2A24', '#FBF7EC') > 10);
  // 浅灰 vs 暖米 paper 低于 3
  assert.ok(contrastRatio('#A39E93', '#FBF7EC') < 3);
  // 自比恒为 1
  assert.ok(Math.abs(contrastRatio('#FBF7EC', '#FBF7EC') - 1) < 1e-9);
});

test('设置页：搜索按分类名过滤，无匹配返回空', () => {
  assert.equal(filterCategories(CATEGORIES, '').length, 5);
  assert.deepEqual(filterCategories(CATEGORIES, '主题').map((c) => c.id), ['theme']);
  assert.equal(filterCategories(CATEGORIES, '不存在').length, 0);
});
