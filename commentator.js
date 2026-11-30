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
  var P = {
    race_start: ['And they\'re off! Send your gifts to push your favourite car!', 'Lights out and away we go! Who will you support?', 'The race is on! Every gift is a boost!'],
    gift0_u: ['{u} gives {t} a boost!', 'Thanks {u}! {t} picks up speed.', '{u} backs {t}!', 'A push for {t} from {u}!'],
    gift0: ['{t} gets a little push!', 'A boost for {t}!', '{t} moves up!'],
    gift1_u: ['Nice one, {u}! {t} speeds up!', '{u} powers up {t}!', 'Great gift from {u} for {t}!'],
    gift1: ['Nice boost for {t}!', '{t} is picking up the pace!'],
    gift2_u: ['Big gift from {u}! {t} is flying!', 'Huge support from {u}! Go {t}!', '{u} sends {t} into turbo mode!'],
    gift2: ['Big boost for {t}!', '{t} goes turbo!'],
    gift3_u: ['WOW! Massive gift from {u}! {t} is on fire!', 'Unbelievable, {u}! {t} rockets forward!', 'What a legend, {u}! {t} is unstoppable!'],
    gift3: ['WOW! {t} rockets forward!', 'A massive boost for {t}!'],
    lead: ['{t} takes the lead!', 'Overtake! {t} is in front now!', '{t} moves into first place!', 'Change at the top! {t} leads!'],
    close: ['It\'s neck and neck between {t} and {o}!', 'So close! {t} and {o} side by side!', 'Nothing between {t} and {o}!'],
    half: ['{t} is halfway there!', 'Halfway for {t}!'],
    near: ['{t} is almost there! One more push!', '{t} can smell the finish! Keep sending gifts!'],
    race_win: ['{t} wins the race! What a finish!', 'Victory for {t}! Incredible race!', '{t} crosses the line first! Champions!'],
    top: ['Biggest supporter: {u}! Thank you!', 'Huge thanks to {u}, our top supporter!'],
    thanks: ['Thank you all for the gifts!', 'Thanks everyone! Let\'s go again!'],

    match_start: ['Welcome to the battle! Round one, kick off!', 'Let the battle begin! Round one!', 'Kick off! Send gifts to help your player score!'],
    round2: ['Round two! Let\'s go!', 'Here comes round two!'],
    round3: ['Final round! Everything on the line!', 'Round three! This decides it all!'],
    ball0_u: ['{u} sends a ball to {t}!', '{t} gets a ball from {u}!', 'Thanks {u}! {t} shoots!'],
    ball0: ['{t} takes a shot!', 'Another ball for {t}!'],
    ball1_u: ['Fire ball from {u}! {t} shoots!', '{u} lights it up for {t}!', 'Blazing shot for {t}, thanks to {u}!'],
    ball1: ['Fire ball for {t}!', '{t} with a blazing shot!'],
    ball2_u: ['GOLDEN BALL! {u} goes big for {t}!', 'Massive golden ball from {u}! Go {t}!', 'What a gift, {u}! The golden ball for {t}!'],
    ball2: ['GOLDEN BALL for {t}!', 'The golden ball is coming!'],
    combo: ['{u} with a combo of {n}!', 'Combo times {n} from {u}!', '{n} balls in a row from {u}!'],
    boom: ['BOOM! What a shot!', 'Straight in! Massive!', 'Right into the basket!'],
    min1: ['One minute left!', 'Sixty seconds to go!'],
    sec10: ['Ten seconds! Hurry up!', 'Ten seconds left! Last chance!'],
    timeup: ['Time\'s up!', 'And that\'s the whistle!'],
    round_win: ['{t} wins round {r}! The score is {a} to {b}.', 'Round {r} goes to {t}! {a} to {b}.'],
    round_draw: ['Round {r} ends in a draw!', 'A draw in round {r}!'],
    match_win: ['{t} wins the match! What a battle!', 'Champions! {t} takes the match!', 'It\'s over! {t} wins!'],
    match_draw: ['It\'s a draw! What a battle!', 'The match ends in a draw!'],

    wall_start: ['Welcome to the wall battle! Round one, push!', 'Let the push begin! Send gifts to move the wall!', 'Round one! Who will push the wall all the way?'],
    push0_u: ['{u} helps {t} push!', 'Thanks {u}! {t} pushes harder!', 'A push for {t} from {u}!'],
    push0: ['{t} pushes the wall!', 'A little push for {t}!'],
    push1_u: ['Power push from {u}! {t} moves the wall!', '{u} fires up {t}!', 'Big shove for {t}, thanks to {u}!'],
    push1: ['Power push for {t}!', '{t} is gaining ground!'],
    push2_u: ['MEGA PUSH! {u} goes big for {t}!', 'Massive gift from {u}! {t} smashes the wall forward!', 'What a gift, {u}! {t} is unstoppable!'],
    push2: ['MEGA PUSH for {t}!', '{t} slams the wall!'],
    push_out: ['{t} pushes {o} right out of the screen!', 'Out you go! {t} shoves {o} away!', 'And {o} is gone! {t} wins the push!']
  };
  P.hype = ['Oh yes!', 'Come on!', 'Oh wow!', 'Here we go!', 'Yes, yes, yes!', 'Look at that!', 'Oh my goodness!', 'Incredible!'];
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
  function say(text, prio) {
    if (!CFG.on || !text || (!(S && U) && !isNeural())) return;
    prio = prio | 0; var now = Date.now();
    if (prio <= 1) {
      var g = GAP[CFG.freq] || GAP[2];
      if (now - lastAt[prio] < g[prio]) return;
      if (cur || Q.length) { if (prio === 0) return; if (Q.length >= 2) return; }
      lastAt[prio] = now; lastAt[0] = Math.max(lastAt[0], now);
    }
    /* живые выкрики перед крупными подарками */
    if (prio >= 2 && CFG.emo !== false && Math.random() < .55 && /gift|ball|push|boost|turbo|shot|rocket|fire|slam|smash/i.test(text) && !/Welcome|Round|wins|draw|Hello|Send|Kick off|begin|away we go|race is on/i.test(text))
      text = pick('hype') + ' ' + text;
    if (prio >= 3) { Q = []; stop(); }
    else if (prio >= 2) { Q = Q.filter(function (x) { return x.p >= 2; }); if (Q.length >= 3) Q.shift(); }
    Q.push({ t: text, p: prio, at: now });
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
  function excite(it) { return CFG.emo === false ? 0 : Math.min(3, (it.p | 0) + (/WOW|MEGA|GOLDEN|BOOM|Unbelievable|Massive|legend|unstoppable|Champions|wins|Victory/i.test(it.t) ? 1 : 0)); }
  /* интонацию «выкрика» по каждому восклицанию строит сервер; сюда передаём силу эмоции x (0–3) */
  function nURL(it) { var r = Math.round(((+CFG.rate || 1) - 1) * 100), p = Math.round(((+CFG.pitch || 1) - 1) * 40);
    return '/tts?v=' + encodeURIComponent(String(CFG.voice).slice(2)) + '&x=' + excite(it) + '&r=' + r + '&p=' + p + '&t=' + encodeURIComponent(it.t); }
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
    if (isNeural() && Date.now() > NEU.off && nctx()) return speakNeural(it, my);
    speakBrowser(it, my, retry);
  }
  function speakNeural(it, my) {
    var done = function () { if (my !== tok) return; cur = null; clearTimeout(wd); NEU.src = null; setTimeout(next, 120); };
    clearTimeout(wd);
    nBuf(nURL(it)).then(function (buf) {
      if (my !== tok) return;
      var c = NEU.ctx; if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
      if (c.state !== 'running') throw new Error('звук не включён — коснитесь экрана');
      var src = c.createBufferSource(), g = c.createGain(); g.gain.value = Math.max(0, Math.min(1, +CFG.vol));
      src.buffer = buf; src.connect(g); g.connect(c.destination); src.onended = done; NEU.src = src; src.start(0);
      NEU.fail = 0; DIAG.ok++; DIAG.err = ''; diag();
      wd = setTimeout(done, buf.duration * 1000 + 1500);
    }).catch(function (e) {
      if (my !== tok) return;
      DIAG.err = 'живой голос: ' + ((e && e.message) || 'нет ответа'); diag();
      if (++NEU.fail >= 3) { NEU.off = Date.now() + 3 * 60000; NEU.fail = 0; }
      speakBrowser(it, my, 1); /* запасной вариант — голос iPhone */
    });
  }
  function speakBrowser(it, my, retry) {
    if (!S || !U) { cur = null; setTimeout(next, 150); return; }
    var u = new U(it.t), v = getVoice(), started = false;
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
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
  if (S) { loadVoices(); if ('onvoiceschanged' in S) S.onvoiceschanged = loadVoices; else setTimeout(loadVoices, 800); }

  /* iPhone: речь разрешается только после первого касания экрана */
  var unlocked = false;
  function unlock() {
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
      case 'matchStart': reset(); CLK = { m1: false, s10: false }; say(pick(d.game === 'wall' ? 'wall_start' : 'match_start'), 2); break;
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
      '<label style="display:block;margin:8px 0 3px">Громкость: <b id="cmtVolV"></b></label>' +
      '<input type="range" id="cmtVol" min="0" max="100" step="5" style="width:100%;accent-color:#ffd23f">' +
      '<label style="display:block;margin:8px 0 3px">Скорость речи: <b id="cmtRateV"></b></label>' +
      '<input type="range" id="cmtRate" min="70" max="150" step="5" style="width:100%;accent-color:#ffd23f">' +
      '<p class="hint" style="margin:6px 0 0">Комментатор говорит по-английски, пока идёт игра. Музыка на это время становится тише. ' +
      (S ? 'На iPhone голос включается после первого касания экрана.' : '⚠ Этот браузер не умеет озвучивать текст.') + '</p>';
    var on = el.querySelector('#cmtOn'), fq = el.querySelector('#cmtFreq'), vol = el.querySelector('#cmtVol'), rt = el.querySelector('#cmtRate');
    UI.sel = el.querySelector('#cmtVoice'); UI.st = el.querySelector('#cmtSt');
    function ui() {
      on.textContent = CFG.on ? '🎙 Комментатор: ВКЛ' : '🔇 Комментатор: ВЫКЛ';
      on.style.opacity = CFG.on ? '1' : '.6';
      fq.value = String(CFG.freq); vol.value = Math.round(CFG.vol * 100); rt.value = Math.round(CFG.rate * 100);
      el.querySelector('#cmtVolV').textContent = Math.round(CFG.vol * 100) + '%';
      el.querySelector('#cmtRateV').textContent = 'x' + (+CFG.rate).toFixed(2);
    }
    on.onclick = function () { CFG.on = !CFG.on; if (!CFG.on) { Q = []; stop(); } save(); ui(); };
    fq.onchange = function () { CFG.freq = +fq.value || 2; save(); };
    UI.sel.onchange = function () { CFG.voice = UI.sel.value; save(); test(); };
    vol.oninput = function () { CFG.vol = vol.value / 100; save(); ui(); };
    rt.oninput = function () { CFG.rate = rt.value / 100; save(); ui(); };
    el.querySelector('#cmtTest').onclick = function () { unlock(); test(); };
    fillVoices(); ui(); diag();
  }
  function test() { var was = CFG.on; CFG.on = true; Q = []; stop(); say('Hello everyone! Welcome to the live battle. Send your gifts and let\'s go!', 3); CFG.on = was; }

  window.CMT = { ev: ev, scores: scores, reset: reset, say: say, mount: mount, team: teamName, cfg: CFG };
  document.addEventListener('DOMContentLoaded', function () { mount(document.getElementById('cmtset')); });
  if (document.readyState !== 'loading') mount(document.getElementById('cmtset'));
})();
