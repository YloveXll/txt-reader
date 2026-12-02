/**
 * 阅读器：按块渲染 + 字符锚定定位（v3.1 裁定 A）。
 * 一章不切碎，2 万字只作"一次渲染多少"的阈值，块不进目录、不进对齐。
 */
import { renderChunks, DEFAULT_OPTS } from './split.js';

const FONT_STACKS = {
  song: '"Songti SC", SimSun, "Noto Serif CJK SC", serif',
  hei: '"PingFang SC", "Microsoft YaHei", "Heiti SC", "Noto Sans CJK SC", sans-serif',
  kai: '"Kaiti SC", KaiTi, "STKaiti", serif'
};

export { FONT_STACKS };

export function createReader(o) {
  const page = o.page;           // <main id="page">
  const onTitle = o.onTitle || function () {};
  const chunkSize = o.chunkSize || DEFAULT_OPTS.maxChapterLen;

  let text = '';
  let chapters = [];
  let idx = 0;
  let chunks = [];
  let cursor = 0;
  let paras = [];          // {el, start, len}  章内码点偏移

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
      window.scrollTo(0, Math.max(0, top - 74));
    } catch (e) {
      window.scrollTo(0, Math.max(0, p.el.getBoundingClientRect().top + window.scrollY - 74));
    }
  }

  /** 读当前位置：正文容器顶部向下一点，取最近的 [data-o] 段落 */
  function readOffset() {
    const rect = page.getBoundingClientRect();
    // 探针必须落在固定顶栏（52px）之下，否则滚下去之后取到的是顶栏，永远读不到位置
    const y = Math.max(rect.top, 52) + 8;
    const xs = [Math.min(60, window.innerWidth / 2), window.innerWidth / 2];
    for (let i = 0; i < xs.length; i++) {
      const el = document.elementFromPoint(xs[i], y);
      const n = el && el.closest ? el.closest('[data-o]') : null;
      if (n) return Number(n.getAttribute('data-o'));
    }
    return null;
  }

  function position() { return { idx: idx, off: readOffset() || 0 }; }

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