/* ================= КОММЕНТАТОР (бесплатный, голос браузера) =================
   Общий для всех игр. Говорит по-английски голосом iPhone/браузера (Web Speech API).
   Игра вызывает:  CMT.ev('событие', {данные})   и   CMT.scores(очки[], цель, имена[])
   Настройки (вкл/выкл, частота, голос, громкость, скорость) — в ⚙ Настройки → 🎙 Комментатор. */
(function () {
  var S = window.speechSynthesis, U = window.SpeechSynthesisUtterance;
  var KEY = 'cmtCfg', UI = {};
  var CFG = { on: true, freq: 2, vol: 1, rate: 1.05, pitch: 1, voice: '' };
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sv) for (var k in sv) CFG[k] = sv[k]; } catch (e) {}
  /* по умолчанию — живой нейросетевой голос (голос iPhone остаётся запасным и выбирается в списке) */
  if ((CFG.nv | 0) < 2) { CFG.nv = 2; CFG.voice = 'n:en-US-AndrewMultilingualNeural'; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(CFG)); } catch (e) {} }

  /* ---------- фразы (то, что слышат зрители, — на английском) ---------- */
  /* стиль: спокойный аналитик — только факты, без восклицаний и эмоциональных оценок */
  var P = {
    race_start: ['The race has started. Gifts move the cars forward.', 'Race underway. Each gift adds points to a car.', 'The race begins. Support your car with gifts.'],
    gift0_u: ['{u} sends a gift to {t}.', '{u} supports {t}.', 'A gift from {u} for {t}.'],
    gift0: ['{t} receives a gift.', 'Points added for {t}.'],
    gift1_u: ['{u} sends a medium gift to {t}.', '{t} gains points from {u}.', '{u} adds a boost for {t}.'],
    gift1: ['{t} receives a boost.', '{t} gains ground.'],
    gift2_u: ['{u} sends a large gift to {t}.', 'A large gift from {u}. {t} moves up.', '{u} gives {t} a significant boost.'],
    gift2: ['A large gift for {t}.', '{t} receives a significant boost.'],
    gift3_u: ['{u} sends the top gift to {t}. A major gain.', 'The largest gift so far, from {u}, for {t}.', '{u} gives {t} a major boost.'],
    gift3: ['{t} receives a major boost.', 'A top gift for {t}.'],
    lead: ['{t} is now in the lead.', '{t} moves into first place.', 'Change at the top. {t} leads.', '{t} overtakes and leads the race.'],
    close: ['{t} and {o} are level.', 'Very little separates {t} and {o}.', '{t} and {o} are close on points.'],
    half: ['{t} has reached the halfway mark.', '{t} is halfway to the goal.'],
    near: ['{t} is close to the finish.', '{t} needs only a few more points.'],
    race_win: ['{t} wins the race.', 'The race is over. {t} finishes first.', '{t} crosses the line in first place.'],
    top: ['Top supporter: {u}.', 'The biggest contribution came from {u}.'],
    thanks: ['Thank you for the gifts.', 'Thanks to everyone who took part.'],

    match_start: ['The match has started. Round one.', 'Round one begins. Gifts help your player score.', 'Kick-off. Round one is underway.'],
    round2: ['Round two begins.', 'Round two is underway.'],
    round3: ['Final round. This one decides the match.', 'Round three begins. It decides the match.'],
    ball0_u: ['{u} sends a ball to {t}.', '{t} receives a ball from {u}.', '{t} takes a shot, thanks to {u}.'],
    ball0: ['{t} takes a shot.', 'Another ball for {t}.'],
    ball1_u: ['{u} sends a fire ball to {t}.', 'A fire ball for {t}, from {u}.'],
    ball1: ['A fire ball for {t}.', '{t} shoots a fire ball.'],
    ball2_u: ['{u} sends the golden ball to {t}.', 'The golden ball goes to {t}, from {u}.'],
    ball2: ['The golden ball goes to {t}.', '{t} receives the golden ball.'],
    combo: ['{u} sends a combo of {n}.', 'A combo of {n} from {u}.', '{n} balls in a row from {u}.'],
    boom: ['A clean shot into the basket.', 'That one goes straight in.', 'Shot on target.'],
    min1: ['One minute remaining.', 'Sixty seconds left in the round.'],
    sec10: ['Ten seconds remaining.', 'Ten seconds left.'],
    timeup: ['Time is up.', 'The round is over.'],
    round_win: ['{t} wins round {r}. The score is {a} to {b}.', 'Round {r} goes to {t}. {a} to {b}.'],
    round_draw: ['Round {r} ends in a draw.', 'Round {r} is a draw.'],
    match_win: ['{t} wins the match.', 'The match is over. {t} is the winner.', '{t} takes the match.'],
    match_draw: ['The match ends in a draw.', 'A draw. Neither side wins the match.'],

    wall_start: ['The wall battle has started. Round one.', 'Round one begins. Gifts push the wall.', 'The push begins. Send gifts to move the wall.'],
    push0_u: ['{u} helps {t} push.', '{t} pushes, thanks to {u}.', 'A push for {t} from {u}.'],
    push0: ['{t} pushes the wall.', 'A small push for {t}.'],
    push1_u: ['{u} gives {t} a strong push.', '{t} moves the wall, thanks to {u}.'],
    push1: ['A strong push for {t}.', '{t} gains ground.'],
    push2_u: ['{u} sends the top gift. {t} makes a powerful push.', 'A powerful push for {t}, from {u}.'],
    push2: ['A powerful push for {t}.', '{t} moves the wall a long way.'],
    push_out: ['{t} pushes {o} out of the screen.', '{o} is pushed out. {t} wins the push.', '{t} wins the push against {o}.'],

    fish_start: ['The fishing battle has started. Round one.', 'Round one begins. Gifts bring the fish in.', 'Lines are in the water. Round one is underway.'],
    fish0_u: ['{u} sends a gift. {t} catches a small fish.', 'A small catch for {t}, thanks to {u}.', '{t} reels one in, thanks to {u}.'],
    fish0: ['{t} catches a small fish.', 'A small catch for {t}.'],
    fish1_u: ['{u} sends a medium gift. {t} lands a bigger fish.', 'A good catch for {t}, from {u}.'],
    fish1: ['{t} lands a bigger fish.', 'A good catch for {t}.'],
    fish2_u: ['{u} sends the top gift. {t} hooks the golden marlin.', 'The golden marlin for {t}, from {u}.'],
    fish2: ['{t} hooks the golden marlin.', 'The golden marlin goes to {t}.'],
    fish_big: ['The marlin is in the boat.', 'A clean landing. The marlin is on board.'],
    fish_out: ['{t} sends a wave. {o} falls into the water.', '{o} is in the water. {t} wins the round.', 'The wave from {t} tips over {o}.']
  };
  var lastIdx = {};
  function pick(key) { var a = P[key]; if (!a) return ''; var i, n = 0; do { i = Math.floor(Math.random() * a.length); n++; } while (a.length > 1 && i === lastIdx[key] && n < 5); lastIdx[key] = i; return a[i]; }
  function fill(s, d) { return s.replace(/\{(\w)\}/g, function (_, k) { return d[k] != null ? d[k] : ''; }); }

  /* ник зрителя: только латиница (английский голос плохо читает кириллицу и эмодзи) */
  function cleanName(u) {
    var s = String(u || '').replace(/[_.\-]+/g, ' ').replace(/[^A-Za-z ]+/g, '').replace(/\s+/g, ' ').trim();
    if (s.length < 2) return '';
    if (s.length > 16) s = s.slice(0, 16).replace(/\s+\S*$/, '') || s.slice(0, 16);
    return s;
  }
  var COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Purple'];
  function teamName(i, label) {
    var l = cleanName(label);
    if (l) return l.toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    return COLORS[i] || ('Player ' + (i + 1));
  }

  /* ---------- очередь речи ---------- */
  var Q = [], cur = null, tok = 0, lastAt = { 0: 0, 1: 0 }, wd = null;
  var GAP = { 1: [Infinity, 8000], 2: [6000, 3000], 3: [2500, 1000] }; /* [приоритет 0, приоритет 1] в мс */
  function say(text, prio, lang) {
    if (!CFG.on || !text || (!(S && U) && !isNeural())) return;
    prio = prio | 0; var now = Date.now();
    if (prio <= 1) {
      var g = GAP[CFG.freq] || GAP[2];
      if (now - lastAt[prio] < g[prio]) return;
      if (cur || Q.length) { if (prio === 0) return; if (Q.length >= 2) return; }
      lastAt[prio] = now; lastAt[0] = Math.max(lastAt[0], now);
    }
    if (prio >= 3) { Q = []; stop(); }
    else if (prio >= 2) { Q = Q.filter(function (x) { return x.p >= 2; }); if (Q.length >= 3) Q.shift(); }
    Q.push({ t: text, p: prio, at: now, lang: lang || 'en' });
    Q.sort(function (a, b) { return b.p - a.p || a.at - b.at; });
    if (!cur) next();
  }
  function stop() { tok++; cur = null; clearTimeout(wd); if (NEU.src) { try { NEU.src.onended = null; NEU.src.stop(); } catch (e) {} NEU.src = null; } cancelSpeech(); duck(false); }
  /* iPhone (Safari) капризен с речью — обходим известные ошибки:
     1) speak() сразу после cancel() молча теряется → после отмены ждём ~150 мс;
     2) речь иногда «зависает на паузе» → перед каждой фразой resume();
     3) фраза без сохранённой ссылки может быть удалена до конца → держим ссылку;
     4) если фраза так и не началась — один раз пробуем снова, переключив звуковую сессию в обычный режим. */
  var lastCancel = 0, keep = null, DIAG = { voices: 0, ok: 0, fail: 0, err: '' };
  function cancelSpeech() { try { if (S.speaking || S.pending) { S.cancel(); lastCancel = Date.now(); } } catch (e) {} }
  function next() {
    clearTimeout(wd);
    var now = Date.now();
    Q = Q.filter(function (x) { return x.p >= 2 || now - x.at < 5000; }); /* устаревшие мелочи выкидываем */
    var it = Q.shift(); if (!it) { cur = null; duck(false); return; }
    var my = ++tok; cur = it; duck(true);
    var wait = 160 - (Date.now() - lastCancel);
    if (wait > 0) { wd = setTimeout(function () { if (my === tok) speakNow(it, my, 0); }, wait); return; }
    speakNow(it, my, 0);
  }
  /* ---------- нейросетевой голос (через наш сервер /tts) ---------- */
  var NEU = { ctx: null, src: null, fail: 0, off: 0, cache: new Map(), tryAt: 0 };
  function isNeural() { return String(CFG.voice || '').indexOf('n:') === 0; }
  function nctx() { if (NEU.ctx) return NEU.ctx; var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { NEU.ctx = new C(); } catch (e) { return null; } return NEU.ctx; }
  function nUnlock() { var c = nctx(); if (!c) return; if (c.state !== 'running' && c.state !== 'interrupted') { try { c.resume(); } catch (e) {} }
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {} }
  function excite(it) { return 0; /* спокойная подача: без «выкриков» */ return CFG.emo === false ? 0 : Math.min(3, (it.p | 0) + (/WOW|MEGA|GOLDEN|BOOM|Unbelievable|Massive|legend|unstoppable|Champions|wins|Victory/i.test(it.t) ? 1 : 0)); }
  /* интонацию «выкрика» по каждому восклицанию строит сервер; сюда передаём силу эмоции x (0–3) */
  function nURL(it, vc) { var r = Math.round(((+CFG.rate || 1) - 1) * 100), p = Math.round(((+CFG.pitch || 1) - 1) * 40);
    return '/tts?v=' + encodeURIComponent(String(vc || CFG.voice).slice(2)) + '&x=' + excite(it) + '&r=' + r + '&p=' + p + '&t=' + encodeURIComponent(it.t); }
  function nBuf(url) {
    var h = NEU.cache.get(url); if (h) return h;
    var c = nctx(); if (!c) return Promise.reject(new Error('no audio'));
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    h = fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (res, rej) { try { var p = c.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); } catch (e) { rej(e); } }); });
    h.catch(function () { NEU.cache.delete(url); });
    NEU.cache.set(url, h); if (NEU.cache.size > 80) NEU.cache.delete(NEU.cache.keys().next().value);
    return h;
  }
  function speakNow(it, my, retry) {
    /* русские фразы: живой голос Dmitry с сервера, запасной — русский голос iPhone (Yuri) */
    if (it.lang === 'ru') { var rv = ruChoice(); if (rv.indexOf('n:') === 0 && Date.now() > NEU.off && nctx()) return speakNeural(it, my, rv); return speakBrowser(it, my, retry); }
    if (isNeural() && Date.now() > NEU.off && nctx()) return speakNeural(it, my);
    speakBrowser(it, my, retry);
  }
  function speakNeural(it, my, vc) {
    var done = function () { if (my !== tok) return; cur = null; clearTimeout(wd); NEU.src = null; setTimeout(next, 120); };
    clearTimeout(wd);
    nBuf(nURL(it, vc)).then(function (buf) {
      if (my !== tok) return;
      var c = NEU.ctx;
      /* iPhone: звук мог «уснуть» (переключение приложений, звонок) — ждём пробуждения до 1,5 с, а не сдаёмся сразу */
      if (c.state === 'running') return buf;
      return new Promise(function (res, rej) { var t = setTimeout(function () { rej(new Error('звук не включён (' + c.state + ') — коснитесь экрана')); }, 1500);
        try { var p = c.resume(); if (p && p.then) p.then(function () { if (c.state === 'running') { clearTimeout(t); res(buf); } }); } catch (e) {} });
    }).then(function (buf) {
      if (!buf || my !== tok) return;
      var c = NEU.ctx, src = c.createBufferSource(), g = c.createGain(); g.gain.value = Math.max(0, Math.min(1, +CFG.vol));
      src.buffer = buf; src.connect(g); g.connect(c.destination); src.onended = done; NEU.src = src; src.start(0);
      NEU.fail = 0; DIAG.ok++; DIAG.err = ''; diag();
      wd = setTimeout(done, buf.duration * 1000 + 1500);
    }).catch(function (e) {
      if (my !== tok) return;
      DIAG.err = 'живой голос недоступен (' + ((e && e.message) || 'нет ответа') + ') — говорит голос iPhone'; diag();
      /* сервер ответил ошибкой (сервис голосов отказал) — сразу переходим на голос iPhone на 10 минут, без задержек на каждой фразе */
      if (/http (4|5)\d\d/.test(String(e && e.message))) { NEU.off = Date.now() + 10 * 60000; NEU.fail = 0; }
      else if (++NEU.fail >= 2) { NEU.off = Date.now() + 3 * 60000; NEU.fail = 0; }
      speakBrowser(it, my, 1); /* запасной вариант — голос iPhone */
    });
  }
  function speakBrowser(it, my, retry) {
    if (!S || !U) { cur = null; setTimeout(next, 150); return; }
    var u = new U(it.t), v = it.lang === 'ru' ? ruVoice() : getVoice(), started = false;
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = it.lang === 'ru' ? 'ru-RU' : 'en-US';
    u.volume = Math.max(0, Math.min(1, +CFG.vol));
    /* эмоции: чем важнее событие, тем выше и быстрее голос; плюс лёгкий разброс, чтобы фразы не звучали одинаково */
    var e = excite(it);
    u.rate = Math.max(.5, Math.min(2, (+CFG.rate || 1) * (1 + e * .045 + (Math.random() - .5) * .05)));
    u.pitch = Math.max(.5, Math.min(2, (+CFG.pitch || 1) * (.97 + e * .09 + (Math.random() - .5) * .08)));
    var done = function () { if (my !== tok) return; cur = null; clearTimeout(wd); keep = null; setTimeout(next, 150); };
    u.onstart = function () { started = true; DIAG.ok++; DIAG.err = ''; diag(); };
    u.onend = done;
    u.onerror = function (e) { var er = (e && e.error) || 'error'; if (er !== 'interrupted' && er !== 'canceled') { DIAG.fail++; DIAG.err = er; diag(); } done(); };
    keep = u;
    try { if (S.paused) S.resume(); S.speak(u); } catch (e) { DIAG.err = String(e && e.message || e); diag(); done(); return; }
    clearTimeout(wd);
    /* не началась за 2,5 с — что-то держит речь */
    wd = setTimeout(function () {
      if (my !== tok || started) return;
      cancelSpeech();
      if (!retry) {
        setTimeout(function () { if (my === tok) speakBrowser(it, my, 1); }, 200); return;
      }
      DIAG.fail++; DIAG.err = DIAG.err || 'не запустилась'; diag(); done();
    }, 2500);
    /* сторож: iOS иногда «забывает» прислать onend */
    setTimeout(function () { if (my === tok && started && cur === it) { cancelSpeech(); done(); } }, 3500 + it.t.length * 110);
  }
  function diag() {
    if (!UI.st) return;
    DIAG.voices = VS.length;
    UI.st.textContent = 'Голосов: ' + (S ? DIAG.voices : 'нет') + ' · сказано фраз: ' + DIAG.ok + (DIAG.fail ? ' · не вышло: ' + DIAG.fail + (DIAG.err ? ' (' + DIAG.err + ')' : '') : '');
  }
  /* музыка игры тише, пока говорит комментатор */
  function duck(on) {
    try {
      var A = window.AU; if (!A || !A.ctx || !A.master) return; var t = A.ctx.currentTime;
      A.master.gain.setTargetAtTime(on ? 0.28 : 0.5, t, on ? 0.06 : 0.25);
      if (A.mus) A.mus.gain.setTargetAtTime(on ? 0.3 : 0.6, t, on ? 0.06 : 0.25);
    } catch (e) {}
  }

  /* ---------- голоса ---------- */
  var VS = [];
  function loadVoices() {
    if (!S) return;
    VS = (S.getVoices() || []).filter(function (v) { return /^en[-_]/i.test(v.lang) || v.lang === 'en'; });
    VS.sort(function (a, b) { return rank(b) - rank(a); });
    if (UI.sel) fillVoices(); diag();
  }
  function rank(v) { var n = v.name, s = 0;
    if (/premium|enhanced|natural|neural/i.test(n)) s += 5;
    if (/^(Daniel|Arthur|Alex|Aaron|Samantha|Evan|Nathan|Google UK English Male|Google US English)/i.test(n)) s += 3;
    if (/en[-_](GB|US)/i.test(v.lang)) s += 1;
    if (/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandma|Grandpa|Rocko|Shelley|Flo|Eddy|Reed|Sandy/i.test(n)) s -= 10;
    return s; }
  function getVoice() { if (!VS.length) loadVoices(); var v = null;
    if (CFG.voice) VS.forEach(function (x) { if (x.voiceURI === CFG.voice || x.name === CFG.voice) v = x; });
    return v || VS[0] || null; }
  /* ---------- русский голос ----------
     По умолчанию — живой нейроголос Dmitry (мужской) с нашего сервера; если сервер не ответил —
     мужской голос iPhone (Yuri). Выбор — в настройках «Вовлечение зрителей». */
  var RU_NEURAL = [['n:ru-RU-DmitryNeural', 'Dmitry — живой мужской (сервер)']];
  var RU_MALE = /Yuri|Юрий|Dmitr|Дмитр|Maxim|Максим|Pavel|Павел|Aleksandr|Александр|Ivan|Иван|male|мужск/i;
  function ruMale(v) { return !!v && RU_MALE.test(v.name) && !/female|женск/i.test(v.name); }
  function ruList() { if (!S) return []; var a = (S.getVoices() || []).filter(function (v) { return /^ru([-_]|$)/i.test(v.lang); });
    var r = function (v) { var s = 0; if (ruMale(v)) s += 10; if (/premium|enhanced|natural|neural|улучш/i.test(v.name)) s += 3; return s; };
    a.sort(function (x, y) { return r(y) - r(x); }); return a; }
  function ruChoice() { return String(CFG.ruVoice || RU_NEURAL[0][0]); }
  function ruVoice() { var a = ruList(), v = null, c = ruChoice(); if (c.indexOf('n:') !== 0) a.forEach(function (x) { if (x.voiceURI === c || x.name === c) v = x; }); return v || a[0] || null; }
  if (S) { loadVoices(); if ('onvoiceschanged' in S) S.onvoiceschanged = loadVoices; else setTimeout(loadVoices, 800); }

  /* iPhone: речь разрешается только после первого касания экрана */
  var unlocked = false;
  function unlock() {
    /* iPhone: чтобы голос звучал и в беззвучном режиме (как музыка игры) */
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    if (NEU.ctx ? (NEU.ctx.state !== 'running' && NEU.ctx.state !== 'interrupted' && Date.now() - NEU.tryAt > 4000) : isNeural()) { NEU.tryAt = Date.now(); nUnlock(); }
    if (unlocked || !S || !U) return; unlocked = true;
    try { if (S.paused) S.resume(); var u = new U(' '); u.volume = 0; u.lang = 'en-US'; keep = keep || u; S.speak(u); } catch (e) {}
    loadVoices();
  }
  ['touchend', 'click', 'keydown', 'pointerup'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });

  /* ---------- отслеживание счёта: лидер, «ноздря в ноздрю», половина, финишная прямая ---------- */
  var ST = { lead: -1, half: false, near: false, closeAt: 0, leadAt: 0 };
  function reset() { ST = { lead: -1, half: false, near: false, closeAt: 0, leadAt: 0 }; }
  function scores(pts, goal, names) {
    if (!pts || !pts.length || !goal) return;
    var idx = pts.map(function (_, i) { return i; }).sort(function (a, b) { return pts[b] - pts[a]; });
    var a = idx[0], b = idx[1], pa = pts[a], pb = b != null ? pts[b] : 0, now = Date.now();
    var nm = function (i) { return names[i]; };
    if (pa >= goal) return;
    if (!ST.near && pa >= goal * 0.85) { ST.near = true; say(fill(pick('near'), { t: nm(a) }), 2); return; }
    if (!ST.half && pa >= goal * 0.5) { ST.half = true; say(fill(pick('half'), { t: nm(a) }), 2); return; }
    if (pa > pb && a !== ST.lead) {
      var had = ST.lead >= 0; ST.lead = a;
      if (had && pa >= goal * 0.05 && now - ST.leadAt > 4000) { ST.leadAt = now; say(fill(pick('lead'), { t: nm(a), o: nm(b) }), 1); return; }
    }
    if (b != null && pa >= goal * 0.25 && pa - pb <= goal * 0.04 && now - ST.closeAt > 25000) { ST.closeAt = now; say(fill(pick('close'), { t: nm(a), o: nm(b) }), 1); }
  }

  /* ---------- события игр ---------- */
  var CLK = { m1: false, s10: false };
  function ev(type, d) {
    d = d || {};
    var u = cleanName(d.user);
    switch (type) {
      case 'raceStart': reset(); say(pick('race_start'), 2); break;
      case 'raceGift': {
        var tr = d.tier | 0, key = 'gift' + tr + (u ? '_u' : '');
        say(fill(pick(key), { u: u, t: d.team }), tr >= 3 ? 2 : tr >= 2 ? 2 : tr);
        break; }
      case 'raceWin': {
        var tu = cleanName(d.top);
        say(fill(pick('race_win'), { t: d.team }) + ' ' + (tu ? fill(pick('top'), { u: tu }) : pick('thanks')), 3);
        break; }
      case 'matchStart': reset(); CLK = { m1: false, s10: false }; say(pick(d.game === 'wall' ? 'wall_start' : d.game === 'fish' ? 'fish_start' : 'match_start'), 2); break;
      case 'roundStart': reset(); CLK = { m1: false, s10: false }; say(pick(d.round >= 3 ? 'round3' : 'round2'), 2); break;
      case 'ballGift': {
        var t2 = d.tier | 0, n = d.n | 0;
        if (n >= 5 && u) say(fill(pick('combo'), { u: u, n: n }), 2);
        else say(fill(pick('ball' + t2 + (u ? '_u' : '')), { u: u, t: d.team }), t2 >= 2 ? 2 : t2);
        break; }
      case 'pushGift': {
        var t3 = d.tier | 0, n3 = d.n | 0;
        if (n3 >= 5 && u) say(fill(pick('combo'), { u: u, n: n3 }), 2);
        else say(fill(pick('push' + t3 + (u ? '_u' : '')), { u: u, t: d.team }), t3 >= 2 ? 2 : t3);
        break; }
      case 'fishGift': {
        var t4 = d.tier | 0, n4 = d.n | 0;
        if (n4 >= 5 && u) say(fill(pick('combo'), { u: u, n: n4 }), 2);
        else say(fill(pick('fish' + t4 + (u ? '_u' : '')), { u: u, t: d.team }), t4 >= 2 ? 2 : t4);
        break; }
      case 'fishCatch': if ((d.tier | 0) >= 2) say(pick('fish_big'), 1); break;
      case 'fishOut': say(fill(pick('fish_out'), { t: d.team, o: d.lost }), 2); break;
      case 'pushOut': say(fill(pick('push_out'), { t: d.team, o: d.lost }), 2); break;
      case 'ballIn': if ((d.tier | 0) >= 2) say(pick('boom'), 1); break;
      case 'clock':
        if (d.dur > 90 && !CLK.m1 && d.left <= 60 && d.left > 50) { CLK.m1 = true; say(pick('min1'), 2); }
        if (!CLK.s10 && d.left <= 10.5 && d.left > 5) { CLK.s10 = true; say(pick('sec10'), 2); }
        break;
      case 'timeUp': say(pick('timeup'), 2); break;
      case 'roundEnd':
        if (d.w < 0) say(fill(pick('round_draw'), { r: d.round }), 3);
        else say(fill(pick('round_win'), { t: d.team, r: d.round, a: d.a, b: d.b }), 3);
        break;
      case 'matchEnd': {
        var tu2 = cleanName(d.top);
        say((d.w < 0 ? pick('match_draw') : fill(pick('match_win'), { t: d.team })) + ' ' + (tu2 ? fill(pick('top'), { u: tu2 }) : pick('thanks')), 3);
        break; }
    }
  }

  /* ---------- блок настроек (на русском) ---------- */
  function fillVoices() {
    var s = UI.sel; if (!s) return;
    var NV = [['en-US-AndrewMultilingualNeural','Andrew — самый живой (США)'],['en-US-BrianMultilingualNeural','Brian — эмоциональный (США)'],
      ['en-US-AvaMultilingualNeural','Ava — живой женский (США)'],['en-US-EmmaMultilingualNeural','Emma — живой женский (США)'],['en-US-GuyNeural','Guy — диктор (США)'],['en-US-AndrewNeural','Andrew — тёплый (США)'],['en-US-BrianNeural','Brian — бодрый (США)'],
      ['en-US-ChristopherNeural','Christopher — уверенный (США)'],['en-US-EricNeural','Eric (США)'],['en-US-RogerNeural','Roger (США)'],['en-GB-RyanNeural','Ryan — британский'],
      ['en-GB-ThomasNeural','Thomas — британский'],['en-AU-WilliamNeural','William — австралийский'],['en-US-AriaNeural','Aria — женский (США)'],
      ['en-US-JennyNeural','Jenny — женский (США)'],['en-US-AvaNeural','Ava — женский (США)'],['en-US-EmmaNeural','Emma — женский (США)']];
    var h = '<optgroup label="🔥 Живые голоса (нейросеть, нужен интернет)">';
    NV.forEach(function (v) { h += '<option value="n:' + v[0] + '"' + (CFG.voice === 'n:' + v[0] ? ' selected' : '') + '>' + v[1] + '</option>'; });
    h += '</optgroup><optgroup label="Голос телефона"><option value=""' + (CFG.voice ? '' : ' selected') + '>Авто (лучший английский)</option>';
    VS.forEach(function (v) { h += '<option value="' + String(v.voiceURI).replace(/"/g, '&quot;') + '"' + (CFG.voice === v.voiceURI ? ' selected' : '') + '>' + v.name.replace(/</g, '') + ' (' + v.lang + ')</option>'; });
    s.innerHTML = h + "</optgroup>";
  }
  function mount(el) {
    if (!el) return;
    var st = 'font:inherit;font-size:inherit;color:inherit;background:rgba(0,0,0,.55);border:2px solid currentColor;padding:6px;min-height:34px;max-width:100%';
    el.innerHTML =
      '<div class="row trow">' +
      '<button id="cmtOn"></button>' +
      '<button id="cmtTest">▶ Проверить голос</button></div>' +
      '<p id="cmtSt" class="hint" style="margin:6px 0 0"></p>' +
      '<label style="display:block;margin:8px 0 3px">Как часто говорит</label>' +
      '<select id="cmtFreq" style="' + st + ';width:100%"><option value="1">Редко — только важное</option><option value="2">Обычно</option><option value="3">Часто — почти каждый подарок</option></select>' +
      '<label style="display:block;margin:8px 0 3px">Голос</label>' +
      '<select id="cmtVoice" style="' + st + ';width:100%"></select>' +
      '<label style="display:block;margin:8px 0 3px">Громкость голосов: <b id="cmtVolV"></b></label>' +
      '<input type="range" id="cmtVol" min="0" max="100" step="5" style="width:100%;accent-color:#ffd23f">' +
      '<label style="display:block;margin:8px 0 3px">Скорость речи: <b id="cmtRateV"></b></label>' +
      '<input type="range" id="cmtRate" min="70" max="150" step="5" style="width:100%;accent-color:#ffd23f">' +
      '<p class="hint" style="margin:6px 0 0">Эта кнопка включает и выключает ВСЕ голоса сразу: комментатора и голосовые подсказки (то же делает кнопка 🎙 на главном экране). Выключенные голоса не тратят деньги на платный голос. Пока голос говорит, музыка становится тише. ' +
      (S ? 'На iPhone голос включается после первого касания экрана.' : '⚠ Этот браузер не умеет озвучивать текст.') + '</p>';
    var on = el.querySelector('#cmtOn'), fq = el.querySelector('#cmtFreq'), vol = el.querySelector('#cmtVol'), rt = el.querySelector('#cmtRate');
    UI.sel = el.querySelector('#cmtVoice'); UI.st = el.querySelector('#cmtSt');
    function ui() {
      on.textContent = CFG.on ? '🎙 Все голоса: ВКЛ' : '🔇 Все голоса: ВЫКЛ';
      on.style.opacity = CFG.on ? '1' : '.6';
      fq.value = String(CFG.freq); vol.value = Math.round(CFG.vol * 100); rt.value = Math.round(CFG.rate * 100);
      el.querySelector('#cmtVolV').textContent = Math.round(CFG.vol * 100) + '%';
      el.querySelector('#cmtRateV').textContent = 'x' + (+CFG.rate).toFixed(2);
    }
    UI.ui = ui;
    on.onclick = function () { setOn(!CFG.on); };
    fq.onchange = function () { CFG.freq = +fq.value || 2; save(); };
    UI.sel.onchange = function () { CFG.voice = UI.sel.value; save(); test(); };
    vol.oninput = function () { CFG.vol = vol.value / 100; save(); ui(); };
    rt.oninput = function () { CFG.rate = rt.value / 100; save(); ui(); };
    el.querySelector('#cmtTest').onclick = function () { unlock(); test(); };
    fillVoices(); ui(); diag();
  }
  /* одна кнопка для всех голосов: выключает комментатора и голосовые подсказки (запросы на платный голос не идут) */
  var LST = [];
  function setOn(v) { CFG.on = !!v; if (!CFG.on) { Q = []; stop(); } save(); if (UI.ui) UI.ui(); LST.forEach(function (f) { try { f(CFG.on); } catch (e) {} }); }
  function test() { var was = CFG.on; CFG.on = true; Q = []; stop(); say('Hello everyone. Welcome to the live battle. Send gifts to support your side.', 3); CFG.on = was; }

  window.CMT = { ev: ev, scores: scores, reset: reset, say: say, mount: mount, team: teamName, cfg: CFG, save: save,
    ruVoice: ruVoice, ruList: ruList, ruMale: ruMale, ruNeural: RU_NEURAL, ruChoice: ruChoice, setOn: setOn, onToggle: function (f) { LST.push(f); }, busy: function () { return !!cur || Q.length > 0; } };
  document.addEventListener('DOMContentLoaded', function () { mount(document.getElementById('cmtset')); });
  if (document.readyState !== 'loading') mount(document.getElementById('cmtset'));
})();
