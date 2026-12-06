/**
 * 分页阅读器（方案 v3.2 条1–4 + 章末无缝方案 A，Ren 2026-12-03 裁定）。
 *
 * 形态：宽屏双页并排、窄屏单页；全端不保留滚动模式。
 *
 * 章末无缝（Ren 裁定第 1/2 问）：把「当前章 + 前 1 章 + 后 1 章」拼成一个连续列流，
 *   章标题是流里的一个块，章与章之间不另起一页。关键是**窗口还会长**：
 *   读到离窗口尾巴 2 屏时，把下一章**追加**到流尾——多列布局的分栏是顺序切分的，
 *   往尾部追加内容不会改变已经排好的列，所以不会跳、也不会在章末留半页空白。
 *   只有往回翻到窗口头、或窗口攒到 6 章时，才整体重建（代价是重新分栏一次）。
 *
 * 标题分页（Ren 裁定第 3 问）：标题所在列底部必须还有放 2 行正文的余地，
 *   否则把标题推到下一列（此时留白最多 1–2 行）；标题可以与上一章末行同页。
 *   不用 CSS 的 break-after:avoid —— 实测它会把「标题 + 首段」整块推到下一列，
 *   列底出现十几行空洞；这里按几何位置自己控制。
 *
 * 定位：只存「章 idx + 章内字符偏移（UTF-16 码元）」，与排版无关（条2）。
 *   页首字 → 所属章 → 章内偏移；跨章映射是纯函数 absToPos，单测覆盖。
 * 供料：renderChunks 仍是分块的来源（条3），只是块一次性灌进流程容器。
 */
import { renderChunks, DEFAULT_OPTS } from './split.js';

const FONT_STACKS = {
  song: '"Songti SC","SimSun",serif',
  hei: '"PingFang SC","Microsoft YaHei",sans-serif',
  kai: '"Kaiti SC","KaiTi",serif',
  fang: '"FangSong","STFangsong",serif',
  li: '"LiSu","STLiti",serif',
  you: '"YouYuan","Yuanti SC",sans-serif',
  deng: '"DengXian","PingFang SC",sans-serif'
};

export { FONT_STACKS };

/** 顶栏高度，必须与 app/index.html 里 #bar 的 height 一致 */
const BAR_H = 52;
/** 双页断点：视口宽度 >= 该值用双页（条1，实现时定，已报 Ren） */
const WIDE_BREAKPOINT = 900;
/** 双页时的栏间距 */
const GAP_WIDE = 48;
/** 章末无缝窗口：前 1 + 当前 + 后 1（Ren 定死，不设字数护栏） */
export const WINDOW_SIZE = 3;
/** 标题至少要跟几行正文同页（Ren 裁定第 3 问） */
export const TITLE_MIN_BODY_LINES = 2;
/** 窗口最多攒到几章就整体重建（控制内存，重建时按当前字重排） */
const MAX_WINDOW_CHAPTERS = 6;
/** 离窗口尾巴还剩几屏时开始追加下一章（追加不重排，所以留点余量） */
const TAIL_LOOKAHEAD = 2;

/* ---------------- 纯函数（不碰 DOM，node:test 直接测） ---------------- */

/**
 * 绝对偏移落在哪一章：返回章下标。偏移早于第 0 章返回 0，晚于末章返回末章下标。
 * @param {Array<{start:number,end:number}>} chapters
 * @param {number} abs
 */
export function chapterAt(chapters, abs) {
  const n = chapters.length;
  if (!n) return -1;
  const a = Number(abs) || 0;
  if (a <= chapters[0].start) return 0;
  let lo = 0, hi = n - 1, best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (chapters[mid].start <= a) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
  }
  return best;
}

/** 绝对偏移 → { idx, off }（页首字 → 所属章 → 章内偏移） */
export function absToPos(chapters, abs) {
  const idx = chapterAt(chapters, abs);
  if (idx < 0) return { idx: 0, off: 0 };
  const ch = chapters[idx];
  const off = Math.max(0, Math.min((Number(abs) || 0) - ch.start, ch.end - ch.start));
  return { idx: idx, off: off };
}

/**
 * 三章窗口在给定章下标下的范围：尽量让当前章居中，两端各自贴边收。
 * @param {number} count 总章数
 * @param {number} idx 当前章下标
 * @param {number} size 窗口内章数（默认 3）
 * @returns {{start:number,end:number}} 闭区间
 */
export function windowRange(count, idx, size = WINDOW_SIZE) {
  if (!count || count < 1) return { start: 0, end: 0 };
  const s = Math.min(size, count);
  const center = Math.max(0, Math.min(idx, count - 1));
  const delta = s - 1;
  // 当前章前后大致对半分：3 章时前 1 后 1
  const before = Math.floor(delta / 2);
  let start = center - before;
  start = Math.max(0, Math.min(start, count - s));
  return { start: start, end: start + s - 1 };
}

/* ---------------- 分页引擎 ---------------- */

export function createReader(o) {
  const stage = o.stage;              // 裁剪窗口（overflow:hidden）
  const flow = o.flow;                // 多列流程容器
  const onTitle = o.onTitle || function () {};
  const onPages = o.onPages || function () {};
  const chunkSize = o.chunkSize || DEFAULT_OPTS.maxChapterLen;

  let text = '';
  let chapters = [];
  let idx = 0;                        // 最近一次显式指定/落定的章
  let curIdx = 0;                     // 同上（对外的 chapterIndex）
  let lastPos = null;                 // 最近一次 position() 的结果（refit 用它取章）

  let pageW = 0, pageH = 0, gap = 0, perView = 1;
  let page = 0, pageCount = 1, spread = 0;

  let winStart = 0, winEnd = -1;
  let blocks = [];                    // {kind:'title'|'p'|'end', el, abs, ch}
  let paras = [];                     // 正文段 {el, abs, len, ch}
  let titles = [];                    // {el, ch}
  let lastBlock = null;
  let titleTimer = 0;
  let columnMode = 'auto';
  let longPressOn = true;
  let titleIdx = -1;              // 最近一次已发出的标题章号（与 curIdx 分开，防静默改写）
  let flipMode = 'slide';             // slide | sim | fade | none（UI 第二批）
  let flipRaf = 0;

  function setBook(t, chs) { text = t; chapters = chs; }
  ensurePaperStyle();

  /* ---- 版面 ---- */

  function ensurePaperStyle() {
    if (document.getElementById('rd-paper-style')) return;
    const st = document.createElement('style');
    st.id = 'rd-paper-style';
    st.textContent = '.pg-paper{position:absolute;inset:0;z-index:5;pointer-events:none;' +
      'background:var(--bg,#fff);will-change:transform,filter;' +
      'box-shadow:0 0 0 rgba(0,0,0,0)}';
    document.head.appendChild(st);
  }

  function computeLayout() {
    const r = stage.getBoundingClientRect();
    if (columnMode === 'single') perView = 1;
    else if (columnMode === 'double') perView = 2;
    else perView = window.innerWidth >= WIDE_BREAKPOINT ? 2 : 1;
    gap = perView === 2 ? GAP_WIDE : 0;
    pageW = Math.max(140, Math.floor((r.width - gap * (perView - 1)) / perView));
    pageH = Math.max(140, Math.floor(r.height));
    flow.style.width = pageW + 'px';
    flow.style.height = pageH + 'px';
    flow.style.columnWidth = pageW + 'px';
    flow.style.columnGap = gap + 'px';
  }

  function clearFlow() {
    if (titleTimer) { clearTimeout(titleTimer); titleTimer = 0; }
    flow.textContent = '';
    flow.style.transform = 'translateX(0)';
    blocks = [];
    paras = [];
    titles = [];
    lastBlock = null;
    page = 0;
    spread = 0;
  }

  /** 流程容器未平移时的左原点是哪 —— 平移量 = spread * perView * (pageW+gap) */
  function originLeft() {
    const r = flow.getBoundingClientRect();
    return r.left + spread * perView * (pageW + gap);
  }

  function flowTop() { return flow.getBoundingClientRect().top; }

  /**
   * 某个矩形落在第几列：用「相对 flow 自身左缘」算，平移量在分子分母里抵消，
   * 所以翻页动画中途来量也准（坑 16：动画期间 getBoundingClientRect 是中间值）。
   */
  function colOfRect(rect) {
    const fl = flow.getBoundingClientRect().left;
    return Math.round((rect.left - fl) / (pageW + gap));
  }

  function colOfLeft(left) { return Math.floor((left - originLeft() + 2) / (pageW + gap)); }

  /* ---- 灌流：按章追加 ---- */

  /** 把第 i 章（标题 + 正文，末章加「全书完」）追加到流尾。追加不会重排已有列。 */
  function appendChapter(i) {
    const ch = chapters[i];
    if (!ch) return;
    const frag = document.createDocumentFragment();

    const h = document.createElement('h2');
    h.className = 'ch-title';
    h.textContent = ch.title;
    h.style.cssText = 'text-align:center;font-weight:600;margin:1.1em 0 .8em;text-indent:0;';
    h.setAttribute('data-o', String(ch.start));
    frag.appendChild(h);
    blocks.push({ kind: 'title', el: h, abs: ch.start, ch: i });
    titles.push({ el: h, ch: i });

    const chunks = renderChunks(text, ch, chunkSize);
    for (const c of chunks) {
      const seg = text.slice(c.start, c.end);
      const lines = seg.split('\n');
      let acc = c.start;
      for (const line of lines) {
        const t = line.trim();
        const startAt = acc;
        acc += line.length + 1;
        if (!t) continue;
        const lead = line.length - line.replace(/^[ \t\u3000]+/, '').length;
        const abs = startAt + lead;
        const el = document.createElement('p');
        el.textContent = t;
        el.setAttribute('data-o', String(abs));
        frag.appendChild(el);
        paras.push({ el: el, abs: abs, len: t.length, ch: i });
        blocks.push({ kind: 'p', el: el, abs: abs, ch: i });
      }
    }

    if (i === chapters.length - 1) {
      const end = document.createElement('div');
      end.className = 'book-end';
      end.textContent = '全书完';
      end.style.cssText = 'text-align:center;margin:2.2em 0 1em;opacity:.6;font-size:.9em;';
      frag.appendChild(end);
      blocks.push({ kind: 'end', el: end, abs: ch.end, ch: i });
    }

    flow.appendChild(frag);
    lastBlock = blocks[blocks.length - 1];
    winEnd = i;
  }

  /**
   * 标题分页规则（Ren 裁定第 3 问）：标题所在列底部必须还有放 2 行正文的余地，
   * 否则把标题推到下一列（留白最多 1–2 行）。只处理传入的这批标题，
   * 这样往尾巴追加时不会动到已经排好的列。
   */
  function applyTitleBreaks(list) {
    const ts = list || titles;
    for (const t of ts) t.el.style.breakBefore = '';
    if (!ts.length) return;
    void flow.scrollWidth;
    const cs = getComputedStyle(flow);
    const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 19) * 1.8;
    const need = lh * TITLE_MIN_BODY_LINES;
    for (let pass = 0; pass < 4; pass++) {
      const bottom = flowTop() + pageH;
      let changed = false;
      for (const t of ts) {
        if (t.el.style.breakBefore === 'column') continue;
        const r = t.el.getBoundingClientRect();
        if (bottom - r.bottom < need) {
          t.el.style.breakBefore = 'column';
          changed = true;
        }
      }
      if (!changed) break;
      void flow.scrollWidth;
    }
  }

  /* ---- 偏移 ↔ 页 ---- */

  function findBlock(abs) {
    if (!blocks.length) return null;
    let lo = 0, hi = blocks.length - 1, best = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (blocks[mid].abs <= abs) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    return blocks[best];
  }

  /** 绝对偏移 → 页号（0 基） */
  function pageForAbs(abs) {
    const b = findBlock(abs);
    if (!b) return 0;
    if (b.kind !== 'p') {
      return Math.max(0, Math.min(pageCount - 1, colOfRect(b.el.getBoundingClientRect())));
    }
    const node = b.el.firstChild;
    const inPara = Math.max(0, Math.min(abs - b.abs, node ? node.length : 0));
    let left;
    try {
      const r = document.createRange();
      r.setStart(node || b.el, inPara);
      r.setEnd(node || b.el, inPara);
      left = r.getBoundingClientRect().left;
    } catch (e) {
      left = b.el.getBoundingClientRect().left;
    }
    const col = colOfRect({ left: left });
    return Math.max(0, Math.min(pageCount - 1, col));
  }

  /** 页号 → 该页首字绝对偏移（走 caretRangeFromPoint，与 v3.2 条6 同一套取字方式） */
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
        if (pageForAbs(got) === p) return got;
      }
    }
    if (first !== null) return first;
    // 兜底：该页范围内最靠前的块的段首
    const pageLeft = x0 - 2, pageRight = x0 + pageW + 2;
    for (const p2 of blocks) {
      const r = p2.el.getBoundingClientRect();
      if (r.right > pageLeft && r.left < pageRight) return p2.abs;
    }
    return 0;
  }

  /** 某点上的字符绝对偏移；取不到返回 null */
  function charAtPoint(x, y) {
    let node = null, off = 0;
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
    const el = node.nodeType === 3 ? node.parentElement : (node.nodeType === 1 ? node : null);
    const p = el && el.closest ? el.closest('[data-o]') : null;
    if (!p) return null;
    const base = Number(p.getAttribute('data-o'));
    const len = p.firstChild ? p.firstChild.length : 0;
    return base + Math.max(0, Math.min(off, len));
  }

  /** 页数 = 最后一个块的列号 + 1；不依赖 scrollWidth，双页/单页一致 */
  function measurePageCount() {
    const last = lastBlock || (blocks.length ? blocks[blocks.length - 1] : null);
    if (!last || !last.el) return 1;
    // 用最后一段的**最后一个分栏片段**的左缘定列：段落末字可能贴到下一列边界，
    // 用 getBoundingClientRect().right 会把页数多算一页。
    const rects = last.el.getClientRects();
    const r = rects.length ? rects[rects.length - 1] : last.el.getBoundingClientRect();
    return Math.max(1, colOfRect(r) + 1);
  }

  /* ---- 显示 ---- */

  /**
   * 本章页区间（Ren 2026-12-03 定的方案 A）：
   *   章首页 = 该章标题所在列；章总页数 = 下一章章首页 − 本章章首页。
   *   顶栏只显示「本章 x/y 页」，不显示当前窗口的总页数（那个数会随追加变大、看不懂）。
   * 注意：连续分栏下，章内页码的稳定性取决于这一章的起始落在哪一列；
   *   窗口重建/跳转后同一处的 x/y 可能差 1 页，这是连续分栏的固有性质。
   */
  /** 把「本章 x/y 页」推给界面（方案 A）；追加/重建后页码会变，要重新推一次 */
  function emitPages() {
    const cp = chapterPageInfo();
    onPages(cp.pageInChapter - 1, cp.pagesInChapter);
  }

  function chapterPageInfo() {
    const tc = titles
      .map(function (t) { return { ch: t.ch, col: colOfRect(t.el.getBoundingClientRect()) }; })
      .sort(function (a, b) { return a.col - b.col; });
    if (!tc.length) return { ch: curIdx, pageInChapter: 1, pagesInChapter: Math.max(1, pageCount) };
    // 标题只要**出现在本屏**（双页时含右页）就算当前章：
    // 否则新章标题落在右页时，页码已按新章算、章名却还停在旧章（Ren 2026-12-03 观察项）。
    const lastVisible = page + perView - 1;
    let k = 0;
    for (let i = 0; i < tc.length; i++) if (lastVisible >= tc[i].col) k = i;
    const start = tc[k].col;
    const end = (k + 1 < tc.length) ? tc[k + 1].col : Math.max(start + 1, pageCount);
    return {
      ch: tc[k].ch,
      pageInChapter: Math.max(1, page - start + 1),
      pagesInChapter: Math.max(1, end - start)
    };
  }

  /**
   * 把「当前页」应用到 flow 上（UI 第二批：四种翻页方式）。
   *  - slide：原来的 .16s 位移过渡
   *  - sim  ：逐帧 700ms 慢翻：rotateY 42°(手机)/30°(双页) → 0，亮度 0.8 → 1，纸影按正弦扫过
   *  - fade ：透明度交叉淡入
   *  - none ：瞬间切换
   */
  /** 纸面层：翻页/淡入时铺在页框上的一层纸色，不复制文字，避免克隆整条长列 */
  function paperLayer() {
    let el = stage.querySelector('.pg-paper');
    if (!el) {
      el = document.createElement('div');
      el.className = 'pg-paper';
      stage.appendChild(el);
    }
    return el;
  }

  function clearArtifacts() {
    const paper = stage.querySelector('.pg-paper');
    if (paper) paper.remove();
    stage.style.perspective = '';
    flow.style.filter = '';
    flow.style.opacity = '1';
    flow.style.transformOrigin = '';
  }

  const easeInOutCubic = function (x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };

  /**
   * 把「当前页」应用到 flow 上（UI 第二批修正：四种方式必须两两可辨）。
   *  - none ：瞬间切换
   *  - slide：300ms 位移 + 缓动收尾，整页明显滑过
   *  - fade ：旧画面褪成纸色 + 新页淡入（240ms 交叉）
   *  - sim  ：只让新到的那一页翻起来——纸面层在页框内 700ms 逐帧 rotateY 42°/30°→0，
   *           亮度 0.8→1，纸影按 sin 扫过；旧页与整条 #flow 不动
   */
  function applyPageTransform(dx, animate) {
    if (flipRaf) { cancelAnimationFrame(flipRaf); flipRaf = 0; }
    if (!animate || flipMode === 'none') {
      clearArtifacts();
      flow.style.transition = 'none';
      flow.style.transform = 'translateX(' + dx + 'px)';
      return;
    }

    if (flipMode === 'slide') {
      clearArtifacts();
      flow.style.transition = 'transform 300ms cubic-bezier(.22,.61,.36,1)';
      flow.style.transform = 'translateX(' + dx + 'px)';
      return;
    }

    if (flipMode === 'fade') {
      clearArtifacts();
      const paper = paperLayer();
      paper.style.opacity = '1';
      paper.style.transform = 'none';
      paper.style.filter = 'none';
      flow.style.transition = 'none';
      flow.style.transform = 'translateX(' + dx + 'px)';
      flow.style.opacity = '0.15';
      const t0 = performance.now();
      const total = 240;
      const step = function (now) {
        const p2 = Math.min(1, (now - t0) / total);
        paper.style.opacity = String(1 - p2);
        flow.style.opacity = String(0.15 + 0.85 * p2);
        if (p2 < 1) { flipRaf = requestAnimationFrame(step); }
        else { flipRaf = 0; flow.style.opacity = '1'; paper.remove(); }
      };
      flipRaf = requestAnimationFrame(step);
      return;
    }

    // sim：纸面层在页框内翻转
    clearArtifacts();
    const paper = paperLayer();
    paper.style.opacity = '1';
    paper.style.transformOrigin = 'left center';
    stage.style.perspective = '1400px';
    flow.style.transition = 'none';
    flow.style.transform = 'translateX(' + dx + 'px)';
    const startDeg = perView === 2 ? 30 : 42;
    const t0 = performance.now();
    const total = 700;
    const step = function (now) {
      const p2 = Math.min(1, (now - t0) / total);
      const e = easeInOutCubic(p2);
      const deg = startDeg * (1 - e);
      const bright = 0.8 + 0.2 * e;
      const s = Math.sin(Math.PI * p2);
      paper.style.transform = 'rotateY(' + deg.toFixed(2) + 'deg)';
      paper.style.filter = 'brightness(' + bright.toFixed(3) + ')';
      paper.style.boxShadow = (-14 * s).toFixed(1) + 'px 0 ' + (18 * s).toFixed(1) + 'px rgba(60,40,10,' + (0.26 * s).toFixed(3) + ')';
      if (p2 < 1) { flipRaf = requestAnimationFrame(step); }
      else { flipRaf = 0; paper.remove(); stage.style.perspective = ''; }
    };
    flipRaf = requestAnimationFrame(step);
  }

  function setColumnMode(m) {
    if (['auto', 'single', 'double'].indexOf(m) < 0) return;
    columnMode = m;
  }

  function setLongPress(on) { longPressOn = !!on; }

  function setFlipMode(m) {
    if (['slide', 'sim', 'fade', 'none'].indexOf(m) < 0) return;
    flipMode = m;
  }

  function showPage(p, animate, keepChapter) {
    page = Math.max(0, Math.min(pageCount - 1, p));
    spread = perView === 2 ? Math.floor(page / 2) : page;
    const dx = -spread * perView * (pageW + gap);
    applyPageTransform(dx, animate);
    // 先把本章页映射算出来：emitPages 会回调宿主，宿主里读 position() 会静默改写 curIdx，
    // 之后再用 chapterPageInfo 比对就会误判「章号没变」，导致跨章时标题不更新。
    const cpNow = keepChapter ? null : chapterPageInfo();
    emitPages();
    if (!keepChapter && cpNow) {
      // 章名当帧切换：用「章首页列」直接算，不等动画结束后的取字。
      if (cpNow.ch !== titleIdx) {
        titleIdx = cpNow.ch;
        curIdx = cpNow.ch;
        const ch = chapters[curIdx];
        if (ch) onTitle(ch, curIdx, chapters.length);
      }
      scheduleTitleRefresh(animate);
    }
  }

  /**
   * 标题栏跟着当前页走：翻页后等动画落定再测量一次，
   * 否则 caretRangeFromPoint 会量到动画中途的位置（坑 16 的同类问题）。
   */
  function scheduleTitleRefresh(animate) {
    if (titleTimer) { clearTimeout(titleTimer); titleTimer = 0; }
    const delay = animate ? 200 : 0;
    titleTimer = setTimeout(function () {
      titleTimer = 0;
      refreshCurrentChapter();
    }, delay);
  }

  function refreshCurrentChapter() {
    // 用与页码同一个来源（chapterPageInfo），不再用 caret 取字反查章号：
    // 两条路径在「新章标题落在跨页右页」时会给出不同答案，正是章名晚一屏的根因。
    const next = chapterPageInfo().ch;
    if (next === titleIdx) return;
    titleIdx = next;
    curIdx = next;
    const ch = chapters[curIdx];
    if (ch) onTitle(ch, curIdx, chapters.length);
  }

  /* ---- 重排 ---- */

  /** 按章区间重建流（会重新分栏，调用方负责重新定位） */
  function rebuild(s, e) {
    winStart = s;
    winEnd = s - 1;
    clearFlow();
    computeLayout();
    for (let i = s; i <= e; i++) appendChapter(i);
    winEnd = e;
    applyTitleBreaks(titles);
    void flow.scrollWidth;
    pageCount = measurePageCount();
  }

  /** 在当前流里重排（改字号/改窗口尺寸后用），按绝对偏移回到同一个字 */
  function relayout(abs) {
    flow.style.transition = 'none';
    flow.style.transform = 'translateX(0)';
    spread = 0;
    page = 0;
    computeLayout();
    applyTitleBreaks(titles);
    void flow.scrollWidth;
    pageCount = measurePageCount();
    showPage(pageForAbs(abs), false, true);
  }

  /** 保证窗口包含某章（refit/setLayout 前调用） */
  function ensureWindow(chIdx) {
    if (chIdx >= winStart && chIdx <= winEnd) return false;
    const r = windowRange(chapters.length, chIdx);
    rebuild(r.start, r.end);
    return true;
  }

  /**
   * 读到快接近窗口尾巴时，把下一章追加到流尾。
   * 追加不触发已排好列的重排，所以既不会跳，也不会在章末留半页空白。
   */
  function ensureTail() {
    let guard = 0;
    while (winEnd < chapters.length - 1 && guard++ < 4) {
      pageCount = measurePageCount();
      if (pageCount - page - perView > TAIL_LOOKAHEAD) return;
      const before = titles.length;
      appendChapter(winEnd + 1);
      applyTitleBreaks(titles.slice(before));
      void flow.scrollWidth;
      pageCount = measurePageCount();
    }
  }

  /** 窗口攒太长就重建，控制内存；重建后按当页首字回到原位 */
  function maybeTrim(anchorAbs) {
    if (winEnd - winStart + 1 <= MAX_WINDOW_CHAPTERS) return false;
    const c = chapterAt(chapters, anchorAbs);
    const s = Math.max(0, Math.min(c - 1, chapters.length - 1));
    const e = Math.min(chapters.length - 1, s + WINDOW_SIZE);
    rebuild(s, e);
    return true;
  }

  function render(i, off) {
    idx = Math.max(0, Math.min(i, chapters.length - 1));
    const r = windowRange(chapters.length, idx);
    rebuild(r.start, r.end);
    const ch = chapters[idx];
    if (!ch) return;
    const raw = Number(off) || 0;
    const target = Math.max(0, Math.min(Math.round(raw), ch.end - ch.start));
    curIdx = idx;
    titleIdx = idx;
    lastPos = { idx: idx, off: target };
    showPage(pageForAbs(ch.start + target), false, true);
    onTitle(ch, idx, chapters.length);
    ensureTail();
    emitPages();
  }

  /** 改字号/行距后重排：keepOff 是**当前章**的章内偏移（调用方在改样式前从 position() 取） */
  function refit(keepOff) {
    const keep = Math.max(0, Math.round(keepOff || 0));
    const at = lastPos ? lastPos.idx : curIdx;
    const ch = chapters[at] || chapters[idx];
    if (!ch) return;
    ensureWindow(at);
    relayout(ch.start + keep);
  }

  /** 窗口尺寸变化：重算页宽页高，再按字符回到原页 */
  function setLayout(keepOff) {
    const keep = Math.max(0, Math.round(keepOff || 0));
    const at = lastPos ? lastPos.idx : curIdx;
    const ch = chapters[at] || chapters[idx];
    if (!ch) return;
    ensureWindow(at);
    relayout(ch.start + keep);
  }

  /* ---- 翻页 ---- */

  function nextPage() {
    if (!chapters.length) return false;
    // 窗口攒太长就整体重建一次（控内存）；重建后按当前页首字回到同一处
    if (winEnd - winStart + 1 > MAX_WINDOW_CHAPTERS) {
      const a = offsetAtPage(page);
      if (maybeTrim(a)) {
        showPage(pageForAbs(a) + perView, true);
        ensureTail();
        return true;
      }
    }
    if (page + perView < pageCount) {
      showPage(page + perView, true);
      ensureTail();
      emitPages();
      return true;
    }
    // 已到流尾但后面还有章：追加下一章（不重排），再往后翻一屏
    if (winEnd < chapters.length - 1) {
      const anchor = offsetAtPage(page);
      const before = titles.length;
      appendChapter(winEnd + 1);
      applyTitleBreaks(titles.slice(before));
      void flow.scrollWidth;
      pageCount = measurePageCount();
      showPage(pageForAbs(anchor) + perView, true);
      ensureTail();
      return true;
    }
    return false;
  }

  function prevPage() {
    if (!chapters.length) return false;
    if (page - perView >= 0) { showPage(page - perView, true); return true; }
    if (winStart <= 0) return false;
    // 往回翻出窗口头：只能重建（前面没有内容可追加），重建后按当页首字回来
    const anchor = offsetAtPage(page);
    const c = chapterAt(chapters, anchor);
    const s = Math.max(0, c - 2);
    const e = Math.min(chapters.length - 1, Math.max(winEnd, c + 1));
    rebuild(s, e);
    showPage(Math.max(0, pageForAbs(anchor) - perView), true);
    return true;
  }

  function position() {
    const abs = offsetAtPage(page);
    const pos = absToPos(chapters, abs);
    curIdx = pos.idx;
    lastPos = { idx: pos.idx, off: pos.off };
    return { idx: pos.idx, off: pos.off, offsetGranularity: 'char' };
  }

  return {
    setBook: setBook,
    render: render,
    setLayout: setLayout,
    refit: refit,
    setFlipMode: setFlipMode,
    setColumnMode: setColumnMode,
    setLongPress: setLongPress,
    get columnMode() { return columnMode; },
    get flipMode() { return flipMode; },
    nextPage: nextPage,
    prevPage: prevPage,
    position: position,
    get chapterIndex() { return curIdx; },
    get page() { return page; },
    get pageCount() { return pageCount; },
    get pagesPerView() { return perView; },
    get windowChapters() { return { start: winStart, end: winEnd }; },
    get layout() { return { pageW: pageW, pageH: pageH, gap: gap, perView: perView, spread: spread, page: page, pageCount: pageCount, origin: originLeft() }; },
    get chapters() { return chapters; }
  };
}
