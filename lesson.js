/* собирает страницу урока по ?id= из lessons.js */
(function () {
  var D = window.EXHALE;
  var id = new URLSearchParams(location.search).get('id');
  var all = D.lessons;
  var i = all.findIndex(function (l) { return l.id === id; });
  if (i < 0) i = 0;
  var L = all[i];
  var P = D.paths.find(function (p) { return p.id === L.path; });
  var C = D.content[L.id];
  var prev = all[i - 1], next = all[i + 1];
  var href = function (l) { return 'lesson.html?id=' + encodeURIComponent(l.id); };
  var $ = function (s) { return document.getElementById(s); };
  // видео: ролик Rutube (обычная ссылка или ссылка на плеер) или файл из папки video/ на сайте.
  // Всё остальное не показываем; в CSP тоже разрешён только Rutube
  var rutube = function (u) {
    try {
      var x = new URL(u);
      var m = x.pathname.match(/^\/(?:video|play\/embed)\/([0-9a-f]{32})\/?$/);
      if (x.protocol !== 'https:' || !/^(www\.)?rutube\.ru$/.test(x.hostname) || !m) return '';
      var p = x.searchParams.get('p');  // ключ доступа для роликов «по ссылке»
      return 'https://rutube.ru/play/embed/' + m[1] + (p && /^[A-Za-z0-9_-]+$/.test(p) ? '?p=' + p : '');
    } catch (e) { return ''; }
  };
  var embed = L.video ? rutube(L.video) : '';
  var file = !embed && /^video\/[A-Za-z0-9._-]+\.(mp4|webm)$/.test(L.video || '') ? L.video : '';

  document.title = 'Урок ' + L.num + '. ' + L.title + ' — exhale';
  $('title').textContent = L.title;
  $('can').textContent = 'После урока: ' + L.can.charAt(0).toLowerCase() + L.can.slice(1) + '.';
  $('crumb-path').textContent = P.name;
  $('crumb-path').href = 'route.html#' + P.id;
  $('meta').innerHTML = '<span>урок ' + L.num + '</span><span>' + P.name + '</span><span>10–15 минут</span>' + (L.guest ? '<span>с гостем-музыкантом</span>' : '');

  $('player').innerHTML = embed
    ? '<iframe src="' + embed + '" title="Видео урока ' + L.num + '" allow="clipboard-write; autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>'
    : file
    ? '<video src="' + file + '" controls preload="metadata" playsinline aria-label="Видео урока ' + L.num + '"></video>'
    : '<div class="soon"><div class="rings" aria-hidden="true"><i></i><i></i></div><div class="n silver" aria-hidden="true">' + L.num + '</div>' +
      '<b>Видео выйдет в январе 2027</b><p>Уроки записываются по порядку. ' + (C ? 'Конспект и задание уже здесь.' : 'Пока можно пройти уроки, которые уже готовы.') + '</p></div>';

  var html = '';
  if (C) {
    html += '<div class="block"><div class="eyebrow">что получим в конце</div><p class="goal" style="margin-top:1rem">' + C.goal + '</p></div>';
    html += '<div class="block"><h2>Конспект</h2><dl class="terms">' +
      C.notes.map(function (n) { return '<div><dt>' + n[0] + '</dt><dd>' + n[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<ol class="chain" aria-label="Как из звуков получается трек">' + C.chain.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ol></div>';
    html += '<div class="block"><h2>Частые ошибки</h2><ul class="mistakes">' +
      C.mistakes.map(function (m, k) { return '<li><span>0' + (k + 1) + '</span>' + m + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="block task panel edge"><div class="tag">выдох</div><h2 style="margin-top:0.6rem">Задание</h2><p>' + C.task + '</p>' +
      '<div class="actions">' + (next
        ? '<a class="btn" id="finish" href="' + href(next) + '">Готово, дальше: ' + next.num + ' <span class="arrow" aria-hidden="true">→</span></a>'
        : '<a class="btn" id="finish" href="route.html">Готово, к маршруту <span class="arrow" aria-hidden="true">→</span></a>') +
      '</div></div>';
  } else {
    html += '<div class="block pending"><div class="eyebrow">урок готовится</div><h2 style="margin-top:1rem">Что будет в уроке</h2>' +
      '<p class="goal">' + L.can + '.</p><p>Видео, конспект и задание появятся вместе с выходом урока. Все уроки строятся одинаково: сначала готовый результат, потом шаги, частые ошибки и задание.</p></div>' +
      '<div class="block"><a class="btn" href="' + href(all.find(function (l) { return D.content[l.id]; })) + '">Открыть готовый урок 0.1 <span class="arrow" aria-hidden="true">→</span></a></div>';
  }
  $('content').innerHTML = html;

  // боковая колонка: прогресс пути, отметка, список уроков пути
  $('side-progress').setAttribute('data-progress', P.id);
  $('side-path').textContent = 'путь «' + P.name + '»';
  $('toggle').setAttribute('data-toggle', L.id);
  $('side-title').textContent = P.name;
  $('side-list').setAttribute('data-path-list', P.id);

  $('pager').innerHTML =
    (prev ? '<a class="card panel" href="' + href(prev) + '"><small>← предыдущий</small><b>' + prev.num + '. ' + prev.title + '</b></a>' : '<span class="empty"></span>') +
    (next ? '<a class="card panel next" href="' + href(next) + '"><small>следующий →</small><b>' + next.num + '. ' + next.title + '</b></a>' : '<a class="card panel next" href="route.html"><small>конец маршрута →</small><b>Вернуться к маршруту</b></a>');

  document.addEventListener('click', function (e) {
    if (e.target.closest('#finish') && window.exhaleMark) window.exhaleMark(L.id);
  });
  window.EXHALE_CURRENT = L.id;

  // список уроков в боковой колонке рисует app.js; текущий урок отмечаем после него
  document.addEventListener('DOMContentLoaded', function () {
    var cur = document.querySelector('#side-list [data-lesson="' + L.id + '"]');
    if (cur) cur.setAttribute('aria-current', 'true');
  });
})();
