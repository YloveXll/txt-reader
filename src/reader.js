/**
 * 阅读器：按块渲染 + 字符锚定定位（v3.1 裁定 A）。
 * 一章不切碎，2 万字只作"一次渲染多少"的阈值，块不进目录、不进对齐。
 *
 * 定位精度说明（方案 v3 §6 / §10：精度到字）：
 *   存：探针落在顶栏下方第一条可见行，取该行**行首字**在章内的偏移（码元）。
 *   读：Range 定位到该字符 → 把它的行顶滚到屏幕同一高度。
 *   两者用同一组常量，保证「存 → 重开 → 再存」完全不动（可往返）。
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
/** 还原时把目标行的行顶放在这个高度（顶栏下 2px） */
const RESTORE_TOP = BAR_H + 2;
/** 探针起点：还原目标行顶下方 8px，保证一定落在同一行的行框内，而不是上面的段间距里 */
const PROBE_TOP = RESTORE_TOP + 8;
/** 探针找不到段落时，逐 8px 下移重试，最多下移这么多（跨过段间距） */
const PROBE_SCAN = 56;

export function createReader(o) {
  const page = o.page;           // <main id="page">
  const onTitle = o.onTitle || function () {};
  const chunkSize = o.chunkSize || DEFAULT_OPTS.maxChapterLen;

  let text = '';
  let chapters = [];
  let idx = 0;
  let chunks = [];
  let cursor = 0;
  let paras = [];          // {el, start, len}  章内码元偏移

  function setBook(t, chs) { text = t; chapters = chs; }

  function chapter() { return chapters[idx]; }

  function render(i, offInChapter) {
    idx = i;
    const ch = chapters[idx];
    if (!ch) return;
    chunks = renderChunks(text, ch, chunkSize);
    cursor = 0;
    page.textContent = '';
    paras = [];
    appendChunk();
    onTitle(ch, idx, chapters.length);
    requestAnimationFrame(function () {
      if (offInChapter > 0) scrollToOffset(offInChapter);
      else window.scrollTo(0, 0);
    });
  }

  function appendChunk() {
    const ch = chapters[idx];
    const c = chunks[cursor];
    if (!c) return false;
    cursor++;
    const seg = text.slice(c.start, c.end);
    const lines = seg.split('\n');
    const frag = document.createDocumentFragment();
    let acc = c.start - ch.start;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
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
    page.appendChild(frag);
    if (cursor >= chunks.length) addTail();
    return true;
  }

  function addTail() {
    const old = page.querySelector('.tail');
    if (old) old.remove();
    const btn = document.createElement('button');
    btn.className = 'tail';
    btn.textContent = (idx + 1 < chapters.length) ? '下一章 →' : '已经是最后一章';
    btn.addEventListener('click', function () {
      if (idx + 1 < chapters.length) render(idx + 1, 0);
    });
    page.appendChild(btn);
  }

  function ensureCovered(off) {
    while (paras.length && paras[paras.length - 1].start + paras[paras.length - 1].len < off && cursor < chunks.length) {
      appendChunk();
    }
  }

  function findPara(off) {
    let lo = 0, hi = paras.length - 1, best = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (paras[mid].start <= off) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    return paras[best];
  }

  function scrollToOffset(off) {
    if (!paras.length) return;
    ensureCovered(off);
    const p = findPara(off);
    if (!p) return;
    const node = p.el.firstChild;
    const inPara = Math.max(0, Math.min(off - p.start, node ? node.length : 0));
    try {
      const r = document.createRange();
      r.setStart(node || p.el, inPara);
      r.setEnd(node || p.el, inPara);
      const top = r.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, Math.max(0, Math.round(top - RESTORE_TOP)));
    } catch (e) {
      window.scrollTo(0, Math.max(0, Math.round(p.el.getBoundingClientRect().top + window.scrollY - RESTORE_TOP)));
    }
  }

  /** 取探针点上最近的 [data-o] 段落（可能为空：落在段间距/内边距/尾部按钮上） */
  function paraAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest('[data-o]') : null;
  }

  /** 光标点在该段内的字符偏移；拿不到就返回 0（退化成段首） */
  function caretIn(p, x, y) {
    try {
      if (document.caretRangeFromPoint) {
        const r = document.caretRangeFromPoint(x, y);
        if (r && r.startContainer && r.startContainer.nodeType === 3 && r.startContainer.parentNode === p) {
          return r.startOffset;
        }
      } else if (document.caretPositionFromPoint) {
        const r = document.caretPositionFromPoint(x, y);
        if (r && r.offsetNode && r.offsetNode.parentNode === p) return r.offset;
      }
    } catch (e) {}
    return 0;
  }

  /**
   * 读当前位置（章内码元偏移）。
   * 从顶栏下第一条可见行取**行首字**，而不是整段段首——这是「精度到字」的落点。
   * 找不到任何段落时返回 null（调用方必须据此放弃保存，不能当成 0）。
   */
  function readOffset() {
    // 停在章首（scrollY=0）时直接记 0：此时探针必然落在正文上方的内边距里
    if (window.scrollY <= 0) return 0;
    const rect = page.getBoundingClientRect();
    const pageLeft = Math.max(0, rect.left);
    const pageRight = Math.min(window.innerWidth, rect.right || window.innerWidth);
    // 探针 x：段落文字左缘往里 2px，拿到的才是行首字
    const xs = [pageLeft + 24, (pageLeft + pageRight) / 2];
    for (let dy = 0; dy <= PROBE_SCAN; dy += 8) {
      const y = PROBE_TOP + dy;
      for (let i = 0; i < xs.length; i++) {
        const p = paraAt(xs[i], y);
        if (!p) continue;
        const base = Number(p.getAttribute('data-o'));
        const node = p.firstChild;
        // 取该行行首附近：x 落进文字内部（越过 2em 首行缩进），光标才稳定落在本行；
        // 落在文字左缘外侧时，浏览器会把光标吸到上一行末尾，重开会一行一行往前漂。
        const lineLeft = p.getBoundingClientRect().left + 46;
        const inPara = caretIn(p, lineLeft, y);
        return base + Math.max(0, Math.min(inPara, node ? node.length : 0));
      }
    }
    // 兜底：滚动位置明显停在章节里，但探针全落空（极端排版）时，取视口内最靠上的段落段首
    const probeTop = window.scrollY + PROBE_TOP;
    for (let i = 0; i < paras.length; i++) {
      const p = paras[i];
      const top = p.el.getBoundingClientRect().top + window.scrollY;
      if (top + p.el.offsetHeight > probeTop) return p.start;
    }
    return null;
  }

  function position() { return { idx: idx, off: readOffset() }; }

  function pageDown() {
    const h = window.innerHeight - 90;
    window.scrollBy(0, h);
    if (nearBottom()) setTimeout(function () { appendChunk(); }, 30);
  }

  function pageUp() { window.scrollBy(0, -(window.innerHeight - 90)); }

  function nearBottom() {
    return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 400;
  }

  function onScroll() {
    if (nearBottom() && cursor < chunks.length) appendChunk();
  }

  return {
    setBook: setBook,
    render: render,
    position: position,
    readOffset: readOffset,
    scrollToOffset: scrollToOffset,
    pageDown: pageDown,
    pageUp: pageUp,
    onScroll: onScroll,
    get chapterIndex() { return idx; },
    get chapters() { return chapters; }
  };
}
