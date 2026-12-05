/**
 * 书名清洗（修复包 v1 · A4）。
 *
 * 导入时 book.name 取的是原始文件名，弹窗与设置页会把它原样显示出来，
 * 例如「龙族全本（龙族I-龙族IV+龙族前传）江南.txt」。这里做保守清洗：
 *   1. 去扩展名（.txt/.TXT/…）
 *   2. 若有括注（（…）或 (…)），只保留第一个括注之前的主体
 *      —— 括注后面通常跟着作者尾巴，一并丢掉
 *   3. 去首尾多余的分隔符（空格、·、-、_）与常见尾巴词
 * 拿不准的时候宁可少切，不许把书名主体切没了：任何一步之后若结果为空，
 * 就退回上一步的结果。
 */

const EXT_RE = /\.(txt|text|md|markdown|epub)$/i;
const OPEN_BRACKETS = ['（', '(', '【', '['];

/** 去掉首尾的空白与连接符 */
function trimEdges(s) {
  return String(s || '')
    .replace(/^[\s·・\-_—–]+/, '')
    .replace(/[\s·・\-_—–]+$/, '')
    .trim();
}

/**
 * @param {string} raw 原始文件名或显示名
 * @returns {string} 清洗后的书名（原文为空则返回空串）
 */
export function cleanBookName(raw) {
  let s = String(raw == null ? '' : raw).trim();
  if (!s) return '';

  const afterExt = s.replace(EXT_RE, '');
  if (afterExt.trim()) s = afterExt.trim();

  // 第一个括注之前的主体
  let cut = -1;
  for (const br of OPEN_BRACKETS) {
    const i = s.indexOf(br);
    if (i > 0 && (cut < 0 || i < cut)) cut = i;
  }
  if (cut > 0) {
    const head = trimEdges(s.slice(0, cut));
    if (head) s = head;
  }

  return trimEdges(s);
}

/** 展示用：空名给一个占位，避免弹窗出现空行 */
export function displayBookName(raw) {
  const n = cleanBookName(raw);
  return n || '这本书';
}
