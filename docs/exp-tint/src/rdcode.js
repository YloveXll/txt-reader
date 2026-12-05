/**
 * 进度码编解码（方案 4a / v3 §8 + Ren 2026-12-03 裁定）。
 *
 * 格式（十进制明文、`-` 分隔、字符集 A-Z0-9-）：
 *   RDR1-<v>-<chars>-<simhash8>-<titleSeqRoot8>-<chapterNum>-<chapterTitleHash8>-<offset>-<anchorHash8>-<deviceSeq>-<crc32>
 *
 * 章号编码（Ren 裁定，防负数撞分隔符）：
 *   >= 0  → 十进制
 *   -1    → E（尾声/后记）
 *   null  → N（解析不出章号，靠 chapterTitleHash 对齐）
 *
 * 零依赖、纯函数，node:test 可直接跑。
 */

export const PREFIX = 'RDR1';
export const CODE_VERSION = 1;
/** 整码长度上限（v3 §8）；本格式实测约 76 字符 */
export const MAX_LEN = 400;

export class RdCodeError extends Error {
  constructor(message) { super(message); this.name = 'RdCodeError'; }
}

/* ---------- crc32（表驱动，8 位大写十六进制） ---------- */
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();

export function crc32(s) {
  const str = String(s);
  let c = 0xFFFFFFFF;
  for (let i = 0; i < str.length; i++) {
    c = CRC_TABLE[(c ^ str.charCodeAt(i)) & 0xFF] ^ (c >>> 8);
  }
  return ((c ^ 0xFFFFFFFF) >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/* ---------- simhash（32 位，等距抽样，跨端可复现） ---------- */
function fnv1a32(s) {
  let h = 0x811C9DC5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i) & 0xFF;
    h = Math.imul(h, 0x01000193) >>> 0;
    h ^= (s.charCodeAt(i) >>> 8) & 0xFF;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * 全文宽松指纹：等距取 32 个 8-gram（跳过空白），逐位投票。
 * @returns {string} 8 位十六进制
 */
export function simhash32(text, shingles = 32, gram = 8) {
  const s = String(text);
  if (!s.length) return '00000000';
  const votes = new Int32Array(32);
  const step = Math.max(1, Math.floor(s.length / shingles));
  let used = 0;
  for (let i = 0; i < shingles; i++) {
    let start = i * step;
    // 跳过空白起头
    while (start < s.length && /\s/.test(s[start])) start++;
    const piece = s.slice(start, start + gram);
    if (piece.length < gram) continue;
    const h = fnv1a32(piece);
    for (let b = 0; b < 32; b++) votes[b] += ((h >>> b) & 1) ? 1 : -1;
    used++;
  }
  if (!used) return '00000000';
  let out = 0;
  for (let b = 0; b < 32; b++) if (votes[b] > 0) out |= (1 << b);
  return (out >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/** 章节标题序列根哈希：标题用  连接后取 crc32（顺序敏感） */
export function titleSeqRoot(chapters) {
  const list = Array.isArray(chapters) ? chapters : [];
  const norm = list.map((c) => String(c && (c.norm || c.title) || ''));
  return crc32(norm.join('\u0001'));
}

/** 全书指纹三件套，供编码时复用（不必每次保存都算） */
export function makeBookSig(text, chapters) {
  const t = String(text);
  return { chars: t.length, simhash: simhash32(t), titleSeqRoot: titleSeqRoot(chapters) };
}

/** 锚点哈希：取光标前 40 个字，去空白与标点后 crc32 */
const PUNCT = /[\s\u3000，。！？、；：“”‘’（）《》【】…—·,.!?;:'"()[\]{}\-]/g;

export function anchorBeforeHash(text, absOffset, n = 40) {
  const s = String(text);
  const from = Math.max(0, Math.floor(absOffset) - n);
  const slice = s.slice(from, Math.max(from, Math.floor(absOffset)));
  return crc32(slice.replace(PUNCT, ''));
}

/* ---------- 章号编解码 ---------- */
export function encodeChapterNum(num) {
  if (num === null || num === undefined || Number.isNaN(num)) return 'N';
  const n = Math.round(Number(num));
  if (n === -1) return 'E';
  if (n < 0) return 'N';
  return String(n);
}

export function decodeChapterNum(token) {
  if (token === 'N') return null;
  if (token === 'E') return -1;
  if (!/^\d+$/.test(token)) throw new RdCodeError('进度码里的章号不合法');
  return Number(token);
}

/* ---------- 编码 ---------- */
/**
 * @param {object} o
 *   chars, simhash, titleSeqRoot, chapterNum, chapterTitleHash, offset, anchorHash, deviceSeq
 * @returns {string}
 */
export function encodeProgress(o) {
  const chars = Math.round(Number(o.chars));
  const offset = Math.round(Number(o.offset));
  const seq = Math.round(Number(o.deviceSeq));
  if (!Number.isFinite(chars) || chars < 0) throw new RdCodeError('全书字数不合法');
  if (!Number.isFinite(offset) || offset < 0) throw new RdCodeError('章内偏移不合法');
  if (!Number.isFinite(seq) || seq < 1) throw new RdCodeError('deviceSeq 不合法');
  const hex8 = (v, name) => {
    const s = String(v || '').toUpperCase();
    if (!/^[0-9A-F]{8}$/.test(s)) throw new RdCodeError(name + ' 必须是 8 位十六进制');
    return s;
  };

  const payload = [
    String(CODE_VERSION),
    String(chars),
    hex8(o.simhash, 'simhash'),
    hex8(o.titleSeqRoot, 'titleSeqRoot'),
    encodeChapterNum(o.chapterNum),
    hex8(o.chapterTitleHash, 'chapterTitleHash'),
    String(offset),
    hex8(o.anchorHash, 'anchorHash'),
    String(seq)
  ].join('-');

  const code = PREFIX + '-' + payload + '-' + crc32(payload);
  if (code.length > MAX_LEN) throw new RdCodeError('进度码超长（' + code.length + ' > ' + MAX_LEN + '）');
  return code;
}

/* ---------- 解码与校验 ---------- */
/**
 * @param {string} input 用户粘贴的进度码（容忍小写、首尾空白、微信加的引号/空格）
 */
export function decodeProgress(input) {
  const raw = String(input || '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .toUpperCase();
  if (!raw) throw new RdCodeError('进度码是空的');
  const parts = raw.split('-');
  if (parts.length !== 11) throw new RdCodeError('进度码不完整（字段数 ' + parts.length + '/11）');
  if (parts[0] !== PREFIX) throw new RdCodeError('不是本应用的进度码');
  const ver = Number(parts[1]);
  if (ver !== CODE_VERSION) throw new RdCodeError('进度码版本不支持（v' + parts[1] + '）');

  const payload = parts.slice(1, 10).join('-');
  const sum = parts[10];
  if (crc32(payload) !== sum) throw new RdCodeError('进度码校验失败（可能抄漏或改动过）');

  const hex8 = (v, name) => {
    if (!/^[0-9A-F]{8}$/.test(v)) throw new RdCodeError('进度码里的' + name + '不合法');
    return v;
  };

  return {
    v: ver,
    chars: Number(parts[2]),
    simhash: hex8(parts[3], ' simhash '),
    titleSeqRoot: hex8(parts[4], ' titleSeqRoot '),
    chapterNum: decodeChapterNum(parts[5]),
    chapterTitleHash: hex8(parts[6], ' chapterTitleHash '),
    offset: Number(parts[7]),
    anchorHash: hex8(parts[8], ' anchorHash '),
    deviceSeq: Number(parts[9])
  };
}

/** 只判合法，不返回内容 */
export function verifyProgress(input) {
  try { decodeProgress(input); return true; } catch (e) { return false; }
}

/**
 * 在章节表里找这条进度码对应的章（先章号、再标题哈希）。
 * @returns {number} 章序号，找不到 -1
 */
export function findChapter(decoded, chapters) {
  const list = Array.isArray(chapters) ? chapters : [];
  if (!decoded) return -1;
  const same = list
    .map((c, i) => ({ c: c, i: i }))
    .filter((x) => (x.c.num === undefined ? null : x.c.num) === decoded.chapterNum);
  if (same.length === 1) return same[0].i;
  const byHash = list.findIndex((c) => crc32(String(c.norm || c.title || '')) === decoded.chapterTitleHash);
  if (byHash >= 0) return byHash;
  return same.length ? same[0].i : -1;
}
