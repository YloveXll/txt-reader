/**
 * 触摸滑动判据（Ren 2026-12-03 触摸修复；纯函数，node:test 直接测）。
 *
 * 规则：横向位移达到阈值、且横向明显主导，才算滑动；否则当作轻点（交给点击分区）。
 * 方向：左滑 → 'next'（下一页），右滑 → 'prev'（上一页）。
 * 一次手势只翻一页由调用方加锁，这里只管「这一下算不算滑动、往哪边」。
 */

export const SWIPE_DEFAULTS = {
  minX: 40,     // 横向最小位移（CSS px）
  ratio: 1.2    // 横向必须大于纵向的倍数，避免斜着划也翻页
};

/**
 * @param {number} dx 横向位移（右正左负）
 * @param {number} dy 纵向位移
 * @param {{minX?:number, ratio?:number}} [opts]
 * @returns {'next'|'prev'|null} null = 不当作滑动
 */
export function decideSwipe(dx, dy, opts) {
  const o = Object.assign({}, SWIPE_DEFAULTS, opts || {});
  const ax = Math.abs(Number(dx) || 0);
  const ay = Math.abs(Number(dy) || 0);
  if (ax < o.minX) return null;
  if (ax < ay * o.ratio) return null;
  return dx < 0 ? 'next' : 'prev';
}
