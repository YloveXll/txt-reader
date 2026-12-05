/**
 * 4b 自动同步 · 客户端基础件（方案 v3 §9 / G15）。
 *
 * 这层是纯逻辑 + Web Crypto，不碰 DOM、不碰网络，node:test 直接测。
 * 设计口径（Ren 2026-12-04 裁定）：
 *  - 同步码：128 位随机数 → Crockford Base32，26 字符（分组显示只影响展示，存储/传输一律去分隔符大写）
 *  - 加密：HKDF-SHA256(code) 派生 AES-GCM 密钥，进度密文才上云，服务端只见密文
 *  - roomId 由服务端 HMAC(盐, code) 计算，客户端不参与
 *  - 冲突：两端都有「上次同步之后」的新位置才算；故意往回读不算冲突
 *  - 不静默跳：与本机位置差超过 1 屏才提示
 */

/** Crockford Base32 字母表：去掉 I L O U，避免手抄歧义 */
export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** 同步码字符数（128 位 = 16 字节，5bit/字符 → 26 字符，末 2 位补齐） */
export const CODE_LEN = 26;

/** HKDF 用的固定盐与 info（版本化，换算法时递增） */
const HKDF_SALT = 'txt-reader-sync-v1';
const HKDF_INFO = 'aes-gcm-256';

/* ---------------- 同步码：Crockford Base32 ---------------- */

/** 把 16 字节编码成 26 字符（最后 2 位补 0） */
export function encodeCode(bytes) {
  if (!bytes || bytes.length !== 16) throw new Error('需要 16 字节');
  let bits = 0, acc = 0, out = '';
  for (let i = 0; i < bytes.length; i++) {
    acc = (acc << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(acc >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(acc << (5 - bits)) & 31];
  return out.slice(0, CODE_LEN);
}

/** 26 字符解码回 16 字节；非法字符或长度不对直接抛错 */
export function decodeCode(code) {
  const s = normalizeCode(code);
  if (s.length !== CODE_LEN) throw new Error('同步码长度不对');
  let bits = 0, acc = 0;
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const v = ALPHABET.indexOf(s[i]);
    if (v < 0) throw new Error('同步码含非法字符');
    acc = (acc << 5) | v;
    bits += 5;
    if (bits >= 8) {
      out.push((acc >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out.slice(0, 16));
}

/** 规范化：去分隔符、转大写、Crockford 易混字符映射（O→0, I/L→1） */
export function normalizeCode(input) {
  return String(input || '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
}

/** 展示用分组：26 字符 → 5-5-5-5-6 */
export function formatCode(code) {
  const s = normalizeCode(code);
  if (s.length !== CODE_LEN) return s;
  return [s.slice(0, 5), s.slice(5, 10), s.slice(10, 15), s.slice(15, 20), s.slice(20)].join('-');
}

/** 生成新同步码（128 位随机） */
export function generateCode() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return encodeCode(b);
}

/** 同步码格式校验（给输入框用） */
export function isValidCode(input) {
  try { decodeCode(input); return true; } catch (e) { return false; }
}

/* ---------------- 加密：HKDF + AES-GCM ---------------- */

const te = new TextEncoder();
const td = new TextDecoder();

async function subtle() {
  const s = globalThis.crypto && globalThis.crypto.subtle;
  if (!s) throw new Error('当前环境没有 Web Crypto');
  return s;
}

function b64(bytes) {
  let s = '';
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s);
}

function unb64(str) {
  const raw = atob(str);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** 由同步码派生 AES-GCM 密钥（HKDF-SHA256） */
export async function deriveKey(code) {
  const s = await subtle();
  const ikm = decodeCode(code);                     // 128 位原始码当 IKM
  const base = await s.importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
  return s.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: te.encode(HKDF_SALT), info: te.encode(HKDF_INFO) },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/** 加密任意 JSON 结构 → { iv, ct }（都是 base64） */
export async function encryptPayload(key, obj) {
  const s = await subtle();
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const data = te.encode(JSON.stringify(obj));
  const ct = await s.encrypt({ name: 'AES-GCM', iv }, key, data);
  return { iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}

/** 解密；密钥不对或密文被改会抛错（GCM 认证失败） */
export async function decryptPayload(key, box) {
  const s = await subtle();
  const iv = unb64(box.iv);
  const ct = unb64(box.ct);
  const pt = await s.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(td.decode(pt));
}

/* ---------------- 位置比较与同步决策 ---------------- */

/** 位置 = { chapterIndex, offset }；按书内先后比较，返回负/0/正 */
export function comparePos(a, b) {
  const ai = Number(a && a.chapterIndex) || 0;
  const bi = Number(b && b.chapterIndex) || 0;
  if (ai !== bi) return ai - bi;
  const ao = Number(a && a.offset) || 0;
  const bo = Number(b && b.offset) || 0;
  return ao - bo;
}

/**
 * 决定这次拉取回来的远端记录要不要提示 / 要不要算冲突。
 *
 * @param {object} o
 * @param {{chapterIndex:number,offset:number}} o.local 本机当前位置
 * @param {number} o.localUpdatedAt 本机位置最后变更时间（ms）
 * @param {{chapterIndex:number,offset:number,updatedAt:number,deviceId?:string}} o.remote 远端那条
 * @param {number} o.lastSyncAt 上一次成功同步的时间（0 表示从没同步过）
 * @param {number} o.screenChars 一屏大约多少字（用于「超过 1 屏才提示」）
 * @returns {{kind:'same'|'remote-ahead'|'local-ahead'|'behind'|'conflict', prompt:boolean, highlight:('local'|'remote'|null), distance:number}}
 *   - same：位置一样，什么都不做
 *   - remote-ahead：远端更新且更远 → 提示「接手机的位置」
 *   - local-ahead：本机更远或更新 → 静默，不打扰
 *   - behind：远端是「上次同步之后往回读」→ 不算冲突、不提示
 *   - conflict：两端都在上次同步后动过且位置不同 → 弹一次选择
 */
export function decideSync(o) {
  const local = o.local || { chapterIndex: 0, offset: 0 };
  const remote = o.remote || null;
  if (!remote) return { kind: 'same', prompt: false, highlight: null, distance: 0 };

  const cmp = comparePos(remote, local);
  const localMoved = (Number(o.localUpdatedAt) || 0) > (Number(o.lastSyncAt) || 0);
  const remoteMoved = (Number(remote.updatedAt) || 0) > (Number(o.lastSyncAt) || 0);
  const screen = Math.max(1, Number(o.screenChars) || 600);

  // 估算字数距离：章内偏移差 + 跨章按每章平均补一屏（够用来判「是否超过 1 屏」）
  const distance = Math.abs(cmp) === 0 ? 0 : Math.abs(Number(remote.offset) - Number(local.offset)) +
    Math.abs(Number(remote.chapterIndex) - Number(local.chapterIndex)) * screen;

  if (cmp === 0) return { kind: 'same', prompt: false, highlight: null, distance: 0 };

  if (remoteMoved && localMoved && Number(o.lastSyncAt) > 0) {
    return { kind: 'conflict', prompt: true, highlight: cmp > 0 ? 'remote' : 'local', distance };
  }
  if (cmp > 0) {
    // 远端更远：只有超过 1 屏才提示（不静默跳）
    return { kind: 'remote-ahead', prompt: distance > screen, highlight: null, distance };
  }
  // 远端更靠前：可能是别的设备故意往回读，不算冲突
  return { kind: 'behind', prompt: false, highlight: null, distance };
}

/** 去抖器：同一触发点在 ms 内只执行最后一次（位置变化频繁上报用） */
export function makeDebouncer(fn, ms) {
  let timer = 0;
  return function debounced(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = 0; fn.apply(null, args); }, ms);
  };
}
