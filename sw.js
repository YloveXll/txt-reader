/**
 * Service Worker（方案 v3 §11 / G8 / G14 / A16）。
 *
 * 策略：
 *  - 导航请求（打开页面）：网络优先，失败回落到缓存的 app 页 —— 保证「改完能生效」且离线可开。
 *  - 其他同源静态资源：缓存优先 + 后台静默更新（stale-while-revalidate）。
 *  - 跨域请求一律不接管。
 *
 * 版本：改前端任何文件时把 VERSION 和 app/index.html 的 APP_VERSION 一起 bump；
 * 缓存名带版本，激活时清掉旧版本，避免「缓存了旧 JS」这类经典事故。
 */
const VERSION = '0.13.7';
const CACHE = 'rd-' + VERSION;

/** 应用外壳：首次安装就缓下来，断网也能打开 */
const SHELL = [
  './app/index.html',
  './manifest.json',
  './icon-180.png',
  './icon-512.png',
  './src/split.js',
  './src/reader.js',
  './src/decode.js',
  './src/store.js',
  './src/backup.js',
  './src/snaps.js',
  './src/rdcode.js',
  './src/swipe.js',
  './src/sync.js',
  './src/syncdlg.js',
  './src/bookname.js',
  './src/confirm.js',
  './src/switch.js',
  './src/glass.js',
  './src/toolbar.js',
  './src/slider.js',
  './src/panels.js',
  './src/tocside.js',
  './src/settings.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 不接管跨域

  // 打开页面：网络优先，断网回落到缓存的应用页
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./app/index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./app/index.html'))
    );
    return;
  }

  // 静态资源：先用缓存，同时后台更新
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
