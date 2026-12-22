/* ================= НАДЁЖНОСТЬ И ЭКРАН (общий модуль для всех игр) =================
   • ttDelta — сколько НОВЫХ подарков в сообщении TikTok (комбо никогда не считается дважды);
   • матч сохраняется в телефоне раз в секунду: после перезагрузки страницы игра продолжается с того же места;
   • экран телефона не гаснет, пока игра открыта;
   • кнопки подарков: обычные / компактные / скрыты (⚙ Настройки → «Кнопки подарков»).
   Подключается после engage.js. */

/* Комбо TikTok: 1, 2, 3 … и в конце ещё раз 3 с пометкой «конец». Начисляем только прирост.
   S — память комбо, key — зритель|группа|подарок, group — номер комбо от TikTok (если есть) */
function ttDelta(S, key, group, cnt, end) {
  var now = Date.now(), p = S[key], has = !!group && String(group) !== '0', d;
  for (var k in S) if (now - S[k].t > 600000) delete S[k];
  if (p && now - p.t > 600000) p = null;
  if (!p) d = cnt;
  else if (cnt > p.c && !(p.end && !has)) d = cnt - p.c;
  else if (has) d = 0;                                    /* то же комбо: повтор или сообщение пришло не по порядку */
  else if (p.end) d = now - p.t < 4000 && cnt === p.c ? 0 : cnt; /* прошлое комбо закончено — это новое */
  else if (end && cnt === p.c) d = 0;                     /* конец комбо, даже если пришёл с опозданием */
  else d = cnt === p.c && now - p.t < 4000 ? 0 : cnt;
  S[key] = { c: has && p ? Math.max(cnt, p.c) : cnt, t: now, end: !!end || !!(has && p && p.end) };
  return d;
}

(function () {
  var G = window.ENGAGE_GAME; if (!G) return;
  var $ = function (id) { return document.getElementById(id); };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var put = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };

  /* ---------- сохранение матча ---------- */
  var KEY = 'save_' + G.id, TTL = 30 * 60000, BATTLE = typeof MATCH !== 'undefined', PILES = typeof PDEF !== 'undefined', lastS = null;
  function snap() {
    if (typeof pts === 'undefined' || !pts) return null;
    var o = { t: Date.now(), n: CARS.length, goal: GOAL, pts: pts.slice(), donors: donors };
    if (window.ENGAGE && ENGAGE.state) o.eng = ENGAGE.state();
    if (!BATTLE) return over && $('ov').classList.contains('show') ? null : pts.some(Boolean) ? o : null;
    o.dur = TM.dur; o.left = TM.left; o.run = TM.run || over; o.match = MATCH;
    if (MATCH.hist.length >= MATCH.round) { /* раунд уже подсчитан */
      if (MATCH.wins[0] >= 2 || MATCH.wins[1] >= 2 || MATCH.round >= 3) return null;
      o.match = JSON.parse(JSON.stringify(MATCH)); o.match.round++; o.pts = [0, 0]; o.balls = [0, 0]; o.left = TM.dur; o.run = false; return o;
    }
    if (over) o.left = 0;
    o.balls = balls.slice();
    if (PILES) {
      flights.forEach(function (f) { o.balls[f.side] += f.c.n; });
      SD.forEach(function (S, i) { S.q.forEach(function (q) { o.balls[i] += q.n; }); });
      o.pile = PDEF;
    }
    return pts[0] || pts[1] || MATCH.round > 1 ? o : null;
  }
  function saveNow() { try { var s = snap(); if (!s) { if (lastS !== '') put(KEY, null); lastS = ''; return; } lastS = JSON.stringify(s); put(KEY, lastS); } catch (e) {} }
  function restore() {
    var s = null; try { s = JSON.parse(get(KEY) || 'null'); } catch (e) {}
    if (!s || Date.now() - s.t > TTL || s.n !== CARS.length || !s.pts || s.pts.length !== pts.length || s.goal !== GOAL || (BATTLE && (s.dur !== TM.dur || !s.match))) { put(KEY, null); return; }
    donors = s.donors || {}; pts = s.pts; shown = pts.slice();
    if (typeof dispF !== 'undefined') for (var i = 0; i < pts.length; i++) dispF[i] = pts[i];
    if (BATTLE) {
      MATCH = s.match; balls = s.balls || [0, 0]; TM.left = s.run ? Math.max(.05, s.left) : s.left; TM.run = !!s.run;
      if (PILES && s.pile) { PDEF = s.pile; if (GW) pileSizes(); }
      rsUI(); roundBanner('ROUND ' + MATCH.round, 'CONTINUED', 1800);
    }
    if (s.eng && window.ENGAGE && ENGAGE.restore) ENGAGE.restore(s.eng);
  }
  try { restore(); } catch (e) { put(KEY, null); try { start(); } catch (x) {} }
  setInterval(saveNow, 1000);
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });

  /* ---------- экран не гаснет ---------- */
  var WL = null, busy = false, W = navigator.wakeLock;
  function wlUI(t) { var e = $('stWl'); if (e) e.textContent = t; }
  function wake() {
    if (!W) { wlUI('⚠ Этот браузер не умеет держать экран включённым. На iPhone: Настройки → Экран и яркость → Автоблокировка → Никогда.'); return; }
    if (WL || busy || document.hidden) return; busy = true;
    W.request('screen').then(function (l) { busy = false; WL = l; wlUI('✔ Экран не погаснет, пока игра открыта.'); l.addEventListener('release', function () { WL = null; if (!document.hidden) wlUI('Коснитесь экрана, чтобы он не гас.'); }); },
      function () { busy = false; wlUI('⚠ Телефон не разрешил держать экран включённым (бывает в режиме энергосбережения). Коснитесь экрана ещё раз.'); });
  }
  document.addEventListener('visibilitychange', wake); document.addEventListener('pointerup', wake);

  /* ---------- кнопки подарков ---------- */
  var st = document.createElement('style');
  st.textContent = 'html.gc .track,html.gh .track{flex:1 1 0!important;height:auto!important}html.gc .grid,html.gh .grid{flex:none!important}' +
    'html.gc #gifts{gap:4px 10px!important;margin-bottom:5px}html.gc #gifts button{flex-direction:row;min-height:32px;padding:2px 3px;gap:5px;border-radius:' + (G.style === 'pix' ? '0' : '9px') + '}' +
    'html.gc #gifts button img:not(.bl){width:22px;height:22px}html.gc #gifts button img.bl{display:none}' +
    'html.gc #gifts .row .gicon{width:32px;height:32px;font-size:14px}' +
    'html.gh body:not(.editimg) #gifts{display:none}' +
    '#stGm button.on{--b:#1f8b5c;--l:#3cff9a;--d:#0b3d26;background:#1f8b5c}';
  document.head.appendChild(st);
  var MODE = get('gm_' + G.id) || (BATTLE ? 'full' : 'compact');
  function mode(m, sv) {
    MODE = m; var c = document.documentElement.classList; c.toggle('gc', m === 'compact'); c.toggle('gh', m === 'hidden'); if (sv) put('gm_' + G.id, m);
    document.querySelectorAll('#stGm button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); });
    setTimeout(function () { try { resize(); if (typeof buildStand2 === 'function') buildStand2(); } catch (e) {} window.dispatchEvent(new Event('resize')); }, 40);
  }
  var at = document.querySelector('#tov .sctl');
  if (at) {
    at.insertAdjacentHTML('afterend', '<p class="hint" id="stWl" style="margin-top:10px"></p><h3>🎁 Кнопки подарков на экране</h3>' +
      '<p class="hint">Чем меньше кнопки, тем больше места самой игре. Подарки из эфира засчитываются в любом режиме.</p>' +
      '<div class="row trow" id="stGm"><button data-m="full">Обычные</button><button data-m="compact">Компактные</button><button data-m="hidden">Скрыть</button></div>');
    document.querySelectorAll('#stGm button').forEach(function (b) { b.onclick = function () { mode(b.dataset.m, true); }; });
  }
  mode(MODE); wake();
})();
