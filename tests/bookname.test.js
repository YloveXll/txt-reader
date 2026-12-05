import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBookName, displayBookName } from '../src/bookname.js';

test('书名清洗：去 .txt 后缀', () => {
  assert.equal(cleanBookName('龙族全本.txt'), '龙族全本');
  assert.equal(cleanBookName('龙族全本.TXT'), '龙族全本');
  assert.equal(cleanBookName('dragons.epub'), 'dragons');
});

test('书名清洗：去括注与作者尾巴（Ren 举的真实例子）', () => {
  assert.equal(cleanBookName('龙族全本（龙族I-龙族IV+龙族前传）江南.txt'), '龙族全本');
  assert.equal(cleanBookName('龙族全本(龙族I-龙族IV+龙族前传)江南.txt'), '龙族全本');
  assert.equal(cleanBookName('三体【全三册】刘慈欣.txt'), '三体');
});

test('书名清洗：没有括注时只去后缀，不瞎切', () => {
  assert.equal(cleanBookName('活着 余华.txt'), '活着 余华');
  assert.equal(cleanBookName('百年孤独.txt'), '百年孤独');
});

test('书名清洗：删完不能变空（拿不准就保守）', () => {
  assert.equal(cleanBookName('（全集）.txt'), '（全集）');
  assert.equal(cleanBookName(''), '');
  assert.equal(cleanBookName(null), '');
});

test('书名清洗：首尾分隔符清理', () => {
  assert.equal(cleanBookName('  龙族全本  .txt'), '龙族全本');
  assert.equal(cleanBookName('--龙族全本--.txt'), '龙族全本');
});

test('展示用：空名给占位', () => {
  assert.equal(displayBookName('龙族全本（全集）江南.txt'), '龙族全本');
  assert.equal(displayBookName(''), '这本书');
  assert.equal(displayBookName(null), '这本书');
});
