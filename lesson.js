/* собирает страницу урока по ?id= из lessons.js */
(function () {
  var D = window.EXHALE;
  if (!D) return;  // список уроков не загрузился: остаётся подсказка .late из разметки
  var el = window.exhaleEl;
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
  ['урок ' + L.num, P.name, '10–15 минут', L.guest && 'с гостем-музыкантом'].forEach(function (s) {
    if (s) $('meta').append(el('span', null, s));
  });
  var arrow = function () { return el('span', { 'class': 'arrow', 'aria-hidden': 'true' }, '→'); };

  if (!embed && !file) $('player').classList.add('is-soon');
  // sandbox: плеер работает, но не может увести нашу страницу на другой адрес
  $('player').append(embed
    ? el('iframe', {
        sandbox: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation',
        allow: 'clipboard-write; autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: '',
        referrerpolicy: 'strict-origin-when-cross-origin', loading: 'lazy', title: 'Видео урока ' + L.num, src: embed
      })
    : file
    ? el('video', { controls: '', preload: 'metadata', playsinline: '', 'aria-label': 'Видео урока ' + L.num, src: file })
    : el('div', { 'class': 'soon' }, [
        el('div', { 'class': 'rings', 'aria-hidden': 'true' }, [el('i'), el('i')]),
        el('div', { 'class': 'n silver', 'aria-hidden': 'true' }, L.num),
        el('b', null, 'Видео выйдет в январе 2027'),
        el('p', null, 'Уроки записываются по порядку. ' + (C ? 'Конспект и задание уже здесь.' : 'Пока можно пройти уроки, которые уже готовы.'))
      ]));

  var blocks = [];
  if (C) {
    blocks.push(el('div', { 'class': 'block' }, [el('div', { 'class': 'eyebrow' }, 'что получим в конце'), el('p', { 'class': 'goal mt-10' }, C.goal)]));
    blocks.push(el('div', { 'class': 'block' }, [
      el('h2', null, 'Конспект'),
      el('dl', { 'class': 'terms' }, C.notes.map(function (n) { return el('div', null, [el('dt', null, n[0]), el('dd', null, n[1])]); })),
      el('ol', { 'class': 'chain', 'aria-label': 'Как из звуков получается трек' }, C.chain.map(function (c) { return el('li', null, c); }))
    ]));
    blocks.push(el('div', { 'class': 'block' }, [
      el('h2', null, 'Частые ошибки'),
      el('ul', { 'class': 'mistakes' }, C.mistakes.map(function (m, k) { return el('li', null, [el('span', null, '0' + (k + 1)), m]); }))
    ]));
    blocks.push(el('div', { 'class': 'block task panel edge' }, [
      el('div', { 'class': 'tag' }, 'выдох'),
      el('h2', { 'class': 'mt-06' }, 'Задание'),
      el('p', null, C.task),
      el('div', { 'class': 'actions' }, el('a', { 'class': 'btn', id: 'finish', href: next ? href(next) : 'route.html' },
        [next ? 'Готово, дальше: ' + next.num + ' ' : 'Готово, к маршруту ', arrow()]))
    ]));
  } else {
    blocks.push(el('div', { 'class': 'block pending' }, [
      el('div', { 'class': 'eyebrow' }, 'урок готовится'),
      el('h2', { 'class': 'mt-10' }, 'Что будет в уроке'),
      el('p', { 'class': 'goal' }, L.can + '.'),
      el('p', null, 'Видео, конспект и задание появятся вместе с выходом урока. Все уроки строятся одинаково: сначала готовый результат, потом шаги, частые ошибки и задание.')
    ]));
    blocks.push(el('div', { 'class': 'block' },
      el('a', { 'class': 'btn', href: href(all.find(function (l) { return D.content[l.id]; })) }, ['Открыть готовый урок 0.1 ', arrow()])));
  }
  $('content').textContent = '';
  blocks.forEach(function (b) { $('content').append(b); });

  // боковая колонка: прогресс пути, отметка, список уроков пути
  $('side-progress').setAttribute('data-progress', P.id);
  $('side-path').textContent = 'путь «' + P.name + '»';
  $('toggle').setAttribute('data-toggle', L.id);
  $('side-title').textContent = P.name;
  $('side-list').setAttribute('data-path-list', P.id);

  $('pager').append(
    prev ? el('a', { 'class': 'card panel', href: href(prev) }, [el('small', null, '← предыдущий'), el('b', null, prev.num + '. ' + prev.title)]) : el('span', { 'class': 'empty' }),
    next ? el('a', { 'class': 'card panel next', href: href(next) }, [el('small', null, 'следующий →'), el('b', null, next.num + '. ' + next.title)])
         : el('a', { 'class': 'card panel next', href: 'route.html' }, [el('small', null, 'конец маршрута →'), el('b', null, 'Вернуться к маршруту')])
  );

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
