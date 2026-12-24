/* ================= ВОВЛЕЧЕНИЕ ЗРИТЕЛЕЙ (общий модуль для всех игр) =================
   Лайки, комментарии, подписки и репосты из эфира → эффекты на экране игры:
   • зритель пишет в комментарии НИК игрока (текст «Aa» под очками) — вступает в его команду, его ник всплывает;
     цифры больше не работают; если ник игроку не задан — работает название цвета (RED / красные);
   • под подсказками всегда видна отдельная строка: как вступить в команду + ники игроков;
   • лайки заполняют шкалу команды, полная шкала = бесплатный подарок самого дешёвого уровня
     (лайки не дотягивают команду выше 90% цели — добить может только подарок);
   • подписка и репост — ник крупно на экране + буст шкалы лайков;
   • таблица TOP FANS, подсказки «как играть» на двух языках (EN + RU);
   • комментатор читает подсказки вслух (то EN, то RU), когда 5 с ничего не происходит.
   Игра подключает модуль так:  <script>window.ENGAGE_GAME={…}</script><script src="/engage.js"></script>
   Всё, что видят зрители, — на английском и русском; настройки — на русском. */
(function () {
  var G = window.ENGAGE_GAME; if (!G) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var KEY = 'eng_' + (G.id || 'game');
  var CFG = { likes: true, hints: true, top: true, th: 200, lang: 'both', voice: 'mix', vint: 5 };
  try { var c0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c0) for (var k in c0) CFG[k] = c0[k]; } catch (e) {}
  if ([5, 10, 15, 20].indexOf(+CFG.vint) < 0) CFG.vint = 5;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(CFG)); } catch (e) {} }
  var ST = { fans: {}, cnt: [], L: [], lastLiker: [], gen: null, hintI: 0, cur: 0, idle: Date.now() + 3000, vlang: 'ru', auto: null };
  var STRIP = G.mode === 'strip', PIX = G.style === 'pix', CAP = 0.9;
  function N() { return Math.max(1, G.n() | 0); }
  function sync() { var n = N(); for (var i = 0; i < n; i++) { if (ST.cnt[i] == null) ST.cnt[i] = 0; if (ST.L[i] == null) ST.L[i] = 0; } }

  /* ---------- названия команд ---------- */
  var RU = { RED: ['КРАСНЫЕ', 'красных'], BLUE: ['СИНИЕ', 'синих'], GREEN: ['ЗЕЛЁНЫЕ', 'зелёных'], YELLOW: ['ЖЁЛТЫЕ', 'жёлтых'], PURPLE: ['ФИОЛЕТОВЫЕ', 'фиолетовых'],
    ORANGE: ['ОРАНЖЕВЫЕ', 'оранжевых'], PINK: ['РОЗОВЫЕ', 'розовых'], CYAN: ['БИРЮЗОВЫЕ', 'бирюзовых'], LIME: ['САЛАТОВЫЕ', 'салатовых'], WHITE: ['БЕЛЫЕ', 'белых'] };
  function label(i) { var l = G.label ? G.label(i) : ''; return l ? String(l) : ''; }
  function enName(i) { return (label(i) || G.en(i) || String(i + 1)).toUpperCase(); }
  function ruName(i) { var l = label(i); if (l) return l.toUpperCase(); var r = RU[String(G.en(i)).toUpperCase()]; return r ? r[0] : String(i + 1); }
  function enSay(i) { var l = label(i) || G.en(i) || String(i + 1); return /^[A-Z ]+$/.test(l) ? l.charAt(0) + l.slice(1).toLowerCase() : l; }
  function ruSay(i) { var l = label(i); if (l) return l; var r = RU[String(G.en(i)).toUpperCase()]; return r ? r[1] : 'номер ' + (i + 1); }
  function col(i) { return G.color(i); }
  function nk(u) { u = String(u || 'Guest').replace(/^@/, ''); return u.length > 14 ? u.slice(0, 13) + '…' : u; }

  /* ---------- стили ---------- */
  var F_EN = PIX ? "'Press Start 2P',ui-monospace,monospace" : 'Oswald,"Arial Narrow",Impact,sans-serif',
      F_RU = PIX ? 'ui-monospace,Menlo,"Courier New",monospace' : 'Montserrat,system-ui,-apple-system,sans-serif',
      RAD = PIX ? '0' : 'calc(2.4*var(--u))', EK = PIX ? .72 : 1; /* пиксельный шрифт шире — делаем мельче */
  var css = '' +
    '#eng{position:absolute;inset:0;pointer-events:none;container-type:size;--u:min(1cqw,1.5cqh);--ek:' + EK + ';font-family:' + F_EN + ';color:#fff;z-index:4}' +
    '#eng .em{position:absolute;bottom:1.4cqh;width:19cqw;background:rgba(14,4,26,.74);border:' + (PIX ? '2px' : '1px') + ' solid var(--c);border-radius:' + RAD + ';padding:calc(1.1*var(--u)) calc(1.6*var(--u));box-shadow:0 0 calc(2.5*var(--u)) color-mix(in srgb,var(--c) 45%,transparent)}' +
    '#eng .em.l{left:1.5cqw}#eng .em.r{right:1.5cqw}' +
    '#eng .em .t{text-align:center;white-space:nowrap;font-size:calc(3.1*var(--ek)*var(--u));line-height:1.2}' +
    '#eng .em .bar{height:calc(2.2*var(--u));margin:calc(.8*var(--u)) 0;background:rgba(255,255,255,.12);border-radius:' + (PIX ? '0' : '9px') + ';overflow:hidden}' +
    '#eng .em .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff5fa2,#ff2d55);box-shadow:0 0 calc(2*var(--u)) #ff2d55;transition:width .25s}' +
    '#eng .em.full .bar i{background:linear-gradient(90deg,#ffe27a,#ff9a3c)}' +
    '#eng .em .f{text-align:center;font-size:calc(2.7*var(--u));font-family:' + F_RU + ';font-weight:800;white-space:nowrap}' +
    '#eng .tf{position:absolute;left:1.5cqw;top:var(--tfy,14cqh);width:' + (PIX ? 28 : 24) + 'cqw;background:rgba(14,4,26,.72);border:1px solid rgba(255,197,107,.6);border-radius:' + RAD + ';padding:calc(1*var(--u)) calc(1.6*var(--u));display:none}' +
    '#eng .tf.on{display:block}#eng .tf h4{margin:0 0 calc(.5*var(--u));font-size:calc(2.8*var(--ek)*var(--u));color:#ffc56b;text-align:center;letter-spacing:1px;font-weight:700}' +
    '#eng .tf div{display:flex;align-items:center;gap:calc(1*var(--u));font-size:calc(2.8*var(--u));line-height:1.35;white-space:nowrap;font-family:' + F_RU + ';font-weight:800}' +
    '#eng .tf div s{text-decoration:none;flex:1;overflow:hidden;text-overflow:ellipsis}#eng .tf div u{text-decoration:none;color:#ffe27a}' +
    '#eng .tf div i{width:calc(1.8*var(--u));height:calc(1.8*var(--u));border-radius:50%;flex:none}' +
    '#eng .hint{position:absolute;left:50%;transform:translateX(-50%);bottom:var(--hy,1.4cqh);width:var(--hw,56cqw);text-align:center;background:linear-gradient(180deg,rgba(30,6,44,.92),rgba(8,2,16,.92));border:2px solid #ffc56b;border-radius:' + RAD + ';padding:calc(1*var(--u)) calc(1.6*var(--u));box-shadow:0 0 calc(3*var(--u)) rgba(255,197,107,.45);transition:opacity .3s,transform .3s}' +
    '#eng .hint p{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}' +
    '#eng .hint .en{font-size:calc(3.4*var(--ek)*var(--u));font-weight:700;letter-spacing:.4px}' +
    '#eng .hint .ru{font-size:calc(2.9*var(--u));color:#ffe27a;font-family:' + F_RU + ';font-weight:800;margin-top:calc(.3*var(--u))}' +
    '#eng .hint.one .en{font-size:calc(3.6*var(--ek)*var(--u))}#eng .hint.one .ru{font-size:calc(3.4*var(--u))}' +
    '#eng .hint em{font-style:normal;color:var(--c)}#eng .hint .rot{transition:opacity .3s}#eng .hint.off .rot{opacity:0}' +
    '#eng .hint .jn{margin-top:calc(.7*var(--u));padding-top:calc(.6*var(--u));border-top:1px solid rgba(255,197,107,.45);font-family:' + F_RU + ';font-weight:800;color:#fff}' +
    '#eng .hint .jn p{font-size:calc(2.9*var(--u))}#eng .hint .jn p.jk{font-family:' + F_EN + ';font-size:calc(3.6*var(--ek)*var(--u));margin-top:calc(.3*var(--u))}#eng .hint .jn i{font-style:normal;color:#ffc56b}' +
    /* счётчики лайков и фанов прикреплены по бокам окна подсказок и двигаются/масштабируются вместе с ним */
    '#eng .hint .sd{position:absolute;bottom:0;display:flex;flex-direction:column;gap:calc(.8*var(--u));text-align:center}#eng .hint .sl{right:calc(100% + 1.4*var(--u))}#eng .hint .sr{left:calc(100% + 1.4*var(--u))}' +
    '#eng .hint .em{position:static;width:calc(19*var(--u))}#eng .hint.bare{background:none;border-color:transparent;box-shadow:none}#eng .hint.bare .hc{visibility:hidden}' +
    '#eng.strip .hint .sd{bottom:auto;top:0}#eng.strip .hint .em{width:calc(24*var(--u));display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:calc(.8*var(--u));padding:calc(.5*var(--u)) calc(.9*var(--u))}' +
    '#eng.strip .hint .em .t{text-align:left}#eng.strip .hint .em .f{text-align:right}#eng.strip .hint .em .bar{grid-column:1/3;grid-row:2;margin:calc(.4*var(--u)) 0 0;height:calc(1.2*var(--u))}' +
    '#eng.strip .hint.hint{width:calc(94cqw - 51*var(--u))}#eng .hint.pop{animation:none}#eng .hint.pop .hc{animation:engPop2 .45s ease-out}@keyframes engPop2{0%{transform:scale(.92)}60%{transform:scale(1.04)}100%{transform:none}}' +
    '#eng.edit .tf{display:block;min-height:calc(9*var(--u));pointer-events:auto;touch-action:none;cursor:move;outline:2px dashed #3cff9a;outline-offset:3px;-webkit-user-select:none;user-select:none}' +
    '#eng .tf .rz,#eng .tf .dn{display:none}#eng.edit .tf .rz,#eng.edit .tf .dn{display:flex;align-items:center;justify-content:center;position:absolute;font-family:system-ui,sans-serif;font-weight:800;color:#06220f;background:#3cff9a;box-shadow:0 0 8px rgba(0,0,0,.6)}' +
    '#eng.edit .tf .rz{right:-16px;bottom:-16px;width:30px;height:30px;border-radius:50%;font-size:16px;cursor:nwse-resize}#eng.edit .tf .dn{left:0;top:-32px;height:26px;padding:0 12px;border-radius:14px;font-size:13px;white-space:nowrap;cursor:pointer}' +
    '#eng .tf{z-index:3}' +
    /* размер текста: верхняя подсказка (--fa) и нижняя строка «как вступить» (--fb) — отдельно, из настроек */
    '#eng .hint{--hu:var(--u)}#eng .hint .rot{--u:calc(var(--hu) * var(--fa,1))}#eng .hint .jn{--u:calc(var(--hu) * var(--fb,1))}' +
    '#eng .hint.wa .rot p,#eng .hint.wb .jn p,#eng .hint.wb .jn p.jk{white-space:normal;text-overflow:clip}' +
    '#eng .hint{z-index:3}#engF .hint{position:absolute}#eng.edit .hint{pointer-events:auto;touch-action:none;cursor:move;outline:2px dashed #3cff9a;outline-offset:3px;-webkit-user-select:none;user-select:none}' +
    '#eng .hint .rz,#eng .hint .dn{display:none}#eng.edit .hint .rz,#eng.edit .hint .dn{display:flex;align-items:center;justify-content:center;position:absolute;font-family:system-ui,sans-serif;font-weight:800;color:#06220f;background:#3cff9a;box-shadow:0 0 8px rgba(0,0,0,.6)}' +
    '#eng.edit .hint .rz{right:2px;bottom:2px;width:30px;height:30px;border-radius:50%;font-size:16px;cursor:nwse-resize}' +
    '#eng.edit .hint .dn{left:2px;top:2px;height:26px;padding:0 12px;border-radius:14px;font-size:13px;white-space:nowrap;cursor:pointer}' +
    '#eng.strip .hint{top:1.5cqh;padding:calc(.6*var(--u)) calc(1.2*var(--u))}#eng.strip .ems{bottom:2.5cqh}#eng.strip .hint .jn{margin-top:calc(.4*var(--u));padding-top:calc(.4*var(--u))}#eng.strip .hint .jn p{font-size:calc(2.4*var(--u))}' +
    '#eng .hint .jn em{font-family:' + F_EN + ';font-size:calc(3*var(--ek)*var(--u))}#eng.strip .hint .jn{font-size:calc(2.4*var(--u));margin-top:calc(.4*var(--u));padding-top:calc(.4*var(--u))}#eng.strip .hint .jn em{font-size:calc(2.5*var(--ek)*var(--u))}#eng .hint .jn i{font-style:normal;color:#ffc56b}' +
    /* строка «как вступить в команду» — крупно; пояснение может перенестись на 2 строки, ники — одной строкой */
    '#eng .hint .jn p{font-size:calc(3.8*var(--u));white-space:normal;line-height:1.2;color:#ffe27a}#eng .hint .jn p.jk{white-space:nowrap;font-size:calc(4.8*var(--ek)*var(--u));margin-top:calc(.5*var(--u))}#eng .hint .jn em{font-size:inherit}' +
    '#eng.strip .hint .jn p{font-size:calc(3.1*var(--u));white-space:nowrap}#eng.strip .hint .jn p.jk{font-size:calc(3.4*var(--ek)*var(--u));margin-top:calc(.2*var(--u))}' +
    '#eng .hint.pop{animation:engPop .45s ease-out}@keyframes engPop{0%{transform:translateX(-50%) scale(.9)}60%{transform:translateX(-50%) scale(1.05)}100%{transform:translateX(-50%) scale(1)}}' +
    '#eng .toasts{position:absolute;left:var(--tl,26cqw);right:var(--tl,26cqw);top:var(--ty,14cqh);display:flex;flex-direction:column;align-items:center;gap:calc(1*var(--u))}' +
    '#eng .toast{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:calc(3*var(--ek)*var(--u));padding:calc(1.2*var(--u)) calc(3*var(--u));border-radius:' + RAD + ';background:linear-gradient(180deg,rgba(40,8,50,.95),rgba(14,4,26,.95));border:2px solid var(--c,#ff3d8b);box-shadow:0 0 calc(3*var(--u)) color-mix(in srgb,var(--c,#ff3d8b) 60%,transparent);animation:engIn .35s ease-out,engOut .4s ease-in forwards;animation-delay:0s,var(--d,2.6s)}' +
    '#eng .toast.big{font-size:calc(3.4*var(--ek)*var(--u));padding:calc(1.6*var(--u)) calc(3.6*var(--u))}#eng .toast.sm{font-size:calc(2.5*var(--ek)*var(--u));border-width:1px}' +
    '#eng .toast b{color:var(--c,#ffc56b)}' +
    '@keyframes engIn{from{transform:translateY(-3cqw) scale(.85);opacity:0}to{transform:none;opacity:1}}@keyframes engOut{to{transform:translateY(-2cqw);opacity:0}}' +
    '#eng .ht{position:absolute;font-size:calc(4.2*var(--u));animation:engHeart 1.6s ease-out forwards;will-change:transform,opacity}' +
    '@keyframes engHeart{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),-34cqh) scale(1.15);opacity:0}}' +
    /* полоса для гонок: подсказка сверху, шкалы всех машин снизу */
    '#eng.strip{--u:min(1.25cqw,3.6cqh)}#eng.strip .hint{bottom:auto;top:3cqh;width:94cqw}' +
    '#eng.strip .ems{position:absolute;left:1.5cqw;right:1.5cqw;bottom:4cqh;display:flex;gap:1.5cqw}' +
    '#eng.strip .em{position:static;flex:1 1 0;width:auto;padding:calc(.6*var(--u)) calc(1*var(--u))}' +
    '#eng.strip .em .t{font-size:calc(2.6*var(--ek)*var(--u))}#eng.strip .em .f{font-size:calc(2.4*var(--u))}#eng.strip .em .bar{height:calc(1.6*var(--u));margin:calc(.5*var(--u)) 0}' +
    '#engt{position:absolute;inset:0;pointer-events:none;container-type:size;--u:min(1cqw,2.4cqh);--ek:' + EK + ';font-family:' + F_EN + ';color:#fff;z-index:4}' +
    '#engt .toasts{position:absolute;left:8cqw;right:8cqw;top:6cqh;display:flex;flex-direction:column;align-items:center;gap:calc(1*var(--u))}' +
    '#engt .toast{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:calc(3.4*var(--ek)*var(--u));padding:calc(1.2*var(--u)) calc(3*var(--u));border-radius:' + RAD + ';background:linear-gradient(180deg,rgba(40,8,50,.95),rgba(14,4,26,.95));border:2px solid var(--c,#ff3d8b);animation:engIn .35s ease-out,engOut .4s ease-in forwards;animation-delay:0s,var(--d,2.6s)}' +
    '#engt .toast b{color:var(--c,#ffc56b)}#engt .toast.big{font-size:calc(3.8*var(--ek)*var(--u))}#engt .toast.sm{font-size:calc(2.8*var(--ek)*var(--u));border-width:1px}' +
    '#engt .ht{position:absolute;font-size:calc(5*var(--u));animation:engHeart2 1.4s ease-out forwards}@keyframes engHeart2{0%{transform:scale(.6);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),-60cqh) scale(1.1);opacity:0}}' +
    /* тест-кнопки и настройки */
    '#engbar{display:none;flex-wrap:wrap;gap:6px;margin-top:8px}body.engtest #engbar{display:flex}' +
    '#engbar button{flex:1 1 auto;margin:0;min-height:40px;font-size:13px;padding:6px 8px}#engbar button.on{--b:#1f8b5c;--l:#3cff9a;--d:#0b3d26;background:#1f8b5c}' +
    '#engtb,#engvb{flex:none;margin:0;min-width:48px;padding:0 6px;font-size:20px}#engvb{--b:#1f8b5c;--l:#3cff9a;--d:#0b3d26}#engvb.off{--b:#9c1f33;--l:#e2546a;--d:#4f0c18;opacity:.85}body.engtest #engtb{--b:#1f8b5c;--l:#3cff9a;--d:#0b3d26;background:#1f8b5c}' +
    '#engset select{flex:1;min-height:38px;font:inherit;font-size:13px;color:#fff;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:6px}' +
    '#engset .rng{flex:1 1 auto}';
  /* те же стили подсказки — для окна, вынесенного на общий слой экрана #engF */
  css += (css.match(/[^{}]*\{[^{}]*\}/g) || []).map(function (r) { var i = r.indexOf('{'), sel = r.slice(0, i);
    var a = sel.split(',').filter(function (x) { return /#eng[ .]/.test(x) && (x.indexOf('.hint') > -1 || x.indexOf('.em') > -1 || x.indexOf('.tf') > -1) && x.indexOf('@') < 0; });
    return a.length ? a.map(function (x) { return x.replace('#eng', '#engF'); }).join(',') + r.slice(i) : ''; }).join('');
  /* футбол, стена, рыбалка: окно подсказок живёт на трибуне под полем и не закрывает игроков (#engN) */
  if (!STRIP) css += (css.match(/[^{}]*\{[^{}]*\}/g) || []).map(function (r) { var i = r.indexOf('{'), a = r.slice(0, i).split(',').filter(function (x) { return /#eng /.test(x) && /\.(hint|em)/.test(x); });
    return a.length ? a.map(function (x) { return x.replace('#eng', '#engN'); }).join(',') + r.slice(i) : ''; }).join('') +
    '#engN{position:absolute;inset:0;pointer-events:none;container-type:size;--u:min(1cqw,' + (PIX ? 3.5 : 3.1) + 'cqh);--ek:' + EK + ';font-family:' + F_EN + ';color:#fff;z-index:4}' +
    '#engN .hint.hint{width:97cqw;bottom:2cqh;padding:calc(.7*var(--u)) calc(1.2*var(--u));border-width:1px}' +
    '#engN .hint .jn{margin-top:calc(.5*var(--u));padding-top:calc(.4*var(--u))}#engN .hint .jn p{white-space:nowrap}#engN .hint .jn p.jk{margin-top:0}' +
    '#engN .hint .sd{bottom:calc(100% + .8*var(--hu));width:49%;display:block}#engN .hint .sl{left:0;right:auto}#engN .hint .sr{right:0;left:auto}' +
    '#engN .hint .em{width:100%;display:flex;align-items:center;gap:calc(1.2*var(--u));padding:calc(.3*var(--u)) calc(1.2*var(--u))}#engN .hint .em .bar{flex:1;margin:0;height:calc(1.8*var(--u))}#engN .hint .em .f{font-size:calc(2.5*var(--u))}#engN .hint .em .t{font-size:calc(2.8*var(--ek)*var(--u))}' +
    '.engon .banner{visibility:hidden}';
  var stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
  if (G.vars) { var vs = ''; for (var v in G.vars) vs += '--' + v + ':' + G.vars[v] + ';'; stl.textContent += '#eng{' + vs + '}'; }

  /* ---------- разметка ---------- */
  var host = G.host(), E = document.createElement('div'); E.id = 'eng';
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  var TQ, TH = null;
  function meters() { var n = N(), h = ''; for (var i = 0; i < n; i++) h += '<div class="em' + (STRIP ? '' : (i ? ' r' : ' l')) + '" id="engM' + i + '" style="--c:' + col(i) + '"><div class="t"></div><div class="bar"><i></i></div><div class="f"></div></div>'; return h; }
  if (STRIP) {
    E.className = 'strip'; E.innerHTML = '<div class="hint" id="engH"></div>';
    var th = G.toastHost ? G.toastHost() : null; if (th) { if (getComputedStyle(th).position === 'static') th.style.position = 'relative'; TH = document.createElement('div'); TH.id = 'engt'; TH.innerHTML = '<div class="toasts" id="engT"></div>'; th.appendChild(TH); }
  } else {
    E.innerHTML = '<div class="toasts" id="engT"></div><div class="tf" id="engTop"><h4>TOP FANS</h4><div></div><div></div><div></div></div><div class="hint" id="engH"></div>';
  }
  var HUD_HOME = (G.id === 'gta' || G.id === 'wall') && typeof G.hudHintHost === 'function' ? G.hudHintHost() : null; /* GTA HUD home (opt-in) */
  var NEST = null, SB = STRIP ? null : (HUD_HOME || $('stand'));
  if (SB) { NEST = document.createElement('div'); NEST.id = 'engN'; SB.appendChild(NEST); }
  /* где стоит окно подсказок, если его не двигали: на поле (по умолчанию) или на трибуне под полем — выбирается в настройках */
  function home(m) { var on = m.id === 'engH' && !!NEST && CFG.under === true && (HUD_HOME || SB.clientHeight >= 60); if (m.id === 'engH' && SB) SB.classList.toggle('engon', on && !CFG.hp && CFG.hints); return on ? NEST : E; }
  host.appendChild(E); TQ = $('engT'); sync();
  /* окно подсказок = текст (.hc) + бока с шкалами: слева первая половина участников, справа остальные */
  $('engH').innerHTML = '<div class="hc"></div><div class="sd sl"></div><div class="sd sr"></div>';
  function placeMeters() {
    var h = $('engH'), n = N(), half = STRIP ? Math.ceil(n / 2) : 1, d = document.createElement('div'); d.innerHTML = meters();
    var sl = h.querySelector('.sl'), sr = h.querySelector('.sr'); sl.innerHTML = sr.innerHTML = '';
    Array.prototype.slice.call(d.children).forEach(function (m, i) { (i < half ? sl : sr).appendChild(m); });
  }
  placeMeters();
  var NB = N(); /* если число участников поменялось (гонка GTA) — перерисовываем шкалы */
  function rebuild() { var n = N(); if (n === NB) return; NB = n; sync();
    placeMeters(); ui(); }

  /* ---------- всплывающие сообщения ---------- */
  function toast(html, c, size, ms) {
    if (!TQ) return; var d = document.createElement('div'); d.className = 'toast' + (size ? ' ' + size : ''); d.style.setProperty('--c', c || '#ff3d8b');
    ms = ms || 2600; d.style.setProperty('--d', (ms / 1000) + 's'); d.innerHTML = html; TQ.appendChild(d);
    while (TQ.children.length > (size === 'big' ? 2 : 3)) TQ.removeChild(TQ.firstChild);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, ms + 450);
  }
  var HN = 0;
  function hearts(side, n) {
    n = Math.min(n, 6); var box = STRIP ? TH : E; if (!box) return; var m = N();
    for (var k = 0; k < n; k++) {
      if (HN > 40) return; HN++; var h = document.createElement('span'); h.className = 'ht'; h.textContent = Math.random() < .8 ? '❤️' : '💖';
      if (STRIP) { h.style.left = ((side + .5) / m * 100 - 3 + Math.random() * 6) + 'cqw'; h.style.bottom = '0'; h.style.setProperty('--dx', ((Math.random() - .5) * 10) + 'cqw'); }
      else { h.style.left = (side ? 78 : 4) + Math.random() * 16 + 'cqw'; h.style.bottom = (10 + Math.random() * 4) + 'cqh'; h.style.setProperty('--dx', ((side ? -1 : 1) * Math.random() * 14) + 'cqw'); }
      h.style.animationDelay = (k * .08) + 's'; box.appendChild(h);
      setTimeout(function (x) { return function () { HN--; if (x.parentNode) x.parentNode.removeChild(x); }; }(h), 1800 + k * 80);
    }
  }

  /* ---------- команды ---------- */
  function join(user, side, quiet) {
    var u = String(user), f = ST.fans[u]; if (f === side || side < 0 || side >= N()) return; sync();
    if (f != null && ST.cnt[f] > 0) ST.cnt[f]--; ST.fans[u] = side; ST.cnt[side]++;
    if (!quiet) toast('<b>' + esc(nk(u)) + '</b> JOINED ' + esc(enName(side)), col(side), 'sm', 1800); ui();
  }
  function teamOf(user) {
    var f = ST.fans[String(user)]; if (f != null && f < N()) return f; sync();
    var n = N(), min = Infinity, a = []; for (var i = 0; i < n; i++) { if (ST.cnt[i] < min) { min = ST.cnt[i]; a = [i]; } else if (ST.cnt[i] === min) a.push(i); }
    var s = a[Math.floor(Math.random() * a.length)]; join(user, s); return s;
  }
  /* вступление в команду: зритель пишет НИК игрока (регистр, @, пробелы, _ и точки не важны). Цифры не работают. */
  function norm(x) { x = String(x || '').toLowerCase().replace(/ё/g, 'е'); try { return x.replace(/[^\p{L}\p{N}]+/gu, ''); } catch (e) { return x.replace(/[\s@_.\-!?,:;'"#*~()]+/g, ''); } }
  function keys(i) { /* по чему узнаём команду: ник игрока; если ника нет — название цвета (EN/RU) */
    var l = label(i); if (l) return [norm(l)].filter(Boolean);
    var e = String(G.en(i) || ''), r = RU[e.toUpperCase()], k = [norm(e)]; if (r) k.push(norm(r[0]), norm(r[1])); return k.filter(function (x) { return x && !/^\d+$/.test(x); });
  }
  function parseTeam(t) {
    var c = norm(t), n = N(); if (!c) return -1;
    var best = -1, bl = 0, hits = {};
    for (var i = 0; i < n; i++) keys(i).forEach(function (k) {
      if (c === k) { hits[i] = 1; if (k.length + 100 > bl) { bl = k.length + 100; best = i; } }   /* точное совпадение — главнее */
      else if (k.length >= 3 && c.indexOf(k) > -1) { hits[i] = 1; if (k.length > bl) { bl = k.length; best = i; } } /* «go @nick!» */
      else if (c.length >= 4 && k.indexOf(c) === 0) { hits[i] = 1; if (c.length > bl) { bl = c.length; best = i; } } /* начало ника */
    });
    if (best < 0 && !label(0) && n === 2) { if (/^(🔴|❤️|❤)$/.test(String(t).trim())) return 0; if (/^(🔵|💙)$/.test(String(t).trim())) return 1; }
    return best;
  }
  function nickOf(i) { return label(i) || enName(i); }

  /* ---------- события ---------- */
  function freeGift(s) {
    if (typeof over !== 'undefined' && over) return;
    if (G.canFree && !G.canFree(s, CAP)) { toast('❤ MAX · <b>GIFT TO WIN!</b>', col(s), 'big', 3200); return; }
    if (G.free(ST.lastLiker[s] || 'Fans', s) !== false) toast('❤ FREE ' + esc(G.freeWord || 'BALL') + ' · <b>' + esc(enName(s)) + '</b>', col(s), 'big');
  }
  function like(user, n, side) {
    n = Math.max(1, n | 0); sync(); var s = side != null ? side : teamOf(user); if (s >= N()) return;
    ST.lastLiker[s] = String(user); ST.L[s] += n; hearts(s, Math.ceil(n / 3));
    if (CFG.likes) { var g = 0; while (ST.L[s] >= CFG.th && g++ < 5) { ST.L[s] -= CFG.th; freeGift(s); } }
    ui();
  }
  function chat(user, text) { var t = parseTeam(text); if (t >= 0) join(user, t); }
  function follow(user) { var s = teamOf(user); toast('⭐ <b>' + esc(nk(user)) + '</b> FOLLOWED!', '#ffc56b', 'big', 3200); like(user, Math.round(CFG.th * .1), s); }
  function share(user) { var s = teamOf(user); toast('🔁 <b>' + esc(nk(user)) + '</b> SHARED!', '#38e1ff', 'big', 3200); like(user, Math.round(CFG.th * .15), s); }
  window.ENGAGE = { like: like, chat: chat, follow: follow, share: share, join: join, cfg: CFG,
    /* для сохранения матча (stable.js): кто в какой команде и шкалы лайков */
    state: function () { return { fans: ST.fans, L: ST.L.slice() }; },
    restore: function (o) { sync(); var n = N(); ST.fans = {}; for (var i = 0; i < n; i++) { ST.cnt[i] = 0; ST.L[i] = +(o.L || [])[i] || 0; }
      for (var u in o.fans || {}) { var t = o.fans[u]; if (t >= 0 && t < n) { ST.fans[u] = t; ST.cnt[t]++; } } ST.gen = donors; ui(); } };

  /* ---------- отрисовка ---------- */
  function ui() {
    var n = N(); sync();
    for (var i = 0; i < n; i++) {
      var m = $('engM' + i); if (!m) continue;
      m.querySelector('.t').textContent = (STRIP ? (i + 1) + ' ' : '') + '❤ ' + (CFG.likes ? Math.floor(ST.L[i]) + (STRIP ? '' : '/' + CFG.th) : Math.floor(ST.L[i]));
      var f = CFG.likes ? Math.min(1, ST.L[i] / CFG.th) : 0; m.querySelector('.bar i').style.width = (f * 100) + '%'; m.classList.toggle('full', f > .85);
      m.querySelector('.bar').style.display = CFG.likes ? '' : 'none';
      m.querySelector('.f').textContent = '👥 ' + ST.cnt[i] + (STRIP ? '' : (ST.cnt[i] === 1 ? ' FAN' : ' FANS'));
    }
  }
  var LT = '';
  function top() {
    var el = $('engTop'); if (!el) return; var D = typeof donors !== 'undefined' ? donors : null;
    if (!CFG.top || !D) { el.classList.remove('on'); return; }
    var a = Object.keys(D).map(function (u) { return [u, D[u]]; }).sort(function (x, y) { return y[1].pts - x[1].pts; }).slice(0, 3), key = JSON.stringify(a);
    if (!a.length) { el.classList.remove('on'); LT = ''; return; } el.classList.add('on'); if (key === LT) return; LT = key;
    var rows = el.querySelectorAll('div');
    for (var k = 0; k < 3; k++) { var r = a[k]; rows[k].innerHTML = r ? '<i style="background:' + col(r[1].car | 0) + '"></i><s>' + (k + 1) + '. ' + esc(nk(r[0])) + '</s><u>' + Math.round(r[1].pts).toLocaleString('en-US') + '</u>' : ''; }
  }

  /* ---------- подсказки (EN + RU) ---------- */
  function T(i, ru) { return '<em style="--c:' + col(i) + '">' + esc(ru ? ruName(i) : enName(i)) + '</em>'; }
  var H = G.hints || {};
  function HINTS() {
    var th = CFG.th, n = N(), a = [H.gift || ['🎁 GIFT = POINTS', '🎁 ПОДАРОК = ОЧКИ']];
    a.push(['💬 COMMENT A PLAYER\'S NICK = JOIN THE TEAM', '💬 НАПИШИ НИК ИГРОКА = ТЫ В ЕГО КОМАНДЕ']);
    a.push(['❤ TAP = TEAM POWER', '❤ ТАПАЙ = СИЛА КОМАНДЕ']);
    if (CFG.likes) a.push(['❤ ' + th + ' LIKES = FREE ' + esc(G.freeWord || 'BALL'), '❤ ' + th + ' ЛАЙКОВ = ' + esc(G.freeShortRu || 'МЯЧ')]);
    a.push(H.big || ['🏆 BIG GIFT = MORE POINTS', '🏆 ДОРОЖЕ ПОДАРОК = БОЛЬШЕ ОЧКОВ'],
      ['⭐ FOLLOW = NAME ON SCREEN', '⭐ ПОДПИШИСЬ = НИК НА ЭКРАНЕ'], ['🔁 SHARE = TEAM BOOST', '🔁 РЕПОСТ = БУСТ КОМАНДЕ']);
    return a;
  }
  function SPOKEN() {
    var th = CFG.th, n = N(), a = [H.giftSay || ['Send a gift to score points.', 'Отправь подарок, и твоя команда получит очки.']];
    a.push(['To join a team, write in the comments the nickname of the player you support.', 'Чтобы вступить в команду, напиши в комментариях ник игрока, за которого болеешь.']);
    a.push(['Tap the screen to power up your team.', 'Тапай по экрану, это сила твоей команды.']);
    if (CFG.likes) a.push([th + ' likes give your team a free ' + (G.freeSay ? G.freeSay[0] : 'ball') + '.', th + ' лайков дают команде ' + (G.freeSay ? G.freeSay[1] : 'бесплатный мяч') + '.']);
    a.push(H.bigSay || ['Bigger gifts mean more points.', 'Чем дороже подарок, тем больше очков.'],
      ['Follow the stream to see your name on screen.', 'Подпишись, и твой ник появится на экране.'],
      ['Share the live to boost your team.', 'Сделай репост эфира, и твоя команда получит буст.']);
    return a;
  }
  /* отдельная строка «как вступить в команду» — видна всегда, не мигает вместе с подсказками */
  function joinRow() {
    var n = N(), L = CFG.lang, nk2 = [];
    for (var i = 0; i < n; i++) nk2.push('<em style="--c:' + col(i) + '">' + esc(nickOf(i)) + '</em>');
    if (L === 'both') L = ST.jl ? 'ru' : 'en'; /* EN и RU по очереди — так строка короче и читается */
    var lead = L === 'en' ? '💬 TO JOIN A TEAM, COMMENT THE NICK:' : '💬 ЧТОБЫ ВСТУПИТЬ В КОМАНДУ, НАПИШИ НИК:';
    var ks = nk2.join(' <i>·</i> ');
    return '<div class="jn"><p>' + lead + '</p><p class="jk">' + ks + '</p></div>';
  }
  var JK = '';
  function joinUpd() { /* ник поменяли в настройках — обновляем строку без ожидания */
    var h = $('engH'); if (!h || !CFG.hints) return; var r = joinRow(); if (r === JK) return; JK = r;
    var j = h.querySelector('.jn'); if (j) { j.outerHTML = r; fit(h); keepIn(h); }
  }
  setInterval(joinUpd, 1000);
  function fit(h) { h.querySelectorAll('p').forEach(function (p) { p.style.fontSize = ''; var f = parseFloat(getComputedStyle(p).fontSize), k = 0;
    while (p.scrollWidth > p.clientWidth && k < 26) { f *= .94; p.style.fontSize = f + 'px'; k++; } if (k) p.style.fontSize = (f * .96) + 'px'; }); }
  function hint() {
    var h = $('engH'); if (!h) return; h.classList.toggle('bare', !CFG.hints); if (!CFG.hints) return; /* шкалы по бокам остаются видны */
    h.classList.add('off'); joinUpd();
    setTimeout(function () {
      ST.jl = !ST.jl; var a = HINTS(); ST.cur = ST.hintI % a.length; var x = a[ST.hintI++ % a.length], L = CFG.lang;
      h.querySelector('.hc').innerHTML = '<div class="rot">' + (L !== 'ru' ? '<p class="en">' + x[0] + '</p>' : '') + (L !== 'en' ? '<p class="ru">' + x[1] + '</p>' : '') + '</div>' + joinRow();
      h.classList.toggle('one', L !== 'both'); deco(h); if (CFG.hp) applyHP(); else fit(h);
      h.classList.remove('off'); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop');
    }, 300);
  }
  /* ---------- окна на экране: двигать по ВСЕМУ экрану и менять размер ----------
     Подсказки (вместе со шкалами по бокам) и TOP FANS. Настройки → «✋ Двигать окна»: окна обводятся пунктиром;
     тянуть пальцем — двигать куда угодно, зелёный кружок ⤡ в углу или щипок двумя пальцами — размер; «✔ Готово» — закрепить.
     Сдвинутые окна живут в отдельном слое #engF поверх всего экрана (под окнами настроек). Место хранится в этой игре. */
  var EDIT = false, FL = document.createElement('div'); FL.id = 'engF'; if (STRIP) FL.className = 'strip';
  FL.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;color:#fff;--ek:' + EK + ';font-family:' + F_EN;
  document.body.appendChild(FL);
  if (CFG.hp && CFG.hp.v !== 2) { CFG.hp = null; CFG.hs = 1; } /* старое место было внутри секции — сбрасываем */
  function baseU() { var r = E.getBoundingClientRect(); return STRIP ? Math.min(r.width * .0125, r.height * .036) : Math.min(r.width * .01, r.height * .015); }
  function hintW() { var r = E.getBoundingClientRect(), m = String(getComputedStyle(E).getPropertyValue('--hw') || '').match(/[\d.]+/); return STRIP ? r.width * .94 - 51 * baseU() : r.width * (m ? +m[0] : 56) / 100; }
  var MV = [ /* ctr — x хранится как центр окна (у подсказок translateX(-50%)), иначе как левый край */
    { id: 'engH', pk: 'hp', sk: 'hs', ctr: true, side: (STRIP ? 25.4 : 20.4), bw: hintW },
    { id: 'engTop', pk: 'tp', sk: 'ts', ctr: false, side: 0, bw: function () { return E.getBoundingClientRect().width * (PIX ? .28 : .24); } }
  ].filter(function (m) { return !!$(m.id); });
  function deco(h) { h.querySelectorAll('.dn,.rz').forEach(function (x) { x.remove(); }); if (!EDIT) return; h.insertAdjacentHTML('beforeend', '<b class="dn">✔ Готово</b><b class="rz">⤡</b>'); }
  function apply1(m) {
    var h = $(m.id); if (!h) return; var k = +CFG[m.sk] || 1, p = CFG[m.pk]; if (p) home(m);
    if (p) {
      if (h.parentNode !== FL) FL.appendChild(h);
      h.style.setProperty('--u', (baseU() * k).toFixed(2) + 'px');
      h.style.width = Math.max(60, Math.min(innerWidth * .98 - 2 * m.side * baseU() * k, m.bw() * k)).toFixed(1) + 'px';
      h.style.left = p.x + '%'; h.style.top = p.y + '%'; h.style.bottom = 'auto';
    } else {
      var hm = home(m); if (h.parentNode !== hm) hm.appendChild(h);
      h.style.removeProperty('--u'); h.style.width = h.style.left = h.style.top = h.style.bottom = '';
    }
    if (m.id === 'engH') fit(h); keepIn(m);
  }
  function applyHP() { applyF(true); MV.forEach(apply1); }
  function applyF(quiet) { /* размер текста верхней и нижней подсказки */
    var h = $('engH'); if (!h) return; var a = +CFG.fa || 1, b = +CFG.fb || 1;
    h.style.setProperty('--fa', a); h.style.setProperty('--fb', b); h.classList.toggle('wa', a > 1.02); h.classList.toggle('wb', b > 1.02);
    if (!quiet) { fit(h); if (MV[0] && MV[0].id === 'engH') keepIn(MV[0]); }
  }
  /* окна бывают разной высоты — не даём им вылезти за край экрана (сохранённое место не меняется) */
  function keepIn(m) {
    var h = $(m.id); if (!CFG[m.pk] || !h || !h.offsetHeight) return; var H = innerHeight, W = innerWidth, r = box(h);
    if (r.height > H * .98) { h.style.setProperty('--u', (baseU() * (+CFG[m.sk] || 1) * H * .96 / r.height).toFixed(2) + 'px'); if (m.id === 'engH') fit(h); r = box(h); }
    var hr = h.getBoundingClientRect(), dy = 0, dx = 0;
    if (r.bottom > H) dy = H - r.bottom; if (r.top + dy < 0) dy = -r.top;
    if (r.right > W) dx = W - r.right; if (r.left + dx < 0) dx = -r.left;
    if (dy) h.style.top = ((hr.top + dy) / H * 100) + '%'; if (dx) h.style.left = ((hr.left + (m.ctr ? hr.width / 2 : 0) + dx) / W * 100) + '%';
  }
  function box(h) { /* окно вместе со шкалами по бокам */
    var a = [h].concat(Array.prototype.slice.call(h.querySelectorAll('.sd'))).map(function (x) { return x.getBoundingClientRect(); }).filter(function (q) { return q.width; });
    var o = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    a.forEach(function (q) { o.left = Math.min(o.left, q.left); o.top = Math.min(o.top, q.top); o.right = Math.max(o.right, q.right); o.bottom = Math.max(o.bottom, q.bottom); });
    o.width = o.right - o.left; o.height = o.bottom - o.top; return o;
  }
  function setEdit(on) {
    EDIT = !!on; E.classList.toggle('edit', EDIT); FL.classList.toggle('edit', EDIT);
    MV.forEach(function (m) {
      var h = $(m.id); if (!h) return;
      if (EDIT && !CFG[m.pk]) { /* первый раз: переносим окно на общий слой экрана ровно туда, где оно стоит */
        var r = h.getBoundingClientRect(); CFG[m.sk] = 1; CFG[m.pk] = { v: 2, x: +((r.left + (m.ctr ? r.width / 2 : 0)) / innerWidth * 100).toFixed(2), y: +(r.top / innerHeight * 100).toFixed(2) }; apply1(m);
      }
      deco(h);
    });
    if (EDIT) { clearTimeout(HT); } else { save(); hintLoop(); } /* пока двигаем — подсказки не листаются */
    var b = $('engMv2'); if (b) b.classList.toggle('on', EDIT);
  }
  MV.forEach(function (m) {
    var h = $(m.id), P = {}, md = null, st = null;
    function cnt() { return Object.keys(P).length; }
    function two() { var a = Object.keys(P).map(function (k) { return P[k]; }); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; }
    function begin(e) {
      var r = h.getBoundingClientRect();
      st = { x: e.clientX, y: e.clientY, cx: (r.left + (m.ctr ? r.width / 2 : 0)) / innerWidth * 100, ty: r.top / innerHeight * 100, w: r.width, k: +CFG[m.sk] || 1, d: cnt() > 1 ? two() : 0 };
    }
    function place(cx, ty) {
      var r = h.getBoundingClientRect(), hh = r.height / innerHeight * 100, lo = m.ctr ? 3 : 0, hi = m.ctr ? 97 : Math.max(0, 100 - r.width / innerWidth * 100);
      CFG[m.pk] = { v: 2, x: +Math.max(lo, Math.min(hi, cx)).toFixed(2), y: +Math.max(0, Math.min(100 - Math.min(hh, 100), ty)).toFixed(2) }; apply1(m);
    }
    h.addEventListener('pointerdown', function (e) {
      if (!EDIT) return; e.preventDefault(); e.stopPropagation();
      if (e.target.closest && e.target.closest('.dn')) { setEdit(false); return; }
      try { h.setPointerCapture(e.pointerId); } catch (x) {}
      P[e.pointerId] = { x: e.clientX, y: e.clientY };
      md = cnt() > 1 ? 'pinch' : (e.target.closest && e.target.closest('.rz') ? 'rz' : 'move'); begin(e);
    });
    h.addEventListener('pointermove', function (e) {
      if (!EDIT || !P[e.pointerId] || !st) return; e.preventDefault(); P[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (md === 'move') place(st.cx + (e.clientX - st.x) / innerWidth * 100, st.ty + (e.clientY - st.y) / innerHeight * 100);
      else {
        var f = md === 'pinch' ? two() / st.d : (st.w + (m.ctr ? 2 : 1) * (e.clientX - st.x)) / st.w;
        var old = +CFG[m.sk] || 1; CFG[m.sk] = +Math.max(.4, Math.min(3.5, st.k * f)).toFixed(3); apply1(m);
        if (CFG[m.sk] > old && h.getBoundingClientRect().height > innerHeight * .98) { CFG[m.sk] = old; apply1(m); } /* не больше экрана */
        place(st.cx, st.ty);
      }
    });
    function end(e) { if (!P[e.pointerId]) return; delete P[e.pointerId]; if (!cnt()) { md = null; st = null; save(); } else { md = 'move'; var k = Object.keys(P)[0]; begin({ clientX: P[k].x, clientY: P[k].y }); } }
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    ['click', 'touchstart', 'mousedown'].forEach(function (t) { h.addEventListener(t, function (e) { if (EDIT) e.stopPropagation(); }); });
  });
  var HT = null; function hintLoop() { clearTimeout(HT); hint(); HT = setTimeout(hintLoop, 5000); }

  /* ---------- комментатор читает подсказки: то EN, то RU ---------- */
  function act() { ST.idle = Date.now(); }
  function ruOK() { if (!window.CMT || !CMT.ruChoice) return false; return CMT.ruChoice().indexOf('n:') === 0 || !!CMT.ruVoice(); }
  function vst(t) { var e = $('engVst'); if (e) e.textContent = t; }
  function speakHint(lang, force) {
    if (!window.CMT) return false; var a = SPOKEN(), x = a[ST.cur % a.length];
    if (lang === 'ru' && !ruOK()) { if (!force) lang = 'en'; else { vst('нет русского голоса'); return false; } }
    var was = CMT.cfg.on; if (force) CMT.cfg.on = true; CMT.say(lang === 'ru' ? x[1] : x[0], 2, lang); CMT.cfg.on = was; return true;
  }
  /* «ничего не происходит» = комментатор молчит и нет подарков; лайки и комменты идут фоном и паузу не сбивают */
  setInterval(function () {
    var m = CFG.voice; if (m === 'off' || !window.CMT || !CMT.cfg.on || !CMT.busy || (typeof over !== 'undefined' && over)) { act(); return; }
    if (CMT.busy()) { act(); return; }
    if (Date.now() - ST.idle < CFG.vint * 1000) return;
    var lang = m === 'mix' ? (ST.vlang = ST.vlang === 'en' ? 'ru' : 'en') : m; act();
    if (CFG.hints) { clearTimeout(HT); hint(); HT = setTimeout(hintLoop, 5300); } /* показываем следующую подсказку и сразу её читаем */
    setTimeout(function () { speakHint(lang); }, 320);
  }, 250);

  /* ---------- перехват подарков (активность) и событий эфира ---------- */
  if (typeof gift === 'function') { var oldGift = gift; gift = function () { act(); return oldGift.apply(this, arguments); }; }
  function who(d) { var u = d.user || {}; return u.nickname || u.uniqueId || d.nickname || d.uniqueId || 'Guest'; }
  if (typeof ttMsg === 'function') {
    var oldMsg = ttMsg;
    ttMsg = function (raw) {
      oldMsg(raw); var m; try { m = JSON.parse(raw); } catch (e) { return; }
      var list = Array.isArray(m) ? m : (m && Array.isArray(m.messages) ? m.messages : [m]);
      list.forEach(function (x) {
        if (!x) return; var ev = String(x.event || x.type || x.eventName || '').toLowerCase(), d = x.data || x;
        if (ev === 'like') like(who(d), d.likeCount || d.count || 1);
        else if (ev === 'chat' || ev === 'comment') chat(who(d), d.comment || d.text || '');
        else if (ev === 'follow') follow(who(d));
        else if (ev === 'share') share(who(d));
        else if (ev === 'social') { var t = String(d.displayType || d.label || '').toLowerCase(); if (t.indexOf('follow') > -1) follow(who(d)); else if (t.indexOf('share') > -1) share(who(d)); }
      });
    };
  }

  /* ---------- тест-кнопки 🧪 ---------- */
  var NM = (typeof names !== 'undefined' && names.length) ? names : ['Anna', 'Max', 'Lena', 'Dan', 'Ira', 'Tim'], nn = 0;
  function rn() { return NM[Math.floor(Math.random() * NM.length)] + (Math.random() < .5 ? '_' + Math.floor(Math.random() * 99) : ''); }
  function newName() { nn++; return NM[nn % NM.length] + '_' + (10 + nn); }
  var sb = $('setb'), fr = sb && sb.parentNode;
  /* 🎙 одна кнопка на главном экране: выключает ВСЕ голоса (комментатор + подсказки) — для тестов без расходов */
  if (fr) {
    var vb = document.createElement('button'); vb.id = 'engvb'; vb.title = 'Все голоса вкл/выкл';
    fr.insertBefore(vb, sb);
    var vbUI = function () { var on = !!(window.CMT && CMT.cfg.on); vb.textContent = on ? '🎙' : '🔇'; vb.classList.toggle('off', !on); };
    vb.onclick = function () { if (!window.CMT) return; if (CMT.setOn) CMT.setOn(!CMT.cfg.on); else CMT.cfg.on = !CMT.cfg.on; vbUI(); toastV(); };
    var toastV = function () { var on = CMT.cfg.on; var f = $('feed'); if (f && typeof feed === 'function') feed(on ? '🎙 Голоса включены' : '🔇 Все голоса выключены'); };
    if (window.CMT && CMT.onToggle) CMT.onToggle(vbUI); setInterval(vbUI, 1000); vbUI();
  }
  if (fr) {
    var tb = document.createElement('button'); tb.id = 'engtb'; tb.title = 'Тест: лайки, комменты, подписки'; tb.textContent = '🧪';
    fr.insertBefore(tb, sb);
    var bar = document.createElement('div'); bar.id = 'engbar';
    bar.innerHTML = '<button id="engL">❤ +10 лайков</button><button id="engC">💬 Коммент с ником игрока</button><button id="engF">⭐ Подписка</button><button id="engS">🔁 Репост</button><button id="engA">▶ Авто-активность</button><button id="engMv2">✋ Двигать окна</button>';
    fr.parentNode.insertBefore(bar, fr.nextSibling);
    tb.onclick = function () { document.body.classList.toggle('engtest'); try { if (typeof resize === 'function') setTimeout(resize, 30); window.dispatchEvent(new Event('resize')); } catch (e) {} };
    $('engL').onclick = function () { like(rn(), 10, Math.floor(Math.random() * N())); };
    var tnick = function () { var i = Math.floor(Math.random() * N()); return (Math.random() < .5 ? '@' : '') + nickOf(i); };
    $('engC').onclick = function () { chat(newName(), tnick()); };
    $('engF').onclick = function () { follow(newName()); }; $('engS').onclick = function () { share(newName()); };
    $('engMv2').onclick = function () { if (!CFG.hints) { CFG.hints = true; save(); hint(); } setEdit(!EDIT); };
    var AT = 0;
    $('engA').onclick = function () {
      var b = this; if (ST.auto) { clearInterval(ST.auto); ST.auto = null; b.classList.remove('on'); b.textContent = '▶ Авто-активность'; return; }
      b.classList.add('on'); b.textContent = '■ Авто-активность'; AT = 0;
      ST.auto = setInterval(function () { AT++;
        if (Math.random() < .75) like(rn(), 1 + Math.floor(Math.random() * 12));
        if (AT % 8 === 0) chat(newName(), tnick());
        if (AT % 45 === 0) follow(newName()); if (AT % 80 === 0) share(newName()); }, 350);
    };
  }

  /* ---------- настройки ---------- */
  var sec = document.createElement('div'); sec.id = 'engset';
  sec.innerHTML = '<h3>🔥 Вовлечение зрителей</h3>' +
    '<p class="hint">Лайки, комментарии, подписки и репосты зрителей видны на экране. Чтобы вступить в команду, зритель пишет в комментариях ник игрока, за которого болеет (ник задаётся кнопкой «Aa» — текст под очками; регистр, @ и пробелы не важны). Цифры больше не работают. Если ник игроку не задан — зрители пишут цвет (RED / красные). Строка с подсказкой и никами всегда видна под подсказками. Лайки заполняют шкалу команды, полная шкала = ' + esc(G.freeRu || 'бесплатный мяч') + '. Лайки не дотягивают команду выше 90% цели — добить может только подарок. Кнопка 🧪 рядом с ⚙ открывает тест-кнопки.</p>' +
    '<div class="row trow"><button id="engLk"></button><button id="engHn"></button>' + (STRIP ? '' : '<button id="engTp"></button>') + '<button id="engLg"></button></div>' +
    '<label>Окна на экране: подсказки' + (STRIP ? '' : ' и TOP FANS') + '</label>' +
    '<p class="hint">Нажми «✋ Двигать окна» — настройки закроются, окно подсказок' + (STRIP ? '' : ' и TOP FANS') + ' обведутся зелёным пунктиром. Тяни окно пальцем в любое место экрана; размер — зелёный кружок ⤡ в углу или щипок двумя пальцами. Потом нажми «✔ Готово». Место и размер запоминаются для этой игры.</p>' +
    '<div class="row trow"><button id="engMv">✋ Двигать окна</button><button id="engMr">↺ Вернуть на место</button></div>' + (STRIP ? '' : '<div class="row trow"><button id="engUn"></button></div>') +
    '<label>Размер текста: верхняя подсказка</label>' +
    '<div class="row trow"><input type="range" id="engFa" min="50" max="250" step="5" class="rng"><span class="tst" id="engFav"></span></div>' +
    '<label>Размер текста: нижняя подсказка (как вступить в команду)</label>' +
    '<div class="row trow"><input type="range" id="engFb" min="50" max="250" step="5" class="rng"><span class="tst" id="engFbv"></span></div>' +
    '<p class="hint">100% — обычный размер. Если текст крупнее, чем помещается в окно, он переносится на следующую строку — окно станет выше (ширину окна меняй через «✋ Двигать окна»).</p>' +
    '<label>Сколько лайков нужно на бонус (' + esc(G.freeRu || 'бесплатный мяч') + ')</label>' +
    '<div class="row trow"><input type="range" id="engTh" min="50" max="1000" step="50" class="rng"><span class="tst" id="engThv"></span></div>' +
    '<p class="hint">Голоса и музыка настраиваются в разделе «🎙 Голоса и музыка».</p>';
  /* всё про голоса — в одном месте: сразу под настройками комментатора */
  var hub = document.createElement('div'); hub.id = 'sndhub';
  hub.innerHTML = '<h4 style="margin:14px 0 4px">💬 Голосовые подсказки</h4>' +
    '<p class="hint">Комментатор читает подсказки «как играть» по очереди: то по-английски, то по-русски — если 5 секунд ничего не происходит (комментатор молчит и нет подарков). Игровые комментарии не перебивает.</p>' +
    '<div class="row trow"><button id="engVh"></button><button id="engVi"></button></div>' +
    '<label>Русский голос</label>' +
    '<p class="hint">Платный живой голос (OpenAI) работает, если он подключён на сервере. Если сервер не ответит, говорит голос iPhone (мужской — Yuri).</p>' +
    '<div class="row trow"><select id="engRv"></select></div>' +
    '<div class="row trow"><button id="engVen">🔊 Проверить EN</button><button id="engVru">🔊 Проверить RU</button><span class="tst" id="engVst"></span></div>';
  var cmt = $('cmtset');
  if (cmt) { cmt.parentNode.insertBefore(hub, cmt.nextSibling); var hh = cmt.previousElementSibling; if (hh && hh.tagName === 'H3') hh.textContent = '🎙 Голоса и музыка'; }
  else sec.appendChild(hub);
  var tov = $('tov'), anchor = null;
  if (tov) tov.querySelectorAll('h3').forEach(function (h) { if (!anchor && h.textContent.indexOf('📡') > -1) anchor = h; });
  if (anchor) anchor.parentNode.insertBefore(sec, anchor); else if (tov) (tov.querySelector('.box') || tov).appendChild(sec);
  function setUI() {
    $('engLk').textContent = '❤ Бонус за лайки: ' + (CFG.likes ? 'вкл' : 'выкл');
    $('engHn').textContent = '💬 Подсказки на экране: ' + (CFG.hints ? 'вкл' : 'выкл');
    if ($('engTp')) $('engTp').textContent = '🏆 Топ-фанаты: ' + (CFG.top ? 'вкл' : 'выкл');
    $('engLg').textContent = '🌐 Язык подсказок: ' + ({ both: 'EN + RU', en: 'только EN', ru: 'только RU' })[CFG.lang];
    $('engVh').textContent = '🗣 Подсказки голосом: ' + ({ mix: 'EN + RU по очереди', en: 'только EN', ru: 'только RU', off: 'выкл' })[CFG.voice];
    $('engVi').textContent = '⏱ Пауза перед подсказкой: ' + CFG.vint + ' с';
    if ($('engUn')) $('engUn').textContent = '📍 Подсказки стоят: ' + (CFG.under === true ? 'под полем' : 'на поле');
    $('engTh').value = CFG.th; $('engThv').textContent = CFG.th + ' ❤';
    $('engFa').value = Math.round((+CFG.fa || 1) * 100); $('engFav').textContent = Math.round((+CFG.fa || 1) * 100) + '%';
    $('engFb').value = Math.round((+CFG.fb || 1) * 100); $('engFbv').textContent = Math.round((+CFG.fb || 1) * 100) + '%';
  }
  $('engLk').onclick = function () { CFG.likes = !CFG.likes; save(); setUI(); ui(); };
  $('engHn').onclick = function () { CFG.hints = !CFG.hints; save(); setUI(); hint(); applyHP(); };
  if ($('engTp')) $('engTp').onclick = function () { CFG.top = !CFG.top; save(); setUI(); LT = ''; top(); };
  $('engLg').onclick = function () { CFG.lang = { both: 'en', en: 'ru', ru: 'both' }[CFG.lang] || 'both'; save(); setUI(); hint(); };
  $('engVh').onclick = function () { CFG.voice = { mix: 'en', en: 'ru', ru: 'off', off: 'mix' }[CFG.voice] || 'mix'; save(); setUI(); };
  $('engVi').onclick = function () { CFG.vint = { 5: 10, 10: 15, 15: 20, 20: 5 }[CFG.vint] || 5; save(); setUI(); };
  $('engMv').onclick = function () { if (!CFG.hints) { CFG.hints = true; save(); setUI(); }
    var t = $('tov'); if (t) t.classList.remove('show'); hint(); setTimeout(function () { setEdit(true); }, 350); };
  $('engMr').onclick = function () { CFG.hp = CFG.tp = null; CFG.hs = CFG.ts = 1; save(); applyHP(); };
  if ($('engUn')) $('engUn').onclick = function () { CFG.under = CFG.under !== true; CFG.hp = null; CFG.hs = 1; save(); setUI(); applyHP(); };
  $('engFa').oninput = function () { CFG.fa = +this.value / 100; save(); setUI(); applyF(); };
  $('engFb').oninput = function () { CFG.fb = +this.value / 100; save(); setUI(); applyF(); };
  $('engTh').oninput = function () { CFG.th = +this.value; save(); setUI(); ui(); };
  function ruSel() {
    var sel = $('engRv'); if (!sel || !window.CMT || !CMT.ruList) return; var cur = CMT.ruChoice(), h = '';
    (CMT.ruNeural || []).forEach(function (v) { h += '<option value="' + v[0] + '"' + (cur === v[0] ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; });
    CMT.ruList().forEach(function (v) { h += '<option value="' + esc(v.voiceURI) + '"' + (cur === v.voiceURI ? ' selected' : '') + '>' + esc(v.name) + ' — iPhone' + (CMT.ruMale(v) ? ', мужской' : '') + '</option>'; });
    sel.innerHTML = h;
  }
  $('engRv').onchange = function () { CMT.cfg.ruVoice = this.value; if (CMT.save) CMT.save(); speakHint('ru', true); };
  $('engVen').onclick = function () { vst(''); speakHint('en', true); };
  $('engVru').onclick = function () { vst(''); ruSel(); speakHint('ru', true); };
  if (window.speechSynthesis) { setTimeout(ruSel, 300); setTimeout(ruSel, 1500); try { speechSynthesis.addEventListener('voiceschanged', ruSel); } catch (e) {} } else setTimeout(ruSel, 300);
  setUI();

  /* ---------- старт ---------- */
  setInterval(function () {
    rebuild();
    var D = typeof donors !== 'undefined' ? donors : null; /* новый матч / новая гонка → шкалы лайков с нуля */
    if (D !== ST.gen) { ST.gen = D; for (var i = 0; i < ST.L.length; i++) ST.L[i] = 0; ui(); }
    top();
  }, 500);
  applyHP(); hintLoop(); ui();
  window.addEventListener('resize', function () { setTimeout(applyHP, 60); });
})();
