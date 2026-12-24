// Приёмник подарков TikTok LIVE для «Гонки подарков» и «Футбол-баттла».
// Кроме подарков пересылает в игры лайки, комментарии, подписки и репосты (эффекты вовлечения — engage.js).
// Открывает меню выбора игры (/), гонку (/race), футбол (/ball), футбол GTA (/gta), стену GTA (/wall), гонку GTA (/racegta) и рыбалку GTA (/fish) и передаёт в них подарки из эфира.
// Запуск: npm install && node server.js   (на Render всё делается само)
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const TTS = require('./tts'); // нейросетевой голос комментатора

let TL = {};
try { TL = require('tiktok-live-connector'); }
catch (e) { console.error('Не найден пакет tiktok-live-connector. Выполните: npm install', e.message); }
const Conn = TL.TikTokLiveConnection || TL.WebcastPushConnection;
const WE = TL.WebcastEvent || {}, CE = TL.ControlEvent || {};
const EV = {
  GIFT: WE.GIFT || 'gift',
  END: WE.STREAM_END || 'streamEnd',
  DISC: CE.DISCONNECTED || 'disconnected',
  ERR: CE.ERROR || 'error',
  ROOM: WE.ROOM_USER || 'roomUser',
  LIKE: WE.LIKE || 'like',
  CHAT: WE.CHAT || 'chat',
  FOLLOW: WE.FOLLOW || 'follow',
  SHARE: WE.SHARE || 'share',
};
const PORT = process.env.PORT || 3000;
const GAME = path.join(__dirname, 'index.html');
const BALL = path.join(__dirname, 'ball.html');
const MENU = path.join(__dirname, 'menu.html');
const GTA = path.join(__dirname, 'gta.html');
const WALL = path.join(__dirname, 'wall.html');
const RACEGTA = path.join(__dirname, 'racegta.html');
const FISH = path.join(__dirname, 'fish.html');
const rooms = new Map();
const cool = new Map(), fails = new Map(), block = new Map(); // время последней попытки и число неудач подряд (по нику) // ник → { clients, conn, state, retry, stop }

function send(res, obj) { try { res.write('data: ' + JSON.stringify(obj) + '\n\n'); } catch (e) {} }
function broadcast(room, obj) { for (const r of room.clients) send(r, obj); }
function status(room, state, message) {
  room.state = { event: 'status', data: { state, message } };
  broadcast(room, room.state);
  console.log('[@' + room.nick + '] ' + message);
}

function pickGift(d) {
  const det = d.giftDetails || {}, ext = d.extendedGiftInfo || {}, u = d.user || {};
  return {
    user: { uniqueId: u.uniqueId || d.uniqueId, nickname: u.nickname || d.nickname },
    giftId: d.giftId,
    giftName: det.giftName || d.giftName || ext.name || '',
    giftType: det.giftType != null ? det.giftType : d.giftType,
    repeatCount: d.repeatCount || 1,
    repeatEnd: !!d.repeatEnd,
    groupId: d.groupId != null ? String(d.groupId) : undefined,
  };
}

// лайки, комментарии, подписки, репосты — для эффектов вовлечения в играх
function pickUser(d) { const u = (d && d.user) || {}; return { uniqueId: u.uniqueId || (d && d.uniqueId) || '', nickname: u.nickname || (d && d.nickname) || '' }; }
function num(v) { v = +v; return isFinite(v) ? v : 0; }

function connect(room) {
  clearTimeout(room.retry);
  if (!Conn) { status(room, 'err', 'на сервере не установлен tiktok-live-connector'); return; }
  const opts = {};
  if (process.env.SIGN_API_KEY) opts.signApiKey = process.env.SIGN_API_KEY;
  const conn = new Conn(room.nick, opts);
  room.conn = conn;
  status(room, 'wait', 'подключаюсь к эфиру @' + room.nick + '…');

  conn.on(EV.GIFT, (d) => { if (room.conn === conn) broadcast(room, { event: 'gift', data: pickGift(d) }); });
  const fwd = (ev, fn) => conn.on(ev, (d) => { if (room.conn !== conn || !room.clients.size) return; try { const x = fn(d || {}); if (x) broadcast(room, x); } catch (e) {} });
  fwd(EV.LIKE, (d) => ({ event: 'like', data: { user: pickUser(d), likeCount: Math.max(1, num(d.likeCount) || 1), totalLikeCount: num(d.totalLikeCount) } }));
  fwd(EV.CHAT, (d) => { const c = String(d.comment || '').slice(0, 120); return c ? { event: 'chat', data: { user: pickUser(d), comment: c } } : null; });
  fwd(EV.FOLLOW, (d) => ({ event: 'follow', data: { user: pickUser(d) } }));
  fwd(EV.SHARE, (d) => ({ event: 'share', data: { user: pickUser(d) } }));
  conn.on(EV.ROOM, (d) => { if (room.conn === conn && d && d.viewerCount != null) { room.viewers = { event: 'roomUser', data: { viewerCount: d.viewerCount } }; broadcast(room, room.viewers); } });
  conn.on(EV.END, () => { if (room.conn === conn) retryLater(room, 'эфир завершён — жду новый эфир…', 30000); });
  conn.on(EV.DISC, () => { if (room.conn === conn) retryLater(room, 'связь с эфиром потеряна — переподключаюсь…', 10000); });
  conn.on(EV.ERR, (e) => console.error('[@' + room.nick + '] ошибка:', e && (e.message || e)));

  cool.set(room.nick, Date.now());
  conn.connect().then(() => {
    if (room.conn !== conn) return;
    fails.set(room.nick, 0);
    status(room, 'on', '✔ подключено к эфиру @' + room.nick);
  }).catch((err) => {
    if (room.conn !== conn) return;
    const m = String((err && (err.message || err.info)) || err);
    const n = (fails.get(room.nick) || 0) + 1; fails.set(room.nick, n);
    if (/rate.?limit|too many/i.test(m)) {
      // дневной лимит сервиса подписи: не тратим попытки, ждём долго
      block.set(room.nick, Date.now() + 30 * 60000);
      return retryLater(room, '⚠ лимит подключений на сегодня исчерпан (Rate Limited). Повторю через 30 мин. ' +
        (process.env.SIGN_API_KEY ? '' : 'Совет: добавьте свой бесплатный ключ SIGN_API_KEY.'), 30 * 60000);
    }
    const offline = /offline|not.{0,10}live|isn.?t online|ended|room ?id/i.test(m);
    const wait = Math.min(5 * 60000, 60000 * Math.pow(2, Math.min(n - 1, 3))); // 1, 2, 4, 5 мин
    retryLater(room, (offline ? '@' + room.nick + ' сейчас не в эфире — жду начала эфира'
                              : 'не удалось подключиться: ' + m.slice(0, 140)) + ' (повтор через ' + Math.round(wait / 60000) + ' мин)', wait);
  });
}

function retryLater(room, msg, ms) {
  const c = room.conn; room.conn = null;
  try { c && c.disconnect && c.disconnect(); } catch (e) {}
  status(room, 'wait', msg);
  clearTimeout(room.retry);
  if (room.clients.size) room.retry = setTimeout(() => { room.retry = null; if (room.clients.size) connect(room); }, ms);
}

function join(nick, res) {
  let room = rooms.get(nick);
  if (!room) { room = { nick, clients: new Set(), conn: null, state: null }; rooms.set(nick, room); }
  clearTimeout(room.stop);
  room.clients.add(res);
  if (room.state) send(res, room.state);
  if (room.viewers) send(res, room.viewers);
  // не подключаемся чаще, чем разрешает пауза (иначе быстро кончается дневной лимит)
  if (!room.conn && !room.retry) {
    const last = cool.get(nick) || 0, n = fails.get(nick) || 0;
    const gap = n ? Math.min(5 * 60000, 60000 * Math.pow(2, Math.min(n - 1, 3))) : 15000;
    const left = Math.max(last + gap, block.get(nick) || 0) - Date.now();
    if (left > 0) { room.retry = setTimeout(() => { room.retry = null; if (room.clients.size && !room.conn) connect(room); }, left);
      if (!room.state) status(room, 'wait', 'жду ' + Math.ceil(left / 1000) + ' с перед новой попыткой…'); }
    else connect(room);
  }
  return room;
}

function leave(room, res) {
  room.clients.delete(res);
  if (room.clients.size) return;
  room.stop = setTimeout(() => {
    if (room.clients.size) return;
    clearTimeout(room.retry);
    const c = room.conn; room.conn = null;
    try { c && c.disconnect && c.disconnect(); } catch (e) {}
    rooms.delete(room.nick);
    console.log('[@' + room.nick + '] отключено (игра закрыта)');
  }, 60000);
}

// ===== Раздача файлов (оптимизировано) =====
// Файлы игр читаются с диска один раз и держатся в памяти уже сжатыми (gzip):
// телефон скачивает в 4–5 раз меньше, а при повторном открытии (ETag) — вообще ничего, если игра не менялась.
const PAGES = { '/': MENU, '/menu': MENU, '/race': GAME, '/index': GAME, '/ball': BALL, '/gta': GTA, '/wall': WALL, '/racegta': RACEGTA, '/fish': FISH };
const FILES = new Map(); // путь → { raw, gz, etag, mtime }
function load(file, cb) {
  fs.stat(file, (err, st) => {
    if (err) return cb(err);
    const c = FILES.get(file);
    if (c && c.mtime === st.mtimeMs) return cb(null, c);
    fs.readFile(file, (err2, raw) => {
      if (err2) return cb(err2);
      const gz = /\.(png|mp3|webp)$/.test(file) ? null : zlib.gzipSync(raw, { level: 9 });
      const e = { raw, gz, mtime: st.mtimeMs, etag: '"' + crypto.createHash('sha1').update(raw).digest('base64').slice(0, 16) + '"' };
      FILES.set(file, e); cb(null, e);
    });
  });
}
function serve(req, res, file, type, cache) {
  load(file, (err, f) => {
    if (err) { res.writeHead(404); return res.end('файл ' + path.basename(file) + ' не найден рядом с server.js'); }
    const h = { 'Content-Type': type, 'Cache-Control': cache || 'no-cache', 'ETag': f.etag, 'Vary': 'Accept-Encoding' };
    if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, h); return res.end(); }
    if (f.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; h['Content-Length'] = f.gz.length; res.writeHead(200, h); return res.end(f.gz); }
    h['Content-Length'] = f.raw.length; res.writeHead(200, h); res.end(f.raw);
  });
}
// прогреваем кэш сразу при запуске, чтобы первое открытие игры было быстрым
[MENU, GAME, BALL, GTA, WALL, RACEGTA, FISH, path.join(__dirname, 'commentator.js'), path.join(__dirname, 'engage.js'), path.join(__dirname, 'stable.js'), path.join(__dirname, 'music.js')].forEach((f) => load(f, () => {}));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/health' || url.pathname === '/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ race: true, ball: true, connector: !!Conn, tts: TTS.available() }));
  }
  if (url.pathname === '/tts') return TTS.handle(url, res);
  if (url.pathname === '/ttscheck') return TTS.check(res);
  if (url.pathname === '/events') {
    const nick = String(url.searchParams.get('u') || '').trim().replace(/^@/, '');
    if (!/^[\w.]{1,40}$/.test(nick)) { res.writeHead(400); return res.end('bad nick'); }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 5000\n\n');
    const room = join(nick, res);
    const ka = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
    req.on('close', () => { clearInterval(ka); leave(room, res); });
    return;
  }
  const STATIC = { '/manifest.webmanifest': 'application/manifest+json', '/icon-180.png': 'image/png', '/icon-192.png': 'image/png', '/icon-512.png': 'image/png',
    '/ball.webmanifest': 'application/manifest+json', '/ball-180.png': 'image/png', '/ball-192.png': 'image/png', '/ball-512.png': 'image/png' };
  // спрайты машин для /race
  if (url.pathname === '/race_arcade_cars_spritesheet.png') return serve(req, res, path.join(__dirname, 'race_arcade_cars_spritesheet.png'), 'image/png', 'public, max-age=604800');
  // LIVE GAMES ART MENU V1
  if (/^\/menu-covers\/(race-pix|football-pix|football-gta|wall-gta|race-gta|fishing-gta)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  if (url.pathname === '/menu-covers/live-menu.woff') return serve(req, res, path.join(__dirname, 'menu-covers', 'live-menu.woff'), 'font/woff', 'public, max-age=86400');
  if (STATIC[url.pathname]) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), STATIC[url.pathname], 'public, max-age=86400');
  // Original GTA Football outfit assets (exact allowlist).
  // WALL OUTFITS 1/5
  if (url.pathname === '/wall-thumbs.webp') return serve(req, res, path.join(__dirname, 'wall-thumbs.webp'), 'image/webp', 'public, max-age=86400');
  if (url.pathname === '/wall-outfits.js') return serve(req, res, path.join(__dirname, 'wall-outfits.js'), 'application/javascript; charset=utf-8');
  // WALL MOTION V5 ULTRA
  if (url.pathname === '/wall-motion-ultra.js') return serve(req, res, path.join(__dirname, 'wall-motion-ultra.js'), 'application/javascript; charset=utf-8');
  if (/^\/wall-motion-ultra\/(athlete|exo)_(red|blue)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  // WALL FX STEEL ELECTRIC SHOCKWAVE V1
  if (url.pathname === '/wall-fx.js') return serve(req, res, path.join(__dirname, 'wall-fx.js'), 'application/javascript; charset=utf-8');
  if (/^\/wall-outfits\/(athlete|exo)_(red|blue)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  // WALL ARENAS 2/6
  if (url.pathname === '/wall-arena-thumbs.webp') return serve(req, res, path.join(__dirname, 'wall-arena-thumbs.webp'), 'image/webp', 'public, max-age=86400');
  if (url.pathname === '/wall-arenas.js') return serve(req, res, path.join(__dirname, 'wall-arenas.js'), 'application/javascript; charset=utf-8');
  if (/^\/wall-arenas\/(foundry|harbor)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  // WALL STEEL 1 TALL
  if (url.pathname === '/wall-steel.js') return serve(req, res, path.join(__dirname, 'wall-steel.js'), 'application/javascript; charset=utf-8');
  if (url.pathname === '/wall-steel/steel.webp') return serve(req, res, path.join(__dirname, 'wall-steel', 'steel.webp'), 'image/webp', 'public, max-age=86400');
  if (url.pathname === '/gta-outfits.js') return serve(req, res, path.join(__dirname, 'gta-outfits.js'), 'application/javascript; charset=utf-8');
  if (/^\/gta-outfits\/(anime|neo|aura)_(red|blue)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  // Original stadiums for Football Battle GTA only.
  if (url.pathname === '/gta-stadiums.js') return serve(req, res, path.join(__dirname, 'gta-stadiums.js'), 'application/javascript; charset=utf-8');
  if (/^\/gta-stadiums\/(neon|coast|aurora)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  // Original ball / FX pack for Football Battle GTA.
  if (url.pathname === '/gta-ballfx.js') return serve(req, res, path.join(__dirname, 'gta-ballfx.js'), 'application/javascript; charset=utf-8');
  if (url.pathname === '/gta-ballfx/balls.webp') return serve(req, res, path.join(__dirname, 'gta-ballfx', 'balls.webp'), 'image/webp', 'public, max-age=86400');
  if (/^\/gta-ballfx\/spin-(neon|molten|aurora)\.webp$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'image/webp', 'public, max-age=86400');
  // Original Football Battle GTA baskets.
  if (url.pathname === '/gta-baskets.js') return serve(req, res, path.join(__dirname, 'gta-baskets.js'), 'application/javascript; charset=utf-8');
  if (url.pathname === '/gta-thumbs.webp') return serve(req, res, path.join(__dirname, 'gta-thumbs.webp'), 'image/webp', 'public, max-age=86400');
  if (url.pathname === '/gta-baskets/frames.webp') return serve(req, res, path.join(__dirname, 'gta-baskets', 'frames.webp'), 'image/webp', 'public, max-age=86400');
  if (url.pathname === '/commentator.js') return serve(req, res, path.join(__dirname, 'commentator.js'), 'application/javascript; charset=utf-8');
  if (url.pathname === '/music.js') return serve(req, res, path.join(__dirname, 'music.js'), 'application/javascript; charset=utf-8');
  // музыка без авторских прав (CC0): /music/имя.mp3 — кэшируется телефоном на неделю
  if (/^\/music\/[a-z0-9-]+\.mp3$/.test(url.pathname)) return serve(req, res, path.join(__dirname, url.pathname.slice(1)), 'audio/mpeg', 'public, max-age=604800');
  if (url.pathname === '/engage.js') return serve(req, res, path.join(__dirname, 'engage.js'), 'application/javascript; charset=utf-8');
  if (url.pathname === '/settings.js') return serve(req, res, path.join(__dirname, 'settings.js'), 'application/javascript; charset=utf-8');
  if (url.pathname === '/stable.js') return serve(req, res, path.join(__dirname, 'stable.js'), 'application/javascript; charset=utf-8');
  const page = PAGES[url.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/'];
  if (page) return serve(req, res, page, 'text/html; charset=utf-8');
  res.writeHead(404); res.end('not found');
});

server.listen(PORT, () => console.log('Меню: http://localhost:' + PORT + '   Гонка: /race   Футбол: /ball   Футбол GTA: /gta   Стена GTA: /wall   Гонка GTA: /racegta   Рыбалка GTA: /fish'));
