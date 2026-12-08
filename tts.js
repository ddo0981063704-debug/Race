// Нейросетевой голос комментатора (бесплатно): тот же сервис Microsoft, что читает вслух в браузере Edge.
// Сервер получает фразу, отдаёт игре mp3. Неофициальный доступ — если Microsoft его закроет, игра сама
// вернётся к голосу iPhone. Готовые фразы держим в памяти, чтобы повторы звучали мгновенно.
const crypto = require('crypto');
let WS = null;
try { WS = require('ws'); } catch (e) { console.error('Голос комментатора: нет пакета ws (npm install)'); }

const TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM = '143.0.3650.75';
const MAJOR = CHROMIUM.split('.')[0];
const WSS = 'wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=' + TOKEN;
const VOICES = ['en-US-AndrewMultilingualNeural', 'en-US-BrianMultilingualNeural', 'en-US-AvaMultilingualNeural', 'en-US-EmmaMultilingualNeural', 'en-US-GuyNeural', 'en-US-AndrewNeural', 'en-US-BrianNeural', 'en-US-ChristopherNeural', 'en-US-EricNeural', 'en-US-RogerNeural',
  'en-GB-RyanNeural', 'en-GB-ThomasNeural', 'en-AU-WilliamNeural', 'en-US-AriaNeural', 'en-US-JennyNeural', 'en-US-AvaNeural', 'en-US-EmmaNeural',
  'ru-RU-DmitryNeural', 'ru-RU-SvetlanaNeural', 'ru-RU-DariyaNeural']; // русские — для подсказок по-русски
let skew = 0; // разница часов с сервером Microsoft, с
const MUID = crypto.randomBytes(16).toString('hex').toUpperCase();

function gec() {
  const t = Math.floor(Date.now() / 1000 + skew) + 11644473600;
  const ticks = BigInt(t - (t % 300)) * 10000000n;
  return crypto.createHash('sha256').update(ticks.toString() + TOKEN, 'ascii').digest('hex').toUpperCase();
}
function stamp() { return new Date().toUTCString().replace('GMT', 'GMT+0000 (Coordinated Universal Time)'); }
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;').replace(/"/g, '&quot;'); }

function synth(text, voice, rate, pitch, tries, vol) {
  return new Promise((resolve, reject) => {
    if (!WS) return reject(new Error('no ws'));
    const id = crypto.randomUUID().replace(/-/g, '');
    const url = WSS + '&Sec-MS-GEC=' + gec() + '&Sec-MS-GEC-Version=1-' + CHROMIUM + '&ConnectionId=' + id;
    const ws = new WS(url, {
      perMessageDeflate: true,
      headers: {
        'Pragma': 'no-cache', 'Cache-Control': 'no-cache', 'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/' + MAJOR + '.0.0.0 Safari/537.36 Edg/' + MAJOR + '.0.0.0',
        'Accept-Encoding': 'gzip, deflate, br, zstd', 'Accept-Language': 'en-US,en;q=0.9', 'Cookie': 'muid=' + MUID + ';',
      },
    });
    const chunks = []; let done = false;
    const fin = (err) => { if (done) return; done = true; clearTimeout(to); try { ws.terminate(); } catch (e) {} err ? reject(err) : resolve(Buffer.concat(chunks)); };
    const to = setTimeout(() => fin(new Error('timeout')), 9000);
    ws.on('unexpected-response', (req, res) => {
      // 403 часто из-за разницы часов — подстраиваемся по заголовку Date и пробуем ещё раз
      const d = Date.parse(res.headers.date || '');
      if (!isNaN(d)) skew = (d - Date.now()) / 1000;
      done = true; clearTimeout(to); try { ws.terminate(); } catch (e) {}
      if (!tries && res.statusCode === 403) synth(text, voice, rate, pitch, 1, vol).then(resolve, reject);
      else reject(new Error('http ' + res.statusCode));
    });
    ws.on('error', (e) => fin(e));
    ws.on('open', () => {
      ws.send('X-Timestamp:' + stamp() + '\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n' +
        '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n');
      const ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='" + (voice.slice(0, 5) || 'en-US') + "'><voice name='" + voice + "'>" +
        "<prosody pitch='" + (pitch >= 0 ? '+' : '') + pitch + "Hz' rate='" + (rate >= 0 ? '+' : '') + rate + "%' volume='+" + (vol | 0) + "%'>" + esc(text) + '</prosody></voice></speak>';
      ws.send('X-RequestId:' + id + '\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:' + stamp() + 'Z\r\nPath:ssml\r\n\r\n' + ssml);
    });
    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        const b = Buffer.isBuffer(data) ? data : Buffer.from(data);
        if (b.length < 2) return;
        const hl = b.readUInt16BE(0); if (hl + 2 > b.length) return;
        const head = b.slice(2, 2 + hl).toString();
        if (/Path:audio/.test(head) && b.length > hl + 2) chunks.push(b.slice(2 + hl));
      } else if (/Path:turn\.end/.test(String(data))) {
        chunks.length ? fin() : fin(new Error('empty'));
      }
    });
  });
}

// память: готовые куски речи (общие для всех зрителей и игр)
const CACHE = new Map(); const MAXC = 600;
const busy = new Map();
let fails = 0, pauseUntil = 0;

// один кусок речи (одно предложение) с нужной интонацией; повторы берём из памяти
function seg(text, voice, rate, pitch, vol) {
  const key = voice + '|' + rate + '|' + pitch + '|' + vol + '|' + text;
  const hit = CACHE.get(key);
  if (hit) { CACHE.delete(key); CACHE.set(key, hit); return Promise.resolve(hit); }
  let p = busy.get(key);
  if (!p) {
    p = synth(text, voice, rate, pitch, 0, vol);
    busy.set(key, p);
    p.then((buf) => { fails = 0; CACHE.set(key, buf); if (CACHE.size > MAXC) CACHE.delete(CACHE.keys().next().value); },
      (e) => { console.error('Голос комментатора: ошибка', e && e.message); if (++fails >= 5) { pauseUntil = Date.now() + 5 * 60000; fails = 0; } })
      .finally(() => busy.delete(key));
  }
  return p;
}

/* «Выкрик»: фраза режется на предложения, и каждое восклицание озвучивается отдельно — выше, громче и быстрее,
   короткие возгласы («Oh yes!», «WOW!») — ещё сильнее. Обычные предложения — спокойнее. Потом куски склеиваются. */
function plan(text, x, baseR, baseP) {
  const parts = (text.match(/[^.!?]+[.!?]*/g) || [text]).map((t) => t.trim()).filter(Boolean);
  return parts.map((t) => {
    const ex = /!$/.test(t), words = t.split(/\s+/).length, shout = ex && (words <= 2 || /^[A-Z !,']+$/.test(t.replace(/[^A-Za-z !,']/g, '')));
    let p = baseP + (ex ? 12 + x * 6 : x * 2) + (shout ? 10 : 0);
    let r = baseR + (ex ? 8 + x * 5 : x * 2) + (shout ? -4 : 0);
    let v = ex ? 25 + x * 15 + (shout ? 20 : 0) : 0;
    return { t, r: Math.max(-30, Math.min(55, r)), p: Math.max(-20, Math.min(70, p)), v: Math.min(100, v) };
  });
}

function handle(url, res) {
  const text = String(url.searchParams.get('t') || '').replace(/[^A-Za-zА-Яа-яЁё0-9 ,.!?'\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
  const voice = VOICES.includes(url.searchParams.get('v')) ? url.searchParams.get('v') : VOICES[0];
  const rate = Math.max(-30, Math.min(40, Math.round(+url.searchParams.get('r') || 0)));
  const pitch = Math.max(-20, Math.min(30, Math.round(+url.searchParams.get('p') || 0)));
  const x = Math.max(0, Math.min(3, Math.round(+url.searchParams.get('x') || 0)));
  if (!text) { res.writeHead(400); return res.end('no text'); }
  if (Date.now() < pauseUntil || !WS) { res.writeHead(503, { 'Cache-Control': 'no-store' }); return res.end('tts paused'); }
  const send = (buf) => { res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*' }); res.end(buf); };
  Promise.all(plan(text, x, rate, pitch).map((q) => seg(q.t, voice, q.r, q.p, q.v)))
    .then((bufs) => send(Buffer.concat(bufs)), () => { res.writeHead(502, { 'Cache-Control': 'no-store' }); res.end('tts failed'); });
}

// диагностика: /ttscheck — пробует озвучить короткую фразу английским и русским голосом
let lastErr = '';
function check(res) {
  const t0 = Date.now(), one = (v, t) => synth(t, v, 0, 0, 0, 0).then((b) => ({ voice: v, ok: true, bytes: b.length }), (e) => ({ voice: v, ok: false, err: String(e && e.message || e) }));
  Promise.all([one('en-US-AndrewMultilingualNeural', 'Test.'), one('ru-RU-DmitryNeural', 'Проверка.')]).then((r) => {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ws: !!WS, paused: Math.max(0, Math.round((pauseUntil - Date.now()) / 1000)), fails, ms: Date.now() - t0, results: r }));
  });
}

module.exports = { handle, check, VOICES, available: () => !!WS, _plan: plan };
