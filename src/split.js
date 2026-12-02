/**
 * 切章：把整本文本切成分部、章节、超长章的伪子章。
 *
 * 纯函数，不碰 DOM、不碰存储，方便 node:test 直接跑。
 * 规则依据：方案 v3.1 §4（判据待 v3.1 到手后对齐措辞），实测数据见
 * docs/给Ren-v3修订清单-2026-12-02.md 第 2–5 条。
 */

/** 章级标题：序章/楔子/尾声/后记，或 第X章/幕/回/节（可带标题） */
export const HEAD_RE = /^(?:序[ \u3000]?章|楔[ \u3000]?子|尾[ \u3000]?声|后[ \u3000]?记|第[0-9零一二三四五六七八九十百千两]{1,6}[章幕回节])(?:[ \u3000].{0,50})?$/;

/** 同上，但不带标题（裸标题行，标题在下面几行） */
export const BARE_RE = /^(?:序[ \u3000]?章|楔[ \u3000]?子|尾[ \u3000]?声|后[ \u3000]?记|第[0-9零一二三四五六七八九十百千两]{1,6}[章幕回节])$/;

/** 卷/部标题：龙族Ⅰ·火之晨曦 / 龙族III·黑月之潮（中） / 龙族 IV ·奥丁之渊 */
export const VOL_RE = /^龙族[ⅠⅡⅢⅣⅤIVXivx前传0-9 、]{0,8}[·・].{1,24}$/;

const isAscii = (s) => /^[\x00-\x7F]*$/.test(s);

/** 中文数字 → 整数（只处理常见 1–999 写法） */
const CN_DIGIT = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
export function cnToNum(s) {
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  let n = 0, tmp = 0, seen = false;
  for (const c of s) {
    if (c === '十') { tmp = (tmp || 1) * 10; n += tmp; tmp = 0; seen = true; }
    else if (c === '百') { tmp = (tmp || 1) * 100; n += tmp; tmp = 0; seen = true; }
    else if (CN_DIGIT[c] !== undefined) { tmp = CN_DIGIT[c]; seen = true; }
  }
  return seen ? n + tmp : null;
}

/**
 * 取标题里的章号；序章/楔子记 0，尾声/后记记 -1，取不到返回 null。
 * 用于判断「章号是否回退」——目录页里的章号严格递增，正文开头会退回第 1 章。
 */
export function headingNum(line) {
  const t = String(line).trim();
  // 允许带副标题：「序 章　白帝城」「楔子　归途」
  if (/^序[ \u3000]?章(?:[ \u3000].*)?$/.test(t)) return 0;
  if (/^楔[ \u3000]?子(?:[ \u3000].*)?$/.test(t)) return 0;
  if (/^尾[ \u3000]?声(?:[ \u3000].*)?$/.test(t)) return -1;
  if (/^后[ \u3000]?记(?:[ \u3000].*)?$/.test(t)) return -1;
  const m = t.match(/^第([0-9零一二三四五六七八九十百千两]{1,6})[章幕回节]/);
  return m ? cnToNum(m[1]) : null;
}

/**
 * 目录页判据：相邻两个候选标题行之间「没有任何非空行」→ 连成一串；
 * 串长 ≥ tocRunMin 判为目录页。
 * 这是可调参数（Ren 已确认可在 ±范围调，换判据类型须先问）。
 */
export const DEFAULT_OPTS = {
  tocRunMin: 8,        // 目录串最小长度
  maxChapterLen: 20000 // 单章上限，超过按段落边界切伪子章
};

/**
 * 标题归一化（v3.1 条10 / 条11）：
 *   ① 全角空格与所有空白删除
 *   ② 丢弃 ASCII / 英文副题（如「Imperial Envoy」）
 *   ③ 中文数字统一转阿拉伯数字
 * 例：「第一章　钦差大臣 Imperial Envoy」→「第1章钦差大臣」
 */
export function normalizeTitle(raw) {
  let t = String(raw).replace(/[\u3000\s]+/g, '');
  t = t.replace(/[A-Za-z][A-Za-z0-9'’.\-_:&,?!;()\/]*$/, '');
  t = t.replace(/^第([0-9零〇一二三四五六七八九十百千两]{1,6})([章幕回节])/, (m, num, unit) => {
    const v = cnToNum(num);
    return v === null ? m : '第' + v + unit;
  });
  return t;
}

/**
 * @param {string} text 已统一为 \n 换行的全文
 * @param {object} opts 见 DEFAULT_OPTS
 * @returns {{chapters: Array, diag: object}}
 */
export function splitChapters(text, opts = {}) {
  const o = { ...DEFAULT_OPTS, ...opts };
  const lines = String(text).split('\n');
  const n = lines.length;

  // 行首偏移（码点）
  const lineStart = new Array(n);
  let acc = 0;
  for (let i = 0; i < n; i++) { lineStart[i] = acc; acc += lines[i].length + 1; }

  // 1) 候选标题行。条2：结构判据为主——整行匹配词表 + 前后有空行，
  //    防正文里孤零零一句「第一章」被当成章标题（行长上限已写进 HEAD_RE）。
  const cand = [];
  for (let i = 0; i < n; i++) {
    if (!HEAD_RE.test(lines[i].trim())) continue;
    const prevBlank = i === 0 || lines[i - 1].trim() === '';
    const nextBlank = i === n - 1 || lines[i + 1].trim() === '';
    if (prevBlank || nextBlank) cand.push(i);
  }

  // 2) 目录页：连续候选之间无正文 → 成串；串长 >= tocRunMin 判目录。
  //    另外：目录里的章号严格递增，一旦回退（如从「第十九章」回到「第一章」），
  //    说明正文开始了，串必须断开——真书里目录页紧接着就是正文首章，不断会被一起吃掉。
  const toc = new Set();
  let run = [];
  let prevNum = null;
  for (let k = 0; k < cand.length; k++) {
    if (k > 0) {
      let hasBody = false;
      for (let x = cand[k - 1] + 1; x < cand[k]; x++) {
        if (lines[x].trim()) { hasBody = true; break; }
      }
      const num = headingNum(lines[cand[k]].trim());
      const backToStart = num !== null && prevNum !== null && num <= prevNum;
      if (hasBody || backToStart) {
        if (run.length >= o.tocRunMin) run.forEach((v) => toc.add(v));
        run = [];
        prevNum = null;
      }
    }
    const curNum = headingNum(lines[cand[k]].trim());
    if (curNum !== null) prevNum = curNum;
    run.push(cand[k]);
  }
  if (run.length >= o.tocRunMin) run.forEach((v) => toc.add(v));

  // 3) 正文标题 → 章节
  const out = [];
  for (const li of cand) {
    if (toc.has(li)) continue;
    const t = lines[li].trim();
    let title, bodyLine;
    if (BARE_RE.test(t)) {
      const extra = [];
      let j = li + 1;
      while (j < n && extra.length < 2) {
        const tt = lines[j].trim();
        if (!tt) { j++; continue; }
        if (HEAD_RE.test(tt) || VOL_RE.test(tt)) break;
        if (tt.length <= 40 && !isAscii(tt)) { extra.push(tt); j++; continue; }
        break;
      }
      title = t + (extra.length ? '\u3000' + extra.join('\u3000') : '');
      bodyLine = j;
    } else {
      title = t;
      bodyLine = li + 1;
    }
    out.push({ title, line: li, start: lineStart[Math.min(bodyLine, n - 1)] });
  }

  // 4) 卷名：最近的前置卷名行（用行号比较）
  const volMarks = [];
  for (let i = 0; i < n; i++) {
    const v = lines[i].trim();
    if (v.length <= 30 && VOL_RE.test(v)) volMarks.push({ line: i, name: v });
  }
  let vi = 0, curVol = '';
  for (const c of out) {
    while (vi < volMarks.length && volMarks[vi].line < c.line) { curVol = volMarks[vi].name; vi++; }
    c.vol = curVol;
  }

  for (let i = 0; i < out.length; i++) {
    out[i].end = (i + 1 < out.length) ? lineStart[out[i + 1].line] : text.length;
  }

  // 5) 去空壳章
  const kept = [];
  for (const c of out) {
    if (c.end - c.start < 20) {
      if (kept.length) kept[kept.length - 1].end = Math.max(kept[kept.length - 1].end, c.end);
      continue;
    }
    kept.push(c);
  }

  // 6) 兜底：一个都切不出来 → 按段落硬切
  let chapters = kept;
  if (!chapters.length) {
    chapters = hardSplit(text);
  }

  // 7) 超长章 → 按段落边界切伪子章（v3 §5 / G4）
  const withSub = [];
  for (const c of chapters) {
    const parts = subdivide(text, c, o.maxChapterLen);
    for (const p of parts) withSub.push(p);
  }

  chapters = withSub.map((c, i) => {
    const base = c.parentTitle || c.title;
    return {
      ...c,
      idx: i,
      // 条7：序章/楔子 = 0，尾声/后记 = -1，普通章 = 解析数字，取不到 = null
      num: c.num !== undefined ? c.num : headingNum(base),
      // 条8：伪子章的 norm 沿用母章，不参与对齐
      norm: normalizeTitle(base)
    };
  });

  const lens = chapters.map((c) => c.end - c.start);
  const diag = {
    lines: n,
    candidates: cand.length,
    tocLines: toc.size,
    chapters: chapters.length,
    pseudoChapters: chapters.filter((c) => c.pseudo).length,
    volumes: new Set(chapters.map((c) => c.vol)).size,
    maxChapterLen: lens.length ? Math.max(...lens) : 0,
    overCap: lens.filter((x) => x > o.maxChapterLen + 200).length
  };
  return { chapters, diag };
}

/** 按段落边界切伪子章；不切断段落，不切断 UTF-16 代理对 */
function subdivide(text, c, maxLen) {
  const len = c.end - c.start;
  if (len <= maxLen) return [c];

  const pieces = [];
  let s = c.start;
  let part = 0;
  while (s < c.end) {
    let e = Math.min(c.end, s + maxLen);
    if (e < c.end) {
      const nl = text.lastIndexOf('\n', e);
      // +1：把换行本身留在前一片末尾，切点永远落在行首，且拼回来无损
      if (nl > s + Math.floor(maxLen * 0.5)) e = nl + 1;
      // 别把代理对切成两半
      const code = text.charCodeAt(e - 1);
      if (code >= 0xd800 && code <= 0xdbff) e -= 1;
    }
    part++;
    pieces.push(s);
    s = e;
  }
  const total = pieces.length;
  return pieces.map((start, i) => ({
    title: c.title + '\u3000(' + (i + 1) + '/' + total + ')',
    vol: c.vol,
    start,
    end: i + 1 < total ? pieces[i + 1] : c.end,
    pseudo: true,
    parentTitle: c.title
  }));
}

function hardSplit(text) {
  const step = 3000;
  const res = [];
  let s = 0, num = 0;
  while (s < text.length) {
    let e = Math.min(text.length, s + step);
    if (e < text.length) {
      const nl = text.lastIndexOf('\n', e);
      if (nl > s + 800) e = nl;
    }
    num++;
    res.push({ title: '第 ' + num + ' 节（自动切分）', vol: '', start: s, end: e, pseudo: true });
    s = e;
  }
  return res;
}
