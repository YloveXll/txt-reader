import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALPHABET, CODE_LEN, encodeCode, decodeCode, normalizeCode, formatCode,
  generateCode, isValidCode, deriveKey, encryptPayload, decryptPayload,
  comparePos, decideSync, makeDebouncer
} from '../src/sync.js';

/* ---------------- 同步码 ---------------- */

test('同步码：字母表是 Crockford（无 I L O U）', () => {
  assert.equal(ALPHABET.length, 32);
  for (const ch of 'ILOU') assert.ok(!ALPHABET.includes(ch), ch + ' 不该出现');
});

test('同步码：16 字节 → 26 字符，且能解回原字节', () => {
  const b = new Uint8Array(16);
  for (let i = 0; i < 16; i++) b[i] = (i * 37 + 11) & 255;
  const code = encodeCode(b);
  assert.equal(code.length, CODE_LEN);
  assert.deepEqual(Array.from(decodeCode(code)), Array.from(b));
});

test('同步码：全 0 与全 1 边界', () => {
  const zero = new Uint8Array(16);
  assert.deepEqual(Array.from(decodeCode(encodeCode(zero))), Array.from(zero));
  const ones = new Uint8Array(16).fill(255);
  assert.deepEqual(Array.from(decodeCode(encodeCode(ones))), Array.from(ones));
});

test('同步码：规范化吃掉分隔符、大小写与易混字符', () => {
  assert.equal(normalizeCode('abcd-efgh ijkl'), 'ABCDEFGH1JK1');   // I→1, L→1
  assert.equal(normalizeCode('O0o'), '000');                        // O→0
  assert.equal(normalizeCode('l1L'), '111');                        // l/L→1
});

test('同步码：生成的是 26 位且合法，两次不同', () => {
  const a = generateCode();
  const b = generateCode();
  assert.equal(a.length, CODE_LEN);
  assert.ok(isValidCode(a));
  assert.notEqual(a, b);
});

test('同步码：格式校验挡住长度不对与非法字符', () => {
  assert.equal(isValidCode('ABC'), false);
  assert.equal(isValidCode(''), false);
  assert.equal(isValidCode(generateCode()), true);
  assert.throws(() => decodeCode('U'.repeat(26)), /非法字符/);   // U 不在字母表
});

test('同步码：分组显示 5-5-5-5-6，且能被规范化吃回去', () => {
  const c = generateCode();
  const f = formatCode(c);
  assert.equal(f.replace(/-/g, ''), c);
  assert.equal(f.split('-').map((x) => x.length).join(','), '5,5,5,5,6');
  assert.equal(normalizeCode(f), c);
});

/* ---------------- 加密 ---------------- */

test('加密：同一同步码派生同一把密钥，加解密往返一致', async () => {
  const code = generateCode();
  const k1 = await deriveKey(code);
  const k2 = await deriveKey(formatCode(code));   // 带分隔符也要能派生同一把
  const payload = { chapterIndex: 12, offset: 3456, at: 1796397000000 };
  const box = await encryptPayload(k1, payload);
  const back = await decryptPayload(k2, box);
  assert.deepEqual(back, payload);
});

test('加密：不同同步码的密钥解不开（GCM 认证失败）', async () => {
  const box = await encryptPayload(await deriveKey(generateCode()), { a: 1 });
  const other = await deriveKey(generateCode());
  await assert.rejects(() => decryptPayload(other, box));
});

test('加密：密文被篡改会拒绝', async () => {
  const key = await deriveKey(generateCode());
  const box = await encryptPayload(key, { a: 1 });
  const raw = atob(box.ct);
  const tampered = btoa(String.fromCharCode(raw.charCodeAt(0) ^ 1) + raw.slice(1));
  await assert.rejects(() => decryptPayload(key, { iv: box.iv, ct: tampered }));
});

test('加密：两次加密的 IV 不同（随机化）', async () => {
  const key = await deriveKey(generateCode());
  const a = await encryptPayload(key, { x: 1 });
  const b = await encryptPayload(key, { x: 1 });
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.ct, b.ct);
});

/* ---------------- 位置比较 ---------------- */

test('位置：章优先、再比章内偏移', () => {
  assert.ok(comparePos({ chapterIndex: 1, offset: 0 }, { chapterIndex: 0, offset: 9999 }) > 0);
  assert.ok(comparePos({ chapterIndex: 3, offset: 10 }, { chapterIndex: 3, offset: 20 }) < 0);
  assert.equal(comparePos({ chapterIndex: 3, offset: 10 }, { chapterIndex: 3, offset: 10 }), 0);
});

/* ---------------- 同步决策 ---------------- */

const SCREEN = 600;

test('决策：位置相同 → 什么都不做', () => {
  const d = decideSync({
    local: { chapterIndex: 5, offset: 100 }, localUpdatedAt: 100,
    remote: { chapterIndex: 5, offset: 100, updatedAt: 100 },
    lastSyncAt: 0, screenChars: SCREEN
  });
  assert.equal(d.kind, 'same');
  assert.equal(d.prompt, false);
});

test('决策：远端更远且超过 1 屏 → 提示（不静默跳）', () => {
  const d = decideSync({
    local: { chapterIndex: 5, offset: 100 }, localUpdatedAt: 50,
    remote: { chapterIndex: 5, offset: 5000, updatedAt: 100 },
    lastSyncAt: 80, screenChars: SCREEN
  });
  assert.equal(d.kind, 'remote-ahead');
  assert.equal(d.prompt, true);
});

test('决策：远端只领先半屏 → 不提示', () => {
  const d = decideSync({
    local: { chapterIndex: 5, offset: 100 }, localUpdatedAt: 50,
    remote: { chapterIndex: 5, offset: 300, updatedAt: 100 },
    lastSyncAt: 80, screenChars: SCREEN
  });
  assert.equal(d.kind, 'remote-ahead');
  assert.equal(d.prompt, false);
});

test('决策：本机没动、远端更靠前（别的设备往回读）→ 不算冲突、不提示', () => {
  const d = decideSync({
    local: { chapterIndex: 9, offset: 100 }, localUpdatedAt: 90,   // 本机自上次同步后没动
    remote: { chapterIndex: 9, offset: 40, updatedAt: 300 },      // 远端在读更早的位置
    lastSyncAt: 100, screenChars: SCREEN
  });
  assert.equal(d.kind, 'behind');
  assert.equal(d.prompt, false);
});

test('决策：两端都在上次同步后动过 → 冲突，高亮更远的一条', () => {
  const remoteFarther = decideSync({
    local: { chapterIndex: 5, offset: 100 }, localUpdatedAt: 300,
    remote: { chapterIndex: 8, offset: 10, updatedAt: 400 },
    lastSyncAt: 100, screenChars: SCREEN
  });
  assert.equal(remoteFarther.kind, 'conflict');
  assert.equal(remoteFarther.highlight, 'remote');

  const localFarther = decideSync({
    local: { chapterIndex: 12, offset: 10 }, localUpdatedAt: 300,
    remote: { chapterIndex: 8, offset: 10, updatedAt: 400 },
    lastSyncAt: 100, screenChars: SCREEN
  });
  assert.equal(localFarther.kind, 'conflict');
  assert.equal(localFarther.highlight, 'local');
});

test('决策：远端从没更新过（updatedAt 早于上次同步）→ 不算它的更新', () => {
  const d = decideSync({
    local: { chapterIndex: 5, offset: 100 }, localUpdatedAt: 500,
    remote: { chapterIndex: 5, offset: 400, updatedAt: 50 },
    lastSyncAt: 100, screenChars: SCREEN
  });
  assert.notEqual(d.kind, 'conflict');
});

test('决策：远端正准备换本机时 updatedAt 缺失也不炸', () => {
  const d = decideSync({
    local: { chapterIndex: 0, offset: 0 }, localUpdatedAt: 0,
    remote: { chapterIndex: 1, offset: 0 },
    lastSyncAt: 0, screenChars: SCREEN
  });
  assert.ok(d.kind);
  assert.equal(typeof d.distance, 'number');
});

/* ---------------- 去抖 ---------------- */

test('去抖：连续触发只执行最后一次', async () => {
  let n = 0;
  const fn = makeDebouncer(() => { n++; }, 30);
  fn(); fn(); fn();
  assert.equal(n, 0);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(n, 1);
});

test('决策：首次用码（lastSyncAt=0）不算冲突，按「远端更新」处理', () => {
  const d = decideSync({
    local: { chapterIndex: 0, offset: 0 }, localUpdatedAt: 999,
    remote: { chapterIndex: 1, offset: 18000, updatedAt: 500 },
    lastSyncAt: 0, screenChars: SCREEN
  });
  assert.equal(d.kind, 'remote-ahead');
  assert.equal(d.prompt, true);      // 超过 1 屏才提示
});