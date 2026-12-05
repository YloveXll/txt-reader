/**
 * 导出整库 / 导入整库（方案 v3 §7「阶段 3」）。
 *
 * 为什么要有它：本地存储按 origin 隔离，换域名 = 旧库读不到；
 * 导出整库是 origin 迁移的唯一通道，也是唯一的异地备份手段。
 *
 * 纯函数，不碰 DOM、不碰存储，node:test 可直接跑。
 * 数据版本规则（协作规范 §3）：解析方必须先判 schema 再读内容；
 * 读到比自己的新版本，明确报错，不许瞎解析。
 */

export const BACKUP_FORMAT = 'rd-backup';
/** 本版支持的 schema；未来加字段时 +1，并在这里写迁移 */
export const BACKUP_SCHEMA = 1;

const FONTS = ['song', 'hei', 'kai'];
const THEMES = ['day', 'night', 'eye'];
const GRANULARITIES = ['char', 'para'];

export class BackupError extends Error {
  constructor(message) { super(message); this.name = 'BackupError'; }
}

function num(v, dflt) {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : dflt;
}

function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

function settings(o) {
  const s = (o && typeof o === 'object') ? o : {};
  return {
    fs: clamp(Math.round(num(s.fs, 19)), 14, 28),
    lh: Math.round(clamp(num(s.lh, 1.8), 1.3, 2.2) * 10) / 10,
    font: FONTS.includes(s.font) ? s.font : 'song',
    theme: THEMES.includes(s.theme) ? s.theme : 'day'
  };
}

function pos(o, chapters) {
  const p = (o && typeof o === 'object') ? o : {};
  const ci = clamp(Math.round(num(p.chapterIndex, 0)), 0, Math.max(0, chapters.length - 1));
  const len = chapters.length ? chapters[ci].end - chapters[ci].start : 0;
  return {
    chapterIndex: ci,
    offset: clamp(Math.round(num(p.offset, 0)), 0, Math.max(0, len)),
    // v3.2 条7：无此字段的旧存档按 "para" 解释
    offsetGranularity: GRANULARITIES.includes(p.offsetGranularity) ? p.offsetGranularity : 'para',
    at: num(p.at, 0)
  };
}

/**
 * 打包。入参：{ book, pos, cfg, app, origin, now }
 * @returns {object} 可直接 JSON.stringify 的对象
 */
export function buildBackup(o = {}) {
  const book = o.book;
  if (!book || typeof book.text !== 'string' || !book.text.length) throw new BackupError('没有可导出的正文');
  if (!Array.isArray(book.chapters) || !book.chapters.length) throw new BackupError('没有可导出的章节索引');

  const chapters = book.chapters.map((c) => ({
    title: String(c && c.title || ''),
    vol: String(c && c.vol || ''),
    start: Math.max(0, Math.round(num(c && c.start, 0))),
    end: Math.max(0, Math.round(num(c && c.end, 0))),
    num: (c && typeof c.num === 'number') ? c.num : null,
    norm: String(c && c.norm || '')
  }));

  return {
    format: BACKUP_FORMAT,
    schema: BACKUP_SCHEMA,
    exportedAt: num(o.now, Date.now()),
    origin: String(o.origin || ''),
    app: String(o.app || ''),
    settings: settings(o.cfg),
    progress: pos(o.pos, chapters),
    books: [{
      name: String(book.name || ''),
      encoding: String(book.encoding || ''),
      chars: book.text.length,
      chapters: chapters,
      text: book.text
    }]
  };
}

/**
 * 解析并校验。任何不合规都抛 BackupError，绝不「尽力而为」地读。
 * @returns {{book:object, pos:object, cfg:object, meta:object}}
 */
export function parseBackup(text) {
  let raw;
  try {
    raw = JSON.parse(String(text));
  } catch (e) {
    throw new BackupError('文件不是合法 JSON');
  }
  if (!raw || typeof raw !== 'object') throw new BackupError('文件内容不是对象');
  if (raw.format !== BACKUP_FORMAT) throw new BackupError('不是本应用导出的整库文件');
  const schema = Math.round(num(raw.schema, 0));
  if (schema < 1) throw new BackupError('文件缺少有效的数据版本（schema）');
  if (schema > BACKUP_SCHEMA) {
    throw new BackupError('导出文件的数据版本（schema ' + schema + '）比当前应用新，请先升级应用再导入');
  }
  if (!Array.isArray(raw.books) || !raw.books.length) throw new BackupError('文件里没有书');

  const b = raw.books[0];
  if (!b || typeof b.text !== 'string' || !b.text.length) throw new BackupError('书的正文为空');
  if (!Array.isArray(b.chapters) || !b.chapters.length) throw new BackupError('书缺少章节索引');

  const chapters = b.chapters.map((c, i) => {
    const start = Math.round(num(c && c.start, -1));
    const end = Math.round(num(c && c.end, -1));
    if (start < 0 || end <= start || end > b.text.length) {
      throw new BackupError('第 ' + (i + 1) + ' 章的区间不合法');
    }
    return {
      title: String(c.title || ''),
      vol: String(c.vol || ''),
      start: start,
      end: end,
      num: (typeof c.num === 'number') ? c.num : null,
      norm: String(c.norm || '')
    };
  });
  for (let i = 1; i < chapters.length; i++) {
    if (chapters[i].start < chapters[i - 1].end) throw new BackupError('章节区间重叠：' + chapters[i].title);
  }

  const cfg = settings(raw.settings);
  const p = pos(raw.progress, chapters);
  // 段落粒度（para）的旧存档也一律按 char 读：char 更细，且落在同一段内不会错位
  if (p.offsetGranularity === 'para') p.offsetGranularity = 'char';

  return {
    book: { name: String(b.name || ''), encoding: String(b.encoding || ''), text: b.text, chapters: chapters },
    pos: p,
    cfg: cfg,
    meta: {
      schema: schema,
      exportedAt: num(raw.exportedAt, 0),
      origin: String(raw.origin || ''),
      app: String(raw.app || ''),
      chars: b.text.length,
      chapters: chapters.length
    }
  };
}
