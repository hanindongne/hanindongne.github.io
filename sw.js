// 한인동네: 홈 화면 앱 설치용 서비스 워커
// 저장(캐시)은 하지 않고 항상 최신 화면을 인터넷에서 받아와요.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request));
});
