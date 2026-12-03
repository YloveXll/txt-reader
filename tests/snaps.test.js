import test from 'node:test';
import assert from 'node:assert/strict';
import { pushSnap, prevSnap, snapLabel, SNAP_MAX, SNAP_MIN_GAP } from '../src/snaps.js';

test('同一章里挪动不足一个阈值：不新增快照', () => {
  let list = pushSnap([], { chapterIndex: 1, offset: 1000, at: 1 });
  const before = list.length;
  list = pushSnap(list, { chapterIndex: 1, offset: 1000 + SNAP_MIN_GAP - 1, at: 2 });
  assert.equal(list.length, before, '阈值内不应新增');
});

test('同一章里读出去足够远：新增一条，且新的在前', () => {
  let list = pushSnap([], { chapterIndex: 1, offset: 1000, at: 1 });
  list = pushSnap(list, { chapterIndex: 1, offset: 1000 + SNAP_MIN_GAP + 1, at: 2 });
  assert.equal(list.length, 2);
  assert.equal(list[0].offset, 1000 + SNAP_MIN_GAP + 1);
});

test('换章一定记一条（哪怕字数差很小）', () => {
  let list = pushSnap([], { chapterIndex: 1, offset: 1000, at: 1 });
  list = pushSnap(list, { chapterIndex: 2, offset: 10, at: 2 });
  assert.equal(list.length, 2);
  assert.equal(list[0].chapterIndex, 2);
});

test('最多保留 5 条，最老的被挤掉', () => {
  let list = [];
  for (let i = 0; i < 9; i++) list = pushSnap(list, { chapterIndex: i, offset: 0, at: i });
  assert.equal(list.length, SNAP_MAX);
  assert.equal(list[0].chapterIndex, 8);
  assert.equal(list[SNAP_MAX - 1].chapterIndex, 4);
});

test('pushSnap 不修改入参', () => {
  const src = [{ chapterIndex: 1, offset: 0, at: 0 }];
  const out = pushSnap(src, { chapterIndex: 2, offset: 0, at: 1 });
  assert.equal(src.length, 1);
  assert.equal(out.length, 2);
});

test('脏数据（缺字段/非数字）被过滤，不抛异常', () => {
  const out = pushSnap([{ chapterIndex: 'x' }, { chapterIndex: 1, offset: 5, at: 1 }], { chapterIndex: 3, offset: 0, at: 2 });
  assert.equal(out.length, 2);
  assert.equal(out[0].chapterIndex, 3);
  assert.deepEqual(pushSnap(null, { chapterIndex: 1, offset: 0, at: 1 }).length, 1);
  assert.deepEqual(pushSnap([], null), []);
});

test('prevSnap：只有一条时没有「上一个位置」', () => {
  assert.equal(prevSnap([]), null);
  assert.equal(prevSnap([{ chapterIndex: 1, offset: 0, at: 1 }]), null);
  assert.equal(prevSnap([{ chapterIndex: 2, offset: 0, at: 2 }, { chapterIndex: 1, offset: 99, at: 1 }]).chapterIndex, 1);
});

test('snapLabel：刚才 / 分钟 / 小时', () => {
  const now = 1764700000000;
  assert.equal(snapLabel({ chapterIndex: 4, at: now - 20 * 1000 }, now), '第 5 章 · 刚才');
  assert.equal(snapLabel({ chapterIndex: 4, at: now - 3 * 60000 }, now), '第 5 章 · 3 分钟前');
  assert.equal(snapLabel({ chapterIndex: 4, at: now - 150 * 60000 }, now), '第 5 章 · 3 小时前');
  assert.equal(snapLabel(null, now), '');
});
