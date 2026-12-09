/* exhale — общая логика: прогресс в браузере, меню, кнопка «Продолжить» */
(function () {
  var KEY = 'exhale-done';
  var data = window.EXHALE || { lessons: [] };
  var lessons = data.lessons;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save(done) {
    try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {}
  }
  var done = load();

  function nextLesson() {
    for (var i = 0; i < lessons.length; i++) if (!done[lessons[i].id]) return lessons[i];
    return null;
  }

  // списки уроков по путям: короткие (главная) и подробные (маршрут)
  document.querySelectorAll('[data-path-list]').forEach(function (ul) {
    var path = ul.getAttribute('data-path-list');
    var detailed = ul.hasAttribute('data-detailed');
    ul.innerHTML = lessons.filter(function (l) { return l.path === path; }).map(function (l) {
      var href = 'lesson.html?id=' + encodeURIComponent(l.id);
      if (!detailed) {
        return '<li><a class="lesson" href="' + href + '" data-lesson="' + l.id + '">' +
          '<span class="num">' + l.num + '</span><span class="title">' + l.title + '</span>' +
          '<span class="check" aria-hidden="true"></span><span class="sr" data-sr></span></a></li>';
      }
      return '<li><a class="row" href="' + href + '" data-lesson="' + l.id + '">' +
        '<span class="num">' + l.num + '</span>' +
        '<span class="row-text"><span class="title">' + l.title + '</span><span class="can">' + l.can + '</span></span>' +
        '<span class="row-meta">' + (l.guest ? '<span class="guest">с гостем</span>' : '') +
        '<span class="check" aria-hidden="true"></span></span><span class="sr" data-sr></span></a></li>';
    }).join('');
  });

  function render() {
    // строки уроков
    document.querySelectorAll('[data-lesson]').forEach(function (el) {
      var on = !!done[el.getAttribute('data-lesson')];
      el.setAttribute('data-done', on ? 'true' : 'false');
      var sr = el.querySelector('[data-sr]');
      if (sr) sr.textContent = on ? ', пройдено' : '';
    });
    // кнопки «Пройдено»
    document.querySelectorAll('[data-toggle]').forEach(function (b) {
      var on = !!done[b.getAttribute('data-toggle')];
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var label = b.querySelector('[data-toggle-label]');
      if (label) label.textContent = on ? 'Пройдено' : 'Отметить пройденным';
    });
    // полосы прогресса, по всему маршруту или по одному пути
    document.querySelectorAll('[data-progress]').forEach(function (box) {
      var path = box.getAttribute('data-progress');
      var list = lessons.filter(function (l) { return path === 'all' || l.path === path; });
      var n = list.filter(function (l) { return done[l.id]; }).length;
      var count = box.querySelector('[data-count]');
      var fill = box.querySelector('[data-fill]');
      if (count) count.textContent = n + ' из ' + list.length;
      if (fill) fill.style.width = (list.length ? n / list.length * 100 : 0) + '%';
    });
    // «Начать с нуля» превращается в «Продолжить», когда что-то уже пройдено
    var next = nextLesson();
    var started = Object.keys(done).length > 0;
    document.querySelectorAll('[data-continue]').forEach(function (a) {
      var target = next || lessons[0];
      a.href = 'lesson.html?id=' + encodeURIComponent(target.id);
      var label = a.querySelector('[data-continue-label]');
      if (!label) return;
      if (!started) label.textContent = a.getAttribute('data-continue') || 'Начать с нуля';
      else if (next) label.textContent = 'Продолжить: ' + next.num;
      else label.textContent = 'Повторить маршрут';
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-toggle]');
    if (!b) return;
    var id = b.getAttribute('data-toggle');
    if (done[id]) delete done[id]; else done[id] = true;
    save(done);
    render();
  });

  // отметка текущей страницы в меню
  var page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a, .menu a:not(.btn)').forEach(function (a) {
    if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
  });

  // меню на телефоне
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  if (btn && menu) {
    var set = function (open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) set(false); });
  }

  // данные автора: значение подставляется, пустое прячет весь пункт [data-author-item]
  var A = data.author || {};
  document.querySelectorAll('[data-author]').forEach(function (el) {
    var key = el.getAttribute('data-author');
    var val = A[key];
    var item = el.closest('[data-author-item]') || el;
    if (!val) { item.hidden = true; return; }
    if (el.tagName === 'A') el.href = val; else el.textContent = val;
  });

  // мягкое появление блоков при прокрутке
  var rise = document.querySelectorAll('.rise');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    rise.forEach(function (el) { io.observe(el); });
  } else {
    rise.forEach(function (el) { el.classList.add('in'); });
  }

  // счётчики цифр на первом экране
  document.querySelectorAll('[data-count-to]').forEach(function (el) {
    var to = +el.getAttribute('data-count-to');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var t0 = null, dur = 1400;
    var step = function (t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    setTimeout(function () { requestAnimationFrame(step); }, 400);
  });

  window.exhaleRender = render;
  window.exhaleMark = function (id) { done[id] = true; save(done); render(); };
  render();
})();
