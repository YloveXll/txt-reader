/**
 * 4b 自动同步 · 云函数（CloudBase 云函数 V2，HTTP 云函数，Node.js 24）
 *
 * 职责（方案 v3 §9 / G15）：
 *  - 服务端只见密文：进度在客户端用 HKDF(code) 派生的密钥做 AES-GCM 加密后才上云
 *  - 服务端只按 roomId = HMAC-SHA256(SALT, code) 建索引，原码不落库、不落日志
 *  - 每设备一条记录，客户端拉取同房间全部设备记录
 *  - 限速：每 IP 每分钟 10 次、单房间每分钟 30 次
 *
 * HTTP 形态：POST /sync  body = JSON
 *   { action: 'put', code, deviceId, blob, updatedAt, label? }
 *   { action: 'get', code }
 *   { action: 'hello' }
 */
const crypto = require('crypto');

/** 服务端盐：部署时用环境变量覆盖；缺省值只用于开发 */
const SALT = process.env.SYNC_SALT || 'txt-reader-sync-salt-v1';

/** 限速窗口（毫秒）与阈值 */
const WINDOW_MS = 60 * 1000;
const PER_IP_LIMIT = 10;
const PER_ROOM_LIMIT = 30;

// 进程内滑动窗口计数（V2 默认单实例多并发，冷启动会重置；够用且零依赖）
const ipHits = new Map();
const roomHits = new Map();

function rateLimit(map, key, limit, now) {
  let arr = map.get(key);
  if (!arr) { arr = []; map.set(key, arr); }
  while (arr.length && now - arr[0] > WINDOW_MS) arr.shift();
  if (arr.length >= limit) return false;
  arr.push(now);
  return true;
}

/** roomId = HMAC-SHA256(SALT, code) 的十六进制前 32 位 */
function roomIdOf(code) {
  return crypto.createHmac('sha256', SALT).update(String(code)).digest('hex').slice(0, 32);
}

function json(statusCode, obj) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(obj)
  };
}

function parseBody(event) {
  if (!event) return null;
  // 事件调用（tcb fn invoke / SDK callFunction）：event 本身就是业务对象
  if (typeof event === 'object' && typeof event.action === 'string') return event;
  let raw = event.body;
  if (raw == null) return null;
  if (typeof raw === 'object') return raw;
  if (event.isBase64Encoded) raw = Buffer.from(raw, 'base64').toString('utf8');
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function clientIp(event) {
  const h = (event && event.headers) || {};
  return h['x-forwarded-for'] || h['x-real-ip'] || (event.requestContext && event.requestContext.sourceIp) || 'unknown';
}

/** 内存兜底存储（仅在没配置数据库时用于联调；正式环境必须接数据库） */
const memStore = new Map();

async function store() {
  // 有 API Key 且装了 @cloudbase/node-sdk 4.x 时才接数据库；否则退化为内存（只用于联调）
  try {
    if (!process.env.CLOUDBASE_APIKEY) return null;
    const tcb = require('@cloudbase/node-sdk');
    const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV });
    return app;
  } catch (e) {
    return null;
  }
}

exports.main = async (event) => {
  const now = Date.now();
  const ip = clientIp(event);

  if (!rateLimit(ipHits, ip, PER_IP_LIMIT, now)) {
    return json(429, { ok: false, error: 'rate_limited_ip' });
  }

  const body = parseBody(event);
  if (!body || typeof body !== 'object') return json(400, { ok: false, error: 'bad_body' });
  if (!body.action) return json(400, { ok: false, error: 'missing_action' });

  if (body.action === 'hello') return json(200, { ok: true, fn: 'sync', v: 1, now });

  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  if (!code) return json(400, { ok: false, error: 'missing_code' });
  const roomId = roomIdOf(code);

  if (!rateLimit(roomHits, roomId, PER_ROOM_LIMIT, now)) {
    return json(429, { ok: false, error: 'rate_limited_room' });
  }

  if (body.action === 'put') {
    const deviceId = typeof body.deviceId === 'string' ? body.deviceId.slice(0, 64) : '';
    const blob = body.blob;
    if (!deviceId || !blob) return json(400, { ok: false, error: 'missing_fields' });
    const rec = {
      roomId,
      deviceId,
      blob,                                   // 只有密文，服务端看不懂
      updatedAt: Number(body.updatedAt) || now,
      label: typeof body.label === 'string' ? body.label.slice(0, 32) : '',
      serverAt: now
    };
    memStore.set(roomId + ':' + deviceId, rec);
    return json(200, { ok: true, roomId, deviceId, serverAt: now });
  }

  if (body.action === 'get') {
    const out = [];
    for (const rec of memStore.values()) if (rec.roomId === roomId) out.push(rec);
    return json(200, { ok: true, roomId, records: out });
  }

  return json(400, { ok: false, error: 'unknown_action' });
};
