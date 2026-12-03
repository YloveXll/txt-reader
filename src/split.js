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

/**
 * 「脏标题」：真书里有被上一句尾巴粘住的章标题，实测样本——
 *   `组长第十章`（上一句以「组长」结尾，转换时和「第十章」黏成一行，导致整章被并入上一章）
 * 规则：前面 1–4 个字符 + 完整的「第X章」，且前缀不含标点/数字/字母。
 */
const DIRTY_HEAD = /^(.{1,4})(第[0-9零一二三四五六七八九十百千两]{1,6}[章幕回节])$/;
const BAD_PREFIX = /[。！？，、；："''（）《》【】\[\]0-9A-Za-z]/;

/**
 * 判定一行是不是章节标题；脏标题会被剥掉前缀。
 * @returns {{title:string, bare:boolean, dirty:boolean, prefix?:string}|null}
 */
export function matchHeading(raw) {
  const t = String(raw).trim();
  if (HEAD_RE.test(t)) return { title: t, bare: BARE_RE.test(t), dirty: false };
  const m = t.match(DIRTY_HEAD);
  if (m && !BAD_PREFIX.test(m[1])) return { title: m[2], bare: true, dirty: true, prefix: m[1] };
  return null;
}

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
 * 卷名归一化（只用于 UI 分组，不进定位主键——v3.1 条5）。
 * 真书里同一部有三种写法：`龙族Ⅲ·黑月之潮（上）`、`龙族III·黑月之潮（中）`、`龙族 IV ·奥丁之渊`，
 * 书首「丛书目录」里还有一份带序号又带书名的。统一去掉「龙族」后的序号与所有空白。
 */
export function normalizeVolume(raw) {
  let t = String(raw).replace(/[\u3000\s]+/g, '');
  t = t.replace(/^龙族[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVXivx0-9一二三四五六七八九十]+/, '龙族');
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

  // 行首偏移（码元：UTF-16 code unit，与 JS 字符串下标同一单位；方案 v3.2 条7）
  const lineStart = new Array(n);
  let acc = 0;
  for (let i = 0; i < n; i++) { lineStart[i] = acc; acc += lines[i].length + 1; }

  // 1) 候选标题行。条2：结构判据为主——整行匹配词表 + 前后有空行，
  //    防正文里孤零零一句「第一章」被当成章标题（行长上限已写进 HEAD_RE）。
  const cand = [];
  let dirtyHeadings = 0;
  for (let i = 0; i < n; i++) {
    const _h = matchHeading(lines[i]);
    if (!_h) continue;
    if (_h.dirty) dirtyHeadings++;
    const prevBlank = i === 0 || lines[i - 1].trim() === '';
    const nextBlank = i === n - 1 || lines[i + 1].trim() === '';
    if (prevBlank || nextBlank) cand.push(i);
  }

  // 2) 目录页：连续候选之间无正文 → 成串；串长 >= tocRunMin 判目录。
  //    另外：目录里的章号严格递增，一旦回退到「串内已出现过的正章号」，说明正文开始了。
  //    比较对象必须是串内最大正章号（runMax），不是「上一个章号」——真书前传的目录末尾是
  //    「尾声」(num=-1)，它会把 prevNum 覆盖成 -1；正文再从「第一章」重启时 prevNum>0 不成立，
  //    断串不触发，整章（第一章 下午茶 6,303 字）被并进目录串当目录行丢掉。2026-12-03 修（v3.2）。
  const toc = new Set();
  let run = [];
  let runMax = 0;
  for (let k = 0; k < cand.length; k++) {
    if (k > 0) {
      let hasBody = false;
      for (let x = cand[k - 1] + 1; x < cand[k]; x++) {
        if (lines[x].trim()) { hasBody = true; break; }
      }
      const num = headingNum((matchHeading(lines[cand[k]]) || { title: '' }).title);
      // 正数章号回退即断串：目录是 1..N 递增，正文重新从 1 开始。
      // 序章(0)/尾声(-1) 自身不参与比较，但也不会清空 runMax——所以「…第八章 / 尾声 / 第一章」
      // 这条串会在「第一章」处断掉，目录末尾的「尾声」照旧不会被单独切成章。
      const backToStart = num !== null && num > 0 && runMax > 0 && num <= runMax;
      if (hasBody || backToStart) {
        if (run.length >= o.tocRunMin) run.forEach((v) => toc.add(v));
        run = [];
        runMax = 0;
      }
    }
    const curNum = headingNum((matchHeading(lines[cand[k]]) || { title: '' }).title);
    if (curNum !== null && curNum > 0) runMax = Math.max(runMax, curNum);
    run.push(cand[k]);
  }
  if (run.length >= o.tocRunMin) run.forEach((v) => toc.add(v));

  // 3) 正文标题 → 章节
  const out = [];
  for (const li of cand) {
    if (toc.has(li)) continue;
    const _info = matchHeading(lines[li]);
    const t = _info ? _info.title : lines[li].trim();
    let title, bodyLine;
    if (_info ? _info.bare : BARE_RE.test(t)) {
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
    while (vi < volMarks.length && volMarks[vi].line < c.line) { curVol = normalizeVolume(volMarks[vi].name); vi++; }
    c.vol = curVol;
  }

  for (let i = 0; i < out.length; i++) {
    out[i].end = (i + 1 < out.length) ? lineStart[out[i + 1].line] : text.length;
  }

  // 5) 去空壳章
  const kept = [];
  for (const c of out) {
    if (c.end - c.start < 200) {   // 太短的视为目录残留（真书里有一行 93 字的目录串漏进来）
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

  // 7) Ren 裁定（A 方案）：章不再切碎进目录。
  //    2 万字只作**渲染分段**的内部阈值，由 renderChunks() 负责，不进目录、不进对齐。
  chapters = chapters.map((c, i) => ({
    ...c,
    idx: i,
    // 条7：序章/楔子 = 0，尾声/后记 = -1，普通章 = 解析数字，取不到 = null
    num: headingNum(c.title),
    norm: normalizeTitle(c.title)
  }));

  const lens = chapters.map((c) => c.end - c.start);
  const diag = {
    lines: n,
    candidates: cand.length,
    tocLines: toc.size,
    dirtyHeadings,
    chapters: chapters.length,
    volumes: new Set(chapters.map((c) => c.vol)).size,
    maxChapterLen: lens.length ? Math.max(...lens) : 0,
    overCap: lens.filter((x) => x > o.maxChapterLen).length
  };
  return { chapters, diag };
}

/**
 * 渲染分段：把一章按段落边界切成若干块，供阅读器分批渲染。
 * 块只用于渲染，**不进目录、不进对齐、不参与进度定位**。
 * @returns {Array<{start:number,end:number}>} 首尾相接，不切断段落与代理对
 */
export function renderChunks(text, chapter, maxLen = DEFAULT_OPTS.maxChapterLen) {
  const out = [];
  let s = chapter.start;
  while (s < chapter.end) {
    let e = Math.min(chapter.end, s + maxLen);
    if (e < chapter.end) {
      const nl = text.lastIndexOf('\n', e);
      if (nl > s + Math.floor(maxLen * 0.5)) e = nl + 1; // 换行留在前一块尾部，切点落在行首
      const code = text.charCodeAt(e - 1);
      if (code >= 0xd800 && code <= 0xdbff) e -= 1;      // 别把代理对切成两半
    }
    out.push({ start: s, end: e });
    s = e;
  }
  if (!out.length) out.push({ start: chapter.start, end: chapter.start });
  return out;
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
