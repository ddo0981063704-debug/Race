/* ================= МУЗЫКА БЕЗ АВТОРСКИХ ПРАВ (общий модуль для всех игр) =================
   Вместо музыки, которую игра «сочиняла» сама, играют настоящие треки CC0 (общественное достояние,
   список и источники — music/CREDITS.md). Основной трек, трек «последней минуты» и мелодия победы.
   Громкость музыки — отдельный ползунок; голоса регулируются отдельно (раздел «🎙 Голоса и музыка»).
   Можно вернуть старую сгенерированную музыку — пункт «Старая (сгенерированная игрой)».
   Игра подключает так: <script>window.MUSIC_GAME={id:'gta',main:'insistent',win:'win-sax'}</script><script src="/music.js"></script> */
(function () {
  if (typeof AU === 'undefined' || typeof musicStart !== 'function') return;
  var G = window.MUSIC_GAME || {}, KEY = 'mus_' + (G.id || 'game');
  var TRACKS = [['insistent', 'Insistent — энергичный'], ['8bit-bossa', '8-bit Bossa — пиксельный, бодрый'], ['eye-of-the-storm', 'Eye of the Storm — напряжённый'],
    ['town-theme', 'Town Theme — лёгкий'], ['menu-theme', 'Menu Theme — спокойный'], ['next-to-you', 'Next to You — мягкий'], ['gen', 'Старая (сгенерированная игрой)']];
  var CFG = { main: G.main || 'insistent', tense: G.tense || 'eye-of-the-storm', vol: 0.8 };
  try { var c0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c0) for (var k in c0) CFG[k] = c0[k]; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(CFG)); } catch (e) {} }
  var OLD = { start: musicStart, stop: musicStop, win: typeof sfxWin === 'function' ? sfxWin : null };
  var M = { bufs: {}, loading: {}, cur: null, src: null, g: null, out: null, want: null };
  function gen() { return CFG.main === 'gen'; }

  /* выход музыки: своя шина громкости → музыкальная шина игры (её приглушает комментатор, пока говорит) */
  function out() {
    var c = AU.ctx; if (!c) return null;
    if (!AU.mus) { AU.mus = c.createGain(); AU.mus.gain.value = 0.6; AU.mus.connect(c.destination); }
    if (!M.out) { M.out = c.createGain(); M.out.connect(AU.mus); }
    M.out.gain.value = CFG.vol * 1.3; return M.out;
  }
  function decode(c, ab) { return new Promise(function (res, rej) { try { var p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); } }); }
  function load(name) {
    if (M.bufs[name]) return Promise.resolve(M.bufs[name]);
    if (M.loading[name]) return M.loading[name];
    var c = AU.ctx; if (!c) return Promise.reject(new Error('no audio'));
    var p = fetch('/music/' + name + '.mp3').then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then(function (ab) { return decode(c, ab); })
      .then(function (b) { /* тишину в начале и конце (её добавляет mp3) пропускаем, чтобы повтор был без паузы */
        var d = b.getChannelData(0), n = d.length, s = 0, e = n - 1, th = 0.002, lim = Math.min(n, b.sampleRate * 0.4);
        while (s < lim && Math.abs(d[s]) < th) s++; while (e > n - lim && Math.abs(d[e]) < th) e--;
        b._ls = s / b.sampleRate; b._le = (e + 1) / b.sampleRate; M.bufs[name] = b; return b; });
    p.catch(function () { delete M.loading[name]; }); M.loading[name] = p; return p;
  }
  function fadeStop(src, g, t) { var c = AU.ctx; if (!src || !c) return; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + t); src.stop(c.currentTime + t + 0.05); } catch (e) {} }
  function switchTo(name, fade) {
    if (name === M.want) return; M.want = name; fade = fade == null ? 0.8 : fade;
    fadeStop(M.src, M.g, fade); M.src = null; M.g = null; M.cur = null;
    if (!name) return;
    load(name).then(function (b) {
      if (M.want !== name || !AU.ctx || !AU.on) return;
      var c = AU.ctx, src = c.createBufferSource(), g = c.createGain();
      src.buffer = b; src.loop = true; src.loopStart = b._ls; src.loopEnd = b._le;
      g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + fade);
      src.connect(g); g.connect(out()); src.start(0, b._ls); M.src = src; M.g = g; M.cur = name;
    }).catch(function (e) { M.want = null; console.warn('музыка: не загрузилась', name, e); });
  }
  function mode() {
    if (AU.mode === 'win') return 'win';
    if (typeof curMode === 'function') { try { return curMode(); } catch (e) {} }
    return 'race';
  }
  function tick() {
    if (gen() || !AU.on || !AU.ctx) return;
    var m = mode(), want = m === 'win' ? null : (m === 'tense' && CFG.tense !== 'same' ? CFG.tense : CFG.main);
    switchTo(want, m === 'win' ? 0.4 : 0.8);
  }

  /* ---------- подмена музыки игры ---------- */
  musicStart = function () {
    if (gen()) return OLD.start.apply(this, arguments);
    if (!AU.on || !auInit()) return; var c = AU.ctx; if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
    if (typeof over === 'undefined' || !over) AU.mode = 'race';
    if (!AU.timer) AU.timer = setInterval(tick, 250); /* игра проверяет AU.timer: «музыка уже играет» */
    tick();
  };
  musicStop = function () {
    OLD.stop.apply(this, arguments); clearInterval(AU.timer); AU.timer = null; switchTo(null, 0.15);
  };
  if (OLD.win) sfxWin = function () {
    if (gen()) return OLD.win.apply(this, arguments);
    if (!AU.on || !AU.ctx) return; AU.mode = 'win'; tick();
    var c = AU.ctx, w = G.win || 'win-sax';
    load(w).then(function (b) { var s = c.createBufferSource(), g = c.createGain(); g.gain.value = 1.1; s.buffer = b; s.connect(g); g.connect(out()); s.start(c.currentTime + 0.3); }).catch(function () {});
  };
  /* заранее подгружаем треки, когда звук уже готов */
  var pre = setInterval(function () { if (!AU.ctx) return; clearInterval(pre); if (gen()) return; load(CFG.main).catch(function () {}); setTimeout(function () { if (CFG.tense !== 'same') load(CFG.tense).catch(function () {}); load(G.win || 'win-sax').catch(function () {}); }, 4000); }, 700);
  /* если старая музыка уже успела запуститься — переключаемся */
  setTimeout(function () { if (!gen() && AU.timer && AU.on) { OLD.stop(); clearInterval(AU.timer); AU.timer = null; musicStart(); } }, 1500);

  /* ---------- настройки (раздел «🎙 Голоса и музыка») ---------- */
  function opts(sel, cur, extra) { return (extra || '') + TRACKS.filter(function (t) { return !sel || t[0] !== 'gen'; }).map(function (t) { return '<option value="' + t[0] + '"' + (cur === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join(''); }
  function mount() {
    var host = document.getElementById('sndhub') || document.getElementById('cmtset'); if (!host || document.getElementById('musset')) return !!host;
    var box = document.createElement('div'); box.id = 'musset';
    var st = 'flex:1;min-height:38px;font:inherit;font-size:13px;color:#fff;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:6px;max-width:100%';
    box.innerHTML = '<h4 style="margin:14px 0 4px">🎵 Музыка</h4>' +
      '<p class="hint">Треки без авторских прав (CC0, общественное достояние) — TikTok не заглушит эфир из-за музыки. Вкл/выкл музыки — кнопка «♪ Музыка» в «Управлении».</p>' +
      '<label>Громкость музыки: <b id="musVolV"></b></label><div class="row trow"><input type="range" id="musVol" min="0" max="100" step="5" class="rng" style="flex:1;accent-color:#ffd23f"></div>' +
      '<label>Основной трек</label><div class="row trow"><select id="musMain" style="' + st + '">' + opts(false, CFG.main) + '</select></div>' +
      '<label>Трек последней минуты раунда</label><div class="row trow"><select id="musTense" style="' + st + '">' + opts(true, CFG.tense, '<option value="same"' + (CFG.tense === 'same' ? ' selected' : '') + '>Тот же, что основной</option>') + '</select></div>';
    if (host.id === 'sndhub') host.appendChild(box); else host.parentNode.insertBefore(box, host.nextSibling);
    var v = document.getElementById('musVol'), vv = document.getElementById('musVolV');
    function ui() { v.value = Math.round(CFG.vol * 100); vv.textContent = Math.round(CFG.vol * 100) + '%'; }
    v.oninput = function () { CFG.vol = v.value / 100; save(); ui(); if (M.out) M.out.gain.value = CFG.vol * 1.3; };
    document.getElementById('musMain').onchange = function () {
      var was = gen(); CFG.main = this.value; save();
      if (!AU.on) return;
      if (gen() !== was) { if (was) { OLD.stop(); clearInterval(AU.timer); AU.timer = null; } else { switchTo(null, 0.3); clearInterval(AU.timer); AU.timer = null; } musicStart(); }
      else { M.want = null; tick(); }
    };
    document.getElementById('musTense').onchange = function () { CFG.tense = this.value; save(); M.want = null; tick(); };
    ui(); return true;
  }
  if (!mount()) { var mt = setInterval(function () { if (mount()) clearInterval(mt); }, 400); setTimeout(function () { clearInterval(mt); }, 8000); }
  window.MUSIC = { cfg: CFG, tick: tick, playing: function () { return M.cur; } };
})();
