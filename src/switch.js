/**
 * 仿液态玻璃开关（修复包 v1 · B8）。
 *
 * 形态：磨砂玻璃轨道（backdrop-filter blur 20px saturate 180%）+ 顶缘亮边 + 可拖动玻璃球。
 * 交互：球 1:1 跟手；拖动速度驱动拉伸（scaleX 上限 1.28、scaleY 反比）；
 *      松手弹簧回弹带过冲；高光斑随速度偏移；开启时球心内发光（绿）；
 *      点按切换（不拖动）同样先拉伸再回弹：先按最大拉伸弹一下，再弹簧归位。
 *
 * 纯函数 stretchFor(v) 单独导出，便于单测钉住数值。
 */

export const SWITCH_SPEC = {
  trackW: 52,
  trackH: 32,
  knob: 26,
  pad: 3,
  maxStretch: 1.28,
  springMs: 340,
  onColor: 'rgba(92,196,113,.95)',
  stretchPerVelocity: 0.9,   // 每 1px/ms 速度对应的额外拉伸
  settleVelocity: 0.02
};

/**
 * 速度 → 拉伸（只沿 x 拉长、y 反向补偿，保持面积感）。
 * @param {number} v 速度（px/ms，正负皆可）
 * @returns {{sx:number, sy:number}}
 */
export function stretchFor(v) {
  const speed = Math.min(Math.abs(Number(v) || 0), 1.2);
  const extra = speed * SWITCH_SPEC.stretchPerVelocity;
  const sx = Math.min(SWITCH_SPEC.maxStretch, 1 + extra);
  const sy = 1 / sx;                     // 反比，视觉上不被拉薄
  return { sx, sy };
}

/**
 * 点按拉伸曲线（纯函数）：p ∈ [0,1] → scaleX，峰值等于 maxStretch。
 * 用于「轻点切换也要有拉伸」这一项，单测可直接钉住。
 */
export function pulseScale(p) {
  const x = Math.min(1, Math.max(0, Number(p) || 0));
  return 1 + (SWITCH_SPEC.maxStretch - 1) * Math.sin(x * Math.PI);
}

const STYLE_ID = 'rd-switch-style-v1';

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = `
.rds{--w:${SWITCH_SPEC.trackW}px;--h:${SWITCH_SPEC.trackH}px;--k:${SWITCH_SPEC.knob}px;--p:${SWITCH_SPEC.pad}px;
  position:relative;width:var(--w);height:var(--h);border-radius:999px;flex:none;
  background:rgba(120,120,128,.28);
  backdrop-filter:blur(20px) saturate(180%);-webkit-backdrop-filter:blur(20px) saturate(180%);
  box-shadow:inset 0 0 0 .5px rgba(255,255,255,.55), inset 0 1px 2px rgba(255,255,255,.5),
             inset 0 -1px 3px rgba(0,0,0,.10), 0 1px 2px rgba(0,0,0,.06);
  touch-action:none;-webkit-tap-highlight-color:transparent;cursor:pointer;
  transition:background-color 200ms cubic-bezier(0.23,1,0.32,1)}
.rds.on{background:rgba(92,196,113,.55)}
.rds .knob{position:absolute;top:var(--p);left:var(--p);width:var(--k);height:var(--k);border-radius:999px;
  background:radial-gradient(120% 120% at 30% 25%, #ffffff 0%, #f4f4f6 45%, #e6e6ea 100%);
  box-shadow:0 2px 6px rgba(0,0,0,.18), inset 0 -1px 2px rgba(0,0,0,.06), inset 0 1px 1px rgba(255,255,255,.9);
  will-change:transform;transform-origin:center center}
.rds .glow{position:absolute;inset:0;border-radius:999px;opacity:0;
  background:radial-gradient(circle at 50% 50%, rgba(92,196,113,.95) 0%, rgba(92,196,113,0) 70%);
  transition:opacity 180ms ease-out;pointer-events:none}
.rds.on .glow{opacity:1}
.rds .spec{position:absolute;width:10px;height:10px;border-radius:999px;opacity:.85;
  background:radial-gradient(circle at 50% 50%, rgba(255,255,255,.95), rgba(255,255,255,0) 70%);
  pointer-events:none;will-change:transform,opacity}
`;
  doc.head.appendChild(st);
}

/**
 * @param {{on?:boolean, onChange?:(on:boolean)=>void, doc?:Document}} [o]
 */
export function createSwitch(o = {}) {
  const doc = o.doc || document;
  ensureStyle(doc);

  const el = doc.createElement('div');
  el.className = 'rds' + (o.on ? ' on' : '');
  el.setAttribute('role', 'switch');
  el.setAttribute('aria-checked', o.on ? 'true' : 'false');
  el.innerHTML = '<div class="glow"></div><div class="spec"></div><div class="knob"></div>';

  const knob = el.querySelector('.knob');
  const spec = el.querySelector('.spec');
  const track = () => el.getBoundingClientRect();
  let on = !!o.on;
  let dragging = null;
  let raf = 0;

  const travel = () => SWITCH_SPEC.trackW - SWITCH_SPEC.knob - SWITCH_SPEC.pad * 2;
  const baseX = () => (on ? travel() : 0);

  function paint(x, sx, sy, specX) {
    knob.style.transform = 'translateX(' + x + 'px) scaleX(' + sx + ') scaleY(' + sy + ')';
    spec.style.transform = 'translateX(' + (x + (specX || 0)) + 'px) scaleX(' + sx + ')';
    spec.style.opacity = String(0.35 + Math.min(0.5, Math.abs(sx - 1) * 1.6));
  }

  /** 点按拉伸：先拉到上限，再按回弹曲线收回（与拖动同一套拉伸参数） */
  function pulse() {
    const t0 = performance.now();
    const from = baseX();
    const tick = (now) => {
      const p2 = Math.min(1, (now - t0) / 260);
      // 前半程拉长、后半程收回：sin 曲线一波
      const sx = pulseScale(p2);
      const sy = 1 / sx;
      paint(from, sx, sy, 0);
      if (p2 < 1) { raf = requestAnimationFrame(tick); }
      else { paint(from, 1, 1, 0); }
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function settle() {
    const t0 = performance.now();
    const from = parseFloat(knob.dataset.x || String(baseX()));
    const to = baseX();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / SWITCH_SPEC.springMs);
      // 欠阻尼弹簧：略过冲后回落
      const eased = 1 - Math.pow(1 - p, 3) * Math.cos(p * Math.PI * 1.2);
      const x = from + (to - from) * eased;
      paint(x, 1, 1, 0);
      knob.dataset.x = String(x);
      if (p < 1) { raf = requestAnimationFrame(tick); }
      else { paint(to, 1, 1, 0); knob.dataset.x = String(to); }
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function setOn(v, animate, silent) {
    on = !!v;
    el.classList.toggle('on', on);
    el.setAttribute('aria-checked', on ? 'true' : 'false');
    if (animate) settle(); else paint(baseX(), 1, 1, 0);
    // silent=true 用于「外部同步状态」，不回头触发 onChange（否则 syncSwitch 会与 refreshSyncUI 互相递归）
    if (!silent && typeof o.onChange === 'function') o.onChange(on);
  }

  el.addEventListener('pointerdown', (e) => {
    const r = track();
    dragging = { x0: e.clientX, startX: baseX(), rect: r, lastX: e.clientX, lastT: performance.now(), moved: false };
    cancelAnimationFrame(raf);
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });

  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragging.x0;
    if (Math.abs(dx) > 3) dragging.moved = true;
    const max = travel();
    const x = Math.max(0, Math.min(max, dragging.startX + dx));
    const dt = performance.now() - dragging.lastT;
    const v = dt > 0 ? (e.clientX - dragging.lastX) / dt : 0;
    dragging.lastX = e.clientX;
    dragging.lastT = performance.now();
    const { sx, sy } = stretchFor(v);
    paint(x, sx, sy, Math.max(-4, Math.min(4, v * 6)));
    knob.dataset.x = String(x);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    const max = travel();
    const x = parseFloat(knob.dataset.x || String(dragging.startX));
    const moved = dragging.moved;
    const target = moved ? (x > max / 2) : !on;   // 没拖动 = 点击切换
    dragging = null;
    try { el.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved) {
      /* 拖动松手：从当前位置弹簧回弹到目标（带过冲），恢复 §8 手感 */
      setOn(target, true);
    } else {
      /* 轻点：先按目标归位，再拉一下再回弹（第二批 B 项） */
      setOn(target, false);
      pulse();
    }
  };

  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  // 键盘可达
  el.tabIndex = 0;
  el.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setOn(!on, true); }
  });

  paint(baseX(), 1, 1, 0);
  return {
    el,
    get on() { return on; },
    set(v, animate) { setOn(v, animate !== false, true); }
  };
}
