/* ================= 3D-ВИД GTA-ИГР (общий модуль) =================
   Логика, очки, подарки и обычная графика игр НЕ меняются. Когда включён 3D-вид, под игровым холстом рисуется
   настоящая 3D-сцена (three.js), а сам холст становится прозрачным: на нём остаются табло, очки, ники и искры.
   Откат: ⚙ Настройки → «Вид игры» → «Обычный». Если телефон не тянет 3D — игра сама вернётся к обычному виду.

   Как совпадают 3D и 2D: 1 единица мира = 1 игровой пиксель; плоскость z=0 проецируется ровно в холст
   (сдвинутая перспектива), поэтому игроки, мячи и надписи всегда на своих местах, а фон двигается с параллаксом. */
(function () {
  var G = window.ENGAGE_GAME; if (!G || ['gta', 'wall', 'fish', 'racegta'].indexOf(G.id) < 0) return;
  var ID = G.id, RACE = ID === 'racegta', KEY = 'view3d_' + ID, T = null, ON = false, READY = false, FAILED = '';
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, abs = Math.abs;

  /* ---------- настройка ---------- */
  var css = document.createElement('style');
  css.textContent = '#gl3{position:absolute;border-radius:12px;pointer-events:none;display:none}html.v3d #gl3{display:block}#cv{position:relative;z-index:1}#ovl{z-index:2}' +
    'html.v3d #ovl .hd{visibility:hidden}#v3row button.on{--b:#1f8b5c;--l:#3cff9a;--d:#0b3d26;background:#1f8b5c}';
  document.head.appendChild(css);
  var at = document.querySelector('#tov .sctl');
  if (at) {
    at.insertAdjacentHTML('afterend', '<h3>🧊 Вид игры</h3><p class="hint" id="v3h"></p><div class="row trow" id="v3row"><button data-v="1">3D</button><button data-v="0">Обычный</button></div>');
    document.querySelectorAll('#v3row button').forEach(function (b) { b.onclick = function () { put(KEY, b.dataset.v); FAILED = ''; b.dataset.v === '1' ? on() : off(); }; });
  }
  function ui() {
    document.querySelectorAll('#v3row button').forEach(function (b) { b.classList.toggle('on', (b.dataset.v === '1') === ON); });
    var h = document.getElementById('v3h'); if (h) h.textContent = FAILED || 'Очки, подарки и правила одинаковые в обоих видах. Переключать можно прямо во время матча.';
  }

  var glc, R, S, cam, C = {}, SC = null; /* SC — сцена конкретной игры: {build, sync} */
  function off(why) { ON = false; if (why) FAILED = why; document.documentElement.classList.remove('v3d'); if (GW) resize(); ui(); }
  function on() {
    if (READY) { ON = true; document.documentElement.classList.add('v3d'); C.key = ''; ui(); return; }
    ui();
    import('/lib/three.module.min.js').then(function (m) {
      T = m; init(); READY = true; if (get(KEY) !== '0') on(); else ui();
    }).catch(function (e) { console.error('3D:', e); off('⚠ 3D на этом устройстве не запустилось — включён обычный вид.'); });
  }

  /* ---------- помощники ---------- */
  var MC = {};
  function mat(c, o) { /* материал по цвету (общий) */
    var k = c + JSON.stringify(o || 0); if (MC[k]) return MC[k];
    var p = { color: c, roughness: .55, metalness: 0 }; for (var x in o || {}) p[x] = o[x]; return MC[k] = new T.MeshStandardMaterial(p);
  }
  function halo(c, a) { /* мягкое пятно света на земле или воде */
    var k = 'h' + c + a, t = C.halo || (C.halo = ctex(canv(128, 128, function (q) { var g = q.createRadialGradient(64, 64, 4, 64, 64, 63); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#999'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); })));
    return MC[k] || (MC[k] = new T.MeshBasicMaterial({ color: c, map: t, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false })); }
  function mesh(g, m, p, sh) { var o = new T.Mesh(g, m); if (sh) o.castShadow = true; (p || S).add(o); return o; }
  function canv(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  function ctex(c, rep) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var GEO = {};
  function geos() {
    GEO.sph = new T.SphereGeometry(1, 20, 14); GEO.sphL = new T.SphereGeometry(1, 32, 24); GEO.low = new T.SphereGeometry(1, 8, 6);
    GEO.cyl = new T.CylinderGeometry(.82, 1, 1, 14, 1, true); GEO.cylC = new T.CylinderGeometry(1, 1, 1, 24); GEO.box = new T.BoxGeometry(1, 1, 1); GEO.pl = new T.PlaneGeometry(1, 1);
    GEO.cone = new T.ConeGeometry(1, 1, 14); GEO.half = new T.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI * .5);
    /* корпус человека: плечи шире талии; phiStart=π — грудь смотрит на середину текстуры */
    GEO.torso = new T.LatheGeometry([[.02, 1], [.34, .985], [.72, .93], [.96, .82], [1, .7], [.94, .45], [.84, .2], [.8, 0]].reverse().map(function (p) { return new T.Vector2(p[0], p[1]); }), 24, PI);
    GEO.hips = new T.LatheGeometry([[.8, 1], [.9, .8], [.98, .5], [.92, .2], [.5, .02], [.02, 0]].reverse().map(function (p) { return new T.Vector2(p[0], p[1]); }), 20, PI);
  }
  var _a, _b, _c, _q, _m, _u;
  function tmp() { _a = new T.Vector3(); _b = new T.Vector3(); _c = new T.Vector3(); _q = new T.Quaternion(); _m = new T.Matrix4(); _u = new T.Vector3(0, 1, 0); }
  /* пул: объекты создаются один раз и переиспользуются каждый кадр */
  function Pool(make) { this.make = make; this.a = []; this.n = 0; }
  Pool.prototype.get = function () { var o = this.a[this.n]; if (!o) { o = this.make(this.n); this.a.push(o); } this.n++; o.visible = true; return o; };
  Pool.prototype.end = function () { for (var i = this.n; i < this.a.length; i++) this.a[i].visible = false; this.n = 0; };

  /* ---------- рендер, свет, камера ---------- */
  function init() {
    glc = document.createElement('canvas'); glc.id = 'gl3'; wrap.insertBefore(glc, wrap.firstChild); if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    R = new T.WebGLRenderer({ canvas: glc, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.LinearToneMapping; R.toneMappingExposure = .82;
    glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); READY = false; off('⚠ Телефон остановил 3D (не хватило памяти) — включён обычный вид. Обновите страницу, чтобы вернуть 3D.'); });
    geos(); tmp(); S = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, 1, 9999);
    /* окружение для бликов: закатное небо и неон */
    var es = new T.Scene(), eb = function (c, x, y, z, a, b, d, k) { var m = new T.Mesh(GEO.box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k || 1) })); m.position.set(x, y, z); m.scale.set(a, b, d); es.add(m); };
    es.background = new T.Color('#3a1a4e'); eb('#ffd0a0', 0, 9, 0, 14, .2, 6, 2.6); eb('#ff5f9a', -10, 3, 2, .2, 5, 12, 1.5); eb('#4fd0ff', 10, 3, 2, .2, 5, 12, 1.5); eb('#ffb070', 0, 2, -10, 16, 4, .2, 1.6); eb('#1a0a26', 0, -6, 0, 30, .2, 30);
    var pg = new T.PMREMGenerator(R); S.environment = pg.fromScene(es, .04).texture; pg.dispose();
    C.hemi = new T.HemisphereLight('#ffd9ec', '#5a3a6a', 1.15); S.add(C.hemi);
    C.sun = new T.DirectionalLight('#fff0d8', 2.5); C.sun.castShadow = true; C.sun.shadow.mapSize.set(1024, 1024); C.sun.shadow.bias = -.0006; C.sun.shadow.normalBias = .6; S.add(C.sun); S.add(C.sun.target);
    C.world = new T.Group(); S.add(C.world); C.act = new T.Group(); S.add(C.act);
    C.figs = new Pool(function () { return new Rig(); }); C.heads = [];
    SC = SCENES[ID]; SC.init && SC.init(); hooks(); ui();
  }
  function scr(y, z) { return -(C.Yh + (y - C.Yh) * (C.D - z) / C.D); } /* высота мира на глубине z, которая видна на экранной высоте y */
  function layout() {
    var w = cv.clientWidth, h = cv.clientHeight, dpr = min(window.QDPR || 2, window.devicePixelRatio || 1, C.low ? 1 : 2), key = [GW, GH, w, h, dpr, cv.offsetLeft, cv.offsetTop, CARS.map(function (c) { return c.c; }).join()].join('|');
    if (key === C.key || !w || !h) return; C.key = key;
    R.setPixelRatio(dpr); R.setSize(w, h, false); glc.style.cssText = 'left:' + cv.offsetLeft + 'px;top:' + cv.offsetTop + 'px;width:' + w + 'px;height:' + h + 'px';
    clear(C.world); C.D = GW * 1.7; if (!RACE) { C.H = Yg - SB; C.Yh = SB + C.H * .2; }
    SC.build(rnd(4242));
  }
  function clear(g) { while (g.children.length) { var o = g.children[0]; g.remove(o); o.traverse(function (x) { if (x.isInstancedMesh) x.dispose(); if (x.geometry && x.geometry.own) x.geometry.dispose(); if (x.material && x.material.own) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); } }
  function own(o) { o.own = true; return o; }
  function sunAt(x, y, z, r) { C.sun.target.position.set(x, y, z); C.sun.position.set(x + r * .7, y + r * 1.9, z + r * 1.15); var c = C.sun.shadow.camera; c.left = -r * 1.25; c.right = r * 1.25; c.top = r * 1.1; c.bottom = -r * 1.1; c.near = r * .2; c.far = r * 5; c.updateProjectionMatrix(); }
  var shakeT = 0;
  function camera(t) { /* сдвинутая перспектива: «окно» z=0 неподвижно, глаз плавно ходит — фон даёт параллакс */
    var D = C.D, ex = GW / 2 + sin(t / 2900) * GW * .2, ey = -C.Yh + sin(t / 4100) * C.H * .05, n = D * .06;
    cam.position.set(ex, ey, D); cam.quaternion.identity(); cam.updateMatrixWorld();
    var k = n / D; cam.projectionMatrix.makePerspective((0 - ex) * k, (GW - ex) * k, (0 - ey) * k, (-GH - ey) * k, n, D * 14); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  /* ---------- человек ---------- */
  function shirtTex(c, num) {
    var k = 'sh' + c + num; if (C[k]) return C[k];
    return C[k] = own(new T.MeshStandardMaterial({ roughness: .7, map: ctex(canv(512, 256, function (g, w, h) {
      g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = shade(c, .72); g.fillRect(0, h * .86, w, h * .14);
      g.fillStyle = '#ffffff'; [.22, .72].forEach(function (x) { g.fillRect(w * x, 0, w * .018, h); g.fillRect(w * (x + .04), 0, w * .018, h); }); g.fillRect(w * .42, 0, w * .16, h * .055);
      if (num) { g.font = '700 110px Oswald,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [0, .5, 1].forEach(function (x) { g.lineWidth = 12; g.strokeStyle = shade(c, .4); g.strokeText(num, w * x, h * .47); g.fillText(num, w * x, h * .47); }); }
    })) }));
  }
  function Rig() { var o = new T.Group(); o.p = {}; C.act.add(o); return o; }
  function part(o, n, g, m) { var x = o.p[n]; if (!x) { x = o.p[n] = new T.Mesh(g, m); x.castShadow = true; o.add(x); } x.visible = true; if (x.material !== m) x.material = m; return x; }
  function seg(o, n, a, b, r, m, r2) { var x = part(o, n, GEO.cyl, m); _b.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); var l = _b.length() || .001; x.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); x.quaternion.setFromUnitVectors(_u, _b.multiplyScalar(-1 / l)); x.scale.set(r, l, r); }
  function ball3(o, n, a, r, m) { var x = part(o, n, GEO.sph, m); x.position.set(a[0], a[1], a[2]); x.scale.setScalar(r); return x; }
  function limb(o, n, J, r1, r2, m1, m2) { seg(o, n + '1', J[1], J[0], r1, m1); ball3(o, n + 'a', J[0], r1 * .98, m1); ball3(o, n + 'b', J[1], r1 * .86, m1); seg(o, n + '2', J[2], J[1], r2, m2); }
  /* придвинуть к зрителю, не меняя картинку (чтобы игрок в прыжке был перед корзиной, а не внутри неё) */
  function front(o, z, x, y, zz, r) { var k = 1 - z / C.D, e = cam.position; if (r == null) { o.position.set(e.x * (1 - k), e.y * (1 - k), C.D * (1 - k)); o.scale.setScalar(k); } else { o.position.set(e.x + (x - e.x) * k, e.y + (y - e.y) * k, C.D + (zz - C.D) * k); o.scale.setScalar(r * k); } }
  function nearZ(i) { return ID === 'gta' && i >= 0 && (SD[i].jump || SD[i].cheer > 0 || (finishing && finishing.w === i)) ? BWT * .75 : 0; }
  /* f — запись вызова figV: палитра P, суставы J, матрица холста */
  function drawFig(f) {
    var o = C.figs.get(), k = f.k, P = f.P, J = f.J, d = f.dir * (f.m[0] < 0 ? -1 : 1), M = f.m, an = f.ang || 0, ca = cos(an), sa = sin(an) * d;
    for (var n in o.p) o.p[n].visible = false; front(o, nearZ(PAL.indexOf(P)));
    var bx = jX(f.x, f.dir, 9, k);
    function pt(jx, jy, z) { var x = jX(f.x, f.dir, jx, k), y = jY(f.y, jy, k), dx = x - bx; if (an) { var zz = z * k; x = bx + dx * ca + zz * sa; z = (-dx * sa + zz * ca) / k; } return [M[0] * x + M[2] * y + M[4], -(M[1] * x + M[3] * y + M[5]), z * k]; }
    /* ближняя рука/нога — к зрителю; плечи развёрнуты вполоборота, чтобы было видно грудь */
    function arm(A, z, s) { return [pt(9 + s, A[0][1] + .5, z), pt(A[1][0] + s * .7 - (z > 0 ? 1 : -1) * .6, A[1][1], z * 1.12), pt(A[2][0], A[2][1], z * .92)]; }
    var af = arm(J.af, 3.5, -.9), ab = arm(J.ab, -3.5, .9), lf = [pt(9.4, 19.6, 1.7), pt(J.lf[1][0], J.lf[1][1], 2), pt(J.lf[2][0], J.lf[2][1], 1.9)], lb = [pt(8.6, 19.6, -1.7), pt(J.lb[1][0], J.lb[1][1], -2), pt(J.lb[2][0], J.lb[2][1], -1.9)];
    var skin = mat(P.skin, { roughness: .6 }), sh = mat(P.sh, { roughness: .7 }), so = mat(P.sock, { roughness: .8 }), st = mat(P.shorts, { roughness: .75 }), bt = mat(P.boot, { roughness: .35 });
    [['af', af], ['ab', ab]].forEach(function (q) { seg(o, q[0] + 's', [(q[1][0][0] * .35 + q[1][1][0] * .65), (q[1][0][1] * .35 + q[1][1][1] * .65), (q[1][0][2] * .35 + q[1][1][2] * .65)], q[1][0], 1.32 * k, sh); ball3(o, q[0] + 'S', q[1][0], 1.38 * k, sh); limb(o, q[0], q[1], .98 * k, .9 * k, skin, skin); ball3(o, q[0] + 'h', q[1][2], 1.12 * k, skin); });
    [['lf', lf], ['lb', lb]].forEach(function (q) {
      var L = q[1], th = P.pants ? st : skin; limb(o, q[0], L, 1.5 * k, 1.22 * k, th, P.pants ? st : so); ball3(o, q[0] + 'c', L[1], 1.3 * k, th);
      if (!P.pants) { seg(o, q[0] + 't', [L[0][0] * .45 + L[1][0] * .55, L[0][1] * .45 + L[1][1] * .55, L[0][2] * .45 + L[1][2] * .55], L[0], 1.85 * k, st); }
      /* ступня перпендикулярна голени */
      _a.set(L[2][0] - L[1][0], L[2][1] - L[1][1], 0).normalize(); var fx = -_a.y * d, fy = _a.x * d; if (an) fx *= ca;
      var b = part(o, q[0] + 'f', GEO.sph, bt); b.position.set(L[2][0] + fx * 1.1 * k + _a.x * .5 * k, L[2][1] + fy * 1.1 * k + _a.y * .5 * k, L[2][2] + (an ? -sa * k : .2 * k)); b.scale.set(2.35 * k, 1.05 * k, 1.25 * k); b.rotation.set(0, an ? an * d : 0, Math.atan2(fy * d, fx * d)); });
    /* корпус */
    var hip = pt(9, 19.2, 0), nk = pt(9, 7.6, 0), s1 = pt(9.9, 9, -3.5), s2 = pt(8.1, 9, 3.5);
    _a.set(nk[0] - hip[0], nk[1] - hip[1], nk[2] - hip[2]); var hgt = _a.length(); _a.multiplyScalar(1 / hgt);
    _b.set(s1[0] - s2[0], s1[1] - s2[1], s1[2] - s2[2]); if (d < 0) _b.negate(); _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _c.crossVectors(_b, _a); _m.makeBasis(_b, _a, _c); _q.setFromRotationMatrix(_m);
    var tr = part(o, 'tor', GEO.torso, shirtTex(P.sh, P.num || '')); tr.position.set(hip[0], hip[1], hip[2]); tr.quaternion.copy(_q); tr.scale.set(4.15 * k, hgt, 2.65 * k);
    var hp = part(o, 'hip', GEO.hips, st); hp.quaternion.copy(_q); hp.scale.set(3.5 * k, 3.9 * k, 2.6 * k); hp.position.set(hip[0] - _a.x * 2.5 * k, hip[1] - _a.y * 2.5 * k, hip[2] - _a.z * 2.5 * k);
    seg(o, 'nk', [nk[0] - _a.x * k, nk[1] - _a.y * k, nk[2]], [nk[0] + _a.x * 1.6 * k, nk[1] + _a.y * 1.6 * k, nk[2]], 1.15 * k, skin);
    if (!P.nohead) { /* голова подающего: лицо, кепка */
      var hc = pt(9.4, 2.6, 0), hs = [['head', GEO.sph, skin, 0, 0, 0, 3, 3.3, 3], ['cap', GEO.half, mat('#ffffff'), 0, .7, 0, 3.25, 3, 3.25], ['vis', GEO.cylC, mat(P.sh), 2.3, .9, .7, 2.4, .35, 2], ['e1', GEO.low, mat('#1a0a14', { roughness: .2 }), 2.35, .1, 1.7, .42, .55, .42], ['e2', GEO.low, mat('#1a0a14', { roughness: .2 }), 2.85, .1, .2, .42, .55, .42], ['nose', GEO.low, skin, 3, -.6, 1, .5, .5, .5]];
      hs.forEach(function (h) { var x = part(o, h[0], h[1], h[2]); x.position.set(hc[0] + h[3] * k * d, hc[1] + h[4] * k, h[5] * k); x.scale.set(h[6] * k, h[7] * k, h[8] * k); x.rotation.set(0, 0, 0); });
    }
  }
  /* голова игрока — шар с фото или номером */
  function headMat(i) {
    var key = CARS[i].c + '|' + (LOGOS[i] || '').length + '|' + (LOGOS[i] || '').slice(-24), h = C.heads[i];
    if (h.key === key && h.ok) return; var im = LOGO_IMG[i] || null; if (LOGOS[i] && !(im && (im.width || im.naturalWidth))) return; h.key = key; h.ok = true;
    var c = canv(1024, 512, function (g) {
      g.fillStyle = CARS[i].c; g.fillRect(0, 0, 1024, 512); var gr = g.createRadialGradient(200, 160, 40, 256, 256, 300); gr.addColorStop(0, CARS[i].c); gr.addColorStop(1, shade(CARS[i].c, .8)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
      if (LOGOS[i]) { g.save(); g.beginPath(); g.arc(256, 256, 236, 0, 7); g.clip(); g.drawImage(im, 20, 20, 472, 472); g.restore(); g.lineWidth = 14; g.strokeStyle = '#fff'; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke(); }
      else { g.font = '700 260px Oswald,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 26; g.strokeStyle = 'rgba(20,7,31,.85)'; g.strokeText(i + 1, 256, 268); g.fillStyle = '#fff'; g.fillText(i + 1, 256, 268); }
    });
    if (h.m.material.map) h.m.material.map.dispose(); h.m.material.map = h.m.material.emissiveMap = ctex(c); h.m.material.emissive.set('#ffffff'); h.m.material.emissiveIntensity = .28; h.m.material.needsUpdate = true;
  }
  function heads(rec) {
    for (var i = 0; i < 2; i++) {
      if (!C.heads[i]) {
        var g = GEO.sphL.clone(), p = g.attributes.position, uv = g.attributes.uv; /* фото проецируется спереди, сзади — цвет команды */
        for (var v = 0; v < p.count; v++) { var z = p.getZ(v); uv.setXY(v, z >= -.02 ? .25 + p.getX(v) * .245 : .75, .5 + p.getY(v) * .49); }
        C.heads[i] = { m: mesh(g, new T.MeshStandardMaterial({ roughness: .4, envMapIntensity: .6 }), C.act, true) };
      }
      headMat(i); var h = C.heads[i], r = rec[i]; h.m.visible = !!(r && r[2] > 2); if (!h.m.visible) continue;
      front(h.m, nearZ(i), r[0] + r[2] / 2, -(r[1] + r[3] / 2), .4 * KP, r[2] * .5); h.m.rotation.set(-.06, (r[4] || 0) + DIR[i] * .28, 0);
    }
  }

  /* ---------- мяч ---------- */
  function ballTex(gold) {
    var P5 = [], f = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, f), V = []; [[0, 1, f], [1, f, 0], [f, 0, 1]].forEach(function (v) { [1, -1].forEach(function (a) { [1, -1].forEach(function (b) { var q = v.slice(), s = [a, b], j = 0; for (var k = 0; k < 3; k++) if (q[k]) q[k] *= s[j++] / n; P5.push(q); }); }); });
    for (var a = 0; a < 12; a++) for (var b = a + 1; b < 12; b++) for (var c = b + 1; c < 12; c++) { var d = function (x, y) { return P5[x][0] * P5[y][0] + P5[x][1] * P5[y][1] + P5[x][2] * P5[y][2]; }; if (d(a, b) > .4 && d(b, c) > .4 && d(a, c) > .4) { var q = [0, 1, 2].map(function (k) { return P5[a][k] + P5[b][k] + P5[c][k]; }), l = Math.hypot(q[0], q[1], q[2]); V.push(q.map(function (x) { return x / l; })); } }
    return ctex(canv(256, 128, function (g, w, h) {
      var id = g.createImageData(w, h), D = id.data, A = gold ? [255, 205, 60] : [250, 250, 255], B = gold ? [150, 70, 10] : [22, 16, 34], M = gold ? [200, 120, 20] : [130, 126, 150];
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var th = (y + .5) / h * PI, ph = x / w * 2 * PI, X = sin(th) * cos(ph), Y = cos(th), Z = sin(th) * sin(ph), p1 = -1, h1 = -1, h2 = -1, k, s;
        for (k = 0; k < 12; k++) { s = P5[k][0] * X + P5[k][1] * Y + P5[k][2] * Z; if (s > p1) p1 = s; } for (k = 0; k < V.length; k++) { s = V[k][0] * X + V[k][1] * Y + V[k][2] * Z; if (s > h1) { h2 = h1; h1 = s; } else if (s > h2) h2 = s; }
        var col = p1 > .935 ? B : h1 - h2 < .022 ? M : A, o = (y * w + x) * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255; }
      g.putImageData(id, 0, 0);
    }));
  }

  /* ---------- общий фон: небо, город, трибуны ---------- */
  function sky() {
    var z = -C.D * 9, q = (C.D - z) / C.D, w = GW * q * 1.7, top = scr(0, z), bot = scr(C.Yh + C.H * .12, z);
    var m = mesh(GEO.pl, own(new T.MeshBasicMaterial({ toneMapped: false, fog: false, map: ctex(canv(512, 512, function (g) {
      var s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#1d0a3a'); s.addColorStop(.3, '#5a1a6a'); s.addColorStop(.6, '#c03a7e'); s.addColorStop(.82, '#ff7f6a'); s.addColorStop(1, '#ffc27a'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
      var r = rnd(77); for (var i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + (r() * .7).toFixed(2) + ')'; g.fillRect(r() * 512, r() * 190, 1.6, 1.6); }
      var gl = g.createRadialGradient(256, 380, 30, 256, 380, 230); gl.addColorStop(0, 'rgba(255,225,150,.9)'); gl.addColorStop(1, 'rgba(255,140,110,0)'); g.fillStyle = gl; g.fillRect(0, 0, 512, 512);
      var sg = g.createLinearGradient(0, 270, 0, 470); sg.addColorStop(0, '#fff2b8'); sg.addColorStop(1, '#ff8f5a'); g.fillStyle = sg; g.beginPath(); g.ellipse(256, 380, 62, 104, 0, 0, 7); g.fill();
      for (i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,190,190,.22)'; g.beginPath(); g.ellipse(r() * 512, 210 + r() * 190, 50 + r() * 70, 3 + r() * 4, 0, 0, 7); g.fill(); }
    })) })), C.world); m.position.set(GW / 2, (top + bot) / 2, z); m.scale.set(w, top - bot + 4, 1);
  }
  function city(R0, z0, topA, topB) {
    var winT = C.winT || (C.winT = [0, 1, 2].map(function (k) { return ctex(canv(64, 128, function (g) { var r = rnd(100 + k * 77); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128); for (var y = 3; y < 126; y += 7) for (var x = 4; x < 60; x += 8) if (r() < .5) { g.fillStyle = ['#ffd68a', '#ff9ac8', '#8ad8ff', '#fff2c8'][Math.floor(r() * 4)]; g.globalAlpha = .4 + r() * .6; g.fillRect(x, y, 4.5, 4); } })); }));
    for (var row = 0; row < 2; row++) {
      var z = z0 * (1 + row * .45), q = (C.D - z) / C.D, W = GW * q * 1.5, x = GW / 2 - W / 2, base = -Yg - 2;
      while (x < GW / 2 + W / 2) { var w = (9 + R0() * 13) * q, mid = 1 - min(1, abs(x + w / 2 - GW / 2) / (W * .28)), sy = SB + C.H * (topA + (topB - topA) * (R0() * .95 - mid * .55)) + row * -C.H * .035, top = scr(sy, z), h = top - base, k = Math.floor(R0() * 3);
        var m = mesh(GEO.box, MC['bld' + k + row] || (MC['bld' + k + row] = new T.MeshStandardMaterial({ color: row ? '#4a1f5e' : '#32123f', roughness: .8, emissive: '#ffffff', emissiveMap: winT[k], emissiveIntensity: row ? .55 : .85 })), C.world);
        m.position.set(x + w / 2, base + h / 2, z - w * .3); m.scale.set(w * .93, h, w * .7);
        if (R0() < .3) { var an = mesh(GEO.box, mat('#ff5f8a', { emissive: '#ff2d6a', emissiveIntensity: 2 }), C.world); an.position.set(x + w / 2, top + q * 2, z); an.scale.set(q * .5, q * 5, q * .5); } x += w; }
    }
  }
  function palm(x, z, sy, R0) {
    var q = (C.D - z) / C.D, base = -Yg, top = scr(sy, z), h = top - base, g = new T.Group(), n = 7, px = 0, r = 1.5 * q, bend = (x < GW / 2 ? 1 : -1) * h * .1, tm = mat('#a0684e', { roughness: .9 }), lm = mat('#1f6a4a', { roughness: .8, side: T.DoubleSide });
    for (var i = 0; i < n; i++) { var a = i / n, b = (i + 1) / n, X = bend * a * a, X2 = bend * b * b, m = new T.Mesh(GEO.cyl, tm); _b.set(X2 - X, h / n, 0); var l = _b.length(); m.position.set((X + X2) / 2, h * (a + b) / 2, 0); m.quaternion.setFromUnitVectors(_u, _b.normalize()); m.scale.set(r * (1.25 - a * .5), l * 1.03, r * (1.25 - a * .5)); g.add(m); }
    if (!GEO.leaf) { var s = 8, pos = [], idx = []; for (i = 0; i <= s; i++) { var u = i / s, y = .28 * sin(u * PI * .75) - u * u * .75, wd = .15 * sin(PI * min(1, u * .92 + .08)); pos.push(u, y - wd * .5, -wd, u, y, 0, u, y - wd * .5, wd); if (i) { var o = (i - 1) * 3; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } } GEO.leaf = new T.BufferGeometry(); GEO.leaf.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); GEO.leaf.setIndex(idx); GEO.leaf.computeVertexNormals(); }
    for (i = 0; i < 9; i++) { var f = new T.Mesh(GEO.leaf, lm); f.position.set(bend, h, 0); f.rotation.y = i / 9 * PI * 2 + R0(); f.scale.setScalar((13 + R0() * 4) * q); g.add(f); }
    g.position.set(x, base, z); C.world.add(g); return g;
  }
  /* трибуна: ступени и живые болельщики (InstancedMesh) */
  function stands(R0, Z, syTop, cols) {
    var rows = 7, q = (C.D + Z) / C.D, W = GW * q * 1.42, y0 = -Yg + 5 * q, y1 = scr(syTop, -Z - rows * 6 * q), run = 6 * q, rise = (y1 - y0) / rows, sp = 6.6 * q, n = Math.floor(W / sp), tot = rows * n, F = [];
    for (var r = 0; r < rows; r++) {
      var y = y0 + r * rise, z = -Z - r * run, s = mesh(GEO.box, mat(r % 2 ? '#5a2a6e' : '#431c56', { roughness: .9 }), C.world); s.position.set(GW / 2, (y - Yg * -1) / 2 - Yg, z - run / 2); s.scale.set(W, max(1, y + Yg), run);
      for (var c = 0; c < n; c++) { if (R0() < .06) continue; var x = GW / 2 - W / 2 + (c + .5 + (r % 2) * .5) * sp, side = cols.length > 2 ? Math.floor(R0() * cols.length) : (x < GW / 2 ? 0 : 1); F.push({ x: x + (R0() - .5) * sp * .3, y: y, z: z - run * .5, p: R0() * 6.28, v: .7 + R0() * .7, up: R0() < .3, c: R0() < .62 ? cols[side] : SHIRTS[Math.floor(R0() * SHIRTS.length)], k: SKIN[Math.floor(R0() * SKIN.length)], h: HAIR[Math.floor(R0() * HAIR.length)] }); }
    }
    var fm = MC.fan || (MC.fan = new T.MeshLambertMaterial({ color: '#ffffff' })), N = F.length, bg = GEO.fanB || (GEO.fanB = new T.CylinderGeometry(.62, .85, 1, 7)), B = new T.InstancedMesh(bg, fm, N), Hd = new T.InstancedMesh(GEO.low, fm, N), Hr = new T.InstancedMesh(GEO.halfL || (GEO.halfL = new T.SphereGeometry(1, 8, 4, 0, PI * 2, 0, PI * .55)), fm, N), A = new T.InstancedMesh(GEO.box, fm, N * 2), col = new T.Color();
    F.forEach(function (f, i) { B.setColorAt(i, col.set(f.c)); Hd.setColorAt(i, col.set(f.k)); Hr.setColorAt(i, col.set(f.h)); A.setColorAt(i * 2, col.set(f.k)); A.setColorAt(i * 2 + 1, col); });
    [B, Hd, Hr, A].forEach(function (m) { m.frustumCulled = false; C.world.add(m); });
    C.fans = { F: F, B: B, Hd: Hd, Hr: Hr, A: A, q: q, f: 0 }; fans(0);
    /* рекламные щиты перед трибуной */
    var led = C.led || (C.led = ctex(canv(1024, 64, function (g) { var w = ['VICE BEACH', 'GIFT LEAGUE', 'NEON NIGHTS', 'OCEAN DRIVE', 'LIVE', 'PALM BAY'], x = 0; g.fillStyle = '#12041d'; g.fillRect(0, 0, 1024, 64); g.font = '700 40px Oswald,Impact,sans-serif'; g.textBaseline = 'middle'; w.forEach(function (s, i) { g.fillStyle = ['#ff5fa2', '#38e1ff', '#ffcf4a'][i % 3]; g.fillText(s, 20 + i * 170, 34, 150); }); }), true));
    var bd = mesh(GEO.box, own(new T.MeshBasicMaterial({ color: '#ffffff' })), C.world); bd.material.map = led; bd.material.own = false; led.repeat.set(3, 1); bd.position.set(GW / 2, -Yg + 3.4 * q, -Z + 3 * q); bd.scale.set(W, 6.4 * q, 1.2 * q);
  }
  var _p, _s, _wc;
  function fans(t) {
    var X = C.fans; if (!X) return; if (t && (X.f++ & 1)) return; /* болельщики обновляются через кадр */ _p = _p || new T.Vector3(); _s = _s || new T.Vector3(); _q.identity(); var q = X.q, H = hype || 0;
    X.F.forEach(function (f, i) { var j = max(0, sin(t / (260 - H * 120) * f.v + f.p)) * (.5 + H * 3.2) * q, y = f.y + j; _s.set(2.3 * q, 5 * q, 1.7 * q); X.B.setMatrixAt(i, _m.compose(_p.set(f.x, y + 2.5 * q, f.z), _q, _s)); _s.setScalar(1.75 * q); X.Hd.setMatrixAt(i, _m.compose(_p.set(f.x, y + 6.5 * q, f.z), _q, _s)); _s.setScalar(1.92 * q); X.Hr.setMatrixAt(i, _m.compose(_p.set(f.x, y + 6.8 * q, f.z - .25 * q), _q, _s));
      var u = f.up || H > .45; for (var s = 0; s < 2; s++) { _s.set(.8 * q, 3.6 * q, .8 * q); X.A.setMatrixAt(i * 2 + s, _m.compose(_p.set(f.x + (s ? 1 : -1) * 2.3 * q, y + (u ? 6.6 : 3) * q, f.z + .3 * q), _q, _s)); } });
    [X.B, X.Hd, X.Hr, X.A].forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
  }
  function floor(m, zn, zf, w) { var o = mesh(GEO.pl, m, C.world); o.rotation.x = -PI / 2; o.position.set(GW / 2, -Yg, (zn + zf) / 2); o.scale.set(w, zn - zf, 1); o.receiveShadow = true; return o; }
  function flat(g, m, x, z, dy) { var o = mesh(g, m, C.world); o.rotation.x = -PI / 2; o.position.set(x, -Yg + (dy || .12), z); o.receiveShadow = true; return o; }
  function lamp(x, z, sy) { var q = (C.D - z) / C.D, top = scr(sy, z), h = top + Yg, m = mesh(GEO.cylC, mat('#6a5a80', { metalness: .6 }), C.world); m.position.set(x, -Yg + h / 2, z); m.scale.set(.7 * q, h, .7 * q); var b = mesh(GEO.box, mat('#fff6d8', { emissive: '#fff0c8', emissiveIntensity: 3 }), C.world); b.position.set(x, top, z); b.scale.set(9 * q, 4 * q, 1.5 * q); b.rotation.x = .3; }

  /* ---------- перехват рисования ---------- */
  var REC = null, O = {};
  function mx(g) { var m = g.getTransform(); return [m.a / RS, m.b / RS, m.c / RS, m.d / RS, m.e / RS, m.f / RS]; }
  function at2(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function wrapFn(n, fn) { if (typeof window[n] !== 'function') return; O[n] = window[n]; window[n] = function () { return REC ? fn.apply(null, arguments) : O[n].apply(null, arguments); }; }
  function hooks() {
    O.draw = window.draw;
    window.draw = function (t) { if (!ON) return O.draw(t); try { frame(t); } catch (e) { console.error('3D:', e); REC = null; off('⚠ В 3D произошла ошибка — включён обычный вид.'); O.draw(t); } };
    if (RACE) return;
    wrapFn('figV', function (g, P, J, x, dir, y, k) { if (g !== ctx) return O.figV(g, P, J, x, dir, y, k); REC.figs.push({ P: P, J: J, x: x, dir: dir, y: y, k: k, m: mx(g) }); });
    wrapFn('shadowE', function () {});
    wrapFn('place', function (el, x, y, w, h) { var i = OV.hd.indexOf(el); if (i >= 0) REC.heads[i] = [x, y, w, h, 0]; else O.place(el, x, y, w, h); });
    SC.hooks && SC.hooks();
  }
  var FPS = { n: 0, t: 0, bad: 0 };
  function frame(t) {
    if (!GW) return; layout(); var g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    if (RACE) SC.draw(t);
    else {
      REC = { figs: [], heads: [], balls: [], bins: [], fish: [], boats: [], txt: [] };
      var bg = BG, cr = CROWD; BG = C.blank || (C.blank = canv(1, 1, function () {})); BG.lw = BG.lh = 1; CROWD = [];
      try { O.draw(t); } finally { BG = bg; CROWD = cr; }
      var rec = REC; REC = null; camera(t); rec.figs.forEach(drawFig); C.figs.end(); SC.sync(t, rec); heads(rec.heads); fans(t); if (C.led) C.led.offset.x = t / 24000 % 1;
    }
    R.render(S, cam);
    /* следим за скоростью: сначала снижаем качество, потом — обычный вид */
    var now = performance.now(); if (!FPS.t || now - FPS.l > 700) { FPS.t = now; FPS.n = 0; } FPS.l = now; FPS.n++;
    if (now - FPS.t > 3000) { var f = FPS.n / (now - FPS.t) * 1000; FPS.t = now; FPS.n = 0; window.V3FPS = f; if (window.V3NOAUTO) return;
      if (f < 34) { if (++FPS.bad === 2 && !C.low) { C.low = true; C.sun.shadow.mapSize.set(512, 512); if (C.sun.shadow.map) { C.sun.shadow.map.dispose(); C.sun.shadow.map = null; } FPS.bad = 0; } else if (f < 20 && FPS.bad >= 3) off('⚠ Телефон не успевает рисовать 3D — включён обычный вид. Можно попробовать снова кнопкой «3D».'); } else FPS.bad = 0; }
  }

  /* ================= СЦЕНЫ ================= */
  var SCENES = {};
  /* ---------- футбол ---------- */
  SCENES.gta = {
    init: function () {
      PAL[0].num = '10'; PAL[1].num = '7'; C.bm = [new T.MeshStandardMaterial({ map: ballTex(false), roughness: .35 }), null, new T.MeshStandardMaterial({ map: ballTex(true), roughness: .22, metalness: .55, emissive: '#5a2a00', emissiveIntensity: .5 })]; C.bm[1] = C.bm[0];
      C.balls = new Pool(function () { return mesh(GEO.sphL, C.bm[0], C.act, true); });
      C.pile = [0, 1].map(function (k) { var m = new T.InstancedMesh(GEO.sph, C.bm[k * 2], 400); m.frustumCulled = false; C.act.add(m); return m; });
    },
    hooks: function () {
      wrapFn('drawBall', function (t, x, y, f) { var r = bR(t); if (t) glow(ctx, x, y, r * 2.4, t === 2 ? '#ffcf4a' : '#38e1ff', .3); REC.balls.push([t, x, y, r, f * .3]); });
      wrapFn('binBack', function () {});
      wrapFn('binFront', function (j) { binPlate(j, binX(j)); });
      wrapFn('figFrontV', function (g, P, back, num, x, y, k) { if (g !== ctx) return O.figFrontV(g, P, back, num, x, y, k); REC.figs.push({ P: P, J: POSES.wind, x: x, dir: DIR[PAL.indexOf(P)] || 1, y: y, k: k, m: mx(g) }); });
      wrapFn('drawPl', function (i, p, x, y) { /* вертушка: настоящий разворот вокруг оси вместо сжатия картинки */
        var J = SD[i].jump, u = J && !J.landed && J.kick && !J.head ? J.t / J.T : 1, spin = u < .42 && !(finishing && finishing.w === i), f = { P: PAL[i], J: spin ? POSES.wind : POSES[p === 'front' || p === 'back' ? 'wind' : p], x: x, dir: DIR[i], y: y, k: KP, m: mx(ctx) };
        if (spin) { f.ang = u / .42 * PI * 2; f.m = [1, 0, 0, 1, 0, 0]; REC.spin = REC.spin || {}; REC.spin[i] = f.ang; } REC.figs.push(f); });
    },
    build: function (r) {
      var D = C.D, Z = D * 1.15, W = GW * 4; sky(); city(r, -D * 2.6, .13, .03); stands(r, Z, SB + C.H * .23, [CARS[0].c, CARS[1].c]); palm(GW * -.42, -D * .95, SB + C.H * .1, r); palm(GW * 1.42, -D * .95, SB + C.H * .1, r); lamp(GW * -.25, -Z * .98, SB + C.H * .08); lamp(GW * 1.25, -Z * .98, SB + C.H * .08);
      var gt = C.grass || (C.grass = ctex(canv(512, 512, function (g) { var q = rnd(9); for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f9a55' : '#268548'; g.fillRect(i * 64, 0, 64, 512); } for (i = 0; i < 9000; i++) { g.fillStyle = q() < .5 ? 'rgba(255,255,190,.07)' : 'rgba(0,30,10,.1)'; g.fillRect(q() * 512, q() * 512, 1.5, 3); } }), true));
      gt.repeat.set(4, 3); floor(MC.gr || (MC.gr = new T.MeshStandardMaterial({ map: gt, roughness: .95, envMapIntensity: .3 })), D * .6, -Z - 10, W);
      var lm = new T.MeshBasicMaterial({ color: '#e8ffe8', transparent: true, opacity: .75 }), cz = -D * .28, ln = function (x, z, w, d) { var o = flat(GEO.pl, lm, x, z, .1); o.scale.set(w, d, 1); };
      own(lm); ln(GW / 2, cz, .9, D * 1.5); ln(GW / 2, -D * .95, W, 2); ln(GW / 2, D * .13, W, .9); var ci = flat(own(new T.RingGeometry(GW * .19, GW * .19 + 1, 64)), lm, GW / 2, cz, .1); flat(own(new T.CircleGeometry(1.8, 20)), lm, GW / 2, cz, .1);
      [[-1], [1]].forEach(function (s) { var x = GW / 2 + s[0] * GW * .56; ln(x, cz, .9, D * .42); ln(x + s[0] * GW * .2, cz - D * .21, GW * .4, 1.4); ln(x + s[0] * GW * .2, cz + D * .21, GW * .4, .9); });
      /* корзины */
      C.bk = [0, 1].map(function (j) {
        var g = new T.Group(), c = CARS[1 - j].c, r0 = BWT / 2, r1 = BWB / 2, h = BHH; g.position.set(PX[j], -BT, 0); C.world.add(g);
        var net = ctex(canv(256, 128, function (q) { q.strokeStyle = lite(c, .55); q.lineWidth = 5; for (var i = -8; i < 24; i++) { q.beginPath(); q.moveTo(i * 16, 0); q.lineTo(i * 16 + 128, 128); q.moveTo(i * 16, 0); q.lineTo(i * 16 - 128, 128); q.stroke(); } }), true); net.repeat.set(2, 1);
        var nm = new T.Mesh(own(new T.CylinderGeometry(r0, r1, h, 32, 1, true)), own(new T.MeshStandardMaterial({ map: net, transparent: true, alphaTest: .25, side: T.DoubleSide, roughness: .4, metalness: .3 }))); nm.position.y = -h / 2; g.add(nm);
        [[0, r0, 1.1, '#f4f2ff', .7], [-h * .52, (r0 + r1) / 2, .7, c, .2], [-h, r1, 1.5, c, .2]].forEach(function (a) { var m = new T.Mesh(own(new T.TorusGeometry(a[1], a[2] * kb * .55, 10, 40)), mat(a[3], { roughness: .25, metalness: a[4], emissive: a[3], emissiveIntensity: .25 })); m.rotation.x = PI / 2; m.position.y = a[0]; m.castShadow = true; g.add(m); });
        var bt = new T.Mesh(GEO.cylC, mat(shade(c, .55))); bt.scale.set(r1, .8 * kb, r1); bt.position.y = -h; bt.castShadow = true; g.add(bt);
        var hk = 7 * kb; [0, 1, 2].forEach(function (k) { var a = k / 3 * PI * 2 + .5, m = new T.Mesh(GEO.cyl, mat('#d8dcef', { metalness: .6 })); _b.set(-cos(a) * r0, hk, -sin(a) * r0); var l = _b.length(); m.position.set(cos(a) * r0 / 2, hk / 2, sin(a) * r0 / 2); m.quaternion.setFromUnitVectors(_u, _b.normalize()); m.scale.set(.3 * kb, l, .3 * kb); g.add(m); });
        var rp = new T.Mesh(GEO.cylC, mat('#d8dcef', { metalness: .6 })), len = BT - hk; rp.scale.set(.32 * kb, len, .32 * kb); rp.position.y = hk + len / 2; g.add(rp); return g;
      });
      sunAt(GW / 2, -Yg + C.H * .25, 0, GW * .72);
    },
    sync: function (t, rec) {
      rec.balls.forEach(function (b) { var m = C.balls.get(); m.material = C.bm[b[0]]; m.position.set(b[1], -b[2], 0); m.scale.setScalar(b[3]); m.rotation.set(.3, .5, -b[4]); }); C.balls.end();
      if (rec.spin) for (var i in rec.spin) if (rec.heads[i]) rec.heads[i][4] = rec.spin[i] * DIR[i];
      var n = [0, 0]; _q.identity(); _p = _p || new T.Vector3(); _s = _s || new T.Vector3();
      for (var j = 0; j < 2; j++) { var o = bins[j].o; C.bk[j].position.x = PX[j] + o; C.bk[j].rotation.z = o * .02;
        PILE[j].forEach(function (b, k) { if (b.d > 0) return; var w = b.t === 2 ? 1 : 0, r = PD[b.t] / 2; if (n[w] >= 400) return; var hw = max(0, (HW[max(0, min(BHH - 1, Math.round(b.cy)))] || 0) - r - kb), zz = Math.sqrt(max(0, hw * hw - b.x * b.x)) * sin(k * 2.4 + b.x) * .95; _q.setFromAxisAngle(_u, k * 1.7); C.pile[w].setMatrixAt(n[w]++, _m.compose(_p.set(PX[j] + o + b.x, -(BT + b.cy), zz), _q, _s.setScalar(r))); }); }
      for (i = 0; i < 2; i++) { C.pile[i].count = n[i]; C.pile[i].instanceMatrix.needsUpdate = true; }
    }
  };

  /* ---------- стена ---------- */
  SCENES.wall = {
    init: function () { PAL[0].num = '1'; PAL[1].num = '2'; },
    hooks: function () { wrapFn('drawWall', function () { var g = ctx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.restore(); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, WALL.x - WW / 2, Yg - WH * .5, WW * 1.1, CARS[0].c, .1 + hype * .15); glow(g, WALL.x + WW / 2, Yg - WH * .5, WW * 1.1, CARS[1].c, .1 + hype * .15); g.restore(); }); },
    build: function (r) {
      var D = C.D, Z = D * 1.15, W = GW * 4; sky(); city(r, -D * 2.6, .13, .03); stands(r, Z, SB + C.H * .23, [CARS[0].c, CARS[1].c]); palm(GW * -.4, -D * .9, SB + C.H * .1, r); palm(GW * 1.4, -D * .9, SB + C.H * .1, r); lamp(GW * -.25, -Z * .98, SB + C.H * .08); lamp(GW * 1.25, -Z * .98, SB + C.H * .08);
      var at = C.asph || (C.asph = ctex(canv(512, 512, function (g) { var q = rnd(5); g.fillStyle = '#5a4668'; g.fillRect(0, 0, 512, 512); for (var i = 0; i < 16000; i++) { g.fillStyle = q() < .5 ? 'rgba(255,230,255,.06)' : 'rgba(10,0,20,.12)'; g.fillRect(q() * 512, q() * 512, 2, 2); } g.strokeStyle = 'rgba(20,5,30,.35)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); }), true)); at.repeat.set(10, 6);
      floor(MC.as || (MC.as = new T.MeshStandardMaterial({ map: at, roughness: .6, envMapIntensity: .5 })), D * .6, -Z - 10, W);
      /* территория каждого игрока — цветной пол, граница едет вместе со стеной */
      var z0 = GW * .2, z1 = -GW * .42; C.ter = [0, 1].map(function (i) { return flat(GEO.pl, own(new T.MeshStandardMaterial({ color: CARS[i].c, transparent: true, opacity: .42, roughness: .35, emissive: CARS[i].c, emissiveIntensity: .18 })), 0, (z0 + z1) / 2, .1); }); C.terD = z0 - z1;
      var hz = C.hz || (C.hz = ctex(canv(128, 32, function (g) { g.fillStyle = '#ffcf2e'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#1a1424'; for (var i = -1; i < 4; i++) { g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 16, 32); g.lineTo(i * 32 + 40, 0); g.lineTo(i * 32 + 24, 0); g.fill(); } }), true)); hz.repeat.set(9, 1);
      [z0, z1].forEach(function (z) { var o = flat(GEO.pl, MC.hzm || (MC.hzm = new T.MeshStandardMaterial({ map: hz, roughness: .6 })), GW / 2, z, .2); o.scale.set(GW * 1.7, 4.5 * KB, 1); });
      /* стена */
      var g = C.wl = new T.Group(), dp = 15 * KB, bh = max(6, WH * .16); C.world.add(g); var a = CARS[0].c, b = CARS[1].c;
      function bx(m, x, y, z, w, h, d) { var o = new T.Mesh(GEO.box, m); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = o.receiveShadow = true; g.add(o); return o; }
      var ft = own(new T.MeshStandardMaterial({ roughness: .35, metalness: .35, map: ctex(canv(128, 512, function (q) { var l = q.createLinearGradient(0, 0, 128, 0); l.addColorStop(0, shade(a, .4)); l.addColorStop(.4, '#2a1238'); l.addColorStop(.6, '#2a1238'); l.addColorStop(1, shade(b, .4)); q.fillStyle = l; q.fillRect(0, 0, 128, 512); q.fillStyle = 'rgba(255,255,255,.1)'; for (var i = 1; i < 7; i++) q.fillRect(0, i * 73, 128, 3); q.font = '700 104px Oswald,Impact,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 12; q.strokeStyle = '#3a0a2a'; q.fillStyle = '#ffe27a'; [['V', 110], ['S', 215]].forEach(function (s) { q.strokeText(s[0], 64, s[1]); q.fillText(s[0], 64, s[1]); }); q.font = '700 70px sans-serif'; q.fillStyle = a; q.fillText('◀', 64, 330); q.fillStyle = b; q.fillText('▶', 64, 420); })) })), sd = function (c) { return mat(shade(c, .42), { roughness: .35, metalness: .4 }); };
      var body = new T.Mesh(GEO.box, [sd(b), sd(a), mat('#cfc8dc', { metalness: .6 }), ft, ft, ft]); body.position.y = bh + (WH - bh) / 2; body.scale.set(WW * .84, WH - bh, dp); body.castShadow = true; g.add(body);
      for (var k = 1; k < 5; k++) [[-1, a], [1, b]].forEach(function (s) { bx(mat('#b7aec8', { metalness: .7, roughness: .3 }), s[0] * WW * .43, bh + (WH - bh) * k / 5, 0, WW * .06, WH * .018, dp * .96); });
      [[-1, a], [1, b]].forEach(function (s) { [-1, 1].forEach(function (z) { bx(mat(s[1], { emissive: s[1], emissiveIntensity: 2.2 }), s[0] * WW * .43, bh + (WH - bh) / 2, z * dp * .5, WW * .09, WH - bh, WW * .09); }); });
      bx(mat('#d9d3e6', { roughness: .8 }), 0, bh * .3, 0, WW * 1.4, bh * .6, dp * 1.15); bx(mat('#c6bfd6', { roughness: .8 }), 0, bh * .75, 0, WW * 1.1, bh * .5, dp * 1.08); var hs = bx(MC.hz2 || (MC.hz2 = new T.MeshStandardMaterial({ map: ctex(C.hz.image), roughness: .5 })), 0, bh * .32, dp * .58, WW * 1.36, bh * .34, .5);
      C.bcn = bx(own(new T.MeshStandardMaterial({ color: '#ffb14a', emissive: '#ff8a1a', emissiveIntensity: 3 })), 0, WH + WW * .12, 0, WW * .34, WW * .24, WW * .34); C.bl = new T.PointLight('#ff9a3c', 0, GW * .8, 1.2); C.bl.position.y = WH + WW * .4; g.add(C.bl);
      sunAt(GW / 2, -Yg + C.H * .25, 0, GW * .72);
    },
    sync: function (t, rec) {
      var x = WALL.x + (WALL.shk > 0 ? (Math.random() - .5) * WALL.shk * 3 * KB : 0); C.wl.position.set(x, -Yg, 0); C.wl.rotation.z = -WALL.tilt;
      var o = Math.floor(t / 280) & 1; C.bcn.material.emissiveIntensity = o ? 3.5 : .3; C.bl.intensity = o ? GW * 1.2 : 0;
      var l = -GW * .35, r = GW * 1.35; [[l, x], [x, r]].forEach(function (q, i) { var m = C.ter[i], w = max(.01, q[1] - q[0]); m.position.x = (q[0] + q[1]) / 2; m.scale.set(w, C.terD, 1); });
    }
  };

  /* ---------- рыбалка ---------- */
  function shapeGeo(pts, d) { var s = new T.Shape(); pts.forEach(function (p, i) { i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]); }); var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
  function makeFish(t) { /* длина 1, нос к +x */
    var c = FPAL[t], h = t === 2 ? .24 : t === 1 ? .36 : .28, g = new T.Group(), bg = new T.SphereGeometry(1, 24, 16), p = bg.attributes.position, cl = [], A = new T.Color(c.top), B = new T.Color(c.mid), D = new T.Color(c.bel), q = new T.Color();
    for (var i = 0; i < p.count; i++) { var y = p.getY(i), x = p.getX(i); q.copy(y > 0 ? B : B).lerp(y > 0 ? A : D, min(1, abs(y) * 1.5)); if (t === 0 && y > .1 && sin(x * 22) > .55) q.multiplyScalar(.45); if (t === 1 && y > -.2 && sin(x * 17) * sin(y * 13) > .5) q.set('#ff5f9a'); cl.push(q.r, q.g, q.b); var tp = x < 0 ? 1 - .45 * x * x : 1 - .12 * x; p.setY(i, y * tp); p.setZ(i, p.getZ(i) * tp); }
    bg.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); bg.computeVertexNormals(); var m = new T.Mesh(bg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: t === 2 ? .6 : .3 })); m.scale.set(.44, h, h * .52); m.castShadow = true; g.add(m);
    var fm = mat(t === 2 ? '#ff6a4a' : c.fin, { side: T.DoubleSide, roughness: .4 }), tm = mat(c.fin, { roughness: .4 }), tail = new T.Group(); tail.position.x = -.4; var tg = new T.Mesh(shapeGeo([[.04, .03], [-.2, h * .95], [-.13, 0], [-.2, -h * .95], [.04, -.03]], .025), tm); tail.add(tg); g.add(tail); g.tail = tail;
    g.add(new T.Mesh(shapeGeo(t === 2 ? [[-.18, h * .7], [-.08, h * 2], [.2, h * 1.6], [.25, h * .7]] : [[-.16, h * .75], [-.03, h * 1.4], [.15, h * .75]], .02), fm));
    [1, -1].forEach(function (s) { var f = new T.Mesh(shapeGeo([[0, 0], [-.16, -h * .7], [-.03, -h * .25]], .015), fm); f.position.set(.1, -h * .1, s * h * .45); f.rotation.x = -s * .7; g.add(f); var e = new T.Mesh(GEO.sph, mat('#ffffff', { roughness: .1 })); e.position.set(.29, h * .22, s * h * .36); e.scale.setScalar(.042); g.add(e); var pu = new T.Mesh(GEO.sph, mat('#14071f', { roughness: .1 })); pu.position.set(.3, h * .22, s * h * .42); pu.scale.setScalar(.027); g.add(pu); });
    if (t === 2) { var sp = new T.Mesh(GEO.cone, mat('#ffe27a', { metalness: .6, roughness: .25 })); sp.rotation.z = -PI / 2; sp.position.set(.56, -.01, 0); sp.scale.set(.035, .34, .035); g.add(sp); }
    var o = new T.Group(); o.add(g); o.b = g; C.act.add(o); return o;
  }
  function loft(st, ring, close) { /* st: сечения по x; ring(s) → точки [y,z] */
    var pos = [], idx = [], n = 0, uv = []; st.forEach(function (s, i) { var r = ring(s); n = r.length; r.forEach(function (p, k) { pos.push(s.x, p[0], p[1]); uv.push(i / (st.length - 1), k / (n - 1)); }); if (i) for (var k = 0; k < n - 1; k++) { var a = (i - 1) * n + k, b = i * n + k; idx.push(a, b, a + 1, a + 1, b, b + 1); } });
    if (close) [0, st.length - 1].forEach(function (i) { for (var k = 1; k < n - 2; k++) { var a = i * n; i ? idx.push(a, a + k + 1, a + k) : idx.push(a, a + k, a + k + 1); } });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return own(g);
  }
  function makeBoat(i) { /* нос к +x, y=0 — вода; единица = KB */
    var g = new T.Group(), c = CARS[i].c, st = [], N = 16; for (var k = 0; k <= N; k++) { var u = k / N, x = -17 + u * 36.5, b = u < .5 ? 1 : Math.sqrt(max(0, 1 - Math.pow((u - .5) / .5, 2.3))), top = 7 + Math.pow(max(0, u - .55) / .45, 1.6) * 3.4, kl = -3 + Math.pow(max(0, u - .6) / .4, 2) * 7; st.push({ x: x, w: 6.6 * max(.03, b), t: top, k: kl }); }
    var ring = function (s) { return [[s.t, -s.w], [s.t * .6 + s.k * .4, -s.w * 1.0], [s.t * .25 + s.k * .75, -s.w * .82], [s.k, -s.w * .25], [s.k, s.w * .25], [s.t * .25 + s.k * .75, s.w * .82], [s.t * .6 + s.k * .4, s.w * 1.0], [s.t, s.w]]; };
    var tx = ctex(canv(32, 256, function (q) { q.fillStyle = '#f8f5ff'; q.fillRect(0, 0, 32, 256); [0, 1].forEach(function (s) { var Y = function (a, h, cl) { q.fillStyle = cl; q.fillRect(0, s ? 256 - a - h : a, 32, h); }; Y(0, 9, '#ffffff'); Y(20, 26, c); Y(48, 5, '#ffcf4a'); Y(56, 72, '#34164a'); }); }));
    var h = new T.Mesh(loft(st, ring, true), own(new T.MeshStandardMaterial({ map: tx, roughness: .22, metalness: .1, side: T.DoubleSide }))); h.castShadow = h.receiveShadow = true; g.add(h);
    var dk = new T.Mesh(loft(st.slice(0, 15), function (s) { return [[2.2, -s.w * .9], [2.2, s.w * .9]]; }), mat('#c89a6a', { roughness: .7, side: T.DoubleSide })); dk.receiveShadow = true; g.add(dk);
    var rl = new T.Mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(st.map(function (s) { return new T.Vector3(s.x, s.t + .2, s.w); }).concat(st.slice().reverse().map(function (s) { return new T.Vector3(s.x, s.t + .2, -s.w); }))), 60, .45, 6, true)), mat('#ffffff', { roughness: .3, metalness: .3 })); g.add(rl);
    function bx(m, x, y, z, a, b, d, r) { var o = new T.Mesh(GEO.box, m); o.position.set(x, y, z); o.scale.set(a, b, d); if (r) o.rotation.z = r; o.castShadow = true; g.add(o); return o; }
    bx(mat('#f2ecfa'), 8, 6.2, 0, 7, 3, 9.4, .06); var gl = bx(own(new T.MeshStandardMaterial({ color: '#7ae0ff', transparent: true, opacity: .45, roughness: .05, metalness: .3 })), 5.6, 10, 0, .4, 5, 9, -.45); gl.castShadow = false;
    bx(mat('#ffffff'), -9.5, 3.4, 0, 4.4, 1.6, 9, 0); bx(mat('#2a1a36', { roughness: .3 }), -19, 8.2, 0, 4, 5.4, 4.2); bx(mat(c, { emissive: c, emissiveIntensity: .3 }), -19, 8.8, 0, 4.2, 1, 4.4); bx(mat('#3a2a48'), -18.6, 1, 0, 1.5, 9, 1.5);
    var ul = new T.Mesh(GEO.pl, halo(c, .6)); ul.rotation.x = -PI / 2; ul.scale.set(60, 30, 1); ul.position.y = .35; g.under = ul; g.add(ul);
    var o = new T.Group(); o.add(g); o.b = g; C.world.add(o); return o;
  }
  SCENES.fish = {
    init: function () {
      C.fish = [0, 1, 2].map(function (t) { return new Pool(function () { return makeFish(t); }); });
      C.ring = new Pool(function () { var m = mesh(GEO.wr || (GEO.wr = new T.RingGeometry(.86, 1, 48)), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }), C.act); m.rotation.x = -PI / 2; return m; });
      C.line = new Pool(function () { var o = new T.Group(); o.s = []; for (var i = 0; i < 12; i++) { var m = new T.Mesh(GEO.cylC, mat('#fff')); o.add(m); o.s.push(m); } C.act.add(o); return o; });
      C.bob = new Pool(function () { var o = new T.Group(), a = new T.Mesh(GEO.sph, mat('#ffffff')), b = new T.Mesh(GEO.half, mat('#ff3d6e')); b.scale.setScalar(1.05); o.add(a); o.add(b); C.act.add(o); return o; });
      C.arm = new Pool(function () { return mesh(GEO.cyl, mat(SKIN[0]), C.act, true); });
    },
    hooks: function () {
      wrapFn('fishV', function (g, x, y, L, a, t, f, w) { if (g !== ctx) return O.fishV(g, x, y, L, a, t, f, w); var m = mx(g), p = at2(m, x, y), d = (f || 1) * (m[0] < 0 ? -1 : 1), r = Math.atan2(m[1], m[0]); if (m[0] < 0) { r = Math.atan2(-m[1], -m[0]); a = -a; } REC.fish.push({ x: p[0], y: p[1], L: L, a: r + a, t: t, d: d, w: w || 0, z: REC.fz || 0, al: g.globalAlpha }); });
      wrapFn('drawWater', function () {}); wrapFn('drawWave', function () {});
      wrapFn('drawBoat', function (i, t) {
        var B = BOATS[i], g = ctx; if (!B || B.x == null) return; var T0 = boatT(i, t), H = drawFisher(i, t, T0); REC.boats[i] = { T: T0, s: B.sink };
        g.save(); g.translate(T0.x, T0.y); g.rotate(T0.r); g.scale(T0.d, 1); B.pile.forEach(function (p, k) { REC.fz = sin(k * 2.7 + 1) * 3.4 * KB; fishV(g, p.lx, p.ly - 1.2 * KB, FLEN[p.tier] * KB * .85, p.a, p.tier, p.f, sin(t / 180 + p.lx) * .15); }); REC.fz = 0; g.restore();
        if (H && !(FIN && FIN.w === i && FIN.hitT >= 0)) rod(i, t, T0, H); else if (H) { var best = 0; B.pile.forEach(function (p) { best = max(best, p.tier); }); var hp = toW(T0, H.hand[0], H.hand[1] - 2 * KP); fishV(g, hp[0], hp[1], FLEN[best] * KB, sin(t / 200) * .15, best, -T0.d, sin(t / 70)); }
        if (B.cnt > 0 && B.sink < .3) REC.txt.push(['🐟' + B.cnt, toW(T0, BL * .02, -2.2 * KB)]);
      });
      wrapFn('drawSwimmer', function (i, t) {
        if (i === 0) { var g = ctx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.restore(); REC.txt.forEach(function (x) { txtV(g, x[0], x[1][0], x[1][1], max(6, 4.2 * KB), '#ffffff', 'center', 'rgba(10,2,20,.8)'); }); }
        var P = PL[i]; if (P.swim) { var X = P.swim.x, w = sin(t / 120), y = Yg - 4 * KP + sin(t / 260) * 1.2 * KP; REC.arms = REC.arms || []; REC.arms.push([X - 3 * KP, Yg, X - 6.5 * KP, Yg - 7 * KP + w * 3 * KP], [X + 3 * KP, Yg, X + 6.5 * KP, Yg - 7 * KP - w * 3 * KP]); place(OV.hd[i], X - 5.5 * KP, y - 5.5 * KP, 11 * KP, 11 * KP); return; }
        O.drawSwimmer(i, t); });
    },
    build: function (r) {
      var D = C.D, W = GW * 9; C.Yh = SB + C.H * .16; sky(); city(r, -D * 3.6, .17, .05); palm(GW * -.75, -D * 1.6, SB + C.H * .1, r); palm(GW * 1.75, -D * 1.6, SB + C.H * .1, r); C.fans = null;
      var Zp = D * 2.1; stands(r, Zp, SB + C.H * .2, [CARS[0].c, CARS[1].c]); /* набережная со зрителями */
      C.wu = { t: { value: 0 }, a: { value: new T.Color(CARS[0].c) }, b: { value: new T.Color(CARS[1].c) }, gw: { value: GW }, k: { value: KB }, bx: { value: new T.Vector2(PX[0], PX[1]) }, wv: { value: new T.Vector3(0, 0, 0) }, eye: { value: cam.position } };
      var wm = own(new T.ShaderMaterial({ uniforms: C.wu, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: 'precision highp float;varying vec3 p;uniform float t,gw,k;uniform vec3 a,b,eye;uniform vec2 bx;' +
          'float h(vec2 q){q+=vec2(sin(q.y*.31+t*.3),cos(q.x*.27-t*.25))*1.3;return sin(q.x*.9+t*1.1)*.5+sin(q.y*1.3-t*1.4+q.x*.4)*.35+sin((q.x+q.y)*2.3+t*2.1)*.18+sin((q.x*1.7-q.y*2.9)-t*2.6)*.12;}' +
          'void main(){vec3 v=normalize(eye-p);float ds=length(eye-p);vec2 q=p.xz/(k*3.2);float e=.12;float f=clamp(1.-ds/(gw*7.),0.,1.);vec3 n=normalize(vec3((h(q)-h(q+vec2(e,0.)))*1.1*f,1.,(h(q)-h(q+vec2(0.,e)))*1.1*f));' +
          'float fr=pow(1.-max(dot(n,v),0.),3.);vec3 r=reflect(-v,n);vec3 sk=mix(vec3(1.,.55,.4),vec3(.42,.12,.5),clamp(r.y*1.9,0.,1.));vec3 deep=mix(vec3(.02,.12,.27),vec3(.05,.36,.50),clamp(h(q)*.5+.5,0.,1.));vec3 c=mix(deep,sk,clamp(fr*.6+.04,0.,.62));' +
          'float sx=abs(p.x-gw*.5)/(gw*.22+ds*.06);c+=vec3(1.,.72,.42)*exp(-sx*sx)*smoothstep(.62,1.,n.x*4.+.75+n.z*2.)*.55;' +
          'c+=vec3(1.)*smoothstep(.985,1.,dot(r,normalize(vec3(.35,.72,-.6))))*.8;' +
          'float d1=length(vec2(p.x-bx.x,p.z*1.5))/(k*26.),d2=length(vec2(p.x-bx.y,p.z*1.5))/(k*26.);c+=a*exp(-d1*d1)*.34+b*exp(-d2*d2)*.34;' +
          'c=mix(c,vec3(.95,.45,.45),clamp((ds-gw*2.5)/(gw*7.),0.,.5));gl_FragColor=vec4(pow(c,vec3(.88)),1.);}' }));
      var w = floor(wm, D * .75, -Zp + 1, W); w.receiveShadow = false;
      C.boats = [makeBoat(0), makeBoat(1)];
      /* волна: гребень плавно сходит на нет к краям, по верху — пена */
      var cv2 = new T.SplineCurve([[-46, 0], [-32, 2.5], [-17, 8.5], [-5, 14], [3, 15], [7.5, 12.4], [6.6, 9.6], [4.4, 8], [4.2, 5], [6, 2], [10, 0]].map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(40), WL = 34, NZ = 24, vp = [], vi = [], vc = [], cc = new T.Color();
      for (var zi = 0; zi <= NZ; zi++) { var zu = zi / NZ * 2 - 1, tp = Math.pow(max(0, 1 - zu * zu), .6); cv2.forEach(function (p, k) { vp.push(p.x * (.55 + .45 * tp) - (1 - tp) * 10, p.y * tp - .3, zu * WL); cc.set('#1668a0').lerp(_wc || (_wc = new T.Color('#9ff2ff')), min(1, p.y * tp / 14)); vc.push(cc.r, cc.g, cc.b); if (zi && k) { var a = (zi - 1) * 41 + k - 1, b = zi * 41 + k - 1; vi.push(a, b, a + 1, a + 1, b, b + 1); } }); }
      var wg = own(new T.BufferGeometry()); wg.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); wg.setAttribute('color', new T.Float32BufferAttribute(vc, 3)); wg.setIndex(vi); wg.computeVertexNormals();
      C.wv = mesh(wg, own(new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .93, roughness: .14, side: T.DoubleSide, emissive: '#0a4a70', emissiveIntensity: .4 })), C.world);
      for (var fi = 0; fi < 46; fi++) { var fu = r() * 1.8 - .9, ft2 = Math.pow(1 - fu * fu, .6), fb = new T.Mesh(GEO.low, mat('#ffffff', { roughness: .9 })); fb.position.set((2 + r() * 6) * (.55 + .45 * ft2) - (1 - ft2) * 10, (15 - r() * 2.2) * ft2, fu * WL); fb.scale.setScalar(.7 + r() * 1.3); C.wv.add(fb); }
      sunAt(GW / 2, -Yg + C.H * .15, 0, GW * .72);
    },
    sync: function (t, rec) {
      C.wu.t.value = t / 1000 % 1000;
      for (var i = 0; i < 2; i++) { var b = rec.boats[i], o = C.boats[i]; o.visible = !!b; if (!b) continue; o.position.set(b.T.x, -b.T.y, 0); o.rotation.z = -b.T.r; o.b.rotation.y = 0; o.scale.set(KB * b.T.d, KB, KB); o.b.under.visible = b.s < .2; C.wu.bx.value[i ? 'y' : 'x'] = b.T.x; }
      rec.fish.forEach(function (f) { var m = C.fish[f.t].get(), low = f.al < .9; m.position.set(f.x, -f.y + (low ? f.L * .16 : 0), f.z); m.rotation.set(0, 0, -f.a); m.scale.set(f.L * f.d, f.L, f.L); m.b.rotation.y = sin(f.w) * .15; m.b.tail.rotation.y = sin(f.w * 1.5) * .6; });
      C.fish.forEach(function (p) { p.end(); });
      rings.forEach(function (r) { if (r.t < 0) return; var u = r.t / .8, q = (2 + u * (10 + r.big * 9)) * KP, m = C.ring.get(); m.position.set(r.x, -Yg + .5, 0); m.scale.setScalar(q); m.material.color.set(r.c); m.material.opacity = max(0, .8 * (1 - u)); }); C.ring.end();
      (rec.lines || []).forEach(function (l) { var o = C.line.get(); for (var k = 0; k < 12; k++) { var a = qb(l, k / 12), b2 = qb(l, (k + 1) / 12), m = o.s[k]; _b.set(b2[0] - a[0], -(b2[1] - a[1]), 0); var len = _b.length() || .01, w = l.r * (l.tp ? 1 - k / 15 : 1); m.position.set((a[0] + b2[0]) / 2, -(a[1] + b2[1]) / 2, l.z); m.quaternion.setFromUnitVectors(_u, _b.multiplyScalar(1 / len)); m.scale.set(w, len * 1.04, w); m.material = mat(l.c); } }); C.line.end();
      (rec.bob || []).forEach(function (b) { var o = C.bob.get(); o.position.set(b[0], -b[1], b[2]); o.scale.setScalar(1.6 * KP); o.rotation.z = sin(t / 300) * .2; }); C.bob.end();
      (rec.arms || []).forEach(function (a) { var m = C.arm.get(); _b.set(a[2] - a[0], a[1] - a[3], 0); var l = _b.length(); m.position.set((a[0] + a[2]) / 2, -(a[1] + a[3]) / 2, 0); m.quaternion.setFromUnitVectors(_u, _b.normalize()); m.scale.set(1.1 * KP, l, 1.1 * KP); }); C.arm.end();
      var w = WAVE; C.wv.visible = !!(w && w.h > 0); if (C.wv.visible) { C.wv.position.set(w.x, -Yg, 0); C.wv.scale.set(w.d * KB, max(.05, w.h) * KB, KB); }
    }
  };
  function qb(l, u) { var v = 1 - u; return [v * v * l.a[0] + 2 * v * u * l.b[0] + u * u * l.e[0], v * v * l.a[1] + 2 * v * u * l.b[1] + u * u * l.e[1]]; }
  /* удочка и леска — те же расчёты, что в обычном виде (drawRod), но линии объёмные */
  function rod(i, t, T0, H) {
    var c = SD[i].cur, k = KP, ten = 0, lift = 0; if (c) { if (c.ph === 'bite') ten = .35; else if (c.ph === 'fight') { ten = .6 + c.tier * .2 + sin(t / (50 + c.tier * 10)) * .12; lift = .25 + c.tier * .1; } else if (c.ph === 'fly') { ten = .25; lift = .45; } } if (H.standing) { ten = 0; lift = .6; }
    var a = .62 + lift, RL = 24 * k, h = H.hand, bx = h[0] - cos(a) * 4 * k, by = h[1] + sin(a) * 4 * k, tx = h[0] + cos(a) * RL, ty = h[1] - sin(a) * RL, bd = ten * RL * .32, W0 = toW(T0, bx, by), Wc = toW(T0, (bx + tx) / 2 + bd * .35, (by + ty) / 2 - bd * .15), Wt = toW(T0, tx + bd * .55, ty + bd * .9), z = 2.6 * k;
    REC.lines = REC.lines || []; REC.bob = REC.bob || []; REC.lines.push({ a: W0, b: Wc, e: Wt, r: .55 * k, c: '#c98a4a', z: z, tp: 1 }); if (H.standing && !(c && c.ph === 'fly')) return;
    var ex, ey, sag; if (c && c.ph === 'fly') { var f = flyPos(i, c); ex = f[0]; ey = f[1]; sag = 0; } else { var dp = c && c.ph === 'bite' ? 2.2 * k : c && c.ph === 'fight' ? (1.6 + sin(t / 45) * 1.2) * k * (1 + c.tier * .4) : sin(t / 500 + i) * .35 * k; ex = bobX(i); ey = Yg + dp; sag = c ? 0 : 6 * k; REC.bob.push([ex, ey - .4 * k, z]); }
    REC.lines.push({ a: Wt, b: [(Wt[0] + ex) / 2, min(Yg - .3 * k, max(Wt[1], ey) + sag - (c ? 0 : 8 * k))], e: [ex, ey], r: .13 * k, c: '#ffffff', z: z });
  }

  /* ---------- гонка ---------- */
  var RC = { P: .56, F: 24 };
  function gnd(x, y) { /* точка дороги, которая видна в точке холста (x,y) */
    _a.set(x / GW * 2 - 1, 1 - y / GH * 2, .5).unproject(cam).sub(cam.position); var k = -cam.position.y / _a.y; return [cam.position.x + _a.x * k, cam.position.z + _a.z * k, k * _a.length()]; }
  function makeCar(i) { /* длина 50, нос к +x, y=0 — дорога */
    var g = new T.Group(), c = CARS[i].c, pm = own(new T.MeshPhysicalMaterial({ color: c, roughness: .32, metalness: .15, clearcoat: 1, clearcoatRoughness: .06 })), dk = mat('#17101f', { roughness: .4 }), gls = mat('#0d1420', { roughness: .04, metalness: .6 });
    /* низкий клин: x, полуширина, низ, верх */
    var st = [[-25, 9.4, 4.2, 9.2], [-23.5, 10.4, 2.6, 10.2], [-18, 10.9, 2, 10.7], [-11, 10.9, 1.8, 10.4], [-4, 10.2, 1.7, 9.4], [5, 10, 1.7, 8.7], [12, 10.5, 1.7, 8.3], [18, 10.4, 1.7, 7], [22.5, 9.4, 1.8, 5.2], [25, 7.4, 2.2, 3.8]].map(function (s) { return { x: s[0], w: s[1], b: s[2], t: s[3] }; });
    var ring = function (s) { var h = s.t - s.b, w = s.w; return [[s.b, w * .92], [s.b + h * .3, w], [s.b + h * .62, w * .97], [s.b + h * .86, w * .86], [s.t, w * .62], [s.t + h * .03, 0], [s.t, -w * .62], [s.b + h * .86, -w * .86], [s.b + h * .62, -w * .97], [s.b + h * .3, -w], [s.b, -w * .92], [s.b, w * .92]]; };
    var bd = new T.Mesh(loft(st, ring, true), pm); pm.side = T.DoubleSide; bd.castShadow = true; g.add(bd);
    var cs = [[-17, 7, 10], [-12, 7.2, 13.2], [-6, 7, 15.2], [0, 6.8, 15], [6, 7.4, 12], [12, 8, 8.2]].map(function (s) { return { x: s[0], w: s[1], t: s[2] }; }), cab = new T.Mesh(loft(cs, function (s) { return [[8, s.w * 1.12], [8 + (s.t - 8) * .55, s.w * .98], [s.t - .5, s.w * .74], [s.t, s.w * .45], [s.t, -s.w * .45], [s.t - .5, -s.w * .74], [8 + (s.t - 8) * .55, -s.w * .98], [8, -s.w * 1.12]]; }, true), gls); cab.castShadow = true; g.add(cab);
    var rs = [[-13.5, 5.3, 12.9], [-9, 5.5, 14.6], [-5, 5.4, 15.5], [0, 5.3, 15.3], [2, 5.2, 14.4]].map(function (s) { return { x: s[0], w: s[1], t: s[2] }; }), roof = new T.Mesh(loft(rs, function (s) { return [[s.t - .5, s.w], [s.t + .22, s.w * .6], [s.t + .22, -s.w * .6], [s.t - .5, -s.w]]; }, true), pm); g.add(roof);
    function bx(m, x, y, z, a, b, d, r) { var o = new T.Mesh(GEO.box, m); o.position.set(x, y, z); o.scale.set(a, b, d); if (r) o.rotation.z = r; g.add(o); return o; }
    [-7.5, 7.5].forEach(function (z) { bx(dk, -21.5, 12.4, z, 2, 4.4, .7); }); var sp = bx(pm, -22.5, 14.8, 0, 5, .7, 21, .1); sp.castShadow = true; bx(dk, 20, 1.6, 0, 11, .6, 19); bx(dk, -22, 2.4, 0, 6, 1.6, 17); [-1, 1].forEach(function (s) { bx(dk, 0, 2, s * 10.4, 22, 1.4, 1); bx(dk, -8.5, 6.6, s * 10.7, 5, 2.4, .8, .3); });
    var hl = mat('#ffffff', { emissive: '#fff6d8', emissiveIntensity: 4 }), tl = mat('#ff2a3a', { emissive: '#ff1a2a', emissiveIntensity: 3 }); [-1, 1].forEach(function (s) { bx(hl, 21.4, 5.6, s * 7.2, 3.4, .8, 2.8, -.35); }); bx(tl, -25, 7.8, 0, .6, 1.1, 17);
    g.wh = []; [[-15.5, 5.1], [15, 4.8]].forEach(function (w) { [-1, 1].forEach(function (s) { var W = new T.Group(); W.position.set(w[0], w[1], s * 9.7); var ty = new T.Mesh(GEO.cylC, mat('#120c18', { roughness: .85 })); ty.rotation.x = PI / 2; ty.scale.set(w[1], 3.6, w[1]); ty.castShadow = true; W.add(ty); var rm = new T.Mesh(GEO.cylC, mat('#4a4258', { metalness: .3, roughness: .4 })); rm.rotation.x = PI / 2; rm.scale.set(w[1] * .68, 3.8, w[1] * .68); W.add(rm); for (var k = 0; k < 5; k++) { var q = new T.Mesh(GEO.box, mat('#f2eefa', { metalness: .1, roughness: .3 })); q.scale.set(w[1] * 1.28, .8, 4); q.rotation.z = k * PI / 5; W.add(q); } g.add(W); g.wh.push(W); }); });
    /* номер на крыше и на боку */
    var nt = own(new T.MeshBasicMaterial({ transparent: true, toneMapped: false, map: ctex(canv(128, 128, function (q) { q.fillStyle = '#fff'; q.beginPath(); q.arc(64, 64, 60, 0, 7); q.fill(); q.fillStyle = '#14071f'; q.font = '700 88px Oswald,Impact,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(i + 1, 64, 70); })), polygonOffset: true, polygonOffsetFactor: -4 })); var n1 = new T.Mesh(GEO.pl, nt); n1.scale.set(6.4, 6.4, 1); n1.position.set(-2, 6.1, 10.75); g.add(n1); var n2 = new T.Mesh(GEO.pl, nt); n2.rotation.x = -PI / 2; n2.scale.set(7.4, 7.4, 1); n2.position.set(-5, 15.95, 0); g.add(n2);
    var ug = new T.Mesh(GEO.pl, halo(c, .8)); ug.rotation.x = -PI / 2; ug.scale.set(74, 38, 1); ug.position.y = .3; g.add(ug);
    /* свет фар на дороге */
    var bt = C.beam || (C.beam = ctex(canv(256, 128, function (q) { q.fillStyle = '#000'; q.fillRect(0, 0, 256, 128); q.filter = 'blur(5px)'; var l = q.createLinearGradient(0, 0, 250, 0); l.addColorStop(0, 'rgba(255,240,205,.75)'); l.addColorStop(.5, 'rgba(255,235,195,.22)'); l.addColorStop(1, 'rgba(255,235,195,0)'); q.fillStyle = l; q.beginPath(); q.moveTo(0, 42); q.lineTo(250, 10); q.lineTo(250, 118); q.lineTo(0, 86); q.fill(); })));
    var bm = new T.Mesh(GEO.pl, MC.beam || (MC.beam = new T.MeshBasicMaterial({ map: bt, transparent: true, blending: T.AdditiveBlending, depthWrite: false }))); bm.rotation.x = -PI / 2; bm.scale.set(56, 36, 1); bm.position.set(51, .35, 0); g.add(bm);
    /* пламя */
    g.fl = []; [-4.5, 4.5].forEach(function (z) { [['#ff7a2a', 1], ['#fff0b0', .5]].forEach(function (a) { var f = new T.Mesh(GEO.cone, own(new T.MeshBasicMaterial({ color: a[0], transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }))); f.rotation.z = PI / 2; f.position.set(-26, 5, z); f.w = a[1]; f.ho = a[0]; g.add(f); g.fl.push(f); }); });
    C.world.add(g); return g;
  }
  SCENES.racegta = {
    build: function (r) {
      /* камера сверху-сбоку: полосы дороги совпадают с полосами обычного вида */
      var d = GH / 2 / Math.tan(RC.F * PI / 360); cam.fov = RC.F; cam.aspect = GW / GH; cam.near = d * .1; cam.far = d * 6; cam.position.set(GW / 2, d * sin(RC.P), d * cos(RC.P)); cam.lookAt(GW / 2, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); C.dist = d; C.base = cam.position.clone();
      var zt = gnd(GW / 2, Y.track)[1], zb = gnd(GW / 2, Y.bot)[1], zz = gnd(GW / 2, GH)[1], W = GW * 3; C.zt = zt; C.zb = zb;
      var at = C.rd || (C.rd = ctex(canv(512, 512, function (g) { var q = rnd(3); g.fillStyle = '#453d52'; g.fillRect(0, 0, 512, 512); for (var i = 0; i < 15000; i++) { g.fillStyle = q() < .5 ? 'rgba(255,235,255,.07)' : 'rgba(10,0,20,.16)'; g.fillRect(q() * 512, q() * 512, 2 + q() * 5, 1.5); } for (i = 0; i < 16; i++) { g.fillStyle = 'rgba(10,2,18,.16)'; g.fillRect(q() * 512, q() * 512, 60 + q() * 180, 5); } }), true)); at.repeat.set(W / 90, (zb - zt) / 90);
      function strip(m, z0, z1, y) { var o = mesh(GEO.pl, m, C.world); o.rotation.x = -PI / 2; o.position.set(GW / 2, y || 0, (z0 + z1) / 2); o.scale.set(W, z1 - z0, 1); o.receiveShadow = true; return o; }
      strip(MC.rdm || (MC.rdm = new T.MeshStandardMaterial({ map: at, roughness: .55, envMapIntensity: .6 })), zt, zb);
      var cb = C.cb || (C.cb = ctex(canv(64, 8, function (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#ff3d8b'; g.fillRect(0, 0, 32, 8); }), true)); cb.repeat.set(W / 22, 1); var cw = (zb - zt) * .022, cm = MC.cbm || (MC.cbm = new T.MeshStandardMaterial({ map: cb, roughness: .5 }));
      [[zt - cw, zt], [zb, zb + cw]].forEach(function (z) { var o = mesh(GEO.box, cm, C.world); o.position.set(GW / 2, .6, (z[0] + z[1]) / 2); o.scale.set(W, 1.6, cw); o.receiveShadow = true; }); strip(mat('#6a4a78', { roughness: .9 }), zb + cw, zz + 200, -.2); strip(mat('#5a3a6a', { roughness: .9 }), zt - 900, zt - cw, -.2);
      /* пунктир между полосами едет навстречу */
      var ds = C.ds || (C.ds = ctex(canv(64, 4, function (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 36, 4); }), true)); ds.repeat.set(W / 40, 1); C.dsm = own(new T.MeshBasicMaterial({ map: ds, transparent: true, opacity: .8 })); C.dsm.own = false;
      for (var i = 1; i < NC; i++) { var z = gnd(GW / 2, Y.track + i * L)[1]; strip(C.dsm, z - .7, z + .7, .15); }
      /* ограждение, пальмы и дома вдоль дальнего края */
      var bz = zt - cw - 6, br = mesh(GEO.box, mat('#efeaf6', { roughness: .6 }), C.world); br.position.set(GW / 2, 3, bz); br.scale.set(W, 6, 2); br.castShadow = true; var nb = mesh(GEO.box, mat('#38e1ff', { emissive: '#38e1ff', emissiveIntensity: 2 }), C.world); nb.position.set(GW / 2, 6.4, bz); nb.scale.set(W, .8, 2.2);
      C.scn = []; C.scW = 0; var wt = C.winR || (C.winR = ctex(canv(64, 64, function (g) { var q = rnd(8); for (var y = 4; y < 60; y += 10) for (var x = 4; x < 60; x += 10) { g.fillStyle = q() < .6 ? ['#ffd68a', '#ff9ac8', '#8ad8ff'][Math.floor(q() * 3)] : '#1a0a26'; g.fillRect(x, y, 6, 6); } }))), sl = 58, n = Math.ceil(W / sl) + 1; C.scW = n * sl;
      for (i = 0; i < n; i++) { var g = new T.Group(); C.world.add(g); g.x0 = i * sl; C.scn.push(g); var h = 26 + r() * 40, b = new T.Mesh(GEO.box, MC['rb' + i % 4] || (MC['rb' + i % 4] = new T.MeshStandardMaterial({ color: ['#c0508a', '#4a6ac0', '#c07a4a', '#7a4ac0'][i % 4], roughness: .8, emissive: '#ffffff', emissiveMap: wt, emissiveIntensity: .8 }))); b.position.set(0, h / 2, bz - 46); b.scale.set(44, h, 34); g.add(b); var tk = new T.Mesh(GEO.cyl, mat('#6a3a4a')); tk.position.set(28, 11, bz - 13); tk.scale.set(1.3, 22, 1.3); tk.castShadow = true; g.add(tk);
        for (var k = 0; k < 7; k++) { var lf = new T.Mesh(leafGeo(), mat('#1f7a52', { roughness: .8, side: T.DoubleSide })); lf.position.set(28, 22, bz - 13); lf.rotation.y = k / 7 * PI * 2; lf.scale.setScalar(13); g.add(lf); } }
      C.cars = []; for (i = 0; i < NC; i++) C.cars.push(makeCar(i));
      /* финиш: клетка на дороге и арка */
      var fg = C.fin = new T.Group(); C.world.add(fg); var ck = C.ck || (C.ck = ctex(canv(64, 64, function (g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#14071f'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); }), true)); ck.magFilter = T.NearestFilter; ck.repeat.set(1, (zb - zt) / 12); var fl = new T.Mesh(GEO.pl, MC.ckm || (MC.ckm = new T.MeshStandardMaterial({ map: ck, roughness: .5 }))); fl.rotation.x = -PI / 2; fl.position.set(0, .25, 0); fl.scale.set(12, zb - zt, 1); fl.receiveShadow = true; fg.add(fl);
      C.finS = fl; var am = mat('#ff3d8b', { emissive: '#ff3d8b', emissiveIntensity: .7 }); [-1, 1].forEach(function (k) { var p = new T.Mesh(GEO.cylC, am); p.position.set(0, 7, k * ((zb - zt) / 2 + cw)); p.scale.set(1.6, 14, 1.6); p.castShadow = true; fg.add(p); });
      C.hemi.intensity = 1.2; sunAt(GW / 2, 0, (zt + zb) / 2, GW * .72); C.run = 0; C.lt = 0;
    },
    draw: function (t) {
      var g = ctx, i, dt = C.lt ? min(.1, (t - C.lt) / 1000) : 0; C.lt = t; g.setTransform(RS, 0, 0, RS, 0, 0);
      var k = CK / 1, sway = sin(t / 3100) * .5; C.run += (fs ? 1.25 : 1) * 150 * dt;
      C.rd.offset.x = C.run / 90 % 1; C.cb.offset.x = C.run / 22 % 1; C.ds.offset.x = C.run / 40 % 1;
      C.scn.forEach(function (q) { q.position.x = GW / 2 - C.scW / 2 + (((q.x0 - C.run) % C.scW) + C.scW) % C.scW; });
      for (i = 0; i < NC; i++) {
        var o = C.cars[i], x = LM + 2 + carX[i], yb = carBase(i), p = gnd(x + 25 * CK, yb - 5 * CK), s = CK * Math.pow(p[2] / C.dist, .9), b = boost[i] > 0 && !fs, su = superB[i] > 0 && !fs;
        o.position.set(p[0], (b ? sin(t / 45 + i) * .25 : sin(t / 170 + i * 2) * .08) * CK, p[1]); o.scale.setScalar(s); o.rotation.set(sin(t / 600 + i) * .012, (slotT[i] - slotY[i]) * -.12 + sway * .01, b ? .03 : 0);
        o.wh.forEach(function (w) { w.rotation.z = -laneOff[i] / (5 * CK); });
        var pw = fs ? .3 : su ? 1.5 : b ? .55 + min(.5, flameP[i] / 1500) : .13; o.fl.forEach(function (f) { var l = 24 * pw * f.w * (.8 + Math.random() * .4); f.position.x = -25 - l / 2; f.scale.set(1.9 * f.w * (.6 + pw * .55), l, 1.9 * f.w * (.6 + pw * .55)); f.material.color.set(su ? (f.w < 1 ? '#ffffff' : '#ffc02a') : f.ho); });
      }
      C.fin.visible = !!fs; if (fs) { var fa = gnd(LM + 4 + fs.lx, Y.track), fb = gnd(LM + 4 + fs.lx, Y.bot); C.fin.position.set((fa[0] + fb[0]) / 2, 0, (fa[1] + fb[1]) / 2); C.fin.rotation.y = Math.atan2(fb[0] - fa[0], fb[1] - fa[1]); }
      hud(g, t);
    }
  };
  function leafGeo() { if (GEO.leaf) return GEO.leaf; var s = 8, pos = [], idx = []; for (var i = 0; i <= s; i++) { var u = i / s, y = .28 * sin(u * PI * .75) - u * u * .75, w = .15 * sin(PI * min(1, u * .92 + .08)); pos.push(u, y - w * .5, -w, u, y, 0, u, y - w * .5, w); if (i) { var o = (i - 1) * 3; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } } var g = GEO.leaf = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  /* табло, фото, короны, очки гонки — тот же код, что в обычном виде */
  function hud(g, t) {
    drawProgress(g, t); var i, lead = ranking()[0], ord = bySlot(), u = CK; g.save(); g.beginPath(); g.rect(0, Y.prog + 18, GW, GH - Y.prog - 18); g.clip();
    ord.forEach(function (i) { var x = LM + 2 + carX[i], yb = carBase(i), HS = 11 * u, hx = x + 22 * u - HS / 2, hy = yb - 24 * u - HS * .55, has = !!LOGO_I[i];
      if (has) { g.save(); glow(g, hx + HS / 2, hy + HS / 2, HS / 2 + 6, CARS[i].c, .9); g.fillStyle = CARS[i].c; g.beginPath(); g.arc(hx + HS / 2, hy + HS / 2, HS / 2 + .9, 0, 6.2832); g.fill(); g.restore(); photo(g, i, hx, hy, HS, true); g.strokeStyle = '#fff'; g.lineWidth = .5; g.beginPath(); g.arc(hx + HS / 2, hy + HS / 2, HS / 2, 0, 6.2832); g.stroke(); }
      if (pts[lead] > 0 && i === lead) crown(g, hx + HS / 2, (has ? hy - 3.2 : yb - 23 * u) + sin(t / 250) * .8, 7); });
    g.restore();
    pops.forEach(function (p) { var sz = (p.big ? 12 : 9) * PPF, px0 = LM + 2 + carX[p.i] + 16 * u, py = carBase(p.i) - 21 * u - sz * .25 - p.t * 16; if (p.t >= 1.2) return; var a = p.t < .9 ? 1 : max(0, 1 - (p.t - .9) / .3), c = p.big ? ((Math.floor(p.t * 12) & 1) ? '#ffffff' : '#ffcf4a') : '#ffffff', sc = 1 + max(0, .25 - p.t) * 1.6; g.save(); g.globalAlpha = a; g.translate(px0, py); g.scale(sc, sc); var ix = 0; if (p.ic) { g.drawImage(p.ic, -1, -sz * .78, sz * 1.55, sz * 1.55); ix = sz * 1.65; } txtV(g, p.s, ix, 0, sz, c, 'left'); g.restore(); if (p.nk) { g.save(); g.globalAlpha = a; drawTag(g, p.nk, px0 - 1, py + sz * .85, 5.2 * (.55 + .45 * PPF)); g.restore(); } });
    drawPanel(g, t, ord); if (fs && !fs.shown && (Math.floor(t / 250) & 1)) { g.save(); g.shadowColor = '#ff3d8b'; g.shadowBlur = 10 * RS; txtV(g, 'FINISH!', LM + RUN / 2, Y.track + L * .5, min(22, L * .7), '#ffcf4a', 'center'); g.restore(); }
  }

  window.V3D = { on: on, off: off, info: function () { return R.info.render; }, isOn: function () { return ON; } };
  if (get(KEY) === '0') ui(); else on();
})();
