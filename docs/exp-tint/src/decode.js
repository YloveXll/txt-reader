/**
 * 解码与文本规范化（v3.1 条1）。
 * 判定规则：BOM -> 整本严格 utf-8 -> 失败才 gb18030。禁止用「截断的前 64KB」判，
 * 因为 64KB 边界会切在三字节汉字中间，必然误判（真书已复现整本乱码）。
 */

export function decodeBuffer(buffer) {
  const b = new Uint8Array(buffer);
  if (b.length > 3 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) {
    return { text: new TextDecoder('utf-8').decode(buffer.slice(3)), encoding: 'utf-8 (BOM)' };
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(buffer), encoding: 'utf-8' };
  } catch (e) {
    return { text: new TextDecoder('gb18030').decode(buffer), encoding: 'gb18030' };
  }
}

/** 统一换行、去 BOM、去零宽字符；不做其它清洗，保持偏移与原文可对应 */
export function normalizeText(s) {
  return String(s)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');
}

/** 掉书袋用的：统计多少个换行，仅诊断 */
export function countLines(s) {
  let n = 1;
  for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++;
  return n;
}