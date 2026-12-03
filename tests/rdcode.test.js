import test from 'node:test';
import assert from 'node:assert/strict';
import {
  crc32, simhash32, titleSeqRoot, makeBookSig, anchorBeforeHash,
  encodeProgress, decodeProgress, verifyProgress, findChapter,
  encodeChapterNum, decodeChapterNum, RdCodeError, MAX_LEN, PREFIX
} from '../src/rdcode.js';

const SIG = { chars: 2276138, simhash: 'A1B2C3D4', titleSeqRoot: '0F1E2D3C', chapterTitleHash: '9F2E1C07', anchorHash: '1A2B3C4D' };

test('crc32：已知向量 123456789 -> CBF43926，中文也稳定', () => {
  assert.equal(crc32('123456789'), 'CBF43926');
  assert.equal(crc32(''), '00000000');
  assert.equal(crc32('龙族'), crc32('龙族'));
  assert.match(crc32('第一百章'), /^[0-9A-F]{8}$/);
});

test('章号编码：>=0 十进制、-1 写 E、null 写 N（防负数撞分隔符）', () => {
  assert.equal(encodeChapterNum(0), '0');
  assert.equal(encodeChapterNum(45), '45');
  assert.equal(encodeChapterNum(-1), 'E');
  assert.equal(encodeChapterNum(null), 'N');
  assert.equal(encodeChapterNum(undefined), 'N');
  assert.equal(decodeChapterNum('E'), -1);
  assert.equal(decodeChapterNum('N'), null);
  assert.equal(decodeChapterNum('12'), 12);
  assert.throws(() => decodeChapterNum('-1'), RdCodeError);
});

test('编码→解码：字段全部还原（正常章）', () => {
  const code = encodeProgress({ ...SIG, chapterNum: 45, offset: 3200, deviceSeq: 42 });
  assert.ok(code.startsWith(PREFIX + '-1-'));
  const d = decodeProgress(code);
  assert.equal(d.chars, 2276138);
  assert.equal(d.simhash, SIG.simhash);
  assert.equal(d.titleSeqRoot, SIG.titleSeqRoot);
  assert.equal(d.chapterNum, 45);
  assert.equal(d.chapterTitleHash, SIG.chapterTitleHash);
  assert.equal(d.offset, 3200);
  assert.equal(d.anchorHash, SIG.anchorHash);
  assert.equal(d.deviceSeq, 42);
});

test('尾声（-1）与无章号（null）也能往返，且不出现连续分隔符', () => {
  const ep = encodeProgress({ ...SIG, chapterNum: -1, offset: 10, deviceSeq: 1 });
  assert.ok(!ep.includes('--'), '不允许出现空字段：' + ep);
  assert.equal(decodeProgress(ep).chapterNum, -1);

  const nn = encodeProgress({ ...SIG, chapterNum: null, offset: 10, deviceSeq: 1 });
  assert.ok(!nn.includes('--'));
  assert.equal(decodeProgress(nn).chapterNum, null);
});

test('挺大的书也不超过 400 字符', () => {
  const code = encodeProgress({ ...SIG, chapterNum: 1234, offset: 987654, deviceSeq: 99999 });
  assert.ok(code.length < MAX_LEN, '长度 ' + code.length);
  assert.ok(code.length < 100, '实际应该只有 70 多字符，实际 ' + code.length);
});

test('抄错一位 -> 校验失败，明确报错不静默', () => {
  const code = encodeProgress({ ...SIG, chapterNum: 45, offset: 3200, deviceSeq: 42 });
  const bad = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21);
  assert.throws(() => decodeProgress(bad), /校验失败|不合法|不完整/);
});

test('残缺/字段数不对/前缀不对/版本不对，各有明确报错', () => {
  assert.throws(() => decodeProgress(''), /空/);
  assert.throws(() => decodeProgress('RDR1-1-2-3'), /不完整/);
  assert.throws(() => decodeProgress('XXX-1-2-3-4-5-6-7-8-9-01234567'), /不是本应用/);
  const ok = encodeProgress({ ...SIG, chapterNum: 1, offset: 1, deviceSeq: 1 });
  assert.throws(() => decodeProgress(ok.replace('-1-', '-2-')), /版本不支持|校验失败/);
});

test('小写/带空白/带引号的进度码也能解（微信转发场景）', () => {
  const code = encodeProgress({ ...SIG, chapterNum: 45, offset: 3200, deviceSeq: 42 });
  const messy = '  “' + code.toLowerCase() + '”  ';
  assert.equal(decodeProgress(messy).chapterNum, 45);
});

test('simhash：同文等值、异文不等、空串安全', () => {
  const a = '第一段正文'.repeat(500);
  const b = '完全不同的内容'.repeat(500);
  assert.equal(simhash32(a), simhash32(a));
  assert.notEqual(simhash32(a), simhash32(b));
  assert.equal(simhash32(''), '00000000');
  assert.match(simhash32(a), /^[0-9A-F]{8}$/);
});

test('titleSeqRoot：顺序敏感，换序就变', () => {
  const chs = [{ norm: '第1章甲' }, { norm: '第2章乙' }];
  const rev = [{ norm: '第2章乙' }, { norm: '第1章甲' }];
  assert.notEqual(titleSeqRoot(chs), titleSeqRoot(rev));
  assert.equal(titleSeqRoot(chs), titleSeqRoot([{ norm: '第1章甲' }, { norm: '第2章乙' }]));
});

test('anchorBeforeHash：去标点空白后仍稳定，越界不抛', () => {
  const text = '前面有一句话，然后才是当前的位置。';
  const h1 = anchorBeforeHash(text, 10);
  const h2 = anchorBeforeHash(text, 10);
  assert.equal(h1, h2);
  assert.match(h1, /^[0-9A-F]{8}$/);
  assert.equal(anchorBeforeHash(text, 0), crc32(''));
  assert.doesNotThrow(() => anchorBeforeHash(text, 99999));
});

test('findChapter：先章号再标题哈希，找不到返回 -1', () => {
  const chapters = [
    { num: 1, norm: '第1章开始', title: '第一章　开始' },
    { num: 2, norm: '第2章继续', title: '第二章　继续' }
  ];
  assert.equal(findChapter({ chapterNum: 2, chapterTitleHash: 'X' }, chapters), 1);
  assert.equal(findChapter({ chapterNum: null, chapterTitleHash: crc32('第2章继续') }, chapters), 1);
  assert.equal(findChapter({ chapterNum: 99, chapterTitleHash: 'X' }, chapters), -1);
});

test('makeBookSig：三件套齐全且可复现', () => {
  const text = '第一章　开始\n\n' + '正文'.repeat(1000);
  const chapters = [{ num: 1, norm: '第1章开始', title: '第一章　开始' }];
  const a = makeBookSig(text, chapters);
  const b = makeBookSig(text, chapters);
  assert.deepEqual(a, b);
  assert.equal(a.chars, text.length);
  assert.match(a.simhash, /^[0-9A-F]{8}$/);
  assert.match(a.titleSeqRoot, /^[0-9A-F]{8}$/);
});

test('verifyProgress：合法 true，脏码 false', () => {
  const code = encodeProgress({ ...SIG, chapterNum: 3, offset: 5, deviceSeq: 2 });
  assert.equal(verifyProgress(code), true);
  assert.equal(verifyProgress(code.slice(0, -1)), false);
  assert.equal(verifyProgress('随便一段话'), false);
});
