// あそびば オフライン用サービスワーカー
// アプリを更新したら VERSION を変える → 次にネットにつながったとき自動で新しい版に入れかわる
const VERSION = '2026-12-06-1';
const CACHE = 'asobiba-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'version.txt', 'home-btn.js',
  'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'apps/tashihiki-15.html', 'apps/tashihiki-14.html', 'apps/tashihiki-8.html', 'apps/keisan-timeattack.html',
  'apps/block-tashizan.html', 'apps/tokei-battle.html'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('asobiba-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req)))
      .catch(() => caches.match('index.html'))
  );
});
