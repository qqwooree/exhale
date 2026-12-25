/* exhale — копия сайта в браузере: страницы открываются без интернета и при сбоях GitHub.
   Есть связь — страница всегда берётся из сети; нет связи или сеть молчит 4 секунды — из копии.
   Видео и version.json сюда не попадают. Номер версии ставит «опубликовать сайт.ps1».
   Новый файл сайта нужно дописать в FILES, иначе он не откроется без интернета (это проверяет «проверка сайта.py») */
var V = '20261225031836';
var CACHE = 'exhale-' + V;
var FILES = [
  'index.html', 'route.html', 'lesson.html', 'guides.html', 'about.html',
  'style.css', 'index.css', 'route.css', 'lesson.css', 'guides.css', 'about.css',
  'core.js', 'lessons.js', 'app.js', 'lesson.js', 'guides.js', 'beat.js',
  'fonts/onest-cyrillic-wght-normal.woff2', 'fonts/onest-latin-wght-normal.woff2',
  'fonts/unbounded-cyrillic-wght-normal.woff2', 'fonts/unbounded-latin-wght-normal.woff2',
  'img/qq-smile.png', 'img/qq-laugh.png'
];
var ROOT = new URL('./', self.location).href;

self.addEventListener('install', function (e) {
  self.skipWaiting();
  // копия сохраняется целиком или никак: если хоть один файл не скачался, остаётся прежняя
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      return fetch(f + '?v=' + V, { cache: 'reload' }).then(function (r) {
        if (!r.ok) throw new Error(f + ': ' + r.status);
        return c.put(f, r);
      });
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('exhale-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  var address = url.origin + url.pathname;
  if (req.method !== 'GET' || address.indexOf(ROOT) !== 0) return;
  var name = address.slice(ROOT.length) || 'index.html';
  if (FILES.indexOf(name) === -1) return;

  var copy = function () { return caches.open(CACHE).then(function (c) { return c.match(name); }); };
  var v = url.searchParams.get('v');
  if (req.mode !== 'navigate' && (!v || v === V)) {
    // стили, скрипты, шрифты этой же версии: сразу из копии
    e.respondWith(copy().then(function (r) { return r || fetch(req); }));
    return;
  }
  // страницы и файлы другой версии: сначала сеть
  var net = fetch(req).then(function (r) { if (r.status >= 500) throw new Error('сервер ответил ' + r.status); return r; });
  var slow = new Promise(function (ok) { setTimeout(ok, 4000); });
  e.respondWith(Promise.race([net.catch(function () {}), slow]).then(function (r) {
    return r || copy().then(function (c) { return c || net; });
  }));
});
