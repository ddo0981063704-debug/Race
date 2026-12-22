/* ================= НАСТРОЙКИ ПО ВКЛАДКАМ (общий модуль для всех игр) =================
   Берёт готовые разделы окна ⚙ и раскладывает их по вкладкам. Сами настройки, их кнопки, бегунки
   и сохранённые значения не меняются — разделы только переезжают. Подключается последним.
   Новый раздел с незнакомым заголовком не потеряется: он попадёт во вкладку «Игра». */
(function () {
  var G = window.ENGAGE_GAME || {}, PIX = G.style === 'pix', KEY = 'settab';
  var TABS = [ /* id, значок, название, заголовки разделов (порядок = порядок на вкладке) */
    ['game', '🎮', 'Игра', ['Управление', 'Количество участников', 'Таймер матча', 'длительность гонки']],
    ['people', '👤', PIX && G.mode === 'strip' || G.id === 'racegta' ? 'Машины' : 'Игроки', ['фото и текст']],
    ['gifts', '🎁', 'Подарки', ['Какой подарок TikTok', 'Последние подарки', 'Очки за', 'Картинки на кнопках']],
    ['size', '📐', 'Размеры', ['Отступ сверху', 'Кнопки подарков на экране', 'Размер кнопок', 'Размер трассы', 'Размер поля', 'Размер', 'Ширина']],
    ['hints', '💬', 'Подсказки', ['Вовлечение']],
    ['sound', '🎙', 'Звук', ['Голоса и музыка', 'Комментатор']],
    ['live', '📡', 'TikTok', ['Подключение к TikTok']],
    ['save', '📦', 'Сохранить', ['Сохранить настройки']]
  ];
  function run() {
    var box = document.querySelector('#tov .tbox'); if (!box || document.getElementById('stabs')) return;
    var kids = Array.prototype.slice.call(box.children), secs = [], cur = null, foot = null, title = box.querySelector('.wbig'), x = document.getElementById('tx');
    kids.forEach(function (e) {
      if (e === title || e === x) return;
      if (e.querySelector && e.querySelector('#tclose')) { foot = e; return; }
      var h = e.tagName === 'H3' ? e : e.id === 'engset' ? e.querySelector('h3') : null;
      if (h) { cur = { t: h.textContent, el: [] }; secs.push(cur); }
      if (cur) cur.el.push(e); if (e.id === 'engset') cur = null;
    });
    var used = [], panes = {};
    TABS.forEach(function (T) {
      var list = [];
      T[3].forEach(function (m) { secs.forEach(function (s) { if (used.indexOf(s) < 0 && s.t.indexOf(m) > -1) { used.push(s); list.push(s); } }); });
      panes[T[0]] = list;
    });
    secs.forEach(function (s) { if (used.indexOf(s) < 0) panes.game.push(s); });

    var css = document.createElement('style'), bg = PIX ? '#1b2358' : '#2a0c3c';
    css.textContent = '#shead{position:sticky;top:-18px;z-index:5;margin:-18px -16px 0;padding:14px 12px 10px;background:' + bg + ';box-shadow:0 6px 12px rgba(0,0,0,.35);border-radius:' + (PIX ? 0 : '20px 20px 0 0') + '}' +
      '#shead .st{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}#shead .wbig{margin:0!important}#shead #tx{position:static!important;float:none!important;min-width:44px;min-height:40px}' +
      '#stabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}' +
      '#stabs button{margin:0;padding:6px 2px;min-height:52px;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:' + (PIX ? '2px solid #000' : '1px solid rgba(255,255,255,.2)') + ';border-radius:' + (PIX ? 0 : '12px') + ';background:rgba(255,255,255,.09);box-shadow:none;color:#fff;text-shadow:none;cursor:pointer}' +
      '#stabs i{font-style:normal;font-size:19px;line-height:1.1}#stabs span{font:700 12px/1.15 system-ui,-apple-system,sans-serif;letter-spacing:0;white-space:nowrap}' +
      '#stabs button.on{background:' + (PIX ? '#ffd23f' : 'linear-gradient(180deg,#ffc56b,#ff8a5c)') + ';color:#1e0a1c}' +
      '.span{display:none}.span.on{display:block}.span>h3:first-child,.span>#engset:first-child>h3{margin-top:14px}#tov{align-items:flex-start}#tov .tbox{min-height:100%}#sfoot{margin-top:14px}#lrnst{margin:8px 0;padding:8px 10px;border:1px solid #ffc56b;color:#ffe27a;font:700 13px/1.3 system-ui,sans-serif}#lrnst:empty{display:none}';
    document.head.appendChild(css);

    var head = document.createElement('div'); head.id = 'shead'; head.innerHTML = '<div class="st"></div><div id="stabs" role="tablist"></div>';
    box.insertBefore(head, box.firstChild); if (title) head.firstChild.appendChild(title); if (x) head.firstChild.appendChild(x);
    var bar = head.lastChild, P = {};
    TABS.forEach(function (T) {
      if (!panes[T[0]].length) return;
      var b = document.createElement('button'); b.type = 'button'; b.dataset.t = T[0]; b.setAttribute('role', 'tab'); b.innerHTML = '<i>' + T[1] + '</i><span>' + T[2] + '</span>'; b.onclick = function () { show(T[0], true); }; bar.appendChild(b);
      var d = document.createElement('div'); d.className = 'span'; d.id = 'span_' + T[0]; panes[T[0]].forEach(function (s) { s.el.forEach(function (e) { d.appendChild(e); }); }); box.appendChild(d); P[T[0]] = d;
    });
    if (foot) { var f = document.createElement('div'); f.id = 'sfoot'; f.appendChild(foot); box.appendChild(f); }

    /* «Жду подарок…» раньше было видно только в разделе подключения — показываем и на вкладке «Подарки» */
    var tst = document.getElementById('tst'), map = document.getElementById('tmap');
    if (tst && map && window.MutationObserver) {
      var ls = document.createElement('div'); ls.id = 'lrnst'; map.parentNode.insertBefore(ls, map);
      new MutationObserver(function () { var t = tst.textContent; ls.textContent = /^(🎯|✔ «|Сначала нажмите)/.test(t) ? t : ''; }).observe(tst, { childList: true, characterData: true, subtree: true });
    }
    function show(id, sv) {
      if (!P[id]) id = 'game';
      for (var k in P) P[k].classList.toggle('on', k === id);
      bar.querySelectorAll('button').forEach(function (b) { var on = b.dataset.t === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      box.scrollTop = 0; box.parentNode.scrollTop = 0; if (sv) try { localStorage.setItem(KEY, id); } catch (e) {}
    }
    /* гонки: бегунок размера иконок заканчивается там, где иконки уже занимают весь ряд */
    var ic = document.getElementById('icons'), r = document.getElementById('icr');
    if (G.mode === 'strip' && ic && r) {
      var lim = function () { var n = ic.querySelectorAll('.ic').length || 5, w = Math.min(innerWidth, 1100); ic.style.setProperty('--n', n);
        r.max = Math.ceil((Math.min((w - 38 - (n - 1) * w * .03) / n, innerWidth * .36) + (PIX ? 24 : 18)) / 4) * 4; };
      lim(); window.addEventListener('resize', lim);
    }
    var last = 'game'; try { last = localStorage.getItem(KEY) || 'game'; } catch (e) {} show(last);
  }
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
})();
