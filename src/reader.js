/**
 * 分页阅读器（方案 v3.2 条1–4）。
 *
 * 形态：宽屏双页并排、窄屏单页；全端不保留滚动模式。
 * 排布：一章的正文一次性灌进多列容器（column-fill: auto + 固定页高），
 *       第 k 列就是第 k 页，靠 translateX 翻页；页数不落盘，随排版参数现算。
 * 定位：只存「章 idx + 章内字符偏移（UTF-16 码元）」，与排版无关（条2）。
 *       偏移 → 页：把光标 Range 放到该字，读它的列坐标；
 *       页 → 偏移：在页首取 caretRangeFromPoint，取行首字偏移。
 * 供料：renderChunks 仍是分块的来源（条3），只是块一次性灌进流程容器。
 */
import { renderChunks, DEFAULT_OPTS } from './split.js';

const FONT_STACKS = {
  song: '"Songti SC", SimSun, "Noto Serif CJK SC", serif',
  hei: '"PingFang SC", "Microsoft YaHei", "Heiti SC", "Noto Sans CJK SC", sans-serif',
  kai: '"Kaiti SC", KaiTi, "STKaiti", serif'
};

export { FONT_STACKS };

/** 顶栏高度，必须与 app/index.html 里 #bar 的 height 一致 */
const BAR_H = 52;
/** 双页断点：视口宽度 >= 该值用双页（条1，实现时定，已报 Ren） */
export const WIDE_BREAKPOINT = 900;
/** 双页时的栏间距 */
const GAP_WIDE = 48;

export function createReader(o) {
  const stage = o.stage;              // 裁剪窗口（overflow:hidden）
  const flow = o.flow;                // 多列流程容器
  const onTitle = o.onTitle || function () {};
  const onPages = o.onPages || function () {};
  const chunkSize = o.chunkSize || DEFAULT_OPTS.maxChapterLen;

  let text = '';
  let chapters = [];
  let idx = 0;

  let pageW = 0, pageH = 0, gap = 0, perView = 1;
  let page = 0, pageCount = 1, spread = 0;
  let paras = [];                     // {el, start, len} 章内码元偏移

  function setBook(t, chs) { text = t; chapters = chs; }

  /** 计算版面并写进样式；返回当前是否双页 */
  function computeLayout() {
    const r = stage.getBoundingClientRect();
    perView = window.innerWidth >= WIDE_BREAKPOINT ? 2 : 1;
    gap = perView === 2 ? GAP_WIDE : 0;
    pageW = Math.max(140, Math.floor((r.width - gap * (perView - 1)) / perView));
    pageH = Math.max(140, Math.floor(r.height));
    flow.style.width = pageW + 'px';
    flow.style.height = pageH + 'px';
    flow.style.columnWidth = pageW + 'px';
    flow.style.columnGap = gap + 'px';
  }

  function clearFlow() {
    flow.textContent = '';
    flow.style.transform = 'translateX(0)';
    paras = [];
    page = 0;
    spread = 0;
  }

  /** 把一章按 renderChunks 的块灌进流程容器 */
  function fillChapter() {
    const ch = chapters[idx];
    if (!ch) return;
    const chunks = renderChunks(text, ch, chunkSize);
    const frag = document.createDocumentFragment();
    for (const c of chunks) {
      const seg = text.slice(c.start, c.end);
      const lines = seg.split('\n');
      let acc = c.start - ch.start;
      for (const line of lines) {
        const t = line.trim();
        const startAt = acc;
        acc += line.length + 1;
        if (!t) continue;
        const lead = line.length - line.replace(/^[ \t\u3000]+/, '').length;
        const el = document.createElement('p');
        el.textContent = t;
        el.setAttribute('data-o', String(startAt + lead));
        frag.appendChild(el);
        paras.push({ el: el, start: startAt + lead, len: t.length });
      }
    }
    flow.textContent = '';
    flow.appendChild(frag);
    flow.style.transform = 'translateX(0)';
    spread = 0;
  }

  /** 流程容器未平移时的左原点是哪 —— 平移量 = spread * perView * (pageW+gap) */
  function originLeft() {
    const r = flow.getBoundingClientRect();
    return r.left + spread * perView * (pageW + gap);
  }

  function flowTop() { return flow.getBoundingClientRect().top; }

  /** 章内偏移 → 页号（0 基） */
  function pageForOffset(off) {
    const ch = chapters[idx];
    if (!ch) return 0;
    const p = findPara(off);
    if (!p) return 0;
    const node = p.el.firstChild;
    const inPara = Math.max(0, Math.min(off - p.start, node ? node.length : 0));
    let left;
    try {
      const r = document.createRange();
      r.setStart(node || p.el, inPara);
      r.setEnd(node || p.el, inPara);
      left = r.getBoundingClientRect().left;
    } catch (e) {
      left = p.el.getBoundingClientRect().left;
    }
    const col = Math.floor((left - originLeft() + 2) / (pageW + gap));
    return Math.max(0, Math.min(pageCount - 1, col));
  }

  function findPara(off) {
    if (!paras.length) return null;
    let lo = 0, hi = paras.length - 1, best = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (paras[mid].start <= off) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    return paras[best];
  }

  /** 页号 → 该页首字偏移（走 caretRangeFromPoint，与 v3.2 条6 同一套取字方式） */
  function offsetAtPage(p) {
    // 视口坐标 = 未平移原点 + 本屏内的列号 * 列步长。
    // 不能用 flow.getBoundingClientRect().left（它已经被 translateX 平移掉，可能为负）。
    const vis = p - spread * perView;
    const x0 = originLeft() + vis * (pageW + gap);
    const y0 = flowTop();
    const xs = [x0 + 12, x0 + Math.floor(pageW / 3), x0 + Math.floor(pageW / 2), x0 + pageW - 10];
    const ys = [y0 + 8, y0 + 16, y0 + 28, y0 + 44];
    let first = null;
    for (let i = 0; i < ys.length; i++) {
      for (let j = 0; j < xs.length; j++) {
        const got = charAtPoint(xs[j], ys[i]);
        if (got === null) continue;
        if (first === null) first = got;
        // 关键校验：取到的字必须真的落在第 p 页，否则就是吸到了前一列末尾
        if (pageForOffset(got) === p) return got;
      }
    }
    if (first !== null) return first;
    // 兜底：该页范围内最靠前的段落段首
    const pageLeft = x0 - 2, pageRight = x0 + pageW + 2;
    for (const p2 of paras) {
      const r = p2.el.getBoundingClientRect();
      if (r.right > pageLeft && r.left < pageRight) return p2.start;
    }
    return 0;
  }

  /** 某点上的「行首字」章内偏移；取不到返回 null */
  function charAtPoint(x, y) {
    let el = null, node = null, off = 0;
    try {
      if (document.caretRangeFromPoint) {
        const r = document.caretRangeFromPoint(x, y);
        if (r) { node = r.startContainer; off = r.startOffset; }
      } else if (document.caretPositionFromPoint) {
        const r = document.caretPositionFromPoint(x, y);
        if (r) { node = r.offsetNode; off = r.offset; }
      }
    } catch (e) { return null; }
    if (!node) return null;
    el = node.nodeType === 3 ? node.parentElement : (node.nodeType === 1 ? node : null);
    const p = el && el.closest ? el.closest('[data-o]') : null;
    if (!p) return null;
    const base = Number(p.getAttribute('data-o'));
    const len = p.firstChild ? p.firstChild.length : 0;
    return base + Math.max(0, Math.min(off, len));
  }

  /** 页数 = 最后一段末字所在列 + 1；不依赖 scrollWidth，双页/单页一致 */
  function measurePageCount() {
    const last = paras[paras.length - 1];
    if (!last) return 1;
    const r = last.el.getBoundingClientRect();
    const col = Math.floor((r.right - originLeft() - 2) / (pageW + gap));
    // 最后一段可能只占半列，用它的左缘算更稳
    const colLeft = Math.floor((r.left - originLeft() + 2) / (pageW + gap));
    return Math.max(1, Math.max(col, colLeft) + 1);
  }

  function showPage(p, animate) {
    page = Math.max(0, Math.min(pageCount - 1, p));
    spread = perView === 2 ? Math.floor(page / 2) : page;
    const dx = -spread * perView * (pageW + gap);
    flow.style.transition = animate ? 'transform .16s ease-out' : 'none';
    flow.style.transform = 'translateX(' + dx + 'px)';
    onPages(page, pageCount);
  }

  function render(i, off) {
    idx = Math.max(0, Math.min(i, chapters.length - 1));
    const ch = chapters[idx];
    if (!ch) return;
    clearFlow();
    computeLayout();
    fillChapter();
    // 强制排版后再量页数
    void flow.scrollWidth;
    pageCount = measurePageCount();
    const target = Math.max(0, Math.min(Math.round(off || 0), ch.end - ch.start));
    showPage(pageForOffset(target), false);
    onTitle(ch, idx, chapters.length);
  }

  /** 把流程容器归零到未平移状态再量，避免用旧平移量算原点 */
  function remeasure() {
    spread = 0;
    page = 0;
    flow.style.transition = 'none';
    flow.style.transform = 'translateX(0)';
    void flow.scrollWidth;
    pageCount = measurePageCount();
  }

  /**
   * 改字号/行距后重排：调用方必须在改样式**之前**取好 keepOff（当前位置），
   * 本函数只负责归零、重量、按字符回到原页（条2：回到同一个字）。
   */
  function refit(keepOff) {
    const keep = Math.max(0, Math.round(keepOff || 0));
    remeasure();
    showPage(pageForOffset(keep), false);
    onPages(page, pageCount);
  }

  /** 窗口尺寸变化：重算页宽页高，再按字符回到原页 */
  function setLayout(keepOff) {
    computeLayout();
    remeasure();
    showPage(pageForOffset(Math.max(0, Math.round(keepOff || 0))), false);
    onPages(page, pageCount);
  }

  function nextPage() {
    if (page + perView < pageCount) { showPage(page + perView, true); return true; }
    if (idx + 1 < chapters.length) { render(idx + 1, 0); return true; }
    return false;
  }

  function prevPage() {
    if (page - perView >= 0) { showPage(page - perView, true); return true; }
    if (idx - 1 >= 0) {
      const ch = chapters[idx - 1];
      render(idx - 1, ch.end - ch.start);   // 末页
      return true;
    }
    return false;
  }

  function position() { return { idx: idx, off: offsetAtPage(page), offsetGranularity: 'char' }; }

  return {
    setBook: setBook,
    render: render,
    setLayout: setLayout,
    refit: refit,
    nextPage: nextPage,
    prevPage: prevPage,
    position: position,
    get chapterIndex() { return idx; },
    get page() { return page; },
    get pageCount() { return pageCount; },
    get pagesPerView() { return perView; },
    get layout() { return { pageW: pageW, pageH: pageH, gap: gap, perView: perView, spread: spread, page: page, pageCount: pageCount, origin: originLeft() }; },
    get chapters() { return chapters; }
  };
}
