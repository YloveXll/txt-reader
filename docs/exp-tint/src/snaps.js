/**
 * 位置快照（方案 v3 A10）：「最近 5 条位置」，设置页给「回到上一个位置」。
 * 用途：粘错进度码、手滑跳章首之后能退回来。
 *
 * 纯函数，不碰 DOM 与存储，node:test 可直接跑。
 */

/** 最多留几条 */
export const SNAP_MAX = 5;
/** 同一章内，位置差不到这么多字就不记新快照（否则 500ms 一次的保存会把列表刷成同一个点） */
export const SNAP_MIN_GAP = 800;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * 把一条位置压进快照列表。
 * @param {Array} list 现有列表（新的在前），可为空
 * @param {{chapterIndex:number, offset:number, at:number}} rec
 * @returns {Array} 新列表（不修改入参）
 */
export function pushSnap(list, rec, max = SNAP_MAX) {
  const arr = Array.isArray(list) ? list.filter((s) => s && isNum(s.chapterIndex) && isNum(s.offset)).slice() : [];
  if (!rec || !isNum(rec.chapterIndex) || !isNum(rec.offset)) return arr;
  const top = arr[0];
  if (top && top.chapterIndex === rec.chapterIndex && Math.abs(top.offset - rec.offset) < SNAP_MIN_GAP) return arr;
  arr.unshift({ chapterIndex: rec.chapterIndex, offset: rec.offset, at: isNum(rec.at) ? rec.at : Date.now() });
  if (arr.length > max) arr.length = max;
  return arr;
}

/** 「上一个位置」= 列表里的第二条（第一条是当前位置） */
export function prevSnap(list) {
  return (Array.isArray(list) && list.length > 1) ? list[1] : null;
}

/** 文案：第 N 章 · 3 分钟前 */
export function snapLabel(s, now = Date.now()) {
  if (!s) return '';
  const mins = Math.max(0, Math.round((now - (s.at || now)) / 60000));
  const ago = mins < 1 ? '刚才' : (mins < 60 ? mins + ' 分钟前' : Math.round(mins / 60) + ' 小时前');
  return '第 ' + (s.chapterIndex + 1) + ' 章 · ' + ago;
}
