/**
 * 玻璃组件（UI 第一批 · 规格一）。
 *
 * 两档：
 *  A 档 CSS 基线：双端都跑，是 iPhone 上的最终效果。
 *  B 档 Chromium 折射：仅桌面 Chromium 自动启用（userAgentData.brands 判定，不用 @supports）。
 *
 * 本文件只做「玻璃」：底色/镜面环/对角高光/内外阴影由 CSS 类 .rd-glass 承担，
 * 这里负责 B 档的位移图与 SVG 滤镜、以及 C 档的指针互动（高光跟随、倾斜、按压回弹）。
 */

export const GLASS = {
  bg: 'rgba(255,255,255,0.08)',
  blurPx: 3,
  saturate: 160,
  // 镜面高光环
  ringGradient: 'linear-gradient(155deg, rgba(255,255,255,.95) 0%, rgba(255,255,255,.18) 32%, rgba(255,255,255,.04) 58%, rgba(255,255,255,.55) 100%)',
  // 对角高光层
  diagGradient: 'linear-gradient(45deg, rgba(255,255,255,.5) 0%, transparent 25%, transparent 75%, rgba(255,255,255,.5) 100%)',
  // 内阴影（照抄，顺序不动）
  innerShadows: [
    'inset 2px -2px 1px -1px rgba(255,255,255,.8)',
    'inset -2px 2px 1px -1px rgba(255,255,255,.8)',
    'inset 6px -6px 1px -6px rgba(255,255,255,.45)',
    'inset -6px 6px 1px -6px rgba(255,255,255,.45)',
    'inset 0 0 3px rgba(96,74,32,.2)'
  ],
  outerShadow: '0 10px 28px rgba(90,70,30,.16)',
  // B 档折射
  edgeTopPx: 10,
  edgeBottomPx: 12,
  scaleBase: 12,
  scales: { r: 14.2, g: 12, b: 9.8 },
  // C 档互动
  tiltX: 4,
  tiltY: 2,
  maxScale: 1.025,
  pressScale: 0.96,
  pressMs: 120,
  releaseMs: 500,
  releaseCurve: 'cubic-bezier(.34,1.56,.64,1)',
  leaveMs: 450
};

/* ---------------- 纯函数（单测钉住） ---------------- */

/** 强度曲线：(1-t)^3，t=0 在边缘（最强），t=1 在带内边界（为 0） */
export function edgeStrength(t) {
  const x = Math.min(1, Math.max(0, Number(t) || 0));
  return Math.pow(1 - x, 3);
}

/**
 * 生成位移图数据（RGBA）：R 存 x 位移、G 存 y 位移，中央中性 128。
 * @param {number} w CSS 像素宽
 * @param {number} h CSS 像素高
 * @param {{top?:number, bottom?:number}} [band]
 * @returns {Uint8ClampedArray}
 */
export function buildDisplacementData(w, h, band) {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  const topBand = Math.max(1, Math.round((band && band.top) || GLASS.edgeTopPx));
  const botBand = Math.max(1, Math.round((band && band.bottom) || GLASS.edgeBottomPx));
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    const dTop = y;
    const dBot = H - 1 - y;
    for (let x = 0; x < W; x++) {
      const dLeft = x;
      const dRight = W - 1 - x;
      let dx = 0, dy = 0;
      // 上下边：只推 y
      if (dTop < topBand) dy += edgeStrength(dTop / topBand);
      if (dBot < botBand) dy -= edgeStrength(dBot / botBand);
      // 左右边：只推 x（带宽与上下不同，这里用 top 带宽做统一近似）
      if (dLeft < topBand) dx += edgeStrength(dLeft / topBand);
      if (dRight < topBand) dx -= edgeStrength(dRight / topBand);
      const i = (y * W + x) * 4;
      out[i] = Math.round(128 + Math.max(-1, Math.min(1, dx)) * 127);
      out[i + 1] = Math.round(128 + Math.max(-1, Math.min(1, dy)) * 127);
      out[i + 2] = 128;
      out[i + 3] = 255;
    }
  }
  return out;
}

/** Chromium 判定：只看 userAgentData.brands，不许用 @supports（会有假阳性） */
export function isChromium(uaData) {
  try {
    const brands = (uaData && uaData.brands) || [];
    return brands.some(function (b) {
      const n = String((b && b.brand) || '');
      return /Chromium|Google Chrome|Microsoft Edge/i.test(n);
    });
  } catch (e) { return false; }
}

/** 指针在元素内的归一化位置（0..1），用于 --hx/--hy 与倾斜 */
export function pointerRatio(rect, clientX, clientY) {
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const rx = (clientX - rect.left) / w;
  const ry = (clientY - rect.top) / h;
  return {
    x: Math.min(1, Math.max(0, rx)),
    y: Math.min(1, Math.max(0, ry)),
    // 归一化到 -1..1（中心 0），用于倾斜方向与强度
    cx: (Math.min(1, Math.max(0, rx)) - 0.5) * 2,
    cy: (Math.min(1, Math.max(0, ry)) - 0.5) * 2
  };
}

/** 倾斜与缩放：越靠边缘越倾斜，越靠中心放大越少（最大 1.025 在中心） */
export function tiltFor(cx, cy) {
  const x = Math.max(-1, Math.min(1, Number(cx) || 0));
  const y = Math.max(-1, Math.min(1, Number(cy) || 0));
  const dist = Math.min(1, Math.sqrt(x * x + y * y) / Math.SQRT2);
  const scale = 1 + (GLASS.maxScale - 1) * (1 - dist);
  return { tx: x * GLASS.tiltX, ty: y * GLASS.tiltY, scale: scale };
}

/* ---------------- 样式（注入一次） ---------------- */

const STYLE_ID = 'rd-glass-style-v1';

export function glassCss() {
  const ring = GLASS.ringGradient;
  return `
.rd-glass{position:relative;background:${GLASS.bg};
  -webkit-backdrop-filter:blur(${GLASS.blurPx}px) saturate(${GLASS.saturate}%);
  backdrop-filter:blur(${GLASS.blurPx}px) saturate(${GLASS.saturate}%);
  box-shadow:${GLASS.innerShadows.join(',')}, ${GLASS.outerShadow};
  overflow:hidden;isolation:isolate;
  transform:translate3d(var(--g-tx,0px),var(--g-ty,0px),0) scale(var(--g-sc,1));
  transition:transform ${GLASS.releaseMs}ms ${GLASS.releaseCurve};
  will-change:transform}
/* 镜面高光环：用 mask 只留 1.5px 边框环 */
.rd-glass::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1.5px;
  background:${ring};
  -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;mask-composite:exclude;
  pointer-events:none;z-index:3}
/* 对角高光层 */
.rd-glass::after{content:'';position:absolute;inset:0;border-radius:inherit;
  background:${GLASS.diagGradient};filter:blur(3px);opacity:.9;
  pointer-events:none;z-index:2}
/* 跟随指针的径向高光 */
.rd-glass .rd-hl{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:1;
  background:radial-gradient(130px 64px at var(--hx,50%) var(--hy,50%),
    rgba(255,255,255,.38), transparent 70%);
  opacity:0;transition:opacity 180ms ease-out}
.rd-glass.rd-lit .rd-hl{opacity:1}
.rd-glass.rd-press{transform:translate3d(var(--g-tx,0px),var(--g-ty,0px),0) scale(${GLASS.pressScale});
  transition:transform ${GLASS.pressMs}ms ease-out}
.rd-glass > *{position:relative;z-index:4}
@media (prefers-reduced-motion: reduce){
  .rd-glass{transition:none}
}
`;
}

export function ensureGlassStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = glassCss();
  doc.head.appendChild(st);
}

/* ---------------- 运行时：位移图 + SVG 滤镜 + 互动 ---------------- */

const SVG_NS = 'http://www.w3.org/2000/svg';
let seq = 0;

function ensureDefs(doc) {
  let svg = doc.getElementById('rd-glass-defs');
  if (!svg) {
    svg = doc.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('id', 'rd-glass-defs');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML = '<defs></defs>';
    doc.body.appendChild(svg);
  }
  return svg.querySelector('defs');
}

function makeFilter(doc, el, dataUrl, w, h) {
  const defs = ensureDefs(doc);
  const id = 'rdg-' + (++seq);
  const filter = doc.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('x', '0');
  filter.setAttribute('y', '0');
  filter.setAttribute('width', String(w));
  filter.setAttribute('height', String(h));
  filter.setAttribute('color-interpolation-filters', 'sRGB');

  const img = doc.createElementNS(SVG_NS, 'feImage');
  img.setAttribute('href', dataUrl);
  img.setAttribute('x', '0'); img.setAttribute('y', '0');
  img.setAttribute('width', String(w)); img.setAttribute('height', String(h));
  img.setAttribute('result', 'map');
  filter.appendChild(img);

  const chans = [
    ['r', GLASS.scales.r],
    ['g', GLASS.scales.g],
    ['b', GLASS.scales.b]
  ];
  chans.forEach(function (pair) {
    const disp = doc.createElementNS(SVG_NS, 'feDisplacementMap');
    disp.setAttribute('in', 'SourceGraphic');
    disp.setAttribute('in2', 'map');
    disp.setAttribute('scale', String(pair[1]));
    disp.setAttribute('xChannelSelector', 'R');
    disp.setAttribute('yChannelSelector', 'G');
    disp.setAttribute('result', 'd' + pair[0]);
    filter.appendChild(disp);

    const mat = doc.createElementNS(SVG_NS, 'feColorMatrix');
    mat.setAttribute('in', 'd' + pair[0]);
    mat.setAttribute('type', 'matrix');
    // 取单通道；alpha 行保留 0 0 0 1 0（清零会发黑）
    const rows = { r: ['1 0 0 0 0', '0 0 0 0 0', '0 0 0 0 0'], g: ['0 0 0 0 0', '0 1 0 0 0', '0 0 0 0 0'], b: ['0 0 0 0 0', '0 0 0 0 0', '0 0 1 0 0'] }[pair[0]];
    mat.setAttribute('values', rows.join(' ') + ' 0 0 0 1 0');
    mat.setAttribute('result', 'c' + pair[0]);
    filter.appendChild(mat);
  });

  const c1 = doc.createElementNS(SVG_NS, 'feComposite');
  c1.setAttribute('in', 'cr'); c1.setAttribute('in2', 'cg');
  c1.setAttribute('operator', 'arithmetic');
  c1.setAttribute('k1', '0'); c1.setAttribute('k2', '1');
  c1.setAttribute('k3', '1'); c1.setAttribute('k4', '0');
  c1.setAttribute('result', 'rg');
  filter.appendChild(c1);

  const c2 = doc.createElementNS(SVG_NS, 'feComposite');
  c2.setAttribute('in', 'rg'); c2.setAttribute('in2', 'cb');
  c2.setAttribute('operator', 'arithmetic');
  c2.setAttribute('k1', '0'); c2.setAttribute('k2', '1');
  c2.setAttribute('k3', '1'); c2.setAttribute('k4', '0');
  filter.appendChild(c2);

  defs.appendChild(filter);
  return id;
}

function applyRefraction(doc, el) {
  const rect = el.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const data = buildDisplacementData(w, h, { top: GLASS.edgeTopPx, bottom: GLASS.edgeBottomPx });
  const canvas = doc.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL('image/png');
  const oldId = el.dataset.rdFilter;
  const id = makeFilter(doc, el, url, w, h);
  el.dataset.rdFilter = id;
  el.style.backdropFilter = 'blur(2px) saturate(160%) url(#' + id + ')';
  el.style.webkitBackdropFilter = 'blur(2px) saturate(160%) url(#' + id + ')';
  el.dataset.rdTier = 'B';
  if (oldId) {
    const old = doc.getElementById(oldId);
    if (old) old.remove();
  }
}

/**
 * 初始化玻璃：给每个 .glass 元素加装饰层、C 档互动；Chromium 上加 B 档折射。
 * @param {{doc?:Document, root?:ParentNode, chromium?:boolean, onInteract?:Function}} [opts]
 */
/**
 * 元素尺寸变了以后重算 B 档折射（SVG 滤镜的 filterUnits 是 userSpaceOnUse，
 * 宽度写死会把变宽后的区域露在外面 → 那部分文字看起来「没磨砂」）。
 */
export function refreshGlass(el, doc) {
  if (!el || el.dataset.rdTier !== 'B') return false;
  try { applyRefraction(doc || document, el); return true; } catch (e) { return false; }
}

export function initGlass(opts = {}) {
  const doc = opts.doc || document;
  const root = opts.root || doc;
  ensureGlassStyle(doc);
  const useRefraction = opts.chromium !== undefined
    ? !!opts.chromium
    : isChromium(doc.defaultView && doc.defaultView.navigator && doc.defaultView.navigator.userAgentData);

  const items = Array.prototype.slice.call(root.querySelectorAll('.rd-glass'));

  items.forEach(function (el) {
    if (!el.querySelector('.rd-hl')) {
      const hl = doc.createElement('div');
      hl.className = 'rd-hl';
      el.appendChild(hl);
    }
    el.dataset.rdTier = 'A';

    // C 档互动：只在元素可见（.on / offsetParent 非空）时生效
    const active = function () { return el.classList.contains('on') || el.offsetParent !== null; };

    el.addEventListener('pointermove', function (e) {
      if (!active()) return;
      const r = el.getBoundingClientRect();
      const p = pointerRatio(r, e.clientX, e.clientY);
      el.style.setProperty('--hx', (p.x * 100).toFixed(1) + '%');
      el.style.setProperty('--hy', (p.y * 100).toFixed(1) + '%');
      const t = tiltFor(p.cx, p.cy);
      if (!el.classList.contains('rd-press')) {
        el.style.setProperty('--g-tx', t.tx.toFixed(2) + 'px');
        el.style.setProperty('--g-ty', t.ty.toFixed(2) + 'px');
        el.style.setProperty('--g-sc', t.scale.toFixed(3));
      }
      el.classList.add('rd-lit');
      if (typeof opts.onInteract === 'function') opts.onInteract();
    });

    el.addEventListener('pointerdown', function () {
      if (!active()) return;
      el.classList.add('rd-press');
      if (typeof opts.onInteract === 'function') opts.onInteract();
    });

    const release = function () {
      el.classList.remove('rd-press');
      el.style.setProperty('--g-sc', '1');
      if (typeof opts.onInteract === 'function') opts.onInteract();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);

    el.addEventListener('pointerleave', function () {
      el.classList.remove('rd-lit');
      el.style.setProperty('--g-tx', '0px');
      el.style.setProperty('--g-ty', '0px');
      el.style.setProperty('--g-sc', '1');
      el.style.transition = 'transform ' + GLASS.leaveMs + 'ms ' + GLASS.releaseCurve;
      setTimeout(function () { el.style.transition = ''; }, GLASS.leaveMs + 20);
    });

    if (useRefraction) {
      try {
        applyRefraction(doc, el);
      } catch (e) {
        el.dataset.rdTier = 'A';   // 出任何问题退回 A 档，绝不白屏
      }
    }
  });

  // resize 防抖重算（只重算 B 档元素）
  if (useRefraction) {
    let timer = 0;
    doc.defaultView.addEventListener('resize', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = 0;
        items.forEach(function (el) {
          if (el.dataset.rdTier !== 'B') return;
          try { applyRefraction(doc, el); } catch (e) {}
        });
      }, 220);
    });
  }

  return { tier: useRefraction ? 'B' : 'A', count: items.length };
}
