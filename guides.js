/* поиск по словарю */
(function () {
  var q = document.getElementById('q');
  var items = document.querySelectorAll('#word-list > div');
  var nothing = document.getElementById('nothing');
  q.addEventListener('input', function () {
    var s = q.value.trim().toLowerCase();
    var shown = 0;
    items.forEach(function (d) {
      var hit = !s || d.textContent.toLowerCase().indexOf(s) !== -1;
      d.hidden = !hit;
      if (hit) shown++;
    });
    nothing.hidden = shown > 0;
  });
})();
