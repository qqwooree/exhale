/* exhale — мини-драм-машина на главной: 3 инструмента × 16 шагов, звук синтезируется Web Audio */
(function () {
  var root = document.getElementById('try');
  if (!root) return;

  var NAMES = { hat: 'Хэты', clap: 'Клэп', kick: 'Бочка' };
  var DEMO = {
    hat: [0, 2, 4, 6, 8, 10, 12, 14],
    clap: [4, 12],
    kick: [0, 7, 10]
  };
  var pattern = {};
  var cells = {};

  // клетки
  Object.keys(NAMES).forEach(function (inst) {
    var box = root.querySelector('.steps[data-inst="' + inst + '"]');
    cells[inst] = [];
    for (var i = 0; i < 16; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'step';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', NAMES[inst] + ', доля ' + (Math.floor(i / 4) + 1) + ', шаг ' + (i % 4 + 1));
      (function (inst, i) {
        b.addEventListener('click', function () {
          pattern[inst][i] = !pattern[inst][i];
          paint();
          if (pattern[inst][i] && !playing) { ensureAudio(); if (ctx) hit(inst, ctx.currentTime); }
        });
      })(inst, i);
      box.appendChild(b);
      cells[inst].push(b);
    }
  });

  function load(src) {
    Object.keys(NAMES).forEach(function (inst) {
      pattern[inst] = [];
      for (var i = 0; i < 16; i++) pattern[inst][i] = src ? src[inst].indexOf(i) !== -1 : false;
    });
    paint();
  }
  function paint() {
    Object.keys(cells).forEach(function (inst) {
      cells[inst].forEach(function (b, i) { b.setAttribute('aria-pressed', pattern[inst][i] ? 'true' : 'false'); });
    });
  }

  // звук
  var ctx = null, master = null, noise = null;
  function ensureAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;  // очень старый браузер: клетки работают, звука нет
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noise.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function env(g, t, peak, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }
  function noiseHit(t, type, freq, q, peak, decay) {
    var s = ctx.createBufferSource(); s.buffer = noise;
    var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    var g = ctx.createGain();
    s.connect(f); f.connect(g); g.connect(master);
    env(g, t, peak, decay);
    s.start(t); s.stop(t + decay + 0.05);
  }
  function hit(inst, t) {
    if (inst === 'kick') {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      o.connect(g); g.connect(master);
      env(g, t, 1, 0.5);
      o.start(t); o.stop(t + 0.55);
    } else if (inst === 'clap') {
      // три коротких всплеска и хвост: так звучит хлопок
      [0, 0.012, 0.024].forEach(function (dt) { noiseHit(t + dt, 'bandpass', 1400, 0.9, 0.5, 0.03); });
      noiseHit(t + 0.03, 'bandpass', 1200, 0.7, 0.4, 0.2);
    } else {
      noiseHit(t, 'highpass', 7500, 0.7, 0.22, 0.05);
    }
  }

  // проигрывание: планируем ноты чуть вперёд, чтобы ритм не плыл
  var playing = false, current = 0, nextTime = 0, timer = null, queue = [], raf = null, lit = -1;
  var bpmInput = document.getElementById('bpm');
  var bpmVal = document.getElementById('bpm-val');
  var playBtn = document.getElementById('play');
  var playLabel = document.getElementById('play-label');

  function stepDur() { return 60 / +bpmInput.value / 4; }
  function schedule() {
    while (nextTime < ctx.currentTime + 0.12) {
      Object.keys(pattern).forEach(function (inst) { if (pattern[inst][current]) hit(inst, nextTime); });
      queue.push({ step: current, time: nextTime });
      nextTime += stepDur();
      current = (current + 1) % 16;
    }
  }
  function draw() {
    while (queue.length && queue[0].time <= ctx.currentTime) {
      light(queue.shift().step);
    }
    raf = requestAnimationFrame(draw);
  }
  function light(step) {
    Object.keys(cells).forEach(function (inst) {
      if (lit >= 0) cells[inst][lit].classList.remove('now');
      if (step >= 0) cells[inst][step].classList.add('now');
    });
    lit = step;
  }
  function start() {
    ensureAudio();
    if (!ctx) return;
    playing = true; current = 0; queue = []; nextTime = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 25); schedule();
    raf = requestAnimationFrame(draw);
    playBtn.setAttribute('aria-pressed', 'true'); playLabel.textContent = 'Стоп';
  }
  function stop() {
    playing = false;
    clearInterval(timer); cancelAnimationFrame(raf);
    light(-1);
    playBtn.setAttribute('aria-pressed', 'false'); playLabel.textContent = 'Играть';
  }

  playBtn.addEventListener('click', function () { playing ? stop() : start(); });
  bpmInput.addEventListener('input', function () { bpmVal.textContent = bpmInput.value; });
  document.getElementById('demo').addEventListener('click', function () { load(DEMO); });
  document.getElementById('clear').addEventListener('click', function () { load(null); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) stop(); });

  load(DEMO);
})();
