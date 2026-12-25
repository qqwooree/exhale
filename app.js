/* exhale — общая логика: прогресс в браузере, меню, кнопка «Продолжить» */
(function () {
  var KEY = 'exhale-done';
  var data = window.EXHALE || { lessons: [] };
  var lessons = data.lessons;
  var el = window.exhaleEl;

  // из браузера берём только отметки настоящих уроков: испорченная или чужая запись ничего не ломает
  function load() {
    var saved = null, ok = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    lessons.forEach(function (l) { if (saved && saved[l.id] === true) ok[l.id] = true; });
    return ok;
  }
  function save(done) {
    if (!lessons.length) return;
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
    var list = lessons.filter(function (l) { return l.path === path; });
    if (!list.length) return;  // уроки не загрузились: остаётся подсказка .late из разметки
    ul.textContent = '';
    list.forEach(function (l) {
      var num = el('span', { 'class': 'num' }, l.num);
      var title = el('span', { 'class': 'title' }, l.title);
      var check = el('span', { 'class': 'check', 'aria-hidden': 'true' });
      var sr = el('span', { 'class': 'sr', 'data-sr': '' });
      var kids = detailed ? [
        num,
        el('span', { 'class': 'row-text' }, [title, el('span', { 'class': 'can' }, l.can)]),
        el('span', { 'class': 'row-meta' }, [l.guest && el('span', { 'class': 'guest' }, 'с гостем'), check]),
        sr
      ] : [num, title, check, sr];
      ul.append(el('li', null, el('a', {
        'class': detailed ? 'row' : 'lesson',
        href: 'lesson.html?id=' + encodeURIComponent(l.id),
        'data-lesson': l.id
      }, kids)));
    });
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
      if (!target) return;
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

  // отметка в другой вкладке или возврат кнопкой «назад»: перечитываем прогресс, чтобы его не затереть
  var reread = function () { done = load(); render(); };
  window.addEventListener('storage', function (e) { if (!e.key || e.key === KEY) reread(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) reread(); });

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
      // на телефоне шапка не прилипает: меню открывается под ней, поэтому сначала к началу страницы
      if (open && window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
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
  // без этой отметки style.css через 4 секунды сам покажет все блоки
  document.documentElement.classList.add('ready');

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

  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // режет текст элемента на слова или буквы, не трогая вложенные теги; серебро переходит на кусочки
  function chop(root, byLetter) {
    var i = 0, silvered = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
        var silver = n.parentNode.classList && n.parentNode.classList.contains('silver');
        if (silver) silvered.push(n.parentNode);
        var parts = byLetter ? n.nodeValue.split('') : n.nodeValue.split(/([ \t\n\r]+)/);
        var frag = document.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^[ \t\n\r]+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          var s = document.createElement('span');
          s.textContent = p;
          s.style.setProperty('--i', i++);
          if (silver) s.className = 'silver';
          if (byLetter) { s.className += ' l'; frag.appendChild(s); return; }
          var w = document.createElement('span');
          w.className = 'w';
          w.appendChild(s);
          frag.appendChild(w);
        });
        n.parentNode.replaceChild(frag, n);
      });
    })(root);
    silvered.forEach(function (el) { el.classList.remove('silver'); });
  }

  if (!still) {
    // заголовки выезжают по словам, когда доходят до экрана
    var heads = document.querySelectorAll('.hero h1, .page-head h1, main h2');
    var show = function (el) { el.classList.add('shown'); };
    var hio = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); hio.unobserve(en.target); } });
    }, { threshold: 0.2 }) : null;
    heads.forEach(function (h) {
      chop(h, false);
      h.classList.add('hsplit');
      if (hio) hio.observe(h); else show(h);
    });

    // крупное слово по буквам
    document.querySelectorAll('[data-letters]').forEach(function (el) {
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', el.textContent.trim());
      chop(el, true);
    });

    // эквалайзер на линии шапки страницы
    document.querySelectorAll('[data-eq]').forEach(function (head) {
      var eq = document.createElement('div');
      eq.className = 'eq';
      eq.setAttribute('aria-hidden', 'true');
      var n = window.innerWidth < 700 ? 48 : 120;
      for (var k = 0; k < n; k++) {
        var bar = document.createElement('i');
        var env = 0.25 + 0.75 * Math.pow(Math.sin(Math.PI * (k + 0.5) / n), 1.5);
        bar.style.setProperty('--h', (env * (0.35 + Math.random() * 0.65)).toFixed(2));
        bar.style.setProperty('--t', (0.9 + Math.random() * 1.4).toFixed(2) + 's');
        bar.style.setProperty('--dl', (-Math.random() * 2).toFixed(2) + 's');
        eq.appendChild(bar);
      }
      head.appendChild(eq);
    });

    // хромированный шар на главной слегка тянется за мышкой
    var breath = document.querySelector('.breath');
    if (breath && fine) {
      window.addEventListener('pointermove', function (e) {
        breath.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
        breath.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
      }, { passive: true });
    }
  }

  // тонкая полоса под шапкой: сколько страницы прокручено
  var top = document.querySelector('header.top');
  if (top && !still) {
    var line = document.createElement('div');
    line.className = 'scroll-line';
    top.appendChild(line);
    var ticking = false;
    var upd = function () {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      line.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  // карточки подсвечиваются под мышкой
  if (fine) {
    document.querySelectorAll('.panel, .how-card').forEach(function (el) {
      el.classList.add('lit');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--x', (e.clientX - r.left) + 'px');
        el.style.setProperty('--y', (e.clientY - r.top) + 'px');
      });
    });
  }

  // свежая версия сайта: version.json браузер не кэширует. Если сайт обновили, а браузер показывает
  // страницу из памяти, она один раз перезагружается сама. Номер версии ставит «опубликовать сайт.ps1»
  var ver = document.querySelector('meta[name="exhale-version"]');
  var checkVersion = function () {
    if (!ver || !window.fetch) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !/^\d{14}$/.test(j.v) || j.v === ver.content) return;
        try {
          if (sessionStorage.getItem('exhale-reloaded') === j.v) return;
          sessionStorage.setItem('exhale-reloaded', j.v);
        } catch (e) { return; }
        location.reload();
      })
      .catch(function () {});
  };
  checkVersion();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkVersion(); });

  window.exhaleRender = render;
  window.exhaleMark = function (id) { done[id] = true; save(done); render(); };
  render();
})();
