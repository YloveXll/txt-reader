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
/* 悬浮玻璃面板 —— 数值取自 Ren 定版原型（prototypes-clean：.panel / .inner / .card / .seg）
   手机：left/right 12、圆角 24、底边距 92（贴底栏上方）
   电脑：窗口宽 50% 居中、圆角 24、底边距 92
   玻璃：不覆盖 .rd-glass，原样配方（白 .08 + blur 3px + saturate 160% + 镜面环 + 内外阴影） */
.rdpf{position:fixed;inset:0;z-index:62;display:none}
.rdpf.on{display:block}
.rdpf .clicker{position:absolute;inset:0;background:transparent}
.rdpf .card{position:absolute;left:12px;right:12px;
  bottom:calc(env(safe-area-inset-bottom,0px) + 92px);
  border-radius:24px;opacity:0;transform:translateY(12px) scale(.985);
  transform-origin:bottom center;
  transition:opacity 380ms cubic-bezier(.32,.72,0,1),transform 380ms cubic-bezier(.32,.72,0,1)}
.rdpf.on .card{opacity:1;transform:translateY(0) scale(1)}
.rdpf .inner{position:relative;z-index:5;padding:16px 18px 8px}
.rdpf .tint{position:absolute;inset:0;border-radius:inherit;background:rgba(251,247,236,.42);
  z-index:3;pointer-events:none}
.rdpf .inner.pb12{padding-bottom:12px}
.rdpf .ttl{font-size:15px;font-weight:700;color:#3A3226;margin:0 0 8px}
.rdpf .row{display:flex;align-items:flex-start;gap:12px;padding:6px 0}
.rdpf .row .col{display:flex;flex-direction:column;flex:1;min-width:0;gap:3px}
.rdpf .row .line{display:flex;align-items:center;gap:12px}
.rdpf .row .k{font-size:14.5px;color:#3A3226}
.rdpf .row .v{margin-left:auto;font-size:13px;color:#5C4B32;font-variant-numeric:tabular-nums}
.rdpf .row .sub{font-size:11.5px;line-height:15px;color:#8A795C}
.rdpf .sunrow{display:flex;align-items:center;gap:10px;padding:2px 0 4px}
.rdpf .sunrow .ic{flex:none;display:flex;align-items:center;color:#6E5F49}
.rdpf .sunrow .rd-drop-track{flex:1}
/* 翻页方式：2×2 卡片（原型 .cards / .card） */
.rdpf .cards{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:2px 0 6px}
.rdpf .card2{border:1.5px solid rgba(120,95,50,.25);border-radius:14px;padding:10px 12px;
  background:rgba(255,253,246,.35);color:#3A3226;text-align:left;
  transition:border-color 140ms,background-color 140ms,transform 120ms cubic-bezier(0.23,1,0.32,1)}
.rdpf .card2.sel{border-color:#B08D4F;background:rgba(176,141,79,.10)}
.rdpf .card2:active{transform:scale(.985)}
.rdpf .card2 .n{font-size:14.5px;font-weight:600}
.rdpf .card2 .d{font-size:11.5px;color:#8A795C;margin-top:2px}
/* 进度：大百分比 + 章节 + 分段选择（原型 .big / .seg） */
.rdpf .big{display:flex;align-items:baseline;gap:10px;padding:2px 0 2px}
.rdpf .big .pct{font-size:34px;font-weight:700;line-height:1.05;font-variant-numeric:tabular-nums;color:#3A3226}
.rdpf .big .ch{font-size:13.5px;color:#5C4B32;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rdpf .btns{display:flex;gap:8px;margin:8px 0 2px}
.rdpf .btns button{flex:1;height:40px;border-radius:11px;border:1px solid rgba(120,95,50,.28);
  background:rgba(255,253,246,.45);color:#3A3226;font-size:14px;
  transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 120ms}
.rdpf .btns button:active{transform:scale(.97);background:rgba(120,95,50,.12)}
.rdpf .capt{font-size:12.5px;color:#5C4B32;margin-top:10px}
.rdpf .seg{display:flex;background:rgba(120,95,50,.14);border-radius:11px;padding:3px;margin-top:8px}
.rdpf .seg button{flex:1;border:0;background:transparent;padding:6px 0;font-size:12.5px;
  color:#5C4B32;border-radius:8px}
.rdpf .seg button.sel{background:#FFFDF6;box-shadow:0 1px 4px rgba(90,70,30,.25);font-weight:600}
@media (min-width:900px){
  .rdpf .card{left:50%;right:auto;width:50%;transform:translate(-50%,12px) scale(.985)}
  .rdpf.on .card{transform:translate(-50%,0) scale(1)}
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
    if (typeof opts.onClose === 'function') opts.onClose();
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
    openFloat('翻页方式', function (body) {
      const cards = doc.createElement('div');
      cards.className = 'cards';
      const modes = [
        ['slide', '滑动', '新页从侧边滑入'],
        ['sim', '仿真', '像纸页翻起'],
        ['fade', '淡入', '新页渐渐显现'],
        ['none', '无动画', '立刻换页']
      ];
      const btns = modes.map(function (m) {
        const b = doc.createElement('button');
        b.className = 'card2' + (state.flipMode === m[0] ? ' sel' : '');
        const n = doc.createElement('div');
        n.className = 'n';
        n.textContent = m[1];
        const d = doc.createElement('div');
        d.className = 'd';
        d.textContent = m[2];
        b.appendChild(n);
        b.appendChild(d);
        b.addEventListener('click', function () {
          btns.forEach(function (x) { x.classList.remove('sel'); });
          b.classList.add('sel');
          handlers.setFlipMode(m[0]);
        });
        cards.appendChild(b);
        return b;
      });
      body.appendChild(cards);

      body.appendChild(switchRow({
        doc,
        label: '点击翻页',
        sub: '关掉后点两侧不翻页',
        on: state.tapTurn,
        onChange: handlers.setTapTurn
      }));

      body.appendChild(switchRow({
        doc,
        label: '滑动手势翻页',
        sub: '关掉后横划不翻页',
        on: state.swipeTurn,
        onChange: handlers.setSwipeTurn
      }));
    });
  }

  /* ---------- 面板 3：进度 ---------- */
  function openProgress(state, handlers) {
    openFloat('进度', function (body) {
      const big = doc.createElement('div');
      big.className = 'big';
      const pct = doc.createElement('span');
      pct.className = 'pct';
      pct.textContent = Math.round(state.progress * 100) + '%';
      const ch = doc.createElement('span');
      ch.className = 'ch';
      ch.textContent = state.chapterName || '';
      big.appendChild(pct);
      big.appendChild(ch);
      body.appendChild(big);

      const syncText = function (v) {
        pct.textContent = Math.round(v * 100) + '%';
        const name = handlers.chapterNameAt ? handlers.chapterNameAt(v) : '';
        if (name) ch.textContent = name;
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

      const capt = doc.createElement('div');
      capt.className = 'capt';
      capt.textContent = '进度数字显示';
      body.appendChild(capt);

      const seg = doc.createElement('div');
      seg.className = 'seg';
      const modes = [['page', '页码'], ['percent', '百分比'], ['both', '两者'], ['hidden', '隐藏']];
      const bs = modes.map(function (m) {
        const b = doc.createElement('button');
        b.textContent = m[1];
        if (state.progressMode === m[0]) b.classList.add('sel');
        b.addEventListener('click', function () {
          bs.forEach(function (x) { x.classList.remove('sel'); });
          b.classList.add('sel');
          handlers.setProgressMode(m[0]);
        });
        seg.appendChild(b);
        return b;
      });
      body.appendChild(seg);
    });
  }

  /* ---------- 悬浮玻璃面板容器（亮度/翻页/进度共用） ---------- */
  const floatRoot = doc.createElement('div');
  floatRoot.className = 'rdpf';
  floatRoot.innerHTML =
    '<div class="clicker"></div>' +
    '<div class="card rd-glass"><div class="tint"></div><div class="inner"><p class="ttl"></p><div class="fbody"></div></div></div>';
  doc.body.appendChild(floatRoot);
  const $f = (s) => floatRoot.querySelector(s);
  let floatGlassReady = false;

  function openFloat(title, build) {
    $f('.ttl').textContent = title;
    $f('.inner').classList.toggle('pb12', title === '进度');
    const body = $f('.fbody');
    body.textContent = '';
    // 先让面板可见（此时透明度 0），下一帧再构建内容：
    // 否则 display:none 时滑钮量到轨道宽 0，会先画成 0 再被纠正（「先显示 0 再跳到保存值」）
    floatRoot.classList.add('on');
    requestAnimationFrame(function () {
      build(body);
      const drops = floatRoot.querySelectorAll('.rd-drop-track');
      Array.prototype.forEach.call(drops, function (el) {
        if (el.__rdDrop && typeof el.__rdDrop.refresh === 'function') el.__rdDrop.refresh();
      });
    });
    if (!floatGlassReady) {
      try { initGlass({ root: floatRoot }); } catch (e) {}
      floatGlassReady = true;
    }
    // 面板尺寸变了要按新尺寸重建折射滤镜区域（否则超出的部分没有磨砂）
    setTimeout(function () {
      try { refreshGlass(floatRoot.querySelector('.card')); } catch (e) {}
      const drops = floatRoot.querySelectorAll('.rd-drop-track');
      Array.prototype.forEach.call(drops, function (el) {
        if (el.__rdDrop && typeof el.__rdDrop.refresh === 'function') el.__rdDrop.refresh();
      });
    }, 80);
    setTimeout(function () {
      try { refreshGlass(floatRoot.querySelector('.card')); } catch (e) {}
      const drops = floatRoot.querySelectorAll('.rd-drop-track');
      Array.prototype.forEach.call(drops, function (el) {
        if (el.__rdDrop && typeof el.__rdDrop.refresh === 'function') el.__rdDrop.refresh();
      });
    }, PANEL.enterMs + 60);
  }

  function closeFloat() {
    floatRoot.classList.remove('on');
    if (typeof opts.onClose === 'function') opts.onClose();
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
