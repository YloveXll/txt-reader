/**
 * 电脑端整页设置（≥900px）。手机端设置页本批不做，仍走原 #cfg 面板。
 *
 * 数值取自 Ren 定版原型 docs/prototype/整页设置-电脑.html（演示框 880×620）：
 *   四周留白 上下 26 / 左右 34、圆角 24、底色 155deg 渐变、双层阴影
 *   进场 opacity .38s + transform .42s cubic-bezier(.32,.72,0,1)，自 scale(.96) translateY(10px)
 *   顶栏高 52、底边线 1px rgba(60,50,30,.09)；左导航宽 224、内边距 22 14 16
 *   内容内边距 30 44 40；卡片圆角 15、边线 1px、内边距 16 18
 */

export const SET = {
  marginTop: 26,
  marginX: 34,
  radius: 24,
  topH: 52,
  navW: 224,
  navPad: '22px 14px 16px',
  contentPad: '30px 44px 40px',
  enterMs: 420,
  fadeMs: 380,
  curve: 'cubic-bezier(.32,.72,0,1)'
};

export const FONTS7 = [
  { id: 'song', name: '宋体', family: '"Songti SC","SimSun",serif', note: '经典衬线' },
  { id: 'hei', name: '黑体', family: '"PingFang SC","Microsoft YaHei",sans-serif', note: '干净利落' },
  { id: 'kai', name: '楷体', family: '"Kaiti SC","KaiTi",serif', note: '手写笔意' },
  { id: 'fang', name: '仿宋', family: '"FangSong","STFangsong",serif', note: '清瘦端正' },
  { id: 'li', name: '隶书', family: '"LiSu","STLiti",serif', note: '古拙厚重' },
  { id: 'you', name: '幼圆', family: '"YouYuan","Yuanti SC",sans-serif', note: '圆润柔和' },
  { id: 'deng', name: '等线', family: '"DengXian","PingFang SC",sans-serif', note: '现代简洁' }
];

export const UI_FONTS5 = [
  { id: 'sys', name: '系统默认', family: '-apple-system,"PingFang SC","Microsoft YaHei",sans-serif' },
  { id: 'modern', name: '现代黑体', family: '"Microsoft YaHei","PingFang SC",sans-serif' },
  { id: 'round', name: '圆润', family: '"YouYuan","Yuanti SC",sans-serif' },
  { id: 'elegant', name: '优雅', family: '"Kaiti SC","KaiTi",serif' },
  { id: 'mono', name: '等宽', family: '"Consolas","SF Mono",monospace' }
];

export const THEMES_DAY8 = [
  { id: 'warm', name: '暖米色', bg: '#F7F2E7', paper: '#FBF7EC', ink: '#3B2F22', body: '#4A3D2B' },
  { id: 'ivory', name: '象牙白', bg: '#F4F1EA', paper: '#FDFCF8', ink: '#33302A', body: '#45413A' },
  { id: 'retro', name: '复古纸黄', bg: '#F1E3BC', paper: '#F6EAC6', ink: '#4A3A20', body: '#57482A' },
  { id: 'sage', name: '淡灰绿', bg: '#E3EBDD', paper: '#EAF1E4', ink: '#2F4034', body: '#41503F' },
  { id: 'cream', name: '奶油', bg: '#FAF3E3', paper: '#FDF8EC', ink: '#453A26', body: '#57492F' },
  { id: 'sky', name: '晴空蓝', bg: '#E6EEF6', paper: '#EFF5FB', ink: '#2E3D4D', body: '#42536A' },
  { id: 'rose', name: '浅玫瑰', bg: '#F6EAE7', paper: '#FBF0ED', ink: '#47333A', body: '#5C444C' },
  { id: 'oat', name: '燕麦灰', bg: '#ECEAE6', paper: '#F4F2EE', ink: '#3A3835', body: '#4E4B46' }
];

export const THEMES_NIGHT3 = [
  { id: 'n-gray', name: '深灰', bg: '#26262A', paper: '#2C2C30', ink: '#D9D5CC', body: '#C9C5BC' },
  { id: 'n-blue', name: '深蓝灰', bg: '#232A33', paper: '#29313C', ink: '#D5DAE2', body: '#BEC7D4' },
  { id: 'n-warm', name: '深暖灰', bg: '#2A2521', paper: '#322B26', ink: '#E0D6C6', body: '#CDBFA9' }
];

export const ACCENTS5 = [
  { id: 'gold', name: '金', value: '#B08D4F' },
  { id: 'green', name: '墨绿', value: '#5F7161' },
  { id: 'blue', name: '黛蓝', value: '#4A6076' },
  { id: 'brick', name: '砖红', value: '#A8543F' },
  { id: 'purple', name: '黛紫', value: '#6E5A7E' }
];

export const INK5 = [
  { id: 'ink', name: '墨黑', value: '#14110D' },
  { id: 'forest', name: '墨绿', value: '#1F4A2C' },
  { id: 'sea', name: '藏青', value: '#16324F' },
  { id: 'brick', name: '赭红', value: '#7A2E20' },
  { id: 'gray', name: '浅灰', value: '#A39E93' }
];

export const MARGIN_PRESETS = {
  small: { side: 40, vgap: 28, label: '小' },
  medium: { side: 64, vgap: 44, label: '中' },
  large: { side: 96, vgap: 64, label: '大' }
};

export const CATEGORIES = [
  { id: 'type', name: '阅读排版' },
  { id: 'theme', name: '主题外观' },
  { id: 'turn', name: '翻页体验' },
  { id: 'chrome', name: '工具栏与显示' },
  { id: 'misc', name: '其他设置' }
];

/** 对比度：两色相对亮度比 */
export function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const h = String(hex || '').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const rgb = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
    const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };
  const a = lum(hexA), b = lum(hexB);
  const hi = Math.max(a, b), lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

/** 搜索：按分类名过滤 */
export function filterCategories(categories, q) {
  const s = String(q || '').trim();
  if (!s) return categories.slice();
  return categories.filter((c) => c.name.indexOf(s) >= 0);
}

const STYLE_ID = 'rd-settings-style-v1';

function css() {
  return `
.rdset{position:fixed;inset:0;z-index:80;display:none;
  font-family:var(--uifont,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif)}
.rdset.on{display:block}
.rdset .veil{position:absolute;inset:0;background:rgba(20,16,8,.18);
  -webkit-backdrop-filter:blur(1.2px);backdrop-filter:blur(1.2px);opacity:0;
  transition:opacity ${SET.fadeMs}ms ease}
.rdset.on .veil{opacity:1}
.rdset{--sbg1:#FDFBF6;--sbg2:#F8F2E6;--scard:#fff;--sline:rgba(60,50,30,.09);
  --sink:#3B2F22;--sbody:#4A3D2B;--smuted:#8A795C;--snav:rgba(247,242,231,.55);
  --sseg:rgba(60,50,30,.07);--sseg2:rgba(60,50,30,.06);--sshadow:0 4px 14px rgba(80,64,30,.05)}
body.night .rdset{--sbg1:#22232A;--sbg2:#1B1C22;--scard:#2A2C33;--sline:rgba(255,255,255,.10);
  --sink:#E8E3D8;--sbody:#D5D0C4;--smuted:#9A9488;--snav:rgba(35,36,42,.72);
  --sseg:rgba(255,255,255,.08);--sseg2:rgba(255,255,255,.07);--sshadow:0 4px 14px rgba(0,0,0,.35)}
.rdset .win{position:absolute;left:${SET.marginX}px;right:${SET.marginX}px;
  top:${SET.marginTop}px;bottom:${SET.marginTop}px;border-radius:${SET.radius}px;overflow:hidden;
  background:linear-gradient(155deg,var(--sbg1),var(--sbg2));
  box-shadow:0 34px 90px rgba(50,38,12,.4),0 4px 18px rgba(50,38,12,.18);
  color:var(--sink);display:flex;flex-direction:column;
  opacity:0;transform:scale(.96) translateY(10px);
  transition:opacity ${SET.fadeMs}ms ease,transform ${SET.enterMs}ms ${SET.curve}}
.rdset.on .win{opacity:1;transform:none}
.rdset .aura{position:absolute;inset:0;pointer-events:none;z-index:0}
.rdset .aura i{position:absolute;display:block;border-radius:50%}
.rdset .aura .a1{width:380px;height:380px;top:-170px;right:-90px;
  background:radial-gradient(circle,rgba(222,186,116,.34),transparent 68%)}
.rdset .aura .a2{width:420px;height:420px;bottom:-210px;left:-120px;
  background:radial-gradient(circle,rgba(158,182,146,.26),transparent 68%)}
.rdset .aura .a3{width:300px;height:300px;top:38%;right:-150px;
  background:radial-gradient(circle,rgba(146,168,198,.16),transparent 68%)}
.rdset .top{position:relative;z-index:2;height:${SET.topH}px;flex:none;display:flex;align-items:center;
  gap:12px;padding:0 16px;border-bottom:1px solid rgba(60,50,30,.09)}
.rdset .top .back{font-size:13px;color:var(--muted);background:none;border:0;cursor:pointer;
  padding:4px 6px;border-radius:7px}
.rdset .top .back:hover{background:rgba(60,50,30,.05)}
.rdset .top .tag{background:var(--scard);border:1px solid var(--sline);border-radius:9px;
  padding:6px 16px;font-size:13px;font-weight:600;color:var(--sink);
  box-shadow:0 2px 8px rgba(80,64,30,.06)}
.rdset .top .sp{flex:1}
.rdset .top .x{width:30px;height:30px;border-radius:50%;border:0;cursor:pointer;
  background:var(--sseg2);color:var(--smuted);font-size:14px;line-height:1}
.rdset .main{position:relative;z-index:2;flex:1;min-height:0;display:flex}
.rdset nav{width:${SET.navW}px;flex:none;padding:${SET.navPad};box-sizing:border-box;
  background:var(--snav);border-right:1px solid var(--sline);
  display:flex;flex-direction:column;gap:10px;overflow:auto}
.rdset .person{display:flex;align-items:center;gap:10px}
.rdset .ava{width:40px;height:40px;border-radius:50%;flex:none;
  background:linear-gradient(145deg,#D8B878,#A37F3B);color:#FFF8E8;
  font-size:16px;font-weight:600;display:flex;align-items:center;justify-content:center}
.rdset .who b{display:block;font-size:14px;font-weight:600;color:var(--sink)}
.rdset .who span{font-size:11px;color:var(--smuted)}
.rdset .qbox{display:flex;align-items:center;gap:6px;background:var(--sseg2);
  border-radius:9px;padding:7px 10px;color:var(--faint)}
.rdset .qbox input{flex:1;min-width:0;border:0;background:transparent;outline:none;
  font-size:12.5px;color:var(--sink);font-family:inherit}
.rdset .nv{display:flex;flex-direction:column;gap:2px;margin-top:2px}
.rdset .ni{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;
  font-size:13.5px;color:var(--sbody);cursor:pointer;border:0;background:transparent;
  font-family:inherit;text-align:left}
.rdset .ni i{width:7px;height:7px;border-radius:2.5px;background:var(--accent);opacity:.55;flex:none}
.rdset .ni.on{background:rgba(176,141,79,.16);font-weight:600;color:var(--ink)}
.rdset .ni.on i{opacity:1}
.rdset .navgrp{font-size:11px;color:var(--smuted);letter-spacing:.8px;margin:14px 10px 5px}
.rdset .foot{margin-top:auto;font-size:11px;color:var(--smuted);padding:6px 10px 0}
.rdset .empty{font-size:12.5px;color:var(--muted);padding:6px 10px}
.rdset .content{flex:1;min-width:0;overflow:auto;padding:${SET.contentPad};box-sizing:border-box}
.rdset .content::-webkit-scrollbar{width:6px}
.rdset .content::-webkit-scrollbar-thumb{background:rgba(60,50,30,.18);border-radius:3px}
.rdset h1{font-family:"Songti SC","STSong",serif;font-size:24px;font-weight:700;margin:0 0 6px;color:var(--sink)}
.rdset .sub{font-size:12.5px;color:var(--smuted);margin:0 0 22px}
.rdset .gt{font-size:11.5px;color:var(--smuted);letter-spacing:.6px;margin:22px 0 9px}
.rdset .gt:first-of-type{margin-top:0}
.rdset .card{background:var(--scard);border:1px solid var(--sline);border-radius:15px;
  box-shadow:var(--sshadow);padding:16px 18px;margin-bottom:10px}
.rdset .card.list{padding:6px 18px}
.rdset .srow{display:flex;align-items:center;gap:12px;padding:11px 2px;
  border-bottom:1px solid var(--sline);font-size:13.5px;color:var(--sink)}
.rdset .list .srow:last-child{border-bottom:0}
.rdset .srow .sv{margin-left:auto;font-size:12.5px;color:var(--smuted);white-space:nowrap}
.rdset .srow .hint{display:block;font-size:11px;color:var(--smuted);margin-top:2px}
.rdset .danger{color:#B4473F}
.rdset .seg{display:flex;background:var(--sseg);border-radius:10px;padding:3px;gap:2px;flex:none}
.rdset .seg button{border:0;background:transparent;border-radius:8px;font-size:12.5px;
  padding:5px 12px;color:var(--sbody);cursor:pointer;font-family:inherit;white-space:nowrap}
.rdset .seg button.on{background:var(--scard);box-shadow:0 2px 6px rgba(80,64,30,.18);font-weight:600;color:var(--sink)}
.rdset .txtbtn{border:1px solid var(--sline);background:var(--scard);border-radius:9px;
  padding:6px 14px;font-size:12.5px;color:var(--body);cursor:pointer;font-family:inherit}
.rdset .fonts{display:flex;flex-direction:column}
.rdset .frow{display:flex;align-items:center;gap:10px;padding:10px 2px;
  border-bottom:1px solid var(--sline);cursor:pointer;border-radius:9px;transition:background-color .18s}
.rdset .frow.on{background:rgba(176,141,79,.14)}
.rdset .frow.on .fname{animation:pickPop .42s cubic-bezier(.34,1.56,.64,1)}
@keyframes pickPop{0%{transform:scale(1)}45%{transform:scale(1.06)}100%{transform:scale(1)}}
.rdset .frow:last-child{border-bottom:0}
.rdset .frow .fname{width:170px;flex:none;font-size:18px}
.rdset .frow .fnote{font-size:11.5px;color:var(--muted)}
.rdset .frow .tick{margin-left:auto;color:var(--accent);font-weight:700}
.rdset .sample{border-radius:11px;padding:15px 19px;background:var(--paper);color:var(--body);
  font-family:var(--rdfont,inherit);line-height:var(--rdlh,1.9);font-size:var(--rdfs,17px)}
.rdset .sample p{margin:0 0 .5em}
.rdset .sample p:last-child{margin-bottom:0}
.rdset .slid{display:flex;align-items:center;gap:10px}
.rdset .slid .rd-drop-track{flex:1}
.rdset .themes{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}
.rdset .themes.night{grid-template-columns:repeat(3,1fr);max-width:75%}
.rdset .tcard{border:2px solid transparent;border-radius:13px;padding:5px;cursor:pointer;background:none}
.rdset .tcard.on{border-color:var(--accent)}
.rdset .tpage{height:74px;border-radius:9px;padding:7px 8px;box-sizing:border-box;overflow:hidden}
.rdset .tpage b{display:block;font-size:8.5px;margin-bottom:4px}
.rdset .tpage u{display:block;height:3px;border-radius:2px;margin-bottom:4px;text-decoration:none;opacity:.55}
.rdset .tpage em{display:block;height:2px;border-radius:1px;margin-top:5px;width:60%}
.rdset .tname{font-size:11px;color:var(--smuted);text-align:center;margin-top:4px}
.rdset .dots{display:flex;gap:12px;align-items:center}
.rdset .dot{width:26px;height:26px;border-radius:50%;border:0;cursor:pointer;position:relative}
.rdset .dot.on::after{content:'';position:absolute;inset:-5px;border-radius:50%;
  border:2px solid var(--accent);pointer-events:none}
.rdset .sw{position:relative;width:46px;height:28px;border-radius:999px;background:rgba(60,50,30,.18);
  border:0;cursor:pointer;flex:none;transition:background .3s}
.rdset .sw.on{background:var(--accent)}
.rdset .sw b{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;
  background:radial-gradient(circle at 35% 30%,#fff,rgba(255,255,255,.82) 60%,rgba(240,235,225,.9));
  box-shadow:0 1px 3px rgba(60,45,15,.35);transition:left .3s cubic-bezier(.34,1.4,.64,1)}
.rdset .sw.on b{left:21px}
.rdset .warn{font-size:11.5px;color:#B4473F;margin-top:6px;line-height:1.5}
.rdset .pcard{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.rdset .popt{border:1.5px solid var(--sline);border-radius:13px;padding:10px;cursor:pointer;
  background:var(--scard);text-align:left;font-family:inherit}
.rdset .popt.on{border-color:var(--accent);background:rgba(176,141,79,.12)}
.rdset .popt .demo{height:104px;border-radius:10px;background:rgba(60,50,30,.05);
  display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:6px;
  --stagepad:calc(64px * 0.12);padding:var(--stagepad)}
.rdset .popt .pg{width:64px;height:78px;background:#FBF7EC;border:1px solid #E3D9C2;border-radius:3px;
  box-shadow:0 2px 6px rgba(90,70,30,.18);padding:10px 11px;box-sizing:border-box;perspective:340px}
.rdset .popt .pg u{display:block;height:4px;border-radius:2px;background:#CBBFA3;margin-bottom:6px;text-decoration:none}
.rdset .popt .pg u.s{width:62%}
.rdset .popt .pg i{position:absolute;right:8px;bottom:5px;font-style:normal;font-size:10px;color:#A08C5F}
.rdset .popt .pg em{display:block;height:2px;width:70%;background:var(--accent);border-radius:1px}
.rdset .popt .nm{font-size:12.5px;font-weight:600;color:var(--ink)}
.rdset .popt .ds{font-size:11px;color:var(--muted)}
.rdset.less-motion .popt .pg,.rdset.less-motion .popt .pg u{animation:none !important;transition:none !important}
.rdset .cc{display:flex;align-items:center;gap:10px}
.rdset .picker{position:relative;width:192px;user-select:none;touch-action:none}
.rdset .picker .sv{position:relative;height:120px;border-radius:10px;cursor:crosshair;overflow:hidden;
  border:1px solid var(--sline)}
.rdset .picker .sv .dot2{position:absolute;width:12px;height:12px;border-radius:50%;
  border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35);transform:translate(-50%,-50%);pointer-events:none}
.rdset .picker .hue{position:relative;height:14px;border-radius:7px;margin-top:10px;cursor:pointer;
  background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);border:1px solid var(--sline)}
.rdset .picker .hue .dot2{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;
  transform:translate(-50%,-50%);background:transparent;border:2px solid #fff;
  box-shadow:0 0 0 1px rgba(0,0,0,.35);pointer-events:none}
.rdset .cc input[type=color]{width:34px;height:34px;border:0;background:none;padding:0;
  border-radius:50%;overflow:hidden;cursor:pointer;-webkit-appearance:none;appearance:none;
  box-shadow:0 0 0 1px rgba(60,50,30,.18),0 1px 4px rgba(60,45,15,.18)}
.rdset .picker{position:relative;width:192px;user-select:none;touch-action:none}
.rdset .picker .sv{position:relative;height:120px;border-radius:10px;cursor:crosshair;overflow:hidden;
  border:1px solid var(--sline)}
.rdset .picker .sv .dot2{position:absolute;width:12px;height:12px;border-radius:50%;
  border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35);transform:translate(-50%,-50%);pointer-events:none}
.rdset .picker .hue{position:relative;height:14px;border-radius:7px;margin-top:10px;cursor:pointer;
  background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);border:1px solid var(--sline)}
.rdset .picker .hue .dot2{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;
  transform:translate(-50%,-50%);background:transparent;border:2px solid #fff;
  box-shadow:0 0 0 1px rgba(0,0,0,.35);pointer-events:none}
.rdset .cc input[type=color]::-webkit-color-swatch-wrapper{padding:0;border-radius:50%}
.rdset .picker{position:relative;width:192px;user-select:none;touch-action:none}
.rdset .picker .sv{position:relative;height:120px;border-radius:10px;cursor:crosshair;overflow:hidden;
  border:1px solid var(--sline)}
.rdset .picker .sv .dot2{position:absolute;width:12px;height:12px;border-radius:50%;
  border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35);transform:translate(-50%,-50%);pointer-events:none}
.rdset .picker .hue{position:relative;height:14px;border-radius:7px;margin-top:10px;cursor:pointer;
  background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);border:1px solid var(--sline)}
.rdset .picker .hue .dot2{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;
  transform:translate(-50%,-50%);background:transparent;border:2px solid #fff;
  box-shadow:0 0 0 1px rgba(0,0,0,.35);pointer-events:none}
.rdset .cc input[type=color]::-webkit-color-swatch{border:0;border-radius:50%}
.rdset .picker{position:relative;width:192px;user-select:none;touch-action:none}
.rdset .picker .sv{position:relative;height:120px;border-radius:10px;cursor:crosshair;overflow:hidden;
  border:1px solid var(--sline)}
.rdset .picker .sv .dot2{position:absolute;width:12px;height:12px;border-radius:50%;
  border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.35);transform:translate(-50%,-50%);pointer-events:none}
.rdset .picker .hue{position:relative;height:14px;border-radius:7px;margin-top:10px;cursor:pointer;
  background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00);border:1px solid var(--sline)}
.rdset .picker .hue .dot2{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;
  transform:translate(-50%,-50%);background:transparent;border:2px solid #fff;
  box-shadow:0 0 0 1px rgba(0,0,0,.35);pointer-events:none}
.rdset .cc input[type=color]::-moz-color-swatch{border:0;border-radius:50%}
.rdset .cc code{font-size:12px;color:var(--muted);font-family:ui-monospace,Consolas,monospace}

@keyframes kN{0%,49.9%{opacity:1}50%,100%{opacity:0}}
@keyframes kS{0%{transform:translateX(108%);box-shadow:-8px 0 12px rgba(90,70,30,0)}12%{box-shadow:-8px 0 12px rgba(90,70,30,.28)}38%,78%{transform:translateX(0);box-shadow:0 2px 6px rgba(90,70,30,.18)}92%,100%{transform:translateX(0);opacity:0}}
@keyframes kF{0%{opacity:0;transform:translateY(3px)}38%,78%{opacity:1;transform:translateY(0)}94%,100%{opacity:0;transform:translateY(0)}}
@keyframes kC{0%{transform:rotateY(-72deg);filter:brightness(.82)}38%,78%{transform:rotateY(0deg);filter:brightness(1)}94%,100%{transform:rotateY(0deg);opacity:0}}
.rdset .popt .pg.animN{animation:kN 2.2s steps(1,end) infinite}
.rdset .popt .pg.animS{animation:kS 2.2s cubic-bezier(.32,.72,0,1) infinite;will-change:transform,opacity}
.rdset .popt .pg.animF{animation:kF 2.2s cubic-bezier(.32,.72,0,1) infinite;will-change:transform,opacity}
.rdset .popt .pg.animC{animation:kC 2.2s cubic-bezier(.32,.72,0,1) infinite;transform-origin:left center;will-change:transform,opacity}
.rdset.less-motion .popt .pg{animation:none !important}
.rdset.dui-compact .ni{padding:5px 10px}
.rdset.dui-compact .content{padding:22px 36px 30px}
.rdset.dui-loose .ni{padding:12px 10px}
.rdset.dui-loose .content{padding:38px 52px 48px}
`;
}

function ensureSettingsCss(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = css();
  doc.head.appendChild(st);
}

const el = (doc, tag, cls, text) => {
  const n = doc.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

/** 通用开关 */
function toggle(doc, on, onChange) {
  const b = el(doc, 'button', 'sw' + (on ? ' on' : ''));
  b.type = 'button';
  b.appendChild(el(doc, 'b'));
  b.addEventListener('click', () => {
    const next = !b.classList.contains('on');
    b.classList.toggle('on', next);
    onChange(next);
  });
  return b;
}

/** 通用分段 */
function seg(doc, options, value, onChange) {
  const wrap = el(doc, 'div', 'seg');
  const btns = options.map((o) => {
    const b = el(doc, 'button', o[0] === value ? 'on' : '', o[1]);
    b.type = 'button';
    b.addEventListener('click', () => {
      btns.forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onChange(o[0]);
    });
    wrap.appendChild(b);
    return b;
  });
  return wrap;
}

/** 一行：标签 + 右侧控件 */
function srow(doc, label, control, hint) {
  const row = el(doc, 'div', 'srow');
  const left = el(doc, 'div');
  left.appendChild(document.createTextNode(label));
  if (hint) left.appendChild(el(doc, 'span', 'hint', hint));
  row.appendChild(left);
  const right = el(doc, 'div', 'sv');
  if (control) right.appendChild(control);
  row.appendChild(right);
  return row;
}

/**
 * @param {{doc?:Document, state:Object, handlers:Object}} opts
 */
export function createSettings(opts = {}) {
  const doc = opts.doc || document;
  ensureSettingsCss(doc);
  let state = opts.state || {};
  const h = opts.handlers || {};

  const root = el(doc, 'div', 'rdset');
  root.innerHTML =
    '<div class="veil"></div>' +
    '<div class="win">' +
    '  <div class="aura"><i class="a1"></i><i class="a2"></i><i class="a3"></i></div>' +
    '  <div class="top">' +
    '    <button class="back">← 返回阅读</button><span class="sp"></span>' +
    '    <span class="tag">设置</span>' +
    '    <span class="sp"></span><button class="x">✕</button>' +
    '  </div>' +
    '  <div class="main">' +
    '    <nav>' +
    '      <div class="person"><div class="ava">M</div><div class="who"><b>Miyazaki</b><span>读书 · 本机</span></div></div>' +
    '      <div class="qbox"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="text" placeholder="搜索设置" aria-label="搜索设置"></div>' +
    '      <div class="navgrp">分类</div>' +
    '      <div class="nv"></div>' +
    '      <div class="foot"></div>' +
    '    </nav>' +
    '    <div class="content"></div>' +
    '  </div>' +
    '</div>';
  doc.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  let gapSliderRef = null;
  let openFlag = false;
  let current = state.category || 'type';
  let query = '';

  function renderNav() {
    const list = $('.nv');
    const nv = $('.nv');
    const nav = root.querySelector('nav');
    const keep = nv.querySelectorAll('.ni').length;
    nv.textContent = '';
    const items = filterCategories(CATEGORIES, query);
    if (!items.length) {
      nv.appendChild(el(doc, 'div', 'empty', '没有匹配的设置'));
      return;
    }
    items.forEach((c) => {
      const b = el(doc, 'button', 'ni' + (c.id === current ? ' on' : ''));
      b.type = 'button';
      b.appendChild(el(doc, 'i'));
      b.appendChild(document.createTextNode(c.name));
      b.addEventListener('click', () => {
        current = c.id;
        state.category = c.id;
        if (h.onCategory) h.onCategory(c.id);
        renderNav();
        renderContent(true);
      });
      nv.appendChild(b);
    });
    if (!keep) nav.scrollTop = 0;
  }

  function header(title, sub) {
    const box = el(doc, 'div');
    box.appendChild(el(doc, 'h1', '', title));
    box.appendChild(el(doc, 'p', 'sub', sub));
    return box;
  }

  function card(list) {
    return el(doc, 'div', 'card' + (list ? ' list' : ''));
  }

  function gtitle(text) {
    return el(doc, 'div', 'gt', text);
  }

  function sampleBlock() {
    const s = el(doc, 'div', 'sample');
    s.innerHTML = '<p>所谓弃族的命运，就是要穿越荒原，再次竖起战旗，返回故乡。</p>' +
      '<p>死不可怕，只是一场长眠。在我可以吞噬这个世界之前，与其孤独跋涉，不如安然沉睡。</p>';
    return s;
  }

  /* ---------------- 阅读排版 ---------------- */
  function renderType(box) {
    box.appendChild(header('阅读排版', '正文字体、字号与版心，改完立刻作用在正文上。'));

    box.appendChild(gtitle('正文字体'));
    const fc = card(true);
    const fonts = el(doc, 'div', 'fonts');
    FONTS7.forEach((f) => {
      const row = el(doc, 'div', 'frow');
      const nm = el(doc, 'div', 'fname', f.name + ' · 龙族');
      nm.style.fontFamily = f.family;
      row.appendChild(nm);
      row.appendChild(el(doc, 'div', 'fnote', f.note));
      if (state.font === f.id) { row.classList.add('on'); row.appendChild(el(doc, 'div', 'tick', '✓')); }
      row.addEventListener('click', () => {
        state.font = f.id;
        h.set('font', f.id);
        renderNav();
        renderContent(false);
      });
      fonts.appendChild(row);
    });
    fc.appendChild(fonts);
    box.appendChild(fc);

    box.appendChild(gtitle('样张'));
    const sc = card();
    sc.appendChild(sampleBlock());
    box.appendChild(sc);

    box.appendChild(gtitle('字号与行距'));
    const ac = card();
    const fsRow = srow(doc, '字号', el(doc, 'span', 'sv', state.fs + 'px'));
    ac.appendChild(fsRow);
    const fsSlider = h.slider(doc, {
      min: 12, max: 28, value: state.fs,
      onInput: (v) => { fsRow.querySelector('.sv').textContent = v + 'px'; h.set('fs', v); }
    });
    ac.appendChild(fsSlider);
    const lhVal = (Number(state.lh) || 1.9).toFixed(2);
    const lhRow = srow(doc, '行距', el(doc, 'span', 'sv', lhVal));
    ac.appendChild(lhRow);
    const lhSlider = h.slider(doc, {
      min: 1.5, max: 2.5, value: Number(state.lh) || 1.9, step: 0.05,
      onInput: (v) => { lhRow.querySelector('.sv').textContent = Number(v).toFixed(2); h.set('lh', Number(v)); }
    });
    ac.appendChild(lhSlider);
    box.appendChild(ac);

    box.appendChild(gtitle('版心布局'));
    const cc = card();
    const colRow = srow(doc, '版心', seg(doc, [['auto', '自动'], ['single', '单栏'], ['double', '双栏']],
      state.column || 'auto', (v) => h.set('column', v)), '手动优先于自动，两端分开存');
    cc.appendChild(colRow);
    box.appendChild(cc);

    box.appendChild(gtitle('阅读边距'));
    const mc = card();
    const presetRow = srow(doc, '预设', seg(doc, [['small', '小'], ['medium', '中'], ['large', '大']],
      state.marginPreset || 'medium', (v) => {
        const p = MARGIN_PRESETS[v];
        state.marginPreset = v;
        state.marginSide = p.side;
        state.marginVgap = p.vgap;
        h.set('margins', { side: p.side, vgap: p.vgap, preset: v });
        renderContent(false);
      }));
    mc.appendChild(presetRow);
    const sideRow = srow(doc, '左右', el(doc, 'span', 'sv', (state.marginSide || 64) + 'px'));
    mc.appendChild(sideRow);
    mc.appendChild(h.slider(doc, {
      min: 24, max: 120, value: state.marginSide || 64,
      onInput: (v) => {
        sideRow.querySelector('.sv').textContent = v + 'px';
        state.marginSide = v;
        state.marginPreset = '';
        mc.querySelectorAll('.seg button').forEach((b) => b.classList.remove('on'));
        h.set('margins', { side: v, vgap: state.marginVgap || 44, preset: '' });
      }
    }));
    const vgRow = srow(doc, '上下', el(doc, 'span', 'sv', (state.marginVgap || 44) + 'px'));
    mc.appendChild(vgRow);
    mc.appendChild(h.slider(doc, {
      min: 16, max: 80, value: state.marginVgap || 44,
      onInput: (v) => {
        vgRow.querySelector('.sv').textContent = v + 'px';
        state.marginVgap = v;
        state.marginPreset = '';
        mc.querySelectorAll('.seg button').forEach((b) => b.classList.remove('on'));
        h.set('margins', { side: state.marginSide || 64, vgap: v, preset: '' });
      }
    }));
    box.appendChild(mc);
  }

  /* ---------------- 主题外观 ---------------- */
  function themeCard(t, on, onClick) {
    const c = el(doc, 'button', 'tcard' + (on ? ' on' : ''));
    c.type = 'button';
    const pg = el(doc, 'div', 'tpage');
    pg.style.background = t.paper;

    const u1 = el(doc, 'u'); u1.style.background = t.body; pg.appendChild(u1);
    const u2 = el(doc, 'u'); u2.style.background = t.body; u2.style.width = '80%'; pg.appendChild(u2);
    const em = el(doc, 'em'); em.style.background = 'var(--accent)'; pg.appendChild(em);
    c.appendChild(pg);
    c.appendChild(el(doc, 'div', 'tname', t.name));
    c.addEventListener('click', onClick);
    return c;
  }

  function renderTheme(box) {
    box.appendChild(header('主题外观', '底色、强调色与界面字体，换主题会立刻作用到阅读页。'));

    box.appendChild(gtitle('白天主题'));
    const dc = card();
    const grid = el(doc, 'div', 'themes');
    THEMES_DAY8.forEach((t) => {
      grid.appendChild(themeCard(t, state.themeId === t.id, () => {
        state.themeId = t.id;
        state.customBg = '';
        h.applyTheme(t.id, '');
        renderContent(false);
      }));
    });
    dc.appendChild(grid);
    box.appendChild(dc);
    const cc = card();
    const ccRow = el(doc, 'div', 'srow');
    const ccLeft = el(doc, 'div');
    ccLeft.appendChild(document.createTextNode('自定义背景'));
    const startHex = state.customBg || (THEMES_DAY8.find((x) => x.id === state.themeId) || THEMES_DAY8[0]).bg;
    const wrap = el(doc, 'div', 'cc');
    const picker = el(doc, 'div', 'picker');
    const sv = el(doc, 'div', 'sv');
    const svDot = el(doc, 'div', 'dot2');
    const hue = el(doc, 'div', 'hue');
    const hueDot = el(doc, 'div', 'dot2');
    sv.appendChild(svDot);
    hue.appendChild(hueDot);
    picker.appendChild(sv);
    picker.appendChild(hue);
    const hex = el(doc, 'code', '', startHex.toUpperCase());
    wrap.appendChild(picker);
    wrap.appendChild(hex);

    const rgb2hsv = function (hex) {
      const h0 = String(hex || '#F7F2E7').replace('#', '');
      const f = h0.length === 3 ? h0.split('').map(function (c) { return c + c; }).join('') : h0;
      const r = parseInt(f.slice(0, 2), 16) / 255, g = parseInt(f.slice(2, 4), 16) / 255, b = parseInt(f.slice(4, 6), 16) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      let hh = 0;
      if (d) {
        if (mx === r) hh = ((g - b) / d) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4;
        hh *= 60; if (hh < 0) hh += 360;
      }
      return { h: hh, s: mx ? d / mx : 0, v: mx };
    };
    const hsv2hex = function (h, s, v) {
      const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
      let rr = 0, gg = 0, bb = 0;
      if (h < 60) { rr = c; gg = x; } else if (h < 120) { rr = x; gg = c; }
      else if (h < 180) { gg = c; bb = x; } else if (h < 240) { gg = x; bb = c; }
      else if (h < 300) { rr = x; bb = c; } else { rr = c; bb = x; }
      const to = function (n) { const s2 = Math.round((n + m) * 255).toString(16); return s2.length === 1 ? '0' + s2 : s2; };
      return '#' + to(rr) + to(gg) + to(bb);
    };

    const hsv = rgb2hsv(startHex);
    let H = hsv.h, S = hsv.s, V = hsv.v;

    const paintPicker = function () {
      sv.style.background = 'linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, hsl(' + H + ',100%,50%))';
      svDot.style.left = (S * 100) + '%';
      svDot.style.top = ((1 - V) * 100) + '%';
      svDot.style.background = hsv2hex(H, S, V);
      hueDot.style.left = (H / 360 * 100) + '%';
      hueDot.style.background = 'hsl(' + H + ',100%,50%)';
    };

    const commit = function (apply) {
      const hexv = hsv2hex(H, S, V);
      hex.textContent = hexv.toUpperCase();
      state.customBg = hexv;
      state.themeId = '';
      if (apply) h.applyTheme('', hexv);       // 拖动过程中就实时预览背景
    };

    const drag = function (which) {
      return function (e) {
        const move = function (ev) {
          const r = (which === 'sv' ? sv : hue).getBoundingClientRect();
          if (which === 'sv') {
            S = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
            V = 1 - Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
          } else {
            H = Math.min(359.9, Math.max(0, (ev.clientX - r.left) / r.width * 360));
          }
          paintPicker();
          commit(true);
        };
        move(e);
        const up = function () { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); h.set('customBg', state.customBg); };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        e.preventDefault();
      };
    };
    sv.addEventListener('pointerdown', drag('sv'));
    hue.addEventListener('pointerdown', drag('hue'));
    paintPicker();

    ccRow.appendChild(ccLeft);
    ccRow.appendChild(wrap);
    cc.appendChild(ccRow);
    box.appendChild(cc);

    box.appendChild(gtitle('夜间主题'));
    const nc = card();
    const ngrid = el(doc, 'div', 'themes night');
    THEMES_NIGHT3.forEach((t) => {
      ngrid.appendChild(themeCard(t, state.themeId === t.id, () => {
        state.themeId = t.id;
        state.customBg = '';
        h.applyTheme(t.id, '');
        renderContent(false);
      }));
    });
    nc.appendChild(ngrid);
    box.appendChild(nc);

    box.appendChild(gtitle('强调色'));
    const acc = card();
    const dots = el(doc, 'div', 'dots');
    ACCENTS5.forEach((a) => {
      const d = el(doc, 'button', 'dot' + (state.accent === a.value ? ' on' : ''));
      d.type = 'button';
      d.style.background = a.value;
      d.title = a.name;
      d.addEventListener('click', () => {
        state.accent = a.value;
        h.set('accent', a.value);
        renderContent(false);
      });
      dots.appendChild(d);
    });
    acc.appendChild(dots);
    box.appendChild(acc);

    box.appendChild(gtitle('字体颜色'));
    const inkc = card();
    inkc.appendChild(srow(doc, '匹配方式', seg(doc, [['auto', '自动匹配'], ['manual', '手动选色']],
      state.inkMode || 'auto', (v) => {
        state.inkMode = v;
        h.set('inkMode', v);
        renderContent(false);
      }), '手动选色作用于正文与样张'));
    if (state.inkMode === 'manual') {
      const idots = el(doc, 'div', 'dots');
      INK5.forEach((c) => {
        const d = el(doc, 'button', 'dot' + (state.inkColor === c.value ? ' on' : ''));
        d.type = 'button';
        d.style.background = c.value;
        d.title = c.name;
        d.addEventListener('click', () => {
          state.inkColor = c.value;
          h.set('inkColor', c.value);
          renderContent(false);
        });
        idots.appendChild(d);
      });
      inkc.appendChild(idots);
      const paper = h.currentPaper ? h.currentPaper() : '#FBF7EC';
      const ratio = contrastRatio(state.inkColor || INK5[0].value, paper);
      if (ratio < 3) {
        inkc.appendChild(el(doc, 'div', 'warn', '这个颜色和当前底色对比太弱，长时间读会累——换深一点，或切回自动匹配。'));
      }
    }
    box.appendChild(inkc);

    box.appendChild(gtitle('自动日夜切换'));
    const at = card();
    at.appendChild(srow(doc, '自动切换', toggle(doc, state.autoTheme !== false, (v) => h.set('autoTheme', v)),
      '手动切过一次后，自动切换暂停到下一个时间点再接管。'));
    const dayRow = srow(doc, '白天开始', el(doc, 'span', 'sv', state.dayStart || '07:00'));
    at.appendChild(dayRow);
    at.appendChild(h.slider(doc, {
      min: 0, max: 23, value: parseInt((state.dayStart || '07:00').slice(0, 2), 10),
      onInput: (v) => {
        const val = String(v).padStart(2, '0') + ':00';
        dayRow.querySelector('.sv').textContent = val;
        h.set('dayStart', val);
      }
    }));
    const nightRow = srow(doc, '夜间开始', el(doc, 'span', 'sv', state.nightStart || '19:00'));
    at.appendChild(nightRow);
    at.appendChild(h.slider(doc, {
      min: 0, max: 23, value: parseInt((state.nightStart || '19:00').slice(0, 2), 10),
      onInput: (v) => {
        const val = String(v).padStart(2, '0') + ':00';
        nightRow.querySelector('.sv').textContent = val;
        h.set('nightStart', val);
      }
    }));
    box.appendChild(at);

    box.appendChild(gtitle('界面字体'));
    const uif = card(true);
    UI_FONTS5.forEach((f) => {
      const row = el(doc, 'div', 'frow');
      const nm = el(doc, 'div', 'fname', f.name);
      nm.style.fontFamily = f.family;
      nm.style.fontSize = '15px';
      row.appendChild(nm);
      if ((state.uiFont || 'sys') === f.id) row.appendChild(el(doc, 'div', 'tick', '✓'));
      row.addEventListener('click', () => {
        state.uiFont = f.id;
        h.set('uiFont', f.id);
        renderContent(false);
      });
      uif.appendChild(row);
    });
    box.appendChild(uif);

    box.appendChild(gtitle('界面字号'));
    const uis = card();
    uis.appendChild(srow(doc, '字号', seg(doc, [['s', '小'], ['m', '中'], ['l', '大']],
      state.uiSize || 'm', (v) => h.set('uiSize', v))));
    box.appendChild(uis);

    box.appendChild(gtitle('样张'));
    const sc = card();
    sc.appendChild(sampleBlock());
    box.appendChild(sc);
  }

  /* ---------------- 翻页体验 ---------------- */
  const TURN_OPTS = [
    { id: 'none', name: '无动画', desc: '立刻换页' },
    { id: 'slide', name: '平滑滑动', desc: '整页滑过' },
    { id: 'fade', name: '淡入淡出', desc: '渐渐显现' },
    { id: 'sim', name: '仿真', desc: '像纸页翻起' }
  ];

  function renderTurn(box) {
    box.appendChild(header('翻页体验', '翻页方式与手势，改动立刻生效。'));
    box.appendChild(gtitle('翻页方式'));
    const gc = card();
    const grid = el(doc, 'div', 'pcard');
    TURN_OPTS.forEach((o, idx) => {
      const b = el(doc, 'button', 'popt' + ((state.flip || 'slide') === o.id ? ' on' : ''));
      b.type = 'button';
      const demo = el(doc, 'div', 'demo');
      const pg = el(doc, 'div', 'pg ' + ({ none: 'animN', slide: 'animS', fade: 'animF', sim: 'animC' }[o.id] || 'animN'));
      pg.innerHTML = '<u></u><u class="s"></u><u style="width:78%"></u><i>' + (2 + idx) + '</i>';
      demo.appendChild(pg);
      b.appendChild(demo);
      b.appendChild(el(doc, 'div', 'nm', o.name));
      b.appendChild(el(doc, 'div', 'ds', o.desc));
      b.addEventListener('click', () => {
        state.flip = o.id;
        h.set('flip', o.id);
        renderContent(false);
      });
      grid.appendChild(b);
    });
    gc.appendChild(grid);
    box.appendChild(gc);

    box.appendChild(gtitle('其他'));
    const oc = card(true);
    oc.appendChild(srow(doc, '点击翻页', el(doc, 'span', 'sv', '左 30% 上一页 · 右 40% 下一页')));
    oc.appendChild(srow(doc, '长按连续翻页', toggle(doc, state.longPress !== false, (v) => h.set('longPress', v))));
    oc.appendChild(srow(doc, '减少动态效果', seg(doc, [['auto', '跟随系统'], ['on', '开'], ['off', '关']],
      state.reduceMotion || 'auto', (v) => {
        state.reduceMotion = v;
        h.set('reduceMotion', v);
        root.classList.toggle('less-motion', v === 'on');   // 局部：只切类，不重建
      }), '开＝翻页与面板动画降级或关闭'));
    box.appendChild(oc);
  }

  /* ---------------- 工具栏与显示 ---------------- */
  function renderChrome(box) {
    box.appendChild(header('工具栏与显示', '阅读页顶栏与底栏显示什么。'));
    box.appendChild(gtitle('阅读进度'));
    const pc = card();
    pc.appendChild(srow(doc, '底部显示', seg(doc, [['page', '页码'], ['percent', '百分比'], ['both', '两者'], ['hidden', '隐藏']],
      state.progressMode || 'page', (v) => h.set('progressMode', v))));
    box.appendChild(pc);

    box.appendChild(gtitle('时间与电量'));
    const tc = card();
    tc.appendChild(srow(doc, '显示时间', toggle(doc, state.showClock !== false, (v) => h.set('showClock', v)),
      '仅工具栏出现时'));
    tc.appendChild(srow(doc, '时间制式', seg(doc, [['12', '12 小时'], ['24', '24 小时']],
      state.clock24 === false ? '12' : '24', (v) => h.set('clock24', v === '24'))));
    tc.appendChild(srow(doc, '显示电量', toggle(doc, state.showBattery !== false, (v) => h.set('showBattery', v)),
      '读不到就不显示'));
    box.appendChild(tc);

    box.appendChild(gtitle('行为'));
    const bc = card();
    bc.appendChild(srow(doc, '工具栏自动隐藏', toggle(doc, state.autoHide !== false, (v) => h.set('autoHide', v)), '2.5 秒'));
    bc.appendChild(srow(doc, '顶栏显示章节名', toggle(doc, state.showChapter !== false, (v) => h.set('showChapter', v))));
    bc.appendChild(srow(doc, '阅读时常亮', toggle(doc, state.keepAwake === true, (v) => h.set('keepAwake', v))));
    box.appendChild(bc);

    box.appendChild(gtitle('界面密度'));
    const dc = card();
    const gapRow = srow(doc, '组件间距', el(doc, 'span', 'sv', (state.densityGap || 10) + 'px'));
    const gapSliderBox = el(doc, 'div');
    dc.appendChild(srow(doc, '密度', seg(doc, [['compact', '紧凑'], ['standard', '标准'], ['loose', '宽松']],
      state.density || 'standard', (v) => {
        state.density = v;
        const gap = v === 'compact' ? 6 : v === 'loose' ? 16 : 10;
        state.densityGap = gap;
        gapRow.querySelector('.sv').textContent = gap + 'px';
        if (gapSliderRef && gapSliderRef.set) gapSliderRef.set((gap - 4) / 10);
        h.set('densityGap', gap);       // 两处控制永远一致
        h.set('density', v);
      })));

    const gapTrack = h.slider(doc, {
      min: 4, max: 14, value: state.densityGap || 10,
      onInput: (v) => {
        gapRow.querySelector('.sv').textContent = v + 'px';
        state.densityGap = v;
        h.set('densityGap', v);        // 拖滑杆即改实际间距，与预设口径一致
      }
    });
    gapSliderRef = gapTrack.__rdDrop || null;
    dc.appendChild(gapRow);
    dc.appendChild(gapTrack);
    box.appendChild(dc);
  }

  /* ---------------- 其他设置 ---------------- */
  function renderMisc(box) {
    box.appendChild(header('其他设置', '同步、恢复与版本信息。'));
    box.appendChild(gtitle('同步'));
    const sc = card();
    sc.appendChild(srow(doc, '自动同步', toggle(doc, state.syncOn !== false, (v) => h.set('syncOn', v))));
    const dev = el(doc, 'div', 'srow');
    const dl = el(doc, 'div');
    dl.appendChild(document.createTextNode('设备'));
    dl.appendChild(el(doc, 'span', 'hint', h.deviceText ? h.deviceText() : '本机 · 未配对'));
    dev.appendChild(dl);
    sc.appendChild(dev);
    box.appendChild(sc);

    box.appendChild(gtitle('恢复'));
    const rc = card();
    const catRow = el(doc, 'div', 'srow');
    catRow.appendChild(document.createTextNode('恢复本类默认'));
    const rb = el(doc, 'button', 'txtbtn', '恢复');
    rb.type = 'button';
    rb.addEventListener('click', () => { h.restoreCategory(current); });
    catRow.appendChild(rb);
    rc.appendChild(catRow);
    const allRow = el(doc, 'div', 'srow');
    const al = el(doc, 'div');
    al.appendChild(el(doc, 'span', 'danger', '全部恢复默认'));
    al.appendChild(el(doc, 'span', 'hint', '全部恢复需要二次确认；不影响书籍文件和云端进度。'));
    allRow.appendChild(al);
    const ab = el(doc, 'button', 'txtbtn danger', '恢复');
    ab.type = 'button';
    ab.addEventListener('click', () => { h.restoreAll(); });
    allRow.appendChild(ab);
    rc.appendChild(allRow);
    box.appendChild(rc);

    box.appendChild(gtitle('关于'));
    const ac = card();
    ac.appendChild(srow(doc, '版本', el(doc, 'span', 'sv', h.version ? h.version() : '')));
    const bk = srow(doc, '当前书籍', el(doc, 'span', 'sv', h.bookText ? h.bookText() : ''));
    ac.appendChild(bk);
    box.appendChild(ac);
  }

  const RENDERERS = { type: renderType, theme: renderTheme, turn: renderTurn, chrome: renderChrome, misc: renderMisc };

  function renderContent(resetScroll) {
    const box = $('.content');
    const keep = box.scrollTop;
    box.textContent = '';
    const fn = RENDERERS[current] || renderType;
    fn(box);
    root.classList.toggle('dui-compact', state.density === 'compact');
    root.classList.toggle('dui-loose', state.density === 'loose');
    root.classList.toggle('less-motion', state.reduceMotion === 'on');
    box.scrollTop = resetScroll ? 0 : keep;
    if (h.onScroll) h.onScroll(box.scrollTop);
  }

  function open() {
    openFlag = true;
    root.classList.add('on');
    renderNav();
    renderContent(true);
    if (h.onOpen) h.onOpen();
  }

  function close() {
    openFlag = false;
    root.classList.remove('on');
    if (h.onClose) h.onClose();
  }

  $('.x').addEventListener('click', close);
  $('.back').addEventListener('click', close);
  $('.veil').addEventListener('click', close);
  root.querySelector('.qbox input').addEventListener('input', (e) => {
    query = e.target.value;
    renderNav();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openFlag) close();
  });

  return {
    el: root,
    open, close, renderContent,
    patch(k, v) { state[k] = v; },
    setState(next) { state = Object.assign({}, state, next || {}); if (openFlag) renderContent(false); },
    get isOpen() { return openFlag; },
    get category() { return current; }
  };
}
