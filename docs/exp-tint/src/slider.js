/**
 * 玻璃水滴滑钮（Miyazaki 22:29 定为全站标准的滑动调节控件）。
 *
 * 静止：直径 26px 的玻璃小球（半透明白 + 模糊 + 内侧高光环 + 左上小高光点）。
 * 按住拖动：用弹簧逐帧驱动「长成长条」——宽 26→52、高 26→31；
 *          拖动速度带来额外拉伸（横向最大 +0.34、纵向相应压扁）。
 * 松手：弹簧带惯性弹回圆球，全程连续、无跳变。
 *
 * 弹簧参数（原型实测手感已通过）：
 *   变形态：刚度 190 / 阻尼 16.5（略带过冲）
 *   拉伸：  刚度 240 / 阻尼 20
 *   速度拉伸钳制 ±0.34
 */

export const DROPLET = {
  size: 26,
  wideMax: 52,
  tallMax: 31,
  stretchMax: 0.34,
  shapeK: 190,
  shapeD: 16.5,
  stretchK: 240,
  stretchD: 20,
  trackH: 34
};

/* ---------------- 纯函数（单测钉住手感参数） ---------------- */

/** 速度 → 拉伸量（钳在 ±0.34） */
export function velocityStretch(velocity) {
  const v = Number(velocity) || 0;
  const s = v / 1000;                       // px/ms 归一到 0..1 量级
  return Math.max(-DROPLET.stretchMax, Math.min(DROPLET.stretchMax, s));
}

/** 一维弹簧单步（半隐式欧拉）：返回新的位置与速度 */
export function springStep(x, v, target, k, d, dt) {
  const t = Math.max(0, Math.min(64, Number(dt) || 16)) / 1000;   // 秒
  const kk = Number(k) || DROPLET.shapeK;
  const dd = Number(d) || DROPLET.shapeD;
  const a = -kk * (x - target) - dd * v;
  const nv = v + a * t;
  const nx = x + nv * t;
  return { x: nx, v: nv };
}

/** 拖动进度 0..1 → 当前宽/高（圆球 ↔ 长条） */
export function shapeFor(progress) {
  const p = Math.max(0, Math.min(1, Number(progress) || 0));
  return {
    w: DROPLET.size + (DROPLET.wideMax - DROPLET.size) * p,
    h: DROPLET.size + (DROPLET.tallMax - DROPLET.size) * p
  };
}

/** 滑钮圆心 x：半径 + 值 × (轨道宽 − 滑钮宽)；0% 时左缘贴左、100% 时右缘贴右 */
export function knobCenterFor(value, trackW) {
  const v = clampRatio(value);
  const w = Math.max(DROPLET.size, Number(trackW) || 0);
  return DROPLET.size / 2 + v * (w - DROPLET.size);
}

/** 已填充段宽度：100% 补满整格，其余到滑钮圆心 */
export function fillWidthFor(value, trackW) {
  const v = clampRatio(value);
  const w = Math.max(DROPLET.size, Number(trackW) || 0);
  if (v >= 0.999) return w;
  return DROPLET.size / 2 + v * (w - DROPLET.size);
}

/** 进度条数值 → 百分比（含边界夹取） */
export function clampRatio(r) {
  const v = Number(r);
  if (!isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

/* ---------------- 样式 ---------------- */

const STYLE_ID = 'rd-droplet-style-v1';

export function dropletCss() {
  return `
.rd-drop-track{position:relative;height:${DROPLET.trackH}px;display:flex;align-items:center;margin:2px 0 6px;
  touch-action:none;-webkit-tap-highlight-color:transparent;cursor:pointer}
.rd-drop-track .fill{position:absolute;left:0;height:3px;border-radius:2px;background:#B08D4F;
  top:50%;transform:translateY(-50%)}
.rd-drop-track .rail{position:absolute;left:0;right:0;height:3px;border-radius:2px;
  background:rgba(120,95,50,.22);top:50%;transform:translateY(-50%)}
.rd-drop{position:absolute;top:50%;left:0;margin-left:-13px;transform:translateY(-50%);
  width:${DROPLET.size}px;height:${DROPLET.size}px;border-radius:13px;
  background:rgba(255,255,255,.42);
  -webkit-backdrop-filter:blur(6px) saturate(160%);backdrop-filter:blur(6px) saturate(160%);
  box-shadow:
    inset 2px -2px 1px -1px rgba(255,255,255,.85),
    inset -2px 2px 1px -1px rgba(255,255,255,.85),
    inset 0 0 3px rgba(96,74,32,.18),
    0 3px 10px rgba(90,70,30,.22);
  overflow:hidden;will-change:width,height,margin-left,transform;pointer-events:none}
.rd-drop::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1px;
  background:linear-gradient(155deg,rgba(255,255,255,.95) 0%,rgba(255,255,255,.18) 40%,
    rgba(255,255,255,.55) 100%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;mask-composite:exclude}
.rd-drop::after{content:'';position:absolute;left:7px;top:6px;width:6px;height:6px;border-radius:50%;
  background:radial-gradient(circle at 40% 40%,rgba(255,255,255,.95),rgba(255,255,255,0) 70%)}
`;
}

export function ensureDropletCss(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = dropletCss();
  doc.head.appendChild(st);
}

/* ---------------- 组件 ---------------- */

/**
 * @param {{doc?:Document, value?:number, onInput?:(v:number)=>void, onChange?:(v:number)=>void}} [o]
 */
export function createDroplet(o = {}) {
  const doc = o.doc || document;
  ensureDropletCss(doc);

  const track = doc.createElement('div');
  track.className = 'rd-drop-track';
  track.innerHTML = '<div class="rail"></div><div class="fill"></div><div class="rd-drop"></div>';
  const rail = track.querySelector('.rail');
  const fill = track.querySelector('.fill');
  const ball = track.querySelector('.rd-drop');

  let value = clampRatio(o.value === undefined ? 0 : o.value);
  let dragging = false;
  let shape = 0;          // 0=圆球 1=长条
  let shapeV = 0;
  let stretch = 0;
  let stretchV = 0;
  let raf = 0;
  let lastT = 0;
  let lastX = 0;
  let pendingPaint = 0;

  function geometry() {
    const r = track.getBoundingClientRect();
    const pad = DROPLET.size / 2;
    return { left: r.left, width: Math.max(1, r.width), pad: pad, span: Math.max(1, r.width - DROPLET.size) };
  }

  function paint() {
    const g = geometry();
    if (g.width <= 2) { pendingPaint++; if (pendingPaint < 60) requestAnimationFrame(paint); return; }
    pendingPaint = 0;
    // 圆心 = 半径 + 值 × (轨道宽 − 滑钮宽)：0% 时左缘贴轨道左、100% 时右缘贴轨道右
    const cx = knobCenterFor(value, g.width);
    fill.style.width = fillWidthFor(value, g.width) + 'px';
    const s = shapeFor(shape);
    const w = s.w * (1 + Math.max(0, stretch));
    const h = s.h * (1 - Math.max(0, stretch) * 0.35);
    ball.style.width = w.toFixed(2) + 'px';
    ball.style.height = h.toFixed(2) + 'px';
    ball.style.marginLeft = (-w / 2) + 'px';
    ball.style.left = cx + 'px';
    ball.style.borderRadius = (Math.min(w, h) / 2) + 'px';
  }

  function tick(now) {
    raf = 0;
    const dt = lastT ? Math.min(64, now - lastT) : 16;
    lastT = now;
    const shapeTarget = dragging ? 1 : 0;
    const s1 = springStep(shape, shapeV, shapeTarget, DROPLET.shapeK, DROPLET.shapeD, dt);
    shape = s1.x; shapeV = s1.v;
    const s2 = springStep(stretch, stretchV, 0, DROPLET.stretchK, DROPLET.stretchD, dt);
    stretch = s2.x; stretchV = s2.v;
    paint();
    const settled = Math.abs(shape - shapeTarget) < 0.002 && Math.abs(shapeV) < 0.01 &&
      Math.abs(stretch) < 0.002 && Math.abs(stretchV) < 0.01;
    if (!settled || dragging) { raf = requestAnimationFrame(tick); }
    else { shape = shapeTarget; stretch = 0; paint(); lastT = 0; }
  }

  function kick() { if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } }

  function setValue(v, silent) {
    value = clampRatio(v);
    paint();
    if (!silent && typeof o.onInput === 'function') o.onInput(value);
  }

  function valueFromX(clientX) {
    const g = geometry();
    return clampRatio((clientX - g.left - g.pad) / g.span);
  }

  track.addEventListener('pointerdown', function (e) {
    dragging = true;
    lastX = e.clientX;
    try { track.setPointerCapture(e.pointerId); } catch (err) {}
    setValue(valueFromX(e.clientX));
    kick();
    if (typeof o.onChange === 'function') o.onChange(value);
    e.preventDefault();
  });

  track.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    stretchV = Math.max(-DROPLET.stretchMax, Math.min(DROPLET.stretchMax, dx));
    stretch = Math.min(DROPLET.stretchMax, Math.max(0, Math.abs(stretchV)));
    setValue(valueFromX(e.clientX));
    kick();
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    stretchV = 0;
    try { track.releasePointerCapture(e.pointerId); } catch (err) {}
    kick();
    if (typeof o.onChange === 'function') o.onChange(value);
  }
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  // 键盘可达
  track.tabIndex = 0;
  track.addEventListener('keydown', function (e) {
    const step = e.shiftKey ? 0.1 : 0.02;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setValue(value + step); if (o.onChange) o.onChange(value); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setValue(value - step); if (o.onChange) o.onChange(value); e.preventDefault(); }
  });

  paint();
  return {
    el: track,
    get value() { return value; },
    set(v) { setValue(v, true); },
    /** 面板展开后几何变了，按当前值重画一次（修「重开面板圆点回零」） */
    refresh() { paint(); },
    rail, fill, ball
  };
}
