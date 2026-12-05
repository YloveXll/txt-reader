/**
 * 同步进度弹窗 v3.7（手机端）——规格定稿 2026-12-05，Ren 验收。
 *
 * 本文件只负责「弹窗本身」：结构、样式、动画、手势、文案。
 * 同步判定（谁更靠前、什么时候弹）仍在 src/sync.js 与 app 里，规格 §0 明确不动。
 *
 * 所有数值来自规格，改动请先对规格：
 *  顶部圆角 44 / 阴影 0 -6px 30px rgba(0,0,0,.10) / 遮罩 rgba(20,26,20,.34)
 *  进场 550ms cubic-bezier(.32,.72,0,1)；内容组 delay 100ms + 340ms ease-out
 *  出场 280ms cubic-bezier(.5,0,.8,.4)；弹回 320ms
 *  呼吸 3.2s ease-in-out，升 45% / 落 55%，灯体 .36→1，扩散层峰值 .4
 *  拖动阈值 110px，或（>40px 且速度 >0.45px/ms）；向上橡皮筋 0.25；遮罩 340px 全透
 */

/* ---------------- 规格常量（供测试与预览页复用） ---------------- */

export const SPEC = {
  sheetRadius: 44,
  pad: { top: 20, x: 22, bottom: 16 },
  closeSize: 30,
  iconW: 52,
  iconH: 40,
  rowIcon: 34,
  primaryH: 50,
  secondaryH: 42,
  breatheMs: 3200,
  breathUp: 0.45,
  onlineWindowMs: 120 * 1000,
  heartbeatMs: 60 * 1000,
  dragClosePx: 110,
  dragFastPx: 40,
  dragFastV: 0.45,
  maskFadePx: 340,
  enterMs: 550,
  enterCurve: 'cubic-bezier(.32,.72,0,1)',
  contentDelayMs: 100,
  contentMs: 340,
  exitMs: 280,
  exitCurve: 'cubic-bezier(.5,0,.8,.4)',
  springMs: 320,
  toastMs: 320,
  toastHoldMs: 1900,
  hintLimit: 5
};

/* ---------------- 纯函数（node:test 直接测） ---------------- */

/** 相对时间：沿用阅读器现行规则（刚才 / X 分钟前 / X 小时前） */
export function relativeTime(ms, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - (Number(ms) || now)) / 60000));
  if (mins < 1) return '刚才';
  return mins < 60 ? mins + ' 分钟前' : Math.round(mins / 60) + ' 小时前';
}

/** 在线判定：对方 lastSeen 距今 < 120s */
export function isOnline(lastSeen, now = Date.now(), windowMs = SPEC.onlineWindowMs) {
  if (!lastSeen) return false;
  return now - Number(lastSeen) < windowMs;
}

/** 默认设备名：iOS → iPhone，Windows → Windows（PWA 读不到型号） */
export function defaultDeviceName(ua) {
  const s = String(ua || '');
  if (/iPhone|iPad|iPod/i.test(s)) return 'iPhone';
  if (/Windows/i.test(s)) return 'Windows';
  if (/Macintosh|Mac OS X/i.test(s)) return 'Mac';
  if (/Android/i.test(s)) return 'Android';
  return '这台设备';
}

/** 设备大类：决定图标（电脑 / 手机） */
export function deviceKind(ua) {
  const s = String(ua || '');
  if (/iPad|Tablet|Android/i.test(s)) return 'phone';
  if (/iPhone|iPod|Mobile/i.test(s)) return 'phone';
  return 'desktop';
}

/** 向上拖动橡皮筋：dy<0 时位移 = dy*0.25 */
export function rubberBand(dy) {
  const d = Number(dy) || 0;
  return d < 0 ? d * 0.25 : d;
}

/** 遮罩随下拖线性减弱，340px 全透 */
export function maskAlpha(dy, base = 0.34) {
  const d = Math.max(0, Number(dy) || 0);
  return Math.max(0, base * (1 - d / SPEC.maskFadePx));
}

/** 松手是否判定为关闭（留下） */
export function shouldCloseByDrag(dy, velocity) {
  const d = Math.max(0, Number(dy) || 0);
  if (d > SPEC.dragClosePx) return true;
  return d > SPEC.dragFastPx && Math.abs(Number(velocity) || 0) > SPEC.dragFastV;
}

/** 首次提示：前五次弹窗都出现 */
export function hintVisible(count) {
  return Number(count) < SPEC.hintLimit;
}

/** 在线/离线副文 */
export function statusText(online, lastSeen, now = Date.now()) {
  return online
    ? '在线 · ' + relativeTime(lastSeen, now) + '读到这里'
    : '离线 · 上次在线 ' + relativeTime(lastSeen, now);
}

/** 呼吸灯颜色与离线不透明度（v3.7 §4；单测直接断言这些值，防回归） */
export const DOT = {
  online: '#5CC471',
  offline: '#DD6A5F',
  offCoreOpacity: 0.6,
  offGlowOpacity: 0.18,
  glowBlur: 5,
  coreSize: 8,
  slotSize: 14
};

/* ---------------- 图标（线性，描边 2.4 / #111） ---------------- */

const ICON_PHONE = '<rect x="15" y="2" width="22" height="36" rx="5"/><line x1="22" y1="32" x2="30" y2="32"/>';
const ICON_DESKTOP = '<rect x="3" y="4" width="46" height="28" rx="4"/><line x1="18" y1="38" x2="34" y2="38"/><line x1="26" y1="32" x2="26" y2="38"/>';

/** 行内小图标：独立 viewBox，避免大图标缩到 34px 底座里变形 */
const SMALL_PHONE = '<rect x="6.2" y="2.2" width="7.6" height="13.6" rx="2"/><line x1="8.6" y1="13.2" x2="11.4" y2="13.2"/>';
const SMALL_DESKTOP = '<rect x="1.8" y="3.2" width="16.4" height="10.6" rx="1.6"/><line x1="6.6" y1="16.6" x2="13.4" y2="16.6"/><line x1="10" y1="13.8" x2="10" y2="16.6"/>';

function iconSvg(kind, size, color, stroke) {
  const body = kind === 'phone' ? ICON_PHONE : ICON_DESKTOP;
  return '<svg viewBox="0 0 52 40" width="' + size.w + '" height="' + size.h + '" fill="none" ' +
    'stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-linejoin="round">' +
    body + '</svg>';
}

function smallIconSvg(kind, size, color, stroke) {
  const body = kind === 'phone' ? SMALL_PHONE : SMALL_DESKTOP;
  return '<svg viewBox="0 0 20 20" width="' + size.w + '" height="' + size.h + '" fill="none" ' +
    'stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-linejoin="round">' +
    body + '</svg>';
}

/* ---------------- 样式（注入一次） ---------------- */

const STYLE_ID = 'rd-sync-sheet-style-v37';

/** 弹窗样式文本（导出供单测断言关键规则） */
export function sheetCss() {
  return `
.rdss{position:fixed;inset:0;z-index:80;display:none}
.rdss.on{display:block}
.rdss .mask{position:absolute;inset:0;background:rgba(20,26,20,.34);opacity:0;
  transition:opacity 380ms ${SPEC.enterCurve}}
.rdss .card{position:absolute;left:0;right:0;bottom:0;background:#fff;
  border-radius:${SPEC.sheetRadius}px ${SPEC.sheetRadius}px 0 0;
  box-shadow:0 -6px 30px rgba(0,0,0,.10);
  padding:${SPEC.pad.top}px ${SPEC.pad.x}px ${SPEC.pad.bottom}px;
  transform:translateY(103%);transition:transform ${SPEC.enterMs}ms ${SPEC.enterCurve};
  will-change:transform;font-family:"Microsoft YaHei UI",system-ui,-apple-system,sans-serif;
  -webkit-tap-highlight-color:transparent;touch-action:none}
.rdss .x{position:absolute;top:16px;right:16px;width:${SPEC.closeSize}px;height:${SPEC.closeSize}px;
  border-radius:50%;background:#F2F2F7;color:#8E8E93;font:14px/1 system-ui;border:0;
  display:flex;align-items:center;justify-content:center;padding:0}
.rdss .content{opacity:0;transform:translateY(9px);
  transition:opacity ${SPEC.contentMs}ms ease-out ${SPEC.contentDelayMs}ms,
             transform ${SPEC.contentMs}ms ease-out ${SPEC.contentDelayMs}ms}
.rdss.on .card{transform:translateY(0)}
.rdss.on .mask{opacity:1}
.rdss.on .content{opacity:1;transform:translateY(0)}
.rdss .bigicon{width:${SPEC.iconW}px;height:${SPEC.iconH}px;margin:6px auto 8px;display:block}
.rdss .title{font:700 20px/1.3 inherit;color:#111;letter-spacing:-.01em;text-align:center;
  margin:0;font-size:20px;font-weight:700}
.rdss .book{font-size:13px;line-height:1.4;color:#8E8E93;text-align:center;margin:6px 0 0;
  overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.rdss .rows{margin-top:14px;border-top:.5px solid #E9E9EC}
.rdss .row{display:flex;align-items:center;gap:10px;padding:11px 2px;
  border-bottom:.5px solid #E9E9EC;cursor:pointer;
  transition:background 120ms ease-out, transform 120ms ease-out}
.rdss .row.press{background:#F2F2F7;transform:scale(.99)}
.rdss .row .base{width:${SPEC.rowIcon}px;height:${SPEC.rowIcon}px;border-radius:10px;background:#F2F2F7;
  display:flex;align-items:center;justify-content:center;flex:none}
.rdss .row .col{min-width:0;flex:1}
.rdss .row .main{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600;color:#111}
.rdss .row .main .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.rdss .row .main .ch{white-space:nowrap;flex:none}
.rdss .row .sub{display:flex;align-items:center;gap:6px;font-size:12.5px;line-height:1.35;
  color:#8E8E93;margin-top:2px}
.rdss .badge{font-size:11.5px;font-weight:700;color:#1A9E46;background:#E6F7E9;
  padding:3px 8px;border-radius:999px;white-space:nowrap;flex:none}
.rdss .chev{margin-left:auto;font-size:17px;color:#C7C7CC;flex:none}
.rdss .primary{width:100%;height:${SPEC.primaryH}px;border-radius:999px;background:#111;color:#fff;
  font-size:16px;font-weight:600;border:0;margin-top:14px;
  transition:transform 120ms ease-out, filter 120ms ease-out}
.rdss .primary.press{transform:scale(.97);filter:brightness(1.15)}
.rdss .secondary{width:100%;height:${SPEC.secondaryH}px;border-radius:12px;background:transparent;
  color:#48484A;font-size:15px;border:0;margin-top:6px;
  transition:transform 120ms ease-out, background 120ms ease-out}
.rdss .secondary.press{transform:scale(.97);background:#F2F2F7}
.rdss .hint{height:18px;display:flex;align-items:center;gap:6px;
  font-size:12px;line-height:18px;color:#8E8E93;margin-top:2px}
.rdss .hint .hinttext{flex:1;min-width:0;text-align:center;white-space:nowrap;
  overflow:hidden;text-overflow:ellipsis}
.rdss .hint .kb{flex:none;white-space:nowrap;background:none;border:0;padding:0;
  font-size:12px;color:#48484A}
.rdss .dot{position:relative;width:14px;height:14px;flex:none;display:flex;align-items:center;justify-content:center}
.rdss .dot i{position:absolute;width:8px;height:8px;border-radius:50%;display:block}
.rdss .dot .glow{filter:blur(5px)}
@keyframes rdss-breathe{0%{opacity:.36}45%{opacity:1}100%{opacity:.36}}
@keyframes rdss-glow{0%{opacity:0}45%{opacity:.4}100%{opacity:0}}
.rdss .dot.on .core{background:${DOT.online};animation:rdss-breathe ${SPEC.breatheMs}ms ease-in-out infinite}
.rdss .dot.on .glow{background:${DOT.online};animation:rdss-glow ${SPEC.breatheMs}ms ease-in-out infinite}
/* 离线：红色静态灯（v3.7 §4 补漏——此前只有 .on 规则，离线灯完全不可见） */
.rdss .dot.off .core{background:${DOT.offline};animation:none;opacity:${DOT.offCoreOpacity}}
.rdss .dot.off .glow{background:${DOT.offline};animation:none;opacity:${DOT.offGlowOpacity}}
.rdss-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,16px);opacity:0;
  background:rgba(255,255,255,.62);backdrop-filter:blur(18px) saturate(180%);
  -webkit-backdrop-filter:blur(18px) saturate(180%);
  border:1px solid rgba(255,255,255,.55);box-shadow:0 8px 28px rgba(0,0,0,.16);
  border-radius:999px;padding:10px 18px;font-size:13.5px;font-weight:500;color:#111;
  z-index:90;pointer-events:none;
  transition:opacity ${SPEC.toastMs}ms ${SPEC.enterCurve}, transform ${SPEC.toastMs}ms ${SPEC.enterCurve}}
.rdss-toast.on{opacity:1;transform:translate(-50%,0)}
@media (prefers-reduced-motion: reduce){
  .rdss .card{transition:opacity 200ms linear}
  .rdss.on .card{opacity:1}
  .rdss .content{transition:opacity 200ms linear;transform:none}
  .rdss.on .content{opacity:1}
  .rdss .dot .core,.rdss .dot .glow{animation:none !important}
  .rdss .dot.on .core{opacity:.9}
  .rdss .dot.on .glow{opacity:.28}
}
`;
}

function ensureStyle() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const st = document.createElement('style');
  st.id = STYLE_ID;
  st.textContent = sheetCss();
  document.head.appendChild(st);
  document.head.appendChild(st);
}

/* ---------------- 弹窗 ---------------- */

/**
 * 创建（或复用）一个同步进度弹窗。
 * @param {{doc?: Document, now?: () => number}} [opts]
 */
export function createSyncSheet(opts = {}) {
  const doc = opts.doc || (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('需要 DOM 环境');
  ensureStyle();

  let root = null;
  let resolveFn = null;
  let openData = null;
  let dragState = null;
  let lastTarget = null;

  function build() {
    if (root) return root;
    root = doc.createElement('div');
    root.className = 'rdss';
    root.innerHTML =
      '<div class="mask"></div>' +
      '<div class="card">' +
      '  <button class="x" aria-label="关闭">✕</button>' +
      '  <div class="content">' +
      '    <div class="bigicon"></div>' +
      '    <p class="title"></p>' +
      '    <p class="book"></p>' +
      '    <div class="rows">' +
      '      <div class="row lead" role="button">' +
      '        <div class="base"></div>' +
      '        <div class="col"><div class="main"><span class="nm"></span><span class="ch"></span><span class="badge" hidden>最新</span></div>' +
      '          <div class="sub"><span class="dot"><i class="glow"></i><i class="core"></i></span><span class="sublabel"></span></div></div>' +
      '        <span class="chev">›</span>' +
      '      </div>' +
      '      <div class="row mine" role="button">' +
      '        <div class="base"></div>' +
      '        <div class="col"><div class="main"><span class="nm"></span><span class="ch"></span></div>' +
      '          <div class="sub"><span class="dot"><i class="glow"></i><i class="core"></i></span><span class="sublabel"></span></div></div>' +
      '        <span class="chev">›</span>' +
      '      </div>' +
      '    </div>' +
      '    <button class="primary"></button>' +
      '    <button class="secondary"></button>' +
      '    <div class="hint"><span class="hinttext"></span><button class="kb">知道了</button></div>' +
      '  </div>' +
      '</div>';
    doc.body.appendChild(root);

    const $ = (s) => root.querySelector(s);
    $('.x').addEventListener('click', () => finish('stay'));
    $('.mask').addEventListener('click', () => finish('stay'));
    $('.secondary').addEventListener('click', () => finish('stay'));
    $('.primary').addEventListener('click', () => finish('adopt'));
    $('.row.lead').addEventListener('click', () => finish('adopt'));
    $('.row.mine').addEventListener('click', () => finish('stay'));
    $('.hint .kb').addEventListener('click', (e) => {
      e.stopPropagation();
      $('.hint').style.visibility = 'hidden';
    });

    // pointerdown 即反馈（规格 §5）
    [['.primary', 'press'], ['.secondary', 'press'], ['.row.lead', 'press'], ['.row.mine', 'press']]
      .forEach(([sel, cls]) => {
        const el = $(sel);
        el.addEventListener('pointerdown', () => el.classList.add(cls));
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
          el.addEventListener(ev, () => el.classList.remove(cls)));
      });

    // 拖动：起拖区 = 卡片顶部空白与标题区（行/按钮/× 除外）
    const card = $('.card');
    card.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.row, .primary, .secondary, .x, .hint')) return;
      startDrag(e, card, $('.mask'));
    });

    return root;
  }

  function startDrag(e, card, mask) {
    const base = currentTranslateY(card);
    dragState = {
      id: e.pointerId, y0: e.clientY, base: base, dy: 0,
      lastY: e.clientY, lastT: Date.now(), v: 0, card: card, mask: mask
    };
    card.style.transition = 'none';
    mask.style.transition = 'none';
    try { card.setPointerCapture(e.pointerId); } catch (err) {}

    const onMove = (ev) => {
      if (!dragState || ev.pointerId !== dragState.id) return;
      const raw = ev.clientY - dragState.y0;
      const dy = Math.max(0, raw) + rubberBand(Math.min(0, raw));
      dragState.dy = dy;
      const dt = Date.now() - dragState.lastT;
      if (dt > 0) dragState.v = (ev.clientY - dragState.lastY) / dt;
      dragState.lastY = ev.clientY; dragState.lastT = Date.now();
      card.style.transform = 'translateY(' + (dragState.base + dy) + 'px)';
      mask.style.opacity = String(maskAlpha(dy) / 0.34);
    };
    const onUp = (ev) => {
      if (!dragState || ev.pointerId !== dragState.id) return;
      const st = dragState;
      dragState = null;
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerup', onUp);
      card.removeEventListener('pointercancel', onUp);
      try { card.releasePointerCapture(st.id); } catch (err) {}
      card.style.transition = 'transform ' + SPEC.springMs + 'ms ' + SPEC.enterCurve;
      mask.style.transition = 'opacity ' + SPEC.springMs + 'ms ' + SPEC.enterCurve;
      if (shouldCloseByDrag(st.dy, st.v)) {
        card.style.transform = 'translateY(103%)';
        mask.style.opacity = '0';
        setTimeout(() => finish('stay'), SPEC.exitMs);
      } else {
        card.style.transform = 'translateY(0)';
        mask.style.opacity = '1';
      }
    };
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerup', onUp);
    card.addEventListener('pointercancel', onUp);
  }

  function currentTranslateY(el) {
    const tr = getComputedStyle(el).transform;
    if (!tr || tr === 'none') return 0;
    const m = tr.match(/matrix\(([^)]+)\)/);
    if (!m) return 0;
    const parts = m[1].split(',').map((x) => parseFloat(x));
    return parts.length >= 6 ? parts[5] : 0;
  }

  function finish(result) {
    if (!resolveFn) return;
    const resolve = resolveFn;
    resolveFn = null;
    const card = root.querySelector('.card');
    const mask = root.querySelector('.mask');
    card.style.transition = 'transform ' + SPEC.exitMs + 'ms ' + SPEC.exitCurve;
    mask.style.transition = 'opacity ' + SPEC.exitMs + 'ms ' + SPEC.exitCurve;
    card.style.transform = 'translateY(103%)';
    mask.style.opacity = '0';
    setTimeout(() => {
      root.classList.remove('on');
      card.style.transition = '';
      mask.style.transition = '';
      card.style.transform = '';
      mask.style.opacity = '';
    }, SPEC.exitMs);
    resolve(result);
  }

  /**
   * @param {{
   *   bookTitle: string,
   *   lead: {name:string, kind:'phone'|'desktop', chapter:number, lastSeen:number, online?:boolean},
   *   me: {name:string, kind:string, chapter:number},
   *   hintCount: number,
   *   now?: number
   * }} data
   * @returns {Promise<'adopt'|'stay'>}
   */
  function open(data) {
    build();
    openData = data;
    const now = data.now || (opts.now ? opts.now() : Date.now());
    const $ = (s) => root.querySelector(s);

    // 兼容旧字段 lead/me，新写法 remote/me + farther
    const remote = data.remote || data.lead || {};
    const me = data.me || {};
    const farther = data.farther === 'local' ? 'local' : (data.farther === 'remote' ? 'remote' : 'remote');
    const farRow = farther === 'local' ? 'mine' : 'lead';
    const farDev = farther === 'local' ? me : remote;

    const online = remote.online !== undefined ? remote.online : isOnline(remote.lastSeen, now);

    // 顶部图标与标题跟随「领先的那台设备」，但两行数据各填各的（修复包 v1 · A2）
    $('.bigicon').innerHTML = iconSvg(farDev.kind === 'desktop' ? 'desktop' : 'phone',
      { w: SPEC.iconW, h: SPEC.iconH }, '#111', 2.4);
    $('.title').textContent = (farDev.name || '') + '上的进度更新';
    $('.book').textContent = data.bookTitle || '';

    const fillRow = (row, dev, isRemote) => {
      row.querySelector('.base').innerHTML =
        smallIconSvg(dev.kind === 'desktop' ? 'desktop' : 'phone', { w: 20, h: 20 }, '#3A3A3C', 1.7);
      row.querySelector('.nm').textContent = dev.name || '';
      row.querySelector('.ch').textContent = ' · 第 ' + ((Number(dev.chapter) || 0) + 1) + ' 章';
      const dot = row.querySelector('.dot');
      if (isRemote) {
        row.querySelector('.sublabel').textContent = statusText(online, remote.lastSeen, now);
        dot.className = 'dot ' + (online ? 'on' : 'off');
      } else {
        // 本机永远在线（v3.7 §4 裁定）
        row.querySelector('.sublabel').textContent = '这台设备 · 你现在停在这里';
        dot.className = 'dot on';
      }
    };

    const leadRow = $('.row.lead');
    const mineRow = $('.row.mine');
    fillRow(leadRow, remote, true);      // 第一行恒为远端设备
    fillRow(mineRow, me, false);         // 第二行恒为本机

    // 「最新」徽标只跟随位置更靠前的那一行，不改变行内数据
    const badge = $('.badge');
    badge.hidden = false;
    (farRow === 'mine' ? mineRow : leadRow).querySelector('.main').appendChild(badge);

    // 修复包 v1 · 第 9 项：按钮文案与点击动作用**同一个 target**，不许各算各的
    const targetChapter = data.target && typeof data.target.chapterIndex === 'number'
      ? data.target.chapterIndex
      : (Number(farDev.chapter) || 0);
    const myChapter = (Number(me.chapter) || 0) + 1;
    $('.primary').textContent = '接着读第 ' + (targetChapter + 1) + ' 章';
    $('.secondary').textContent = '就停在第 ' + myChapter + ' 章';

    const hintEl = $('.hint');
    hintEl.querySelector('.hinttext').textContent =
      '现在显示的是默认名，可在「设置 · 设备名称」里改成你的设备名';
    if (hintVisible(data.hintCount)) {
      hintEl.style.visibility = 'visible';
      hintEl.querySelector('.kb').style.display = '';
    } else {
      hintEl.style.visibility = 'hidden';
    }

    root.classList.add('on');
    lastTarget = data.target || null;
    return new Promise((resolve) => { resolveFn = resolve; });
  }

  function close() { finish('stay'); }

  return { open, close, get element() { return root; }, get data() { return openData; }, get target() { return lastTarget; } };
}

/* ---------------- 玻璃 toast ---------------- */

let toastEl = null;
let toastTimer = 0;

export function showToast(text, opts = {}) {
  if (typeof document === 'undefined') return;
  ensureStyle();
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'rdss-toast';
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = text;
  void toastEl.offsetWidth;
  toastEl.classList.add('on');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('on');
    toastTimer = 0;
  }, opts.hold || SPEC.toastHoldMs);
}
