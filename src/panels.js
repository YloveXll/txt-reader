/**
 * 底部面板组（UI 第二批）：亮度 / 翻页 / 进度 / 目录。
 *
 * 统一外壳：底部升起的大面板（顶部留 64px、圆角 28px、纸色 #FBF7EC）、抓手条、遮罩。
 * 四个面板的内容按 Ren 原型数值实现；开关复用 src/switch.js，滑杆复用 src/slider.js。
 */

import { createDroplet } from './slider.js';
import { createSwitch } from './switch.js';
import { showToast } from './syncdlg.js';
import { initGlass, refreshGlass } from './glass.js';

export const PANEL = {
  topGap: 64,
  radius: 28,
  paper: '#FBF7EC',
  grabber: { w: 40, h: 4, color: 'rgba(90,70,30,.25)' },
  mask: 'rgba(20,26,20,.34)',
  margin: 12,
  floatWidthPx: 440,
  floatBottom: 92,
  enterMs: 380,
  exitMs: 240,
  curve: 'cubic-bezier(.32,.72,0,1)',
  eyeTint: 'rgba(255,166,66,0.14)',
  brightDim: 0.55,
  simMs: 700,
  simRotateMobile: 42,
  simRotateDesktop: 30,
  simFromBrightness: 0.8
};

const STYLE_ID = 'rd-panel-style-v1';

export function panelCss() {
  return `
.rdp{position:fixed;inset:0;z-index:60;display:none}
.rdp.on{display:block}
.rdp .mask{position:absolute;inset:0;background:${PANEL.mask};opacity:0;
  transition:opacity ${PANEL.enterMs}ms ${PANEL.curve}}
.rdp.on .mask{opacity:1}
.rdp .sheet{position:absolute;left:0;right:0;bottom:0;top:${PANEL.topGap}px;
  background:${PANEL.paper};border-radius:${PANEL.radius}px ${PANEL.radius}px 0 0;
  transform:translateY(100%);transition:transform ${PANEL.enterMs}ms ${PANEL.curve};
  display:flex;flex-direction:column;overflow:hidden;
  font-family:"Microsoft YaHei UI","PingFang SC",system-ui,sans-serif;color:#3A3226}
.rdp.on .sheet{transform:translateY(0)}
.rdp.closing .sheet{transform:translateY(100%);transition:transform ${PANEL.exitMs}ms ${PANEL.curve}}
.rdp .grab{padding:8px 0 6px;display:flex;justify-content:center;cursor:grab;touch-action:none}
.rdp .grab i{display:block;width:${PANEL.grabber.w}px;height:${PANEL.grabber.h}px;border-radius:2px;
  background:${PANEL.grabber.color}}
.rdp .head{padding:2px 20px 10px;display:flex;align-items:baseline;gap:10px}
.rdp .head h2{margin:0;font-size:17px;font-weight:700}
.rdp .head .sub{font-size:12px;color:#8A7C63}
.rdp .body,.rdp .bodycustom{flex:1;min-height:0;display:flex;flex-direction:column;padding-left:34px !important;padding-right:34px !important;
  overflow:auto;padding:4px 20px calc(20px + env(safe-area-inset-bottom,0px));
  -webkit-overflow-scrolling:touch}
.rdp .row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:.5px solid rgba(120,95,50,.14)}
.rdp .row:last-child{border-bottom:0}
.rdp .row .k{font-size:15px;flex:none}
.rdp .row .v{margin-left:auto;font-size:13px;color:#8A7C63;font-variant-numeric:tabular-nums}
.rdp .seg{display:flex;gap:6px;flex:1;flex-wrap:wrap}
.rdp .seg button{padding:7px 12px;border:1px solid rgba(120,95,50,.3);background:transparent;
  color:#3A3226;border-radius:9px;font-size:13.5px;white-space:nowrap;
  transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 120ms}
.rdp .seg button.on{background:rgba(176,141,79,.18);border-color:#B08D4F;color:#6B5326;font-weight:600}
.rdp .seg button:active{transform:scale(.97);background:rgba(120,95,50,.10)}
.rdp .big{font-size:44px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;
  color:#3A3226;letter-spacing:-.02em}
.rdp .chap{font-size:14px;color:#8A7C63;margin-top:6px}
.rdp .btns{display:flex;gap:10px;margin-top:14px}
.rdp .btns button{flex:1;height:44px;border-radius:12px;border:1px solid rgba(120,95,50,.3);
  background:rgba(255,255,255,.5);color:#3A3226;font-size:14.5px;
  transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 120ms}
.rdp .btns button:active{transform:scale(.97);background:rgba(120,95,50,.12)}
/* 目录面板 */
.rdp .tabs{display:flex;gap:18px;padding:0 20px 8px;border-bottom:.5px solid rgba(120,95,50,.14)}
.rdp .tabs button{background:none;border:0;padding:6px 0;font-size:15px;color:#8A7C63;position:relative}
.rdp .tabs button.on{color:#3A3226;font-weight:700}
.rdp .tabs button.on::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;
  background:#B08D4F;border-radius:1px}
.rdp .search{margin:10px 20px;display:flex;align-items:center;gap:8px;height:36px;padding:0 12px;
  border-radius:10px;background:rgba(120,95,50,.08);color:#8A7C63;font-size:13.5px}
.rdp .toclist{flex:1;min-height:0;overflow:auto;padding:0 12px calc(16px + env(safe-area-inset-bottom,0px))}
.rdp .vol{padding:10px 8px 4px;font-size:12.5px;color:#8A7C63}
.rdp .ch{display:flex;align-items:center;gap:10px;padding:11px 8px;border-radius:10px;font-size:14.5px;
  transition:background-color 120ms,transform 120ms cubic-bezier(0.23,1,0.32,1)}
.rdp .ch:active{background:rgba(120,95,50,.10);transform:scale(.99)}
.rdp .ch.read{color:#A99C82}
.rdp .ch.cur{background:rgba(176,141,79,.16);font-weight:700}
.rdp .ch .n{width:26px;flex:none;color:#A99C82;font-size:12px;font-variant-numeric:tabular-nums}
.rdp .ch .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rdp .ch .tag{flex:none;font-size:11px;font-weight:600;color:#FFF;background:#B08D4F;
  padding:2px 7px;border-radius:999px}
.rdp .ch .bm{flex:none;color:#B08D4F;font-size:13px}
/* 修复：亮度/翻页/进度是「悬浮玻璃卡」，只有目录是大 sheet */
.rdpf{position:fixed;inset:0;z-index:62;display:none}
.rdpf.on{display:block}
.rdpf .clicker{position:absolute;inset:0;background:transparent}
.rdpf .card{position:absolute;left:${PANEL.margin}px;right:${PANEL.margin}px;
  bottom:calc(env(safe-area-inset-bottom,0px) + ${PANEL.floatBottom}px);
  border-radius:22px;padding:16px 18px 14px;box-sizing:border-box;
  opacity:0;transform:translateY(14px) scale(.98);transform-origin:bottom center;
  transition:opacity ${PANEL.enterMs}ms ${PANEL.curve}, transform ${PANEL.enterMs}ms ${PANEL.curve}}
.rdpf.on .card{opacity:1;transform:translateY(0) scale(1)}
.rdpf .ttl{font-size:15px;font-weight:700;color:#3A3226;margin:0 0 10px}
.rdpf .row{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:.5px solid rgba(120,95,50,.12)}
.rdpf .row:last-child{border-bottom:0}
.rdpf .row .k{font-size:14.5px;color:#3A3226;flex:none}
.rdpf .row .v{margin-left:auto;font-size:13px;color:#6E5F49;font-variant-numeric:tabular-nums}
.rdpf .seg{display:flex;gap:6px;flex:1;flex-wrap:wrap}
.rdpf .seg button{padding:6px 11px;border:1px solid rgba(120,95,50,.3);background:rgba(255,255,255,.35);
  color:#3A3226;border-radius:9px;font-size:13px;white-space:nowrap;
  transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 120ms}
.rdpf .seg button.on{background:rgba(176,141,79,.22);border-color:#B08D4F;color:#5B4420;font-weight:600}
.rdpf .seg button:active{transform:scale(.97)}
.rdpf .big{font-size:38px;font-weight:700;line-height:1;color:#3A3226;font-variant-numeric:tabular-nums}
.rdpf .chap{font-size:13px;color:#6E5F49;margin-top:4px}
.rdpf .btns{display:flex;gap:8px;margin-top:10px}
.rdpf .btns button{flex:1;height:40px;border-radius:11px;border:1px solid rgba(120,95,50,.28);
  background:rgba(255,255,255,.4);color:#3A3226;font-size:14px;
  transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 120ms}
.rdpf .btns button:active{transform:scale(.97);background:rgba(120,95,50,.12)}
@media (min-width:900px){
  .rdpf .card{left:50%;right:auto;width:560px;margin-left:-280px}
}
/* v0.11.2 长相类返工：面板更宽更紧、玻璃均匀、行内小字、滑杆两端图标 */
.rdpf .card{display:flex;flex-direction:column;
  background:rgba(252,248,240,.93);
  -webkit-backdrop-filter:blur(20px) saturate(170%);
  backdrop-filter:blur(20px) saturate(170%);
  max-height:calc(100dvh - 210px);overflow:hidden}
.rdpf .fbody{display:flex;flex-direction:column;min-height:0;overflow:auto;
  -webkit-overflow-scrolling:touch}
.rdpf .ttl{margin:0 0 6px}
.rdpf .row{padding:7px 0;align-items:flex-start}
.rdpf .row .col{display:flex;flex-direction:column;flex:1;min-width:0;gap:3px}
.rdpf .row .line{display:flex;align-items:center;gap:12px}
.rdpf .row .sub{font-size:11.5px;line-height:15px;color:#7A6C55}
.rdpf .sunrow{display:flex;align-items:center;gap:10px;padding:2px 0 4px}
.rdpf .sunrow .ic{flex:none;display:flex;align-items:center;color:#8A7C63}
.rdpf .sunrow .rd-drop-track{flex:1}
.rdpf .big{font-size:34px}
.rdpf .btns{margin-top:8px}
@media (min-width:900px){
  .rdpf .card{width:560px;margin-left:-280px;padding:16px 20px 18px}
  .rdpf .row{padding:6px 0}
  .rdpf .big{font-size:36px}
}
/* 亮度遮罩与护眼层（作用于整页） */
#rd-dim{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:35;
  transition:opacity 160ms ease-out}
#rd-eye{position:fixed;inset:0;background:${PANEL.eyeTint};mix-blend-mode:multiply;
  pointer-events:none;z-index:34;display:none}
`;
}

export function ensurePanelCss(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = panelCss();
  doc.head.appendChild(st);
}

/** 亮度 → 遮罩不透明度：(1 - v) * 0.55 */
export function dimOpacity(brightness) {
  const v = Math.max(0, Math.min(1, Number(brightness)));
  return (1 - v) * PANEL.brightDim;
}

/* ---------------- 外壳 ---------------- */

/** 亮度两端的小/大太阳图标（同一套线条语言） */
export function sunIcon(size) {
  const rays = '<path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/>';
  return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" ' +
    'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="4.2"/>' + rays + '</svg>';
}

/** 一行「标签 + 开关 + 下方小字说明」 */
function switchRow(o) {
  const doc = o.doc;
  const row = doc.createElement('div');
  row.className = 'row';
  const col = doc.createElement('div');
  col.className = 'col';
  const line = doc.createElement('div');
  line.className = 'line';
  const k = doc.createElement('span');
  k.className = 'k';
  k.textContent = o.label;
  const wrap = doc.createElement('span');
  wrap.style.marginLeft = 'auto';
  wrap.appendChild(createSwitch({ doc, on: !!o.on, onChange: o.onChange }).el);
  line.appendChild(k);
  line.appendChild(wrap);
  col.appendChild(line);
  if (o.sub) {
    const sub = doc.createElement('div');
    sub.className = 'sub';
    sub.textContent = o.sub;
    col.appendChild(sub);
  }
  row.appendChild(col);
  return row;
}

export function createPanels(opts = {}) {
  const doc = opts.doc || document;
  ensurePanelCss(doc);

  // 整页遮罩层：变暗 + 护眼
  let dimEl = doc.getElementById('rd-dim');
  if (!dimEl) {
    dimEl = doc.createElement('div');
    dimEl.id = 'rd-dim';
    doc.body.appendChild(dimEl);
  }
  let eyeEl = doc.getElementById('rd-eye');
  if (!eyeEl) {
    eyeEl = doc.createElement('div');
    eyeEl.id = 'rd-eye';
    doc.body.appendChild(eyeEl);
  }

  const root = doc.createElement('div');
  root.className = 'rdp';
  root.innerHTML =
    '<div class="mask"></div>' +
    '<div class="sheet">' +
    '  <div class="grab"><i></i></div>' +
    '  <div class="head"><h2></h2><span class="sub"></span></div>' +
    '  <div class="bodycustom"></div>' +
    '</div>';
  doc.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  let closer = null;

  function open(title, sub, build) {
    $('.head h2').textContent = title;
    $('.head .sub').textContent = sub || '';
    const body = $('.bodycustom');
    body.textContent = '';
    body.classList.add('body');
    build(body);
    root.classList.remove('closing');
    root.classList.add('on');
    closer = function () { close(); };
  }

  function close() {
    if (!root.classList.contains('on')) return;
    root.classList.add('closing');
    setTimeout(function () {
      root.classList.remove('on', 'closing');
    }, PANEL.exitMs);
  }

  $('.mask').addEventListener('click', close);

  // 抓手向下拖关闭
  const grab = $('.grab');
  grab.addEventListener('pointerdown', function (e) {
    const y0 = e.clientY;
    try { grab.setPointerCapture(e.pointerId); } catch (err) {}
    const move = function (ev) { if (ev.clientY - y0 > 60) { close(); cleanup(); } };
    const cleanup = function () {
      grab.removeEventListener('pointermove', move);
      grab.removeEventListener('pointerup', cleanup);
      grab.removeEventListener('pointercancel', cleanup);
    };
    grab.addEventListener('pointermove', move);
    grab.addEventListener('pointerup', cleanup);
    grab.addEventListener('pointercancel', cleanup);
  });

  /* ---------- 面板 1：亮度 ---------- */
  function openBrightness(state, handlers) {
    openFloat('亮度设置', function (body) {
      const head = doc.createElement('div');
      head.className = 'row';
      const k = doc.createElement('span');
      k.className = 'k';
      k.textContent = '亮度';
      const v = doc.createElement('span');
      v.className = 'v';
      v.textContent = Math.round(state.brightness * 100) + '%';
      head.appendChild(k);
      head.appendChild(v);
      body.appendChild(head);

      // 滑杆两侧：左小太阳、右大太阳（定版原型有）
      const sunRow = doc.createElement('div');
      sunRow.className = 'sunrow';
      const icL = doc.createElement('span');
      icL.className = 'ic';
      icL.innerHTML = sunIcon(15);
      const icR = doc.createElement('span');
      icR.className = 'ic';
      icR.innerHTML = sunIcon(20);

      const slider = createDroplet({
        doc,
        value: state.brightness,
        onInput: function (val) {
          v.textContent = Math.round(val * 100) + '%';
          handlers.setBrightness(val);
        }
      });
      slider.el.__rdDrop = slider;
      if (state.brightLock) {
        slider.el.style.pointerEvents = 'none';
        slider.el.style.opacity = '0.55';
      }
      sunRow.appendChild(icL);
      sunRow.appendChild(slider.el);
      sunRow.appendChild(icR);
      body.appendChild(sunRow);

      body.appendChild(switchRow({
        doc,
        label: '锁定亮度',
        sub: '开启后锁定当前亮度，滑杆不可拖动',
        on: !!state.brightLock,
        onChange: function (on) {
          handlers.setBrightLock(on);
          slider.el.style.pointerEvents = on ? 'none' : '';
          slider.el.style.opacity = on ? '0.55' : '1';
        }
      }));

      body.appendChild(switchRow({
        doc,
        label: '护眼暖色',
        sub: '给页面加一层暖色，夜里看不刺眼',
        on: !!state.eye,
        onChange: function (on) { handlers.setEye(on); }
      }));
    });
  }

  /* ---------- 面板 2：翻页 ---------- */
  function openFlip(state, handlers) {
    openFloat('翻页', function (body) {
      const modeRow = doc.createElement('div');
      modeRow.className = 'row';
      modeRow.style.alignItems = 'flex-start';
      const mk = doc.createElement('span');
      mk.className = 'k';
      mk.textContent = '方式';
      const seg = doc.createElement('div');
      seg.className = 'seg';
      const modes = [['slide', '滑动'], ['sim', '仿真'], ['fade', '淡入'], ['none', '无动画']];
      const btns = modes.map(function (pair) {
        const b = doc.createElement('button');
        b.textContent = pair[1];
        if (state.flipMode === pair[0]) b.classList.add('on');
        b.addEventListener('click', function () {
          btns.forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          handlers.setFlipMode(pair[0]);
        });
        seg.appendChild(b);
        return b;
      });
      modeRow.appendChild(mk);
      modeRow.appendChild(seg);
      body.appendChild(modeRow);

      const tapRow = doc.createElement('div');
      tapRow.className = 'row';
      const tk = doc.createElement('span');
      tk.className = 'k';
      tk.textContent = '点击翻页';
      const tWrap = doc.createElement('span');
      tWrap.style.marginLeft = 'auto';
      tWrap.appendChild(createSwitch({ doc, on: state.tapTurn, onChange: handlers.setTapTurn }).el);
      tapRow.appendChild(tk);
      tapRow.appendChild(tWrap);
      body.appendChild(tapRow);

      const swipeRow = doc.createElement('div');
      swipeRow.className = 'row';
      const sk = doc.createElement('span');
      sk.className = 'k';
      sk.textContent = '滑动手势翻页';
      const sWrap = doc.createElement('span');
      sWrap.style.marginLeft = 'auto';
      sWrap.appendChild(createSwitch({ doc, on: state.swipeTurn, onChange: handlers.setSwipeTurn }).el);
      swipeRow.appendChild(sk);
      swipeRow.appendChild(sWrap);
      body.appendChild(swipeRow);
    });
  }

  /* ---------- 面板 3：进度 ---------- */
  function openProgress(state, handlers) {
    openFloat('进度', function (body) {
      const big = doc.createElement('div');
      big.className = 'big';
      big.textContent = Math.round(state.progress * 100) + '%';
      const chap = doc.createElement('div');
      chap.className = 'chap';
      chap.textContent = state.chapterName || '';
      body.appendChild(big);
      body.appendChild(chap);

      const syncText = function (v) {
        big.textContent = Math.round(v * 100) + '%';
        const name = handlers.chapterNameAt ? handlers.chapterNameAt(v) : '';
        if (name) chap.textContent = name;
      };

      const slider = createDroplet({
        doc,
        value: state.progress,
        onInput: function (val) { syncText(val); },
        onChange: function (val) {
          handlers.seekRatio(val);
          syncText(val);
        }
      });
      slider.el.__rdDrop = slider;
      body.appendChild(slider.el);

      const btns = doc.createElement('div');
      btns.className = 'btns';
      const prev = doc.createElement('button');
      prev.textContent = '上一章';
      prev.addEventListener('click', function () {
        handlers.prevChapter();
        setTimeout(function () { if (slider.el.__rdDrop) slider.el.__rdDrop.refresh(); }, 80);
      });
      const next = doc.createElement('button');
      next.textContent = '下一章';
      next.addEventListener('click', function () {
        handlers.nextChapter();
        setTimeout(function () { if (slider.el.__rdDrop) slider.el.__rdDrop.refresh(); }, 80);
      });
      btns.appendChild(prev);
      btns.appendChild(next);
      body.appendChild(btns);

      const modeRow = doc.createElement('div');
      modeRow.className = 'row';
      modeRow.style.alignItems = 'flex-start';
      const mk = doc.createElement('span');
      mk.className = 'k';
      mk.textContent = '底部显示';
      const seg = doc.createElement('div');
      seg.className = 'seg';
      const modes = [['page', '页码'], ['percent', '百分比'], ['both', '两者'], ['hidden', '隐藏']];
      const bs = modes.map(function (pair) {
        const b = doc.createElement('button');
        b.textContent = pair[1];
        if (state.progressMode === pair[0]) b.classList.add('on');
        b.addEventListener('click', function () {
          bs.forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          handlers.setProgressMode(pair[0]);
        });
        seg.appendChild(b);
        return b;
      });
      modeRow.appendChild(mk);
      modeRow.appendChild(seg);
      body.appendChild(modeRow);
    });
  }

  /* ---------- 悬浮玻璃面板（亮度/翻页/进度） ---------- */
  const floatRoot = doc.createElement('div');
  floatRoot.className = 'rdpf';
  floatRoot.innerHTML = '<div class="clicker"></div><div class="card rd-glass"><p class="ttl"></p><div class="fbody"></div></div>';
  doc.body.appendChild(floatRoot);
  const $f = (s) => floatRoot.querySelector(s);
  let floatGlassReady = false;

  function openFloat(title, build) {
    $f('.ttl').textContent = title;
    const body = $f('.fbody');
    body.textContent = '';
    build(body);
    floatRoot.classList.add('on');
    // 玻璃在可见后初始化（Chromium 上走 B 档折射），只做一次
    if (!floatGlassReady) {
      try { initGlass({ root: floatRoot }); } catch (e) {}
      floatGlassReady = true;
    }
    // 面板尺寸/位置变了要重算折射，否则超出现有滤镜区域的部分看起来没磨砂
    setTimeout(function () {
      try { refreshGlass(floatRoot.querySelector('.card')); } catch (e) {}
    }, 60);
    // 面板展开动画落定后按真实几何重画滑钮（修「重开面板圆点回零」）
    setTimeout(function () {
      const drops = floatRoot.querySelectorAll('.rd-drop-track');
      Array.prototype.forEach.call(drops, function (el) {
        if (el.__rdDrop && typeof el.__rdDrop.refresh === 'function') el.__rdDrop.refresh();
      });
    }, PANEL.enterMs + 60);
  }

  function closeFloat() {
    floatRoot.classList.remove('on');
  }

  $f('.clicker').addEventListener('click', closeFloat);

  /* ---------- 面板 4：目录 ---------- */
  function openToc(state, handlers) {
    open('目录', '', function (body) {
      // 标题行：书名 + 作者 + 共 N 章
      const t = doc.createElement('div');
      t.className = 'row';
      const name = doc.createElement('span');
      name.className = 'k';
      name.textContent = state.bookName || '这本书';
      const meta = doc.createElement('span');
      meta.className = 'v';
      meta.textContent = (state.author ? state.author + ' · ' : '') + '共 ' + state.chapterCount + ' 章';
      t.appendChild(name);
      t.appendChild(meta);
      body.appendChild(t);

      // 页签（目录 / 书签）
      const tabs = doc.createElement('div');
      tabs.className = 'tabs';
      const tabToc = doc.createElement('button');
      tabToc.textContent = '目录';
      tabToc.className = 'on';
      const tabBm = doc.createElement('button');
      tabBm.textContent = '书签';
      tabs.appendChild(tabToc);
      tabs.appendChild(tabBm);
      body.appendChild(tabs);

      // 搜索框（本批只做装饰占位）
      const search = doc.createElement('div');
      search.className = 'search';
      search.textContent = '搜索章节（后续批次开放）';
      body.appendChild(search);

      const list = doc.createElement('div');
      list.className = 'toclist';
      body.appendChild(list);

      let onlyBm = false;
      function render() {
        list.textContent = '';
        let curVol = null;
        state.chapters.forEach(function (ch, i) {
          const isBm = state.bookmarks && state.bookmarks.has(i);
          if (onlyBm && !isBm) return;
          const vol = ch.vol || '未分部';
          if (vol !== curVol && !onlyBm) {
            curVol = vol;
            const vh = doc.createElement('div');
            vh.className = 'vol';
            vh.textContent = vol;
            list.appendChild(vh);
          }
          const row = doc.createElement('div');
          row.className = 'ch' + (i === state.current ? ' cur' : (i < state.current ? ' read' : ''));
          const n = doc.createElement('span');
          n.className = 'n';
          n.textContent = String(i + 1);
          const tt = doc.createElement('span');
          tt.className = 't';
          tt.textContent = ch.title;
          row.appendChild(n);
          row.appendChild(tt);
          if (isBm) {
            const bm = doc.createElement('span');
            bm.className = 'bm';
            bm.textContent = '🔖';
            row.appendChild(bm);
          }
          if (i === state.current) {
            const tag = doc.createElement('span');
            tag.className = 'tag';
            tag.textContent = '在读';
            row.appendChild(tag);
          }
          row.addEventListener('click', function () {
            handlers.jumpChapter(i);
            close();
          });
          list.appendChild(row);
        });
        if (!list.childElementCount) {
          const empty = doc.createElement('div');
          empty.className = 'vol';
          empty.textContent = '还没有书签';
          list.appendChild(empty);
        }
      }
      tabToc.addEventListener('click', function () {
        onlyBm = false; tabToc.classList.add('on'); tabBm.classList.remove('on'); render();
      });
      tabBm.addEventListener('click', function () {
        onlyBm = true; tabBm.classList.add('on'); tabToc.classList.remove('on'); render();
      });
      render();
      // 打开后滚到当前章
      setTimeout(function () {
        const cur = list.querySelector('.ch.cur');
        if (cur) { try { cur.scrollIntoView({ block: 'center' }); } catch (e) { cur.scrollIntoView(); } }
      }, 40);
    });
  }

  return {
    el: root,
    openBrightness, openFlip, openProgress, openToc,
    close: function () { close(); closeFloat(); },
    closeFloat,
    applyDim: function (brightness) { dimEl.style.opacity = String(dimOpacity(brightness)); },
    applyEye: function (on) { eyeEl.style.display = on ? 'block' : 'none'; }
  };
}

/** 翻页后的小提示（沿用同步弹窗的玻璃 toast 风格） */
export function toastJumped(chapterIndex) {
  showToast('书页已翻至第 ' + (chapterIndex + 1) + ' 章');
}
