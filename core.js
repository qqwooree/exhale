/* exhale — основа для остальных скриптов, грузится первой: сборка элементов, чужая рамка, работа без интернета */
(function () {
  // создаёт элемент страницы. Текст всегда остаётся текстом: теги внутри данных не сработают.
  // Поэтому innerHTML на сайте не используется, а CSP (require-trusted-types-for) его запрещает
  window.exhaleEl = function (tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    [].concat(kids || []).forEach(function (kid) { if (kid) el.append(kid); });
    return el;
  };

  // чужой сайт показывает exhale внутри себя: прячем страницу и даём ссылку на настоящий адрес
  if (window.top !== window.self) {
    document.documentElement.classList.add('framed');
    document.body.append(window.exhaleEl('a', { 'class': 'btn framed-link', href: location.href, target: '_top' }, 'Открыть exhale'));
  }

  // sw.js держит копию сайта в браузере: после первого захода страницы открываются без интернета
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      var url = 'sw.js';
      try {
        // разрешаем браузеру только этот файл и никакой другой
        if (window.trustedTypes) url = trustedTypes.createPolicy('exhale', { createScriptURL: function () { return 'sw.js'; } }).createScriptURL('');
        navigator.serviceWorker.register(url).catch(function () {});
      } catch (e) {}
    });
  }
})();
