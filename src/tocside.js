/**
 * 电脑端目录左侧栏（≥900px）。手机端仍走底部大抽屉，本模块不参与。
 *
 * 数值取自 Ren 定版原型 docs/prototype/目录侧栏-电脑.html：
 *  柱宽 210 → 产品 clamp(210, 24vw, 300)；卡片 柱宽−20（左 12 右 8）、上下 14、圆角 22、内边距 14/12/10
 *  页签 3 个 间距 4 / 圆角 999 / 内边距 5 10 / 字号 12；行 圆角 11 / 内边距 8 10 / 间隔 5 / 13px 1.45
 *  滚动条宽 4 常显；柱宽过渡 .52s cubic-bezier(.32,.72,0,1)；卡片淡入 .38s 延迟 .05s + 位移 -16→0
 *  颜色全部引用主题变量，不写死任何色值。
 */

export const TOCSIDE = {
  minWidth: 210,
  maxWidth: 300,
  widthRatio: 0.24,
  cardInsetLeft: 12,
  cardInsetRight: 8,
  cardInsetY: 14,
  radius: 22,
  widthMs: 520,
  curve: 'cubic-bezier(.32,.72,0,1)',
  fadeMs: 380,
  fadeDelay: 50,
  contentFadeMs: 220,
  openRestoreMs: 300,
  closeRestoreMs: 260,
  breakpoint: 900
};

/** 柱宽：窗口宽 24%，夹在 210~300 */
export function sideWidthFor(viewportWidth) {
  const w = Number(viewportWidth) || 0;
  const raw = w * TOCSIDE.widthRatio;
  return Math.max(TOCSIDE.minWidth, Math.min(TOCSIDE.maxWidth, Math.round(raw)));
}

const STYLE_ID = 'rd-tocside-style-v1';

function tocSideCss() {
  return `
.rdtoc{position:fixed;left:0;top:0;bottom:0;width:0;z-index:55;overflow:hidden;
  transition:width ${TOCSIDE.widthMs}ms ${TOCSIDE.curve};
  font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
.rdtoc.on{width:var(--tocw,${TOCSIDE.minWidth}px)}
.rdtoc .card{position:absolute;left:${TOCSIDE.cardInsetLeft}px;top:${TOCSIDE.cardInsetY}px;
  bottom:${TOCSIDE.cardInsetY}px;width:calc(var(--tocw,${TOCSIDE.minWidth}px) - ${TOCSIDE.cardInsetLeft + TOCSIDE.cardInsetRight}px);
  background:var(--paper);color:var(--body);border-radius:${TOCSIDE.radius}px;
  box-shadow:0 10px 28px rgba(60,45,15,.16);
  display:flex;flex-direction:column;padding:14px 12px 10px;box-sizing:border-box;
  opacity:0;transform:translateX(-16px);
  transition:opacity ${TOCSIDE.fadeMs}ms ease ${TOCSIDE.fadeDelay}ms,
             transform ${TOCSIDE.fadeMs}ms ${TOCSIDE.curve} ${TOCSIDE.fadeDelay}ms}
.rdtoc.on .card{opacity:1;transform:none}
.rdtoc .tabs{display:flex;gap:4px;margin-bottom:11px}
.rdtoc .tab{padding:5px 10px;border-radius:999px;font-size:12px;color:var(--muted);
  cursor:pointer;border:0;background:transparent;font-family:inherit;white-space:nowrap;
  transition:background .2s,color .2s}
.rdtoc .tab.on{background:var(--tabon);color:var(--ink);font-weight:600}
.rdtoc h3{font-family:"Songti SC","STSong",serif;font-size:21px;margin:0 0 2px;font-weight:700;color:var(--ink)}
.rdtoc .meta{font-size:11px;color:var(--muted);margin-bottom:9px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rdtoc .sbox{display:flex;align-items:center;gap:5px;background:var(--searchbg);border-radius:9px;
  padding:6px 9px;margin-bottom:8px;color:var(--faint)}
.rdtoc .sbox input{flex:1;min-width:0;border:0;background:transparent;outline:none;
  font-size:12.5px;color:var(--ink);font-family:inherit}
.rdtoc .sbox input::placeholder{color:var(--faint)}
.rdtoc .list{flex:1;min-height:0;overflow-y:scroll;padding-right:2px;overscroll-behavior:contain}
.rdtoc .list::-webkit-scrollbar{width:4px}
.rdtoc .list::-webkit-scrollbar-thumb{background:var(--track);border-radius:2px}
.rdtoc .list::-webkit-scrollbar-track{background:transparent}
.rdtoc .vol{text-align:center;font-size:10.5px;color:var(--faint);margin:9px 0 5px;letter-spacing:.5px}
.rdtoc .ch{display:flex;align-items:flex-start;gap:6px;background:var(--row);border-radius:11px;
  padding:8px 10px;margin-bottom:5px;font-size:13px;line-height:1.45;color:var(--body);
  cursor:pointer;border:0;width:100%;text-align:left;font-family:inherit;
  transition:background .15s;box-sizing:border-box}
.rdtoc .ch:hover{background:var(--rowhov)}
.rdtoc .ch .no{font-size:10.5px;color:var(--faint);width:17px;flex:none;text-align:right;padding-top:2px}
.rdtoc .ch .nm{flex:1;min-width:0;overflow-wrap:anywhere}
.rdtoc .ch.cur{background:var(--cur);color:var(--ink);font-weight:600}
.rdtoc .badge{margin-left:4px;flex:none;font-size:9.5px;font-weight:600;color:var(--onaccent);
  background:var(--accent);border-radius:999px;padding:2px 7px;margin-top:1px}
.rdtoc .skel{height:18px;border-radius:6px;margin:8px 2px;background:linear-gradient(90deg,rgba(120,95,50,.10),rgba(120,95,50,.04),rgba(120,95,50,.10));background-size:200% 100%;animation:skelShine 1.2s ease-in-out infinite}
@keyframes skelShine{0%{background-position:0% 0}100%{background-position:200% 0}}
.rdtoc .empty{font-size:12px;color:var(--muted);padding:10px 2px}
/* 正文与栏一起让位（宽度过渡同曲线），顶栏/底栏随之重建居中 */
body.toc-open #stage{left:var(--tocw,${TOCSIDE.minWidth}px)}
body.toc-open .rd-tools,
body.toc-open #rdFoot{left:var(--tocw,${TOCSIDE.minWidth}px);transition:left ${TOCSIDE.widthMs}ms ${TOCSIDE.curve}}
`;
}

function ensureTocSideCss(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = tocSideCss();
  doc.head.appendChild(st);
}

/**
 * @param {{doc?:Document, onJump:(idx:number)=>void, onToggle?:(open:boolean)=>void}} opts
 */
export function createTocSide(opts = {}) {
  const doc = opts.doc || document;
  ensureTocSideCss(doc);

  const root = doc.createElement('aside');
  root.className = 'rdtoc';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<div class="card">' +
    '  <div class="tabs">' +
    '    <button class="tab on" data-v="toc">目录</button>' +
    '    <button class="tab" data-v="bm">书签</button>' +
    '    <button class="tab" data-v="se">搜索章节</button>' +
    '  </div>' +
    '  <h3>目录</h3>' +
    '  <div class="meta"></div>' +
    '  <div class="searchwrap" hidden>' +
    '    <div class="sbox"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="text" placeholder="搜索章节" aria-label="搜索章节"></div>' +
    '  </div>' +
    '  <div class="list"></div>' +
    '</div>';
  doc.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  let state = { chapters: [], current: 0, bookmarks: new Set(), bookName: '', author: '', chapterCount: 0 };
  let view = 'toc';
  let openFlag = false;

  function setWidth() {
    const w = sideWidthFor(window.innerWidth);
    document.documentElement.style.setProperty('--tocw', w + 'px');
    return w;
  }

  function renderMeta() {
    const parts = [];
    if (state.bookName) parts.push(state.bookName);
    parts.push('共 ' + (state.chapterCount || state.chapters.length) + ' 章');
    $('.meta').textContent = parts.join(' · ');
  }

  function chapterRow(ch, i, isCurrent) {
    const row = doc.createElement('button');
    row.className = 'ch' + (isCurrent ? ' cur' : '');
    row.type = 'button';
    const no = doc.createElement('span');
    no.className = 'no';
    no.textContent = String(i + 1);
    const nm = doc.createElement('span');
    nm.className = 'nm';
    nm.textContent = ch.title;
    row.appendChild(no);
    row.appendChild(nm);
    if (isCurrent) {
      const bd = doc.createElement('span');
      bd.className = 'badge';
      bd.textContent = '在读';
      row.appendChild(bd);
    }
    row.addEventListener('click', function () {
      if (typeof opts.onJump === 'function') opts.onJump(i);
    });
    return row;
  }

  function render() {
    const list = $('.list');
    list.textContent = '';
    if (!state.chapters.length) {
      // 骨架：book 尚未就绪时先出占位，数据到了 setData 会重画
      list.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>' +
        '<div class="skel"></div><div class="skel"></div>';
      return;
    }
    $('.searchwrap').hidden = view !== 'se';

    if (view === 'se') {
      const empty = doc.createElement('div');
      empty.className = 'empty';
      empty.textContent = '搜索功能后续批次开放';
      list.appendChild(empty);
      return;
    }

    if (view === 'bm') {
      const marks = state.chapters
        .map((ch, i) => ({ ch, i }))
        .filter((x) => state.bookmarks && state.bookmarks.has(x.i));
      if (!marks.length) {
        const empty = doc.createElement('div');
        empty.className = 'empty';
        empty.textContent = '还没有书签';
        list.appendChild(empty);
      } else {
        marks.forEach((x) => list.appendChild(chapterRow(x.ch, x.i, x.i === state.current)));
      }
      return;
    }

    let curVol = null;
    state.chapters.forEach((ch, i) => {
      const vol = ch.vol || '未分部';
      if (vol !== curVol) {
        curVol = vol;
        const vh = doc.createElement('div');
        vh.className = 'vol';
        vh.textContent = vol;
        list.appendChild(vh);
      }
      list.appendChild(chapterRow(ch, i, i === state.current));
    });
  }

  /** 打开即把当前章滚入可视区：分帧重试，避开 0.52s 开合动画期间的零尺寸 */
  function scrollToCurrent(tries) {
    const attempt = Number(tries) || 0;
    const list = $('.list');
    const cur = root.querySelector('.ch.cur');
    if (!cur || !list) return;
    if (list.clientHeight < 20 || cur.offsetHeight === 0) {
      if (attempt < 12) requestAnimationFrame(function () { scrollToCurrent(attempt + 1); });
      return;
    }
    const top = cur.offsetTop - list.clientHeight / 2 + cur.offsetHeight / 2;
    list.scrollTop = Math.max(0, top);
  }

  root.querySelectorAll('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      view = btn.dataset.v;
      root.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === btn));
      render();
      if (view === 'se') {
        const inp = root.querySelector('.sbox input');
        if (inp) setTimeout(() => inp.focus(), 30);
      }
      if (view === 'toc') scrollToCurrent();
    });
  });

  function setData(next) {
    state = Object.assign({}, state, next || {});
    if (state.chapters && !(state.bookmarks instanceof Set)) state.bookmarks = new Set(state.bookmarks || []);
    renderMeta();
    render();
    if (openFlag) setTimeout(scrollToCurrent, 40);
  }

  function open(animate) {
    openFlag = true;
    setWidth();
    document.documentElement.style.setProperty('--tocw', sideWidthFor(window.innerWidth) + 'px');
    root.classList.add('on');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('toc-open');
    render();
    setTimeout(scrollToCurrent, animate === false ? 0 : TOCSIDE.widthMs);
    if (typeof opts.onToggle === 'function') opts.onToggle(true);
  }

  function close() {
    openFlag = false;
    root.classList.remove('on');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('toc-open');
    if (typeof opts.onToggle === 'function') opts.onToggle(false);
  }

  function toggle() { if (openFlag) close(); else open(true); }

  return {
    el: root,
    open, close, toggle, setData, render, scrollToCurrent,
    get isOpen() { return openFlag; },
    get chapterCount() { return state.chapters ? state.chapters.length : 0; },
    get view() { return view; },
    set view(v) { view = v; render(); },
    sideWidth: () => sideWidthFor(window.innerWidth)
  };
}
