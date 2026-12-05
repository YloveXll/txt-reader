/**
 * 应用内确认 / 输入弹窗（修复包 v1 · B8）。
 *
 * 0.9.0 重做同步弹窗时把旧的 askTwo 删了，而全站还有 3 处原生弹窗
 * （1 处 prompt 贴进度码 + 2 处 confirm），这里抽成通用组件复用：
 *   askConfirm({ title, body, okText, cancelText, danger }) -> Promise<boolean>
 *   askText({ title, value, placeholder, maxLength, okText }) -> Promise<string|null>
 *
 * 视觉沿用设置页白卡：圆角 16、白底（夜间 #1C1C1E）、危险操作确认键 #DD6A5F。
 */

const STYLE_ID = 'rd-confirm-style-v1';

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = `
.rdc{position:fixed;inset:0;z-index:95;display:none;align-items:center;justify-content:center;
  padding:24px;background:rgba(20,26,20,.34)}
.rdc.on{display:flex}
.rdc .box{width:100%;max-width:340px;background:#fff;border-radius:16px;padding:20px 20px 14px;
  box-shadow:0 18px 48px rgba(0,0,0,.22);
  font-family:"Microsoft YaHei UI",system-ui,-apple-system,sans-serif}
.rdc .t{margin:0 0 8px;font-size:16px;font-weight:600;color:#111}
.rdc .d{margin:0 0 16px;font-size:13.5px;line-height:1.7;color:#48484A;white-space:pre-line}
.rdc input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;
  border:1px solid #E5E5EA;background:#fff;color:#111;font-size:14px;margin-bottom:14px}
.rdc .acts{display:flex;gap:10px}
.rdc button{flex:1;height:44px;border-radius:12px;border:1px solid #E5E5EA;background:#F7F7FA;
  color:#48484A;font-size:15px;
  transition:transform 120ms cubic-bezier(0.23,1,0.32,1),background-color 120ms}
.rdc button.ok{background:#111;border-color:#111;color:#fff}
.rdc button.ok.danger{background:#DD6A5F;border-color:#DD6A5F}
.rdc button:active{transform:scale(.97);background:#F2F2F7}
.rdc button.ok:active{background:#2b2b2b;transform:scale(.97)}
.rdc button.ok.danger:active{background:#c95a50;transform:scale(.97)}
html{--rdc-night:0}
@media (prefers-color-scheme: dark){}
body.night .rdc .box{background:#1C1C1E}
body.night .rdc .t{color:#F2F2F7}
body.night .rdc .d{color:#A1A1A6}
body.night .rdc button{background:#2C2C2E;border-color:#3A3A3C;color:#F2F2F7}
body.night .rdc input{background:#2C2C2E;border-color:#3A3A3C;color:#F2F2F7}
`;
  doc.head.appendChild(st);
}

function mount(doc) {
  ensureStyle(doc);
  let root = doc.querySelector('.rdc');
  if (root) return root;
  root = doc.createElement('div');
  root.className = 'rdc';
  root.innerHTML =
    '<div class="box">' +
    '<p class="t"></p>' +
    '<div class="d"></div>' +
    '<input class="inp" hidden>' +
    '<div class="acts"><button class="cancel"></button><button class="ok"></button></div>' +
    '</div>';
  doc.body.appendChild(root);
  return root;
}

/**
 * @param {{title:string, body?:string, okText?:string, cancelText?:string, danger?:boolean}} o
 * @returns {Promise<boolean>}
 */
export function askConfirm(o) {
  const doc = (o && o.doc) || document;
  const root = mount(doc);
  const $ = (s) => root.querySelector(s);
  $('.t').textContent = o.title || '';
  $('.d').textContent = o.body || '';
  $('.inp').hidden = true;
  const ok = $('.ok');
  ok.textContent = o.okText || '确定';
  ok.className = 'ok' + (o.danger ? ' danger' : '');
  $('.cancel').textContent = o.cancelText || '取消';

  return new Promise((resolve) => {
    const done = (v) => {
      root.classList.remove('on');
      root.onclick = null;
      ok.onclick = null;
      $('.cancel').onclick = null;
      resolve(v);
    };
    ok.onclick = (e) => { e.stopPropagation(); done(true); };
    $('.cancel').onclick = (e) => { e.stopPropagation(); done(false); };
    root.onclick = () => done(false);
    root.classList.add('on');
    setTimeout(() => ok.focus(), 30);
  });
}

/**
 * @param {{title:string, body?:string, value?:string, placeholder?:string, maxLength?:number,
 *          okText?:string, cancelText?:string}} o
 * @returns {Promise<string|null>} 取消返回 null
 */
export function askText(o) {
  const doc = (o && o.doc) || document;
  const root = mount(doc);
  const $ = (s) => root.querySelector(s);
  $('.t').textContent = o.title || '';
  $('.d').textContent = o.body || '';
  const inp = $('.inp');
  inp.hidden = false;
  inp.value = o.value || '';
  inp.placeholder = o.placeholder || '';
  if (o.maxLength) inp.maxLength = o.maxLength; else inp.removeAttribute('maxlength');
  const ok = $('.ok');
  ok.textContent = o.okText || '确定';
  ok.className = 'ok';
  $('.cancel').textContent = o.cancelText || '取消';

  return new Promise((resolve) => {
    const done = (v) => {
      root.classList.remove('on');
      ok.onclick = null;
      $('.cancel').onclick = null;
      root.onclick = null;
      inp.onkeydown = null;
      resolve(v);
    };
    ok.onclick = (e) => { e.stopPropagation(); done(inp.value); };
    $('.cancel').onclick = (e) => { e.stopPropagation(); done(null); };
    root.onclick = () => done(null);
    inp.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); done(inp.value); }
      if (e.key === 'Escape') { e.preventDefault(); done(null); }
    };
    root.classList.add('on');
    setTimeout(() => inp.focus(), 30);
  });
}
