/**
 * 本地存储：书（全文 + 章节索引）与阅读进度。
 * 用 IndexedDB；不在主线程做重活，句子级别的碎片都存这里。
 */

const DB_NAME = 'rd-books';
const DB_VER = 2;
const STORE_KV = 'kv';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise(function (resolve, reject) {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = function () {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) db.createObjectStore(STORE_KV);
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error); };
  });
  return dbPromise;
}

function tx(mode) {
  return openDb().then(function (db) {
    return db.transaction(STORE_KV, mode).objectStore(STORE_KV);
  });
}

export function kvGet(key) {
  return tx('readonly').then(function (s) {
    return new Promise(function (resolve, reject) {
      const r = s.get(key);
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  });
}

export function kvSet(key, value) {
  return tx('readwrite').then(function (s) {
    return new Promise(function (resolve, reject) {
      const r = s.put(value, key);
      r.onsuccess = function () { resolve(); };
      r.onerror = function () { reject(r.error); };
    });
  });
}

export function kvDel(key) {
  return tx('readwrite').then(function (s) {
    return new Promise(function (resolve, reject) {
      const r = s.delete(key);
      r.onsuccess = function () { resolve(); };
      r.onerror = function () { reject(r.error); };
    });
  });
}

const KEY_BOOK = 'book.v3';
const KEY_POS = 'pos.v3';
const KEY_CFG = 'cfg.v3';
/** 最近几条位置快照（v3 A10）：防粘错进度码 / 手滑跳章首 */
const KEY_SNAPS = 'snaps.v3';

export function saveBook(book) { return kvSet(KEY_BOOK, book); }
export function loadBook() { return kvGet(KEY_BOOK); }
export function dropBook() { return kvDel(KEY_BOOK); }

export function savePosition(pos) { return kvSet(KEY_POS, pos); }
export function loadPosition() { return kvGet(KEY_POS); }

export function saveConfig(cfg) { return kvSet(KEY_CFG, cfg); }
export function loadConfig() { return kvGet(KEY_CFG); }

export function saveSnaps(list) { return kvSet(KEY_SNAPS, list); }
export function loadSnaps() { return kvGet(KEY_SNAPS); }