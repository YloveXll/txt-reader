/**
 * 阅读页工具栏（UI 第一批 · 规格二/三）。
 *
 * 手机端：顶部悬浮胶囊（高 52 / 圆角 26 / 左右 12 / 顶部 = 安全区 + 12）
 *         底部胶囊（圆角 24 / 底部 = 安全区 + 14 / 内边距 10 6 8）+ 进度条 + 五入口
 * 电脑端：正文双页不变；顶栏 560 居中、底栏 520 居中（同一套玻璃与行为）
 *
 * 行为：可见时点正文只隐藏不翻页；点栏本身不隐藏；最后一次互动后 2.5s 自动隐藏；
 *      进场 380ms（透明度 + 位移 12px）；出场 240ms。
 */

export const TOOLBAR = {
  margin: 12,
  topGap: 12,
  topH: 52,
  topRadius: 26,
  bottomGap: 14,
  bottomRadius: 24,
  bottomPad: '10px 6px 8px',
  progressMarks: { h: 3, margin: '2px 12px 10px' },
  accent: '#B08D4F',
  track: 'rgba(120,95,50,.22)',
  thumb: 13,
  iconPx: 21,
  labelPx: 10,
  itemW: 52,
  desktopTopW: 560,
  desktopBottomW: 520,
  autoHideMs: 2500,
  enterMs: 380,
  exitMs: 240,
  curve: 'cubic-bezier(.32,.72,0,1)',
  wide: 900
};

const ICON = {
  cloud: '<path d="M7 18h9.5a3.5 3.5 0 0 0 .4-6.98A5.5 5.5 0 0 0 6.6 9.6 4.2 4.2 0 0 0 7 18Z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.2L6 21V3Z"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9"/>',
  pages: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M8 7h8M8 11h8"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4.2-6.4"/><circle cx="12" cy="18" r="1.4"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.7-2.9l-.06-.06A2 2 0 1 1 9.07 5.2l.06.06a1.7 1.7 0 0 0 2.9-1.2V4a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 11a2 2 0 1 1 0 4Z"/>'
};

function svg(name, size, color, stroke) {
  return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="' +
    (color || 'currentColor') + '" stroke-width="' + (stroke || 1.7) +
    '" stroke-linecap="round" stroke-linejoin="round">' + (ICON[name] || '') + '</svg>';
}

const STYLE_ID = 'rd-toolbar-style-v1';

export function toolbarCss() {
  return `
.rd-tools{position:fixed;inset:0;pointer-events:none;z-index:40;
  font-family:var(--uifont,"Microsoft YaHei UI","PingFang SC",system-ui,sans-serif)}
.rd-tools .bar{position:absolute;pointer-events:auto;opacity:0;
  transform:translateY(var(--rd-hide-shift,-10px));
  transition:opacity ${TOOLBAR.exitMs}ms ${TOOLBAR.curve}, transform ${TOOLBAR.exitMs}ms ${TOOLBAR.curve};
  will-change:opacity,transform}
.rd-tools.on .bar{opacity:1;transform:translateY(0);
  transition:opacity ${TOOLBAR.enterMs}ms ${TOOLBAR.curve}, transform ${TOOLBAR.enterMs}ms ${TOOLBAR.curve}}
.rd-tools .top{left:${TOOLBAR.margin}px;right:${TOOLBAR.margin}px;
  top:calc(env(safe-area-inset-top,0px) + ${TOOLBAR.topGap}px);
  height:${TOOLBAR.topH}px;border-radius:${TOOLBAR.topRadius}px;--rd-hide-shift:-12px;
  display:flex;align-items:center;gap:var(--uidgap,10px);padding:0 var(--uidpad,14px);box-sizing:border-box;line-height:var(--uidlh,1.2)}
.rd-tools .bot{left:${TOOLBAR.margin}px;right:${TOOLBAR.margin}px;
  bottom:calc(env(safe-area-inset-bottom,0px) + ${TOOLBAR.bottomGap}px);
  border-radius:${TOOLBAR.bottomRadius}px;--rd-hide-shift:12px;padding:${TOOLBAR.bottomPad};
  box-sizing:border-box}
.rd-tools .t-left{display:flex;align-items:center;gap:7px;min-width:0;flex:0 1 auto;color:#5C4B32}
.rd-tools .t-title{font-size:calc(13.5px * var(--uifscale,1));font-weight:600;white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis;max-width:38vw}
.rd-tools .t-chap{flex:1;text-align:center;font-size:calc(13px * var(--uifscale,1));color:#5C4B32;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.rd-tools .t-right{display:flex;align-items:center;gap:14px;color:#5C4B32;flex:none}
.rd-tools .ico{display:inline-flex;align-items:center;justify-content:center;background:none;
  border:0;padding:0;color:inherit;-webkit-tap-highlight-color:transparent;
  transition:transform 120ms ease-out}
.rd-tools .ico:active{transform:scale(.9)}
/* 进度条 */
.rd-tools .prog{position:relative;height:${TOOLBAR.progressMarks.h}px;
  margin:${TOOLBAR.progressMarks.margin};border-radius:2px;background:${TOOLBAR.track}}
.rd-tools .prog .fill{position:absolute;left:0;top:0;bottom:0;border-radius:2px;
  background:var(--accent);width:0%}
.rd-tools .rdline{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin:2px 10px 6px;
  font-size:11px;color:#8A7C63;font-variant-numeric:tabular-nums;min-height:14px}
.rd-tools .rdline .pcount{grid-column:2;justify-self:center}\n.rd-tools .rdline .rtime{grid-column:1;justify-self:start}\n.rd-tools .rdline .rbatt{grid-column:3;justify-self:end;margin-right:10px}
.rd-tools .rdline .rtime,.rd-tools .rdline .rbatt{white-space:nowrap}
.rd-tools .rdline .rbatt{display:inline-flex;align-items:center;gap:2px}
.rd-tools .rdline .rbatt .bolt{font-size:10px}
.rd-tools .prog .thumb{position:absolute;top:50%;width:${TOOLBAR.thumb}px;height:${TOOLBAR.thumb}px;
  margin-left:calc(${TOOLBAR.thumb}px / -2);transform:translateY(-50%);
  border-radius:50%;background:#FFFDF6;border:1.5px solid var(--accent);
  box-shadow:0 1px 3px rgba(90,70,30,.28);left:0%}
/* 五入口 */
.rd-tools .items{display:flex;justify-content:center;align-items:flex-start;gap:var(--uidgap,10px)}
.rd-tools .item{flex:0 0 auto;width:${TOOLBAR.itemW}px;display:flex;flex-direction:column;align-items:center;gap:3px;
  background:none;border:0;padding:2px 0;color:#5C4B32;
  font-size:${TOOLBAR.labelPx}px;line-height:1;-webkit-tap-highlight-color:transparent;
  transition:transform 120ms ease-out}
.rd-tools .item:active{transform:scale(.94)}
.rd-tools .item span{opacity:.85}
/* 电脑端：居中胶囊 */
@media (min-width:${TOOLBAR.wide}px){
  .rd-tools .top{left:50%;right:auto;transform:translate(-50%,var(--rd-hide-shift));
    width:${TOOLBAR.desktopTopW}px}
  .rd-tools.on .top{transform:translate(-50%,0)}
  .rd-tools .bot{left:50%;right:auto;transform:translate(-50%,var(--rd-hide-shift));
    width:${TOOLBAR.desktopBottomW}px}
  .rd-tools.on .bot{transform:translate(-50%,0)}
}
@media (prefers-reduced-motion: reduce){
  .rd-tools .bar,.rd-tools.on .bar{transition:opacity 120ms linear;transform:none}
}
`;
}

/**
 * @param {{doc?:Document, onAction?:(name:string)=>void, onInteract?:()=>void}} [opts]
 */
export function createToolbar(opts = {}) {
  const doc = opts.doc || document;
  if (!doc.getElementById(STYLE_ID)) {
    const st = doc.createElement('style');
    st.id = STYLE_ID;
    st.textContent = toolbarCss();
    doc.head.appendChild(st);
  }

  const wrap = doc.createElement('div');
  wrap.className = 'rd-tools';
  wrap.innerHTML =
    '<div class="bar top rd-glass">' +
    '  <div class="t-left"><span class="ico" id="rdCloud">' + svg('cloud', 19, '#5C4B32', 1.6) + '</span>' +
    '    <span class="t-title" id="rdTitle">书名</span></div>' +
    '  <div class="t-chap" id="rdChap">章节</div>' +
    '  <div class="t-right">' +
    '    <button class="ico" id="rdBookmark" aria-label="书签">' + svg('bookmark', 18, '#5C4B32', 1.7) + '</button>' +
    '    <button class="ico" id="rdMore" aria-label="更多">' + svg('more', 18, '#5C4B32', 1.7) + '</button>' +
    '  </div>' +
    '</div>' +
    '<div class="bar bot rd-glass">' +
    '  <div class="rdline"><span class="rtime" id="rdTime"></span>' +
    '    <span class="pcount" id="rdPcount"></span>' +
    '    <span class="rbatt" id="rdBatt"></span></div>' +
    '  <div class="prog"><div class="fill" id="rdFill"></div><div class="thumb" id="rdThumb"></div></div>' +
    '  <div class="items">' +
    '    <button class="item" data-act="toc">' + svg('list', TOOLBAR.iconPx) + '<span>目录</span></button>' +
    '    <button class="item" data-act="bright">' + svg('sun', TOOLBAR.iconPx) + '<span>亮度</span></button>' +
    '    <button class="item" data-act="turn">' + svg('pages', TOOLBAR.iconPx) + '<span>翻页</span></button>' +
    '    <button class="item" data-act="progress">' + svg('gauge', TOOLBAR.iconPx) + '<span>进度</span></button>' +
    '    <button class="item" data-act="settings">' + svg('gear', TOOLBAR.iconPx) + '<span>设置</span></button>' +
    '  </div>' +
    '</div>';
  doc.body.appendChild(wrap);

  const $ = (s) => wrap.querySelector(s);
  let clockTimer = 0;
  let clockOn = true;
  let batteryOn = true;
  let clock24On = true;
  let batteryRef = null;

  function paintClock() {
    const el = $('#rdTime');
    if (!el) return;
    if (!clockOn) { el.textContent = ''; el.style.display = 'none'; return; }
    el.style.display = '';
    const d = new Date();
    let h = d.getHours();
    if (!clock24On) { h = h % 12 || 12; }
    const mm = String(d.getMinutes()).padStart(2, '0');
    el.textContent = (clock24On ? String(h).padStart(2, '0') : String(h)) + ':' + mm;
  }

  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(paintClock, 60 * 1000);
    paintClock();
    // 对齐到整分再开始，避免显示滞后一分钟
    setTimeout(paintClock, (60 - new Date().getSeconds()) * 1000);
  }

  function paintBattery(info) {
    const el = $('#rdBatt');
    if (!el) return;
    if (!batteryOn || !info) { el.style.display = 'none'; el.textContent = ''; return; }
    el.style.display = '';
    const pct = Math.round((info.level || 0) * 100);
    el.innerHTML = '<span class="bolt">' + (info.charging ? '⚡' : '') + '</span>' + pct + '%';
  }

  function startBattery() {
    if (!navigator.getBattery) { paintBattery(null); return; }   // 读不到就不显示
    navigator.getBattery().then(function (b) {
      batteryRef = b;
      paintBattery(b);
      b.addEventListener('levelchange', function () { paintBattery(b); });
      b.addEventListener('chargingchange', function () { paintBattery(b); });
    }).catch(function () { paintBattery(null); });
  }

  let hideTimer = 0;
  let autoHideOn = true;
  let showChapterOn = true;
  let holdOn = false;   // 面板打开期间不许自动隐藏
  let visible = false;

  function isVisible() { return visible; }

  function clearTimer() { if (hideTimer) { clearTimeout(hideTimer); hideTimer = 0; } }

  function scheduleHide() {
    clearTimer();
    if (!visible || holdOn || !autoHideOn) return;   // 自动隐藏开关的消费方
    hideTimer = setTimeout(function () { hideTimer = 0; hide(); }, TOOLBAR.autoHideMs);
  }

  /** 任何互动都重置自动隐藏计时（规格：互动重置计时） */
  function bump() {
    if (!visible) return;
    scheduleHide();
    if (typeof opts.onInteract === 'function') opts.onInteract();
  }

  function show() {
    visible = true;
    wrap.classList.add('on');
    scheduleHide();
  }

  function hide() {
    visible = false;
    clearTimer();
    wrap.classList.remove('on');
  }

  function toggle() { if (visible) hide(); else show(); }

  /** 点栏本身：不隐藏，只重置计时 */
  wrap.addEventListener('pointerdown', function () { if (visible) scheduleHide(); });

  startClock();
  startBattery();

  wrap.querySelectorAll('.item').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      scheduleHide();
      if (typeof opts.onAction === 'function') opts.onAction(btn.dataset.act);
    });
  });
  $('#rdBookmark').addEventListener('click', function (e) { e.stopPropagation(); scheduleHide(); if (opts.onAction) opts.onAction('bookmark'); });
  $('#rdMore').addEventListener('click', function (e) { e.stopPropagation(); scheduleHide(); if (opts.onAction) opts.onAction('more'); });

  /**
   * @param {{title?:string, chapter?:string, progress?:number}} s
   */
  /** 时间显示开关 */
  function setClock(on) { clockOn = !!on; paintClock(); }
  /** 12/24 小时制 */
  function setClock24(on) { clock24On = !!on; paintClock(); }
  /** 电量显示开关 */
  function setBattery(on) { batteryOn = !!on; paintBattery(batteryRef); }

  /** 工具栏自动隐藏开关（关＝不自动隐藏） */
  function setAutoHide(on) {
    autoHideOn = !!on;
    if (!autoHideOn) clearTimer();
    else if (visible) scheduleHide();
  }

  /** 顶栏章节名显示开关 */
  function setShowChapter(on) {
    showChapterOn = !!on;
    const chap = $('.t-chap');
    if (chap) { chap.style.display = showChapterOn ? '' : 'none'; chap.textContent = showChapterOn ? chap.textContent : ''; }
  }

  function set(s) {
    if (!s) return;
    if (typeof s.title === 'string') $('#rdTitle').textContent = s.title;
    if (typeof s.chapter === 'string') { const chap = $('#rdChap'); if (chap && showChapterOn) chap.textContent = s.chapter; }
    if (typeof s.progressText === 'string') {
      const pc = $('#rdPcount');
      if (pc) { pc.textContent = s.progressText; pc.style.display = s.progressText ? '' : 'none'; }
    }
    if (typeof s.progress === 'number') {
      const p = Math.max(0, Math.min(1, Number(s.progress) || 0));
      const pct = (p * 100).toFixed(2) + '%';
      $('#rdFill').style.width = pct;
      $('#rdThumb').style.left = pct;
    }
  }

  /** 面板打开时调用 hold(true)：顶栏常驻；关闭面板后 hold(false) 恢复自动隐藏 */
  function hold(v) {
    holdOn = !!v;
    if (holdOn) clearTimer();
    else if (visible) scheduleHide();
  }

  return {
    el: wrap,
    show, hide, toggle, bump, set, hold, setAutoHide, setShowChapter,
    setClock, setClock24, setBattery,
    get visible() { return visible; },
    scheduleHide
  };
}
