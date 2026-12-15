/* Self: a wall where things accumulate.
 *
 * Data:   sources.json lists the Google Docs (read live each visit, with
 *         snapshot.json as fallback), hand-added fragments, and images.
 *         self-parse.js splits doc text into fragments without changing a word.
 * Layout: one seed per browser session (sessionStorage, or ?seed=123 to
 *         reproduce). Same seed, same wall. "drift" picks a new seed.
 * Memory: localStorage remembers what has been on your wall and when, so
 *         rarely seen and long-unseen fragments surface more often.
 *
 * Nothing here edits or stores the writing itself. Every fragment is also
 * listed, legibly, in the plain reading section under the wall.
 */
(function () {
  'use strict';
  var P = window.SelfParse;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var room = document.getElementById('self-room');
  var stage = document.getElementById('self-stage');
  var statusEl = document.getElementById('self-status');
  var driftBtn = document.getElementById('self-drift');
  var plainEl = document.getElementById('self-plain-list');
  var plainNote = document.getElementById('self-plain-source');

  var FRAGS = [], BYID = {}, ECHO = {}, IMAGES = [], DOCS = [];
  var seed, rnd, W, H, SCALE, MOBILE;
  var placed = {};        // id -> {el, x, y, r, size, depth}
  var layers = {};
  var lifted = null, uid = 0, echoTurn = {};

  /* ---------------- randomness ---------------- */
  function mulberry(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rf() { return rnd(); }
  function rr(a, b) { return a + rnd() * (b - a); }
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function chance(p) { return rnd() < p; }
  function gauss() { var u = 1 - rnd(), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function wpick(obj) {
    var tot = 0, k; for (k in obj) tot += obj[k];
    var x = rnd() * tot; for (k in obj) { x -= obj[k]; if (x <= 0) return k; }
    return k;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function initSeed() {
    var q = new URLSearchParams(location.search).get('seed');
    if (q && /^\d{1,9}$/.test(q)) return +q;
    try { var s = sessionStorage.getItem('selfSeed'); if (s && /^\d{1,9}$/.test(s)) return +s; } catch (e) {}
    return newSeed();
  }
  function newSeed() {
    var n = Math.floor(Math.random() * 999999999);
    try { sessionStorage.setItem('selfSeed', String(n)); } catch (e) {}
    return n;
  }

  /* ---------------- memory of what has been seen ---------------- */
  var SEEN = {};
  try { SEEN = JSON.parse(localStorage.getItem('selfSeen') || '{}') || {}; } catch (e) { SEEN = {}; }
  function markSeen(ids) {
    var now = Date.now();
    ids.forEach(function (id) { var s = SEEN[id] || [0, 0]; SEEN[id] = [Math.min(s[0] + 1, 999), now]; });
    var keys = Object.keys(SEEN);
    if (keys.length > 3000) keys.sort(function (a, b) { return SEEN[a][1] - SEEN[b][1]; }).slice(0, keys.length - 3000).forEach(function (k) { delete SEEN[k]; });
    try { localStorage.setItem('selfSeen', JSON.stringify(SEEN)); } catch (e) {}
  }
  function rarity(f) {
    var s = SEEN[f.id];
    if (!s) return 1.6;
    var days = (Date.now() - s[1]) / 864e5;
    return (1 / Math.pow(1 + s[0], 0.75)) * (days > 10 ? 1.8 : 1);
  }

  /* ---------------- dom helpers ---------------- */
  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function fmt(n) { return Math.round(n * 10) / 10; }

  /* ---------------- the hands ---------------- */
  var HANDS = {
    apple:    { f: "'Homemade Apple'", s: [14, 26], cw: .72, lh: 1.9 },
    reenie:   { f: "'Reenie Beanie'", s: [24, 46], cw: .36, lh: 1.0 },
    salt:     { f: "'Rock Salt'", s: [14, 32], cw: .8, lh: 1.7 },
    nothing:  { f: "'Nothing You Could Do'", s: [15, 27], cw: .62, lh: 1.75 },
    caveat:   { f: "'Caveat'", s: [22, 40], cw: .42, lh: 1.12 },
    zeyada:   { f: "'Zeyada'", s: [20, 36], cw: .42, lh: 1.05 },
    aurore:   { f: "'La Belle Aurore'", s: [18, 32], cw: .6, lh: 1.5 },
    pinyon:   { f: "'Pinyon Script'", s: [24, 56], cw: .5, lh: 1.25 },
    school:   { f: "'Schoolbell'", s: [16, 28], cw: .5, lh: 1.35 },
    marker:   { f: "'Permanent Marker'", s: [22, 80], cw: .56, lh: 1.1 },
    shadows:  { f: "'Shadows Into Light'", s: [18, 32], cw: .42, lh: 1.25 },
    cedar:    { f: "'Cedarville Cursive'", s: [11, 16], cw: .6, lh: 1.45 },
    mansalva: { f: "'Mansalva'", s: [22, 62], cw: .48, lh: 1.15 },
    gloria:   { f: "'Gloria Hallelujah'", s: [13, 23], cw: .6, lh: 1.6 },
    rainbow:  { f: "'Over the Rainbow'", s: [16, 27], cw: .55, lh: 1.4 },
    kalam:    { f: "'Kalam'", s: [10, 14], cw: .5, lh: 1.4, wt: 300 },
    jmadh:    { f: "'Just Me Again Down Here'", s: [20, 38], cw: .42, lh: 1.1 },
    grace:    { f: "'Covered By Your Grace'", s: [18, 38], cw: .42, lh: 1.15 },
    delafield:{ f: "'Mrs Saint Delafield'", s: [30, 70], cw: .42, lh: 1.2 },
    sedgwick: { f: "'Sedgwick Ave Display'", s: [34, 110], cw: .45, lh: 1.0 },
    sunrise:  { f: "'Waiting for the Sunrise'", s: [14, 25], cw: .55, lh: 1.45 }
  };
  var HAND_KEYS = Object.keys(HANDS);
  var SACRED = /\b(god|heaven|hell|souls?|sacred|om|abyss|spirit|angels?|buddha|jesus|wisdom|witness|silence|pray\w*|chakra|faith|ego)\b/i;
  var RAW = /\b(fuck\w*|muthafucka|bitch|nigga|shit)\b|[A-Z]{4,}/;

  function pickHand(f, treat) {
    var t = f.text, len = t.length, w = {};
    function add(k, v) { w[k] = (w[k] || 0) + v; }
    HAND_KEYS.forEach(function (k) { add(k, .6); });
    if (treat === 'cramped' || treat === 'whisper') return wpick({ cedar: 5, kalam: 5, gloria: 1.5, sunrise: 1 });
    if (len <= 28) { add('marker', 5); add('sedgwick', 3); add('delafield', 3); add('mansalva', 4); add('pinyon', 3); add('salt', 3); add('reenie', 3); add('jmadh', 2); add('grace', 2); }
    else if (f.kind === 'verse') { add('reenie', 4); add('apple', 3); add('nothing', 3); add('caveat', 3); add('shadows', 3); add('gloria', 2); add('kalam', 2); add('cedar', 1.5); add('jmadh', 3); add('sunrise', 2); add('school', 2); add('aurore', 2); add('zeyada', 1.5); add('rainbow', 2); add('grace', 2); }
    else { add('caveat', 3); add('nothing', 3); add('aurore', 3); add('apple', 3); add('shadows', 3); add('reenie', 3); add('school', 2); add('grace', 3); add('pinyon', 1.5); add('salt', 1.5); }
    if (/\?/.test(t)) { add('shadows', 3); add('grace', 3); add('rainbow', 2); }
    if (SACRED.test(t)) { add('pinyon', 4); add('delafield', 2); add('aurore', 3); add('cedar', 2); }
    if (RAW.test(t)) { add('salt', 4); add('marker', 4); add('sedgwick', 2); add('mansalva', 2); }
    if (len > 60) { w.sedgwick = .1; w.delafield = .3; w.marker = Math.min(w.marker, 1); }
    return wpick(w);
  }

  /* inks: dark on plaster, chalk and metal on soot */
  var INK_LIGHT = ['#1d2340', '#2a2622', '#2a2622', '#3b3530', '#7a1f16', '#3d5a4a', '#4b2a6b', '#0d0d0d', '#5a4a3a', '#8c4a1e', '#1a3a6a'];
  var INK_DARK = ['#e8e1d2', '#d9cfb8', '#efe9dc', '#c9a45a', '#9fb7a8', '#c98a45', '#b9c2d6', '#d46a4a', '#a9a198'];
  function ink(depth, surface) {
    if (surface === 'black' || surface === 'blue') return pick(INK_DARK);
    if (surface) return pick(INK_LIGHT);
    if (depth < .4) return pick(INK_LIGHT);
    if (depth > .56) return pick(INK_DARK);
    return chance((depth - .4) / .16) ? pick(INK_DARK) : pick(INK_LIGHT);
  }
  function markInk(depth) {
    if (depth > .55) return pick(['#e8e1d2', '#cfc6b4', '#b88a4a', '#9fb7a8', '#c25b3f', '#8d8a85']);
    return pick(['#1a1816', '#2a2622', '#3b3530', '#6e1c12', '#1d2340', '#55504a', '#7a1f16']);
  }

  function rotation() {
    var x = rf();
    if (x < .52) return rr(-6, 6);
    if (x < .77) return rr(-26, 26);
    if (x < .88) return (chance(.5) ? 1 : -1) * rr(40, 100);
    if (x < .95) return rr(168, 192);
    return (chance(.5) ? 90 : -90) + rr(-4, 4);
  }

  /* ---------------- torn edges ---------------- */
  function torn(sides, depthPct) {
    var pts = [], d = depthPct || 3, i, n;
    function j(on) { return on ? rr(0, d) : rr(0, .6); }
    n = ri(6, 11); for (i = 0; i <= n; i++) pts.push((i / n * 100) + '% ' + fmt(j(sides.t)) + '%');
    n = ri(4, 8);  for (i = 1; i <= n; i++) pts.push(fmt(100 - j(sides.r)) + '% ' + (i / n * 100) + '%');
    n = ri(6, 11); for (i = n - 1; i >= 0; i--) pts.push((i / n * 100) + '% ' + fmt(100 - j(sides.b)) + '%');
    n = ri(4, 8);  for (i = n - 1; i >= 1; i--) pts.push(fmt(j(sides.l)) + '% ' + (i / n * 100) + '%');
    return 'polygon(' + pts.join(',') + ')';
  }
  function shard(k, jag) {
    var pts = [], a0 = rr(0, 6.28);
    for (var i = 0; i < k; i++) {
      var a = a0 + i / k * 6.283 + rr(-.3, .3), r = rr(1 - jag, 1) * 50;
      pts.push(fmt(50 + Math.cos(a) * r) + '% ' + fmt(50 + Math.sin(a) * r) + '%');
    }
    return 'polygon(' + pts.join(',') + ')';
  }

  /* ---------------- words ---------------- */
  function norm(tok) {
    return tok.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-zÀ-ɏ]+|[^a-zÀ-ɏ']+$/g, '').replace(/'s$/, '').replace(/'$/, '');
  }
  function appendWords(parent, line, opt) {
    line.split(/(\s+)/).forEach(function (tok, i) {
      if (!tok) return;
      if (/^\s+$/.test(tok)) { parent.appendChild(document.createTextNode(tok)); return; }
      var s = el('span', 'w', parent);
      s.textContent = tok;
      var key = norm(tok);
      if (ECHO[key]) { s.classList.add('echo'); s.dataset.w = key; }
      if (opt.mixed) {
        var h = HANDS[pick(HAND_KEYS)];
        s.style.fontFamily = h.f;
        s.style.fontSize = fmt(opt.size * rr(.55, 1.9)) + 'px';
        if (chance(.25)) s.style.color = pick(opt.inks);
      }
      if (opt.stair) {
        s.style.display = 'inline-block';
        s.style.transform = 'translateY(' + fmt(opt.step * opt.wi++) + 'px) rotate(' + fmt(rr(-8, 8)) + 'deg)';
      }
      if (opt.accent === key && !opt.accented) {
        opt.accented = true;
        s.style.fontFamily = HANDS[pick(['marker', 'pinyon', 'salt', 'mansalva', 'delafield'])].f;
        s.style.fontSize = fmt(opt.size * rr(1.5, 2.6)) + 'px';
        s.style.color = pick(['#7a1f16', '#b22222', '#4b2a6b', '#c98a45']);
      }
    });
  }

  /* ---------------- fragments ---------------- */
  function chooseTreat(f) {
    var len = f.text.length, lines = f.text.split('\n').length;
    if (f.kind === 'tape') return 'tape';
    if (f.kind === 'label') return 'label';
    if (lines === 1) {
      if (len <= 28) return wpick({ big: 4, arc: 1.2, circle: 1, repeat: .8, mixed: 1.4, vertical: .9, plain: 1, stair: .5 });
      if (len <= 110) return wpick({ wrap: 3.6, arc: 1.1, wave: 1.4, spiral: len > 45 ? .8 : 0, vertical: .5, stair: .5, mixed: .5, whisper: 1, plain: .8 });
      return wpick({ wrap: 5, cramped: 2.4, spiral: 1.3, whisper: .6 });
    }
    return wpick({ lines: 4.5, block: 3.6, cramped: 1.2, whisper: .4 });
  }

  function chooseSurface(treat, depth) {
    if (treat === 'block' || (treat === 'wrap' && chance(.35)) || (treat === 'cramped' && chance(.5)) || (treat === 'lines' && chance(.12))) {
      var w = { ruled: 2, tracing: 1.6, kraft: 1.4, black: depth > .45 ? 2.5 : .7, receipt: treat === 'cramped' ? 3 : .8, graph: 1, napkin: 1.2, blue: .5, photo: .6 };
      return wpick(w);
    }
    return null;
  }

  function renderFragment(f, x, y, opts) {
    opts = opts || {};
    var depth = y / H;
    var treat = opts.treat || chooseTreat(f);
    if (treat === 'tape') return renderTape(f, x, y);
    var hk = opts.hand || pickHand(f, treat);
    var hand = HANDS[hk];
    var surface = opts.noSurface ? null : (treat === 'label' ? pick(['kraft', 'photo', 'napkin', 'ruled']) : chooseSurface(treat, depth));
    var len = f.text.length;
    var sz = hand.s[0] + (hand.s[1] - hand.s[0]) * Math.pow(rf(), len > 80 ? 2.2 : .8);
    if (treat === 'big') sz *= rr(1.25, 2.4);
    if (treat === 'label') sz = Math.max(sz, 26);
    if (treat === 'whisper') sz = rr(7.5, 10.5);
    if (treat === 'cramped') sz = Math.min(sz, rr(9.5, 13));
    if (opts.giant) sz = rr(150, 250);
    sz *= SCALE;
    var r = opts.r != null ? opts.r : rotation();
    var color = opts.color || ink(depth, surface);
    var node = el('div', 'f f--' + treat);
    node.dataset.id = f.id;
    node.style.left = Math.round(x) + 'px';
    node.style.top = Math.round(y) + 'px';
    node.style.fontFamily = hand.f;
    if (hand.wt) node.style.fontWeight = hand.wt;
    node.style.fontSize = fmt(sz) + 'px';
    node.style.color = color;
    node.style.setProperty('--lh', hand.lh);
    node.style.setProperty('--r', fmt(r) + 'deg');
    node.style.zIndex = opts.z != null ? opts.z : ri(10, 420);
    var op = treat === 'whisper' ? rr(.16, .34) : chance(.16) ? rr(.32, .6) : rr(.78, 1);
    if (opts.opacity != null) op = opts.opacity;
    node.style.opacity = fmt(op);
    if (chance(.1) && !surface && treat !== 'whisper') node.style.filter = 'blur(' + fmt(rr(.3, .8)) + 'px)';
    if (opts.ghost) node.classList.add('f--ghost');

    if (surface) {
      node.dataset.surface = surface;
      node.classList.add('s-' + surface);
      node.style.setProperty('--pad', Math.round(rr(10, 24) * SCALE) + 'px ' + Math.round(rr(12, 30) * SCALE) + 'px');
      node.style.setProperty('--rule', fmt(sz * hand.lh) + 'px');
      node.style.clipPath = torn({ t: chance(.6), r: chance(.35), b: chance(.6), l: chance(.25) }, surface === 'receipt' ? 2 : 3.5);
      node.style.boxShadow = '0 ' + ri(1, 4) + 'px ' + ri(2, 10) + 'px rgba(0,0,0,.' + ri(15, 40) + ')';
    }

    var inks = surface ? INK_LIGHT : (depth > .5 ? INK_DARK : INK_LIGHT);
    var wordsInFrag = P.words(f.text).filter(function (w) { return ECHO[w]; });
    var accent = chance(.1) && wordsInFrag.length ? pick(wordsInFrag) : null;
    var lines = f.text.split('\n');
    var opt = { size: sz, inks: inks, mixed: treat === 'mixed', accent: accent };

    if (treat === 'arc' || treat === 'circle' || treat === 'wave' || treat === 'spiral') {
      pathText(node, f.text, treat, sz, hand, x, y);
    } else if (treat === 'repeat') {
      var n = ri(5, 16), drift = rr(-14, 14);
      for (var i = 0; i < n; i++) {
        var ln = el('span', 'ln', node);
        ln.textContent = f.text;
        ln.style.opacity = fmt(1 - i / n * .88);
        ln.style.marginLeft = fmt(i * drift) + 'px';
        if (chance(.3)) ln.style.fontSize = fmt(sz * rr(.7, 1.3)) + 'px';
      }
    } else {
      if (treat === 'wrap' || treat === 'cramped' || treat === 'block') {
        node.classList.add('f--wrap');
        var wpx = treat === 'cramped' ? rr(110, 230) : Math.sqrt(len) * rr(13, 24) * (sz / 24);
        if (surface === 'receipt') wpx = rr(130, 190);
        node.style.width = Math.round(clamp(wpx, 110, 560) * (treat === 'cramped' ? SCALE : 1)) + 'px';
        if (treat === 'block') node.style.width = 'max-content';
      }
      if (treat === 'vertical') {
        node.classList.add('f--vertical');
        if (len <= 14) node.style.textOrientation = 'upright';
      }
      if (treat === 'stair') { opt.stair = true; opt.step = sz * rr(.25, .6) * (chance(.5) ? 1 : -1); opt.wi = 0; }
      var wob = treat === 'lines' ? rr(4, 40) : 0;
      lines.forEach(function (line, li) {
        var ln = el('span', 'ln', node);
        if (wob) {
          ln.style.transform = 'translateX(' + fmt(rr(-1, 1) * wob + li * rr(-6, 6)) + 'px) rotate(' + fmt(rr(-2.5, 2.5)) + 'deg)';
          if (chance(.12)) ln.style.fontSize = fmt(sz * rr(.6, 1.5)) + 'px';
          if (chance(.06)) ln.style.color = pick(inks);
        }
        if (!line.length) ln.innerHTML = '&nbsp;';
        else appendWords(ln, line, opt);
      });
    }
    if (treat === 'circle') node.style.transformOrigin = '50% 50%';
    (opts.layer || layers.things).appendChild(node);
    var rec = { el: node, x: x, y: y, r: r, size: sz, depth: depth, treat: treat, surface: surface, f: f };
    if (!opts.buried) placed[f.id] = rec;
    return rec;
  }

  function pathText(node, text, treat, sz, hand, x, y) {
    var L = text.length * sz * hand.cw * 1.08 + sz, pts = [], d, w, h, id = 'sp' + (++uid), pad = sz * 1.6;
    var s = svg('svg', {}, node);
    if (treat === 'arc') {
      var th = rr(1.1, 2.7), R = L / th, a0 = -Math.PI / 2 - th / 2, a1 = a0 + th, frown = chance(.65);
      if (!frown) { a0 = Math.PI / 2 + th / 2; a1 = Math.PI / 2 - th / 2; }
      w = 2 * R + pad * 2; h = R * (1 - Math.cos(th / 2)) + pad * 2.4;
      var cx = w / 2, cy = frown ? R + pad * 1.4 : h - R - pad * 1.2;
      d = 'M' + fmt(cx + R * Math.cos(a0)) + ' ' + fmt(cy + R * Math.sin(a0)) + ' A' + fmt(R) + ' ' + fmt(R) + ' 0 ' + (th > Math.PI ? 1 : 0) + ' ' + (frown ? 1 : 0) + ' ' + fmt(cx + R * Math.cos(a1)) + ' ' + fmt(cy + R * Math.sin(a1));
    } else if (treat === 'circle') {
      var Rc = L / (2 * Math.PI * .94), st = rr(0, 6.28);
      w = h = 2 * Rc + pad * 2;
      var c = w / 2;
      function p(a) { return fmt(c + Rc * Math.cos(a)) + ' ' + fmt(c + Rc * Math.sin(a)); }
      d = 'M' + p(st) + ' A' + fmt(Rc) + ' ' + fmt(Rc) + ' 0 1 1 ' + p(st + Math.PI) + ' A' + fmt(Rc) + ' ' + fmt(Rc) + ' 0 1 1 ' + p(st);
      // something for the words to orbit
      orbitObject(x + c, y + c, Rc * 1.2);
    } else if (treat === 'wave') {
      var span = L * .93, A = rr(8, 46) * SCALE, lam = rr(160, 480) * SCALE, ph = rr(0, 6.28), slope = rr(-.3, .3), minY = 1e9, maxY = -1e9;
      for (var xx = 0; xx <= span; xx += 6) {
        var yy = A * Math.sin(xx / lam * 6.283 + ph) + slope * xx;
        pts.push([xx, yy]); minY = Math.min(minY, yy); maxY = Math.max(maxY, yy);
      }
      w = span + pad * 2; h = maxY - minY + pad * 2;
      d = 'M' + pts.map(function (q) { return fmt(q[0] + pad) + ' ' + fmt(q[1] - minY + pad); }).join(' L');
    } else { // spiral, read from the outside in
      var gap = sz * hand.lh * 1.05, b = gap / (2 * Math.PI), a = sz * 1.4, acc = 0, t = 0, prev = null, rmax = 0;
      while (acc < L && t < 200) {
        var rad = a + b * t, q = [rad * Math.cos(t), rad * Math.sin(t)];
        if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
        pts.push(q); prev = q; rmax = rad; t += .08;
      }
      pts.reverse();
      w = h = 2 * rmax + pad * 2;
      d = 'M' + pts.map(function (q) { return fmt(q[0] + w / 2) + ' ' + fmt(q[1] + h / 2); }).join(' L');
    }
    s.setAttribute('width', Math.ceil(w)); s.setAttribute('height', Math.ceil(h));
    s.setAttribute('viewBox', '0 0 ' + Math.ceil(w) + ' ' + Math.ceil(h));
    svg('path', { id: id, d: d, fill: 'none' }, s);
    var tx = svg('text', { 'font-size': fmt(sz) }, s);
    var tp = svg('textPath', { href: '#' + id }, tx);
    tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id);
    tp.textContent = text;
  }

  function renderTape(f, x, y) {
    if (!/^https:\/\//.test(f.url || '')) return null;
    var a = el('a', 'o o--tapebox');
    a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.tabIndex = -1;
    a.dataset.id = f.id;
    a.style.left = Math.round(x) + 'px'; a.style.top = Math.round(y) + 'px';
    a.style.transform = 'rotate(' + fmt(rr(-14, 14)) + 'deg)';
    a.style.zIndex = ri(200, 460);
    a.style.clipPath = torn({ t: true, b: true, l: false, r: true }, 5);
    var big = el('span', '', a); big.textContent = pick(['a recording', 'tape', 'listen', 'the take']);
    big.style.cssText = 'display:block;font:' + Math.round(26 * SCALE) + "px/1 'Permanent Marker',cursive";
    var host = el('span', '', a);
    try { host.textContent = new URL(f.url).hostname.replace(/^www\./, '') + ' ↗'; } catch (e) { host.textContent = '↗'; }
    host.style.cssText = "display:block;margin-top:6px;font:10px 'Special Elite',monospace;opacity:.7";
    layers.things.appendChild(a);
    placed[f.id] = { el: a, x: x, y: y, r: 0, size: 26, depth: y / H, treat: 'tape', f: f };
    return placed[f.id];
  }

  /* ---------------- objects ---------------- */
  function obj(cls, x, y, w, h, r, z) {
    var o = el('div', 'o ' + cls, layers.things);
    o.style.left = Math.round(x) + 'px'; o.style.top = Math.round(y) + 'px';
    o.style.width = Math.round(w) + 'px'; if (h) o.style.height = Math.round(h) + 'px';
    o.style.transform = 'rotate(' + fmt(r == null ? rr(-40, 40) : r) + 'deg)';
    o.style.zIndex = z == null ? ri(0, 440) : z;
    return o;
  }
  function svgObj(x, y, w, h, vb, r) {
    var o = obj('o--svg', x, y, w, h, r);
    var s = svg('svg', { width: Math.round(w), height: Math.round(h), viewBox: vb }, o);
    return s;
  }

  var OBJ = {
    photo: function (x, y) {
      var im = pick(IMAGES.filter(function (i) { return i.kind !== 'art'; }).concat(IMAGES));
      if (!im) return;
      var w = (im.kind === 'art' ? rr(70, 150) : rr(130, 290)) * SCALE, h = im.kind === 'art' ? w : w * rr(.7, 1.4);
      var o = obj('o--photo', x, y, w, h, rr(-24, 24), ri(5, 300));
      var img = el('img', '', o); img.src = im.src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.style.filter = pick(['grayscale(1) contrast(1.15)', 'sepia(.55) saturate(.7)', 'none', 'saturate(1.25) contrast(1.05)', 'grayscale(.5) brightness(.85)', 'none', 'contrast(1.3) brightness(.8)', chance(.3) ? 'invert(1) grayscale(1)' : 'sepia(.2)']);
      o.style.opacity = fmt(rr(.7, 1));
      if (chance(.12)) o.style.clipPath = 'ellipse(' + ri(38, 48) + '% ' + ri(40, 48) + '% at 50% 50%)';
      else if (chance(.7)) o.style.clipPath = torn({ t: chance(.5), r: chance(.5), b: chance(.5), l: chance(.5) }, 6);
      if (chance(.3)) o.style.boxShadow = 'inset 0 0 40px rgba(40,20,5,.8)';
      if (im.kind === 'art') pin(x + w / 2, y + rr(4, 12));
      else if (chance(.55)) tapeAt(x + rr(-10, w * .6), y - 8, rr(-30, 30));
    },
    gold: function (x, y) {
      var w = rr(26, 110) * SCALE, o = obj('o--gold', x, y, w, w * rr(.5, 1.3));
      o.style.clipPath = shard(ri(9, 16), .55); o.style.opacity = fmt(rr(.75, 1));
    },
    mirror: function (x, y) {
      var w = rr(50, 170) * SCALE, o = obj('o--mirror', x, y, w, w * rr(.6, 1.5));
      o.style.clipPath = shard(ri(3, 5), .5);
    },
    stone: function (x, y) {
      var w = rr(26, 88) * SCALE, o = obj('o--stone', x, y, w, w * rr(.6, .95));
      var c = pick([['#8b8a84', '#4a4945'], ['#6d7a6a', '#2f3a30'], ['#a39484', '#5a4d40'], ['#3a3a3a', '#111'], ['#c9c3b6', '#77706a']]);
      o.style.background = 'radial-gradient(circle at 35% 30%, ' + c[0] + ', ' + c[1] + ')';
    },
    wax: function (x, y) { var w = rr(16, 44) * SCALE; obj('o--wax', x, y, w, w * rr(.8, 1.2)); },
    coin: function (x, y) { var w = rr(26, 58) * SCALE; obj('o--coin', x, y, w, w); },
    stain: function (x, y) {
      var w = rr(70, 190) * SCALE, o = obj('o--stain', x, y, w, w * rr(.9, 1.1), 0, ri(1, 460));
      o.style.background = 'radial-gradient(circle, transparent 57%, rgba(110,70,30,.' + ri(18, 38) + ') 61%, rgba(110,70,30,.1) 64%, transparent 69%)';
    },
    label: function (x, y) {
      var o = obj('o--label', x, y, 0, 0, pick([rr(-12, 12), 180 + rr(-6, 6)]), ri(200, 460));
      o.style.width = 'auto'; o.style.height = 'auto';
      o.textContent = pick(['no. ' + seed, 'unsorted', Object.keys(placed).length + ' of ' + FRAGS.length, 'this side up', 'do not file', 'fragile', 'keep']);
      o.style.clipPath = torn({ t: chance(.5), r: true, b: chance(.5), l: false }, 6);
    },
    key: function (x, y) {
      var w = rr(80, 150) * SCALE, s = svgObj(x, y, w, w / 3, '0 0 120 40');
      var g = svg('g', { filter: 'url(#self-corrode)', fill: 'url(#self-rust)' }, s);
      svg('circle', { cx: 15, cy: 20, r: 11, fill: 'none', stroke: 'url(#self-rust)', 'stroke-width': 6 }, g);
      svg('rect', { x: 25, y: 17, width: 86, height: 6, rx: 2 }, g);
      svg('path', { d: 'M92 22 v11 h5 v-6 h4 v8 h5 v-13 Z' }, g);
    },
    leaf: function (x, y) {
      var w = rr(60, 150) * SCALE, s = svgObj(x, y, w, w * .55, '0 0 130 70');
      var col = pick(['rgba(104,98,38,.7)', 'rgba(120,70,30,.65)', 'rgba(70,80,40,.6)', 'rgba(150,110,50,.55)']);
      svg('path', { d: 'M10 35 C 30 4, 95 0, 124 35 C 95 68, 30 66, 10 35 Z', fill: col }, s);
      svg('path', { d: 'M0 37 L124 35', stroke: 'rgba(60,40,10,.5)', 'stroke-width': 1.4, fill: 'none' }, s);
      for (var i = 0; i < 7; i++) {
        var px = 22 + i * 14;
        svg('path', { d: 'M' + px + ' 35 Q ' + (px + 8) + ' ' + (18 + i) + ' ' + (px + 16) + ' ' + (12 + i * 1.5) + ' M' + px + ' 35 Q ' + (px + 8) + ' ' + (52 - i) + ' ' + (px + 16) + ' ' + (58 - i * 1.5), stroke: 'rgba(60,40,10,.35)', 'stroke-width': .8, fill: 'none' }, s);
      }
    },
    feather: function (x, y) {
      var w = rr(110, 220) * SCALE, s = svgObj(x, y, w, w * .3, '0 0 200 60');
      var col = pick(['#d9d3c5', '#8d8780', '#3a3632', '#c8b59a']);
      svg('path', { d: 'M4 34 Q 100 26 196 30', stroke: col, 'stroke-width': 1.6, fill: 'none' }, s);
      for (var i = 0; i < 46; i++) {
        var px = 24 + i * 3.7, len = Math.sin(i / 46 * Math.PI) * 24 + 4, mid = 31 - i * .05;
        svg('path', { d: 'M' + px + ' ' + mid + ' q 6 ' + (-len * .6) + ' 14 ' + (-len) + ' M' + px + ' ' + mid + ' q 7 ' + (len * .5) + ' 15 ' + (len * .85), stroke: col, 'stroke-width': .7, opacity: rr(.4, .9), fill: 'none' }, s);
      }
    },
    shell: function (x, y) {
      var w = rr(40, 90) * SCALE, s = svgObj(x, y, w, w, '0 0 100 100');
      svg('path', { d: 'M50 92 L8 40 Q 50 -8 92 40 Z', fill: '#e8d6bf', stroke: '#9e7f62', 'stroke-width': 1.5 }, s);
      for (var i = 0; i < 9; i++) { var a = Math.PI + .5 + i / 8 * (Math.PI - 1); svg('path', { d: 'M50 92 L' + fmt(50 + Math.cos(a) * 50) + ' ' + fmt(48 + Math.sin(a) * 50), stroke: '#a88a6c', 'stroke-width': 1, fill: 'none' }, s); }
      svg('path', { d: 'M40 92 h20 l-4 6 h-12 z', fill: '#d4bea2' }, s);
    },
    beads: function (x, y) {
      var w = rr(140, 300) * SCALE, s = svgObj(x, y, w, w * .4, '0 0 300 120', rr(-60, 60));
      var n = ri(8, 22), amp = rr(10, 50), col = pick(['url(#self-bead-a)', 'url(#self-bead-b)', 'url(#self-bead-c)', 'url(#self-bead-d)']);
      svg('path', { d: 'M5 60 Q 150 ' + (60 + amp * 2) + ' 295 60', stroke: 'rgba(60,40,20,.5)', fill: 'none', 'stroke-width': 1 }, s);
      for (var i = 0; i < n; i++) {
        var t = (i + .5) / n, bx = 5 + t * 290, by = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * (60 + amp * 2) + t * t * 60;
        svg('circle', { cx: fmt(bx), cy: fmt(by), r: fmt(rr(5, 8)), fill: chance(.12) ? 'url(#self-bead-b)' : col }, s);
      }
    },
    crystal: function (x, y) {
      var w = rr(30, 70) * SCALE, s = svgObj(x, y, w, w * 2.2, '0 0 40 88');
      svg('path', { d: 'M20 0 L36 16 L34 76 L20 88 L6 76 L4 16 Z', fill: pick(['rgba(190,220,235,.42)', 'rgba(200,170,230,.4)', 'rgba(240,235,220,.45)']), stroke: 'rgba(255,255,255,.7)', 'stroke-width': .8 }, s);
      svg('path', { d: 'M20 0 L20 88 M4 16 L20 26 L36 16 M6 76 L20 66 L34 76', stroke: 'rgba(255,255,255,.55)', 'stroke-width': .6, fill: 'none' }, s);
    },
    coil: function (x, y) {
      var w = rr(50, 120) * SCALE, s = svgObj(x, y, w, w, '-50 -50 100 100'), d = 'M0 0', t;
      for (t = 0; t < 30; t += .15) d += ' L' + fmt(Math.cos(t) * t * 1.55) + ' ' + fmt(Math.sin(t) * t * 1.55);
      svg('path', { d: d, stroke: '#b87333', 'stroke-width': 2.4, fill: 'none' }, s);
      svg('path', { d: d, stroke: '#6fa58f', 'stroke-width': .9, fill: 'none', opacity: .7, transform: 'translate(.8 .6)' }, s);
    },
    match: function (x, y) {
      var w = rr(50, 90) * SCALE, s = svgObj(x, y, w, 10, '0 0 90 10');
      svg('rect', { x: 0, y: 3.5, width: 80, height: 3, fill: chance(.5) ? '#d9b98a' : '#2b2420' }, s);
      svg('ellipse', { cx: 82, cy: 5, rx: 6, ry: 4, fill: pick(['#3a1a10', '#b3261e', '#1a1a1a']) }, s);
    },
    nail: function (x, y) {
      var w = rr(40, 80) * SCALE, s = svgObj(x, y, w, 12, '0 0 80 12');
      svg('rect', { x: 6, y: 4.5, width: 72, height: 3, fill: '#6b6660' }, s);
      svg('rect', { x: 0, y: 0, width: 6, height: 12, rx: 1, fill: '#4a453f' }, s);
      svg('path', { d: 'M78 4.5 L80 6 L78 7.5 Z', fill: '#6b6660' }, s);
    }
  };
  function pin(x, y) {
    var p = obj('o--coin', x - 7, y - 7, 14, 14, 0, 470);
    p.style.background = 'radial-gradient(circle at 35% 30%, ' + pick(['#ff7a6a', '#e6e2d6', '#d9b45a', '#4a6ad0']) + ', #2a1a14)';
    p.style.pointerEvents = 'none';
  }
  function tapeAt(x, y, r) {
    var t = obj('o--tape', x, y, rr(50, 96) * SCALE, rr(16, 24) * SCALE, r, 465);
    t.style.clipPath = torn({ t: false, b: false, l: true, r: true }, 8);
  }
  function orbitObject(cx, cy, maxR) {
    var k = pick(['stone', 'coin', 'wax', 'crystal', 'gold']);
    var size = Math.min(maxR, 60 * SCALE);
    OBJ[k](cx - size / 2, cy - size / 2);
  }

  /* ---------------- marks ---------------- */
  function smooth(pts) {
    if (pts.length < 3) return 'M' + pts.map(function (p) { return fmt(p[0]) + ' ' + fmt(p[1]); }).join(' L');
    var d = 'M' + fmt(pts[0][0]) + ' ' + fmt(pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ' Q' + fmt(pts[i][0]) + ' ' + fmt(pts[i][1]) + ' ' + fmt(mx) + ' ' + fmt(my);
    }
    return d;
  }
  function stroke(g, d, color, w, op, extra) {
    var a = { d: d, stroke: color, 'stroke-width': fmt(w), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: fmt(op) };
    for (var k in extra || {}) a[k] = extra[k];
    return svg('path', a, g);
  }
  function pencil(g, d, color, w, op) { // drawn twice, slightly off, like a real line gone over
    stroke(g, d, color, w, op);
    if (w < 3) stroke(g, d, color, w * .6, op * .5, { transform: 'translate(' + fmt(rr(-1.4, 1.4)) + ' ' + fmt(rr(-1.4, 1.4)) + ')' });
  }
  function scribble(g, cx, cy, rx, ry, n, color, w, op) {
    var pts = [], a = rr(0, 6.28);
    for (var i = 0; i < n; i++) { a += rr(.5, 2.6); var k = rr(.2, 1); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    pencil(g, smooth(pts), color, w, op);
  }
  function spiralMark(g, cx, cy, turns, gap, color, w, op) {
    var pts = [], t;
    for (t = 0; t < turns * 6.283; t += .2) { var r = 4 + gap * t / 6.283 + rr(-1.5, 1.5); pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r * rr(.85, 1)]); }
    pencil(g, smooth(pts), color, w, op);
  }
  function circles(g, cx, cy, rx, ry, k, color, w, op) {
    for (var i = 0; i < k; i++) {
      var pts = [], a0 = rr(0, 6.28), s = rr(.92, 1.08);
      for (var t = 0; t <= 6.6; t += .35) pts.push([cx + Math.cos(a0 + t) * rx * s + rr(-2, 2), cy + Math.sin(a0 + t) * ry * s + rr(-2, 2)]);
      pencil(g, smooth(pts), color, w, op);
    }
  }
  function zigzag(g, b, color, w, op) {
    var pts = [], n = Math.max(4, Math.round(b.w / rr(10, 34))), x0 = b.x + rr(0, b.w * .25), x1 = b.x + b.w * rr(.6, 1.05);
    var yc = b.y + b.h * rr(.25, .75), amp = Math.min(b.h * .5, rr(6, 26));
    for (var i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n + rr(-3, 3), yc + (i % 2 ? amp : -amp) + rr(-4, 4)]);
    pencil(g, 'M' + pts.map(function (p) { return fmt(p[0]) + ' ' + fmt(p[1]); }).join(' L'), color, w, op);
  }
  function curve(g, x1, y1, x2, y2, bend, color, w, op, arrow) {
    var mx = (x1 + x2) / 2 + bend * (y2 - y1) * .3, my = (y1 + y2) / 2 - bend * (x2 - x1) * .3;
    pencil(g, 'M' + fmt(x1) + ' ' + fmt(y1) + ' Q' + fmt(mx) + ' ' + fmt(my) + ' ' + fmt(x2) + ' ' + fmt(y2), color, w, op);
    if (arrow) {
      var ang = Math.atan2(y2 - my, x2 - mx), l = rr(10, 18);
      stroke(g, 'M' + fmt(x2 - l * Math.cos(ang - .45)) + ' ' + fmt(y2 - l * Math.sin(ang - .45)) + ' L' + fmt(x2) + ' ' + fmt(y2) + ' L' + fmt(x2 - l * Math.cos(ang + .45)) + ' ' + fmt(y2 - l * Math.sin(ang + .45)), color, w, op);
    }
  }
  function scrawl(g, x, y, text, size, color, op, r, font) {
    var t = svg('text', { x: fmt(x), y: fmt(y), 'font-size': fmt(size), fill: color, opacity: fmt(op), 'font-family': font || HANDS.kalam.f, transform: 'rotate(' + fmt(r || 0) + ' ' + fmt(x) + ' ' + fmt(y) + ')' }, g);
    t.textContent = text;
  }
  function diagram(g, cx, cy, color) {
    var k = ri(3, 7), pts = [], i, sp = rr(60, 170) * SCALE;
    for (i = 0; i < k; i++) pts.push([cx + gauss() * sp * .6, cy + gauss() * sp * .6]);
    pts.forEach(function (p, i) {
      circles(g, p[0], p[1], rr(3, 9), rr(3, 9), 1, color, 1.2, .8);
      if (chance(.7)) scrawl(g, p[0] + 8, p[1] - 6, pick(['a', 'b', 'c', 'i', 'ii', 'x', '7', '3', '12', '?', '0']), rr(10, 15) * SCALE, color, .8);
      var q = pts[(i + ri(1, k - 1)) % k];
      if (chance(.8)) pencil(g, 'M' + fmt(p[0]) + ' ' + fmt(p[1]) + ' L' + fmt(q[0]) + ' ' + fmt(q[1]), color, rr(.6, 1.3), rr(.4, .8));
    });
    if (chance(.5)) circles(g, cx, cy, sp * rr(.6, 1.2), sp * rr(.6, 1.2), 1, color, .8, .5);
    if (chance(.4)) { var y = cy + sp * .9; pencil(g, 'M' + fmt(cx - sp) + ' ' + fmt(y) + ' L' + fmt(cx + sp) + ' ' + fmt(y), color, 1, .6); for (i = 0; i <= 10; i++) stroke(g, 'M' + fmt(cx - sp + i * sp / 5) + ' ' + fmt(y - 4) + ' l0 8', color, .8, .6); }
  }
  function tally(g, x, y, n, color, size) {
    for (var i = 0; i < n; i++) {
      var grp = Math.floor(i / 5), j = i % 5, bx = x + grp * size * 1.3;
      if (j < 4) stroke(g, 'M' + fmt(bx + j * size * .22 + rr(-1, 1)) + ' ' + fmt(y + rr(-2, 2)) + ' l' + fmt(rr(-2, 2)) + ' ' + fmt(size), color, 1.3, .75);
      else stroke(g, 'M' + fmt(bx - 3) + ' ' + fmt(y + size * .8) + ' L' + fmt(bx + size * .9) + ' ' + fmt(y + size * .15), color, 1.3, .75);
    }
  }
  function grid(g, x, y, color) {
    var cols = ri(2, 5), rows = ri(2, 6), cw = rr(40, 90) * SCALE, rh = rr(22, 40) * SCALE, i;
    for (i = 0; i <= rows; i++) pencil(g, smooth([[x + rr(-6, 4), y + i * rh], [x + cols * cw / 2, y + i * rh + rr(-3, 3)], [x + cols * cw + rr(-4, 8), y + i * rh + rr(-4, 4)]]), color, .9, .55);
    for (i = 0; i <= cols; i++) pencil(g, smooth([[x + i * cw, y + rr(-6, 4)], [x + i * cw + rr(-3, 3), y + rows * rh / 2], [x + i * cw + rr(-4, 4), y + rows * rh + rr(-4, 8)]]), color, .9, .55);
  }
  function hatch(g, x, y, w, h, color) {
    var n = Math.round(w / rr(4, 9));
    for (var i = 0; i < n; i++) { var px = x + i * w / n; stroke(g, 'M' + fmt(px) + ' ' + fmt(y + rr(0, 8)) + ' l' + fmt(h * .45) + ' ' + fmt(h - rr(0, 10)), color, rr(.5, 1.1), rr(.15, .45)); }
  }

  /* ---------------- composition ---------------- */
  function size() {
    var vw = window.innerWidth, vh = window.innerHeight;
    MOBILE = vw < 700;
    SCALE = MOBILE ? .72 : 1;
    W = Math.round(MOBILE ? Math.max(vw * 2.3, 860) : Math.max(vw * 2.1, 2600));
    H = MOBILE ? 5200 : Math.max(5600, vh * 6);
  }

  function selectFragments(n, exclude) {
    var kindW = { saying: 1, line: 1, verse: .9, label: .5, tape: 4 };
    return FRAGS.filter(function (f) { return !exclude[f.id]; }).map(function (f) {
      var w = (kindW[f.kind] || 1) * rarity(f);
      return { f: f, k: Math.pow(rf(), 1 / w) };
    }).sort(function (a, b) { return b.k - a.k; }).slice(0, n).map(function (x) { return x.f; });
  }

  function compose() {
    rnd = mulberry(seed);
    size();
    placed = {}; lifted = null; uid = 0; echoTurn = {};
    stage.innerHTML = '';
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    dieFace(seed % 6 + 1);
    driftBtn.title = 'Drift: deal a new wall (this one is no. ' + seed + ')';

    defs();
    layers.ground = el('div', 'self-layer self-layer--ground', stage);
    layers.under = svg('svg', { class: 'self-layer self-layer--marks', width: W, height: H }, stage);
    layers.buried = el('div', 'self-buried', stage);
    layers.things = el('div', 'self-layer self-layer--things', stage);
    layers.over = svg('svg', { class: 'self-layer self-layer--marks', width: W, height: H, style: 'z-index:6000' }, stage);
    layers.threads = svg('svg', { class: 'self-layer self-layer--threads', width: W, height: H }, stage);

    ground();

    var N = MOBILE ? 92 : 132, NB = MOBILE ? 26 : 46;
    var chosen = selectFragments(N, {});
    // depth: short sayings float near the top, long raw verses sink
    chosen.forEach(function (f) { f._aff = rf() * .7 + (f.kind === 'verse' ? .25 : 0) + (f.text.length > 200 ? .12 : 0) + (SEEN[f.id] ? 0 : .08); });
    chosen.sort(function (a, b) { return a._aff - b._aff; });

    var wells = [], k = ri(7, 12), i;
    for (i = 0; i < k; i++) wells.push({ x: rr(.04, .96) * W, y: rr(0, 1) * H, sp: Math.pow(rf(), 2) * 560 * SCALE + 50 });

    var giants = 0;
    chosen.forEach(function (f, idx) {
      var ty = (idx + .5) / chosen.length * H * .93 + H * .02, x, y;
      if (chance(.14)) { x = rr(-.04, .97) * W; y = ty + gauss() * 220; }
      else {
        var best = null, bd = 1e12;
        wells.forEach(function (w) { var d = Math.abs(w.y - ty) + rf() * 900; if (d < bd) { bd = d; best = w; } });
        x = best.x + gauss() * best.sp * 1.3;
        y = ty * .5 + best.y * .5 + gauss() * best.sp * .7;
      }
      x = clamp(x, -90, W - 70); y = clamp(y, 90, H - 120);
      var opts = {};
      if (giants < (MOBILE ? 1 : 3) && f.text.length <= 18 && f.text.indexOf('\n') < 0 && chance(.35)) {
        giants++; opts = { giant: true, treat: 'big', opacity: rr(.12, .38), ghost: chance(.5), z: ri(1, 30), noSurface: true };
      }
      renderFragment(f, x, y, opts);
    });

    // the buried: under the plaster, only under the light
    var under = selectFragments(NB, placed);
    under.forEach(function (f) {
      var y = rr(.08, .99) * H, depth = y / H;
      renderFragment(f, rr(-.02, .95) * W, y, { buried: true, layer: layers.buried, noSurface: true, color: depth > .5 ? pick(['#f1ead8', '#e6c98a', '#cfe0d6']) : pick(['#120f0c', '#3a0d08', '#0f1b33']), opacity: 1 });
    });

    objects();
    hints();
    returning();
    markSeen(Object.keys(placed));

    // arrive somewhere crowded, near the top
    var vw = room.clientWidth, vh = room.clientHeight, bestX = 0, bestN = -1, recs = Object.keys(placed).map(function (id) { return placed[id]; });
    for (var sx = 0; sx <= W - vw; sx += vw / 4) {
      var cnt = recs.filter(function (p) { return p.x > sx && p.x < sx + vw * .9 && p.y < vh * 1.1; }).length;
      if (cnt > bestN) { bestN = cnt; bestX = sx; }
    }
    room.scrollTo({ left: bestX, top: 0, behavior: 'auto' });

    statusEl.classList.add('is-gone');
    afterFonts(marks);
  }

  function defs() {
    var s = svg('svg', { width: 0, height: 0, style: 'position:absolute', 'aria-hidden': 'true' }, stage);
    var d = svg('defs', {}, s);
    var rust = svg('linearGradient', { id: 'self-rust', x1: 0, y1: 0, x2: 1, y2: 1 }, d);
    [['0', '#5a2d14'], ['.3', '#9a4f22'], ['.55', '#6e3a1a'], ['.8', '#b06a33'], ['1', '#4a2612']].forEach(function (s2) { svg('stop', { offset: s2[0], 'stop-color': s2[1] }, rust); });
    var f = svg('filter', { id: 'self-corrode', x: '-10%', y: '-10%', width: '120%', height: '120%' }, d);
    svg('feTurbulence', { type: 'fractalNoise', baseFrequency: '.9', numOctaves: 2, seed: seed % 100, result: 'n' }, f);
    svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 3 }, f);
    [['a', '#f2c36b', '#8a4b06'], ['b', '#9fd0ff', '#1d4f8a'], ['c', '#ff8a7a', '#7a120a'], ['d', '#e9f2ec', '#6c7f75']].forEach(function (b) {
      var g = svg('radialGradient', { id: 'self-bead-' + b[0], cx: '.35', cy: '.3', r: '.75' }, d);
      svg('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '.9' }, g);
      svg('stop', { offset: '.25', 'stop-color': b[1] }, g);
      svg('stop', { offset: '1', 'stop-color': b[2] }, g);
    });
  }

  function ground() {
    var n = MOBILE ? 12 : 22, i;
    for (i = 0; i < n; i++) {
      var s = el('div', 'self-stain', layers.ground), w = rr(120, 700) * SCALE, y = rr(0, 1) * H, depth = y / H;
      s.style.left = Math.round(rr(-.1, 1) * W) + 'px'; s.style.top = Math.round(y) + 'px';
      s.style.width = Math.round(w) + 'px'; s.style.height = Math.round(w * rr(.4, 1.3)) + 'px';
      var kind = wpick({ water: 3, soot: depth > .4 ? 3 : .6, patch: depth < .5 ? 2 : .3, copper: depth > .45 ? 1.5 : .2 });
      if (kind === 'water') s.style.background = 'radial-gradient(ellipse, rgba(120,90,50,.' + ri(6, 16) + ') 0%, rgba(120,90,50,.03) 60%, rgba(110,80,40,.12) 64%, transparent 70%)';
      if (kind === 'soot') s.style.background = 'radial-gradient(ellipse, rgba(10,8,6,.' + ri(25, 55) + '), transparent 70%)';
      if (kind === 'patch') { s.style.borderRadius = ri(2, 30) + '%'; s.style.background = 'rgba(245,240,228,.' + ri(25, 55) + ')'; s.style.transform = 'rotate(' + fmt(rr(-8, 8)) + 'deg)'; s.style.filter = 'blur(2px)'; }
      if (kind === 'copper') { s.style.borderRadius = '40%'; s.style.width = Math.round(rr(20, 70)) + 'px'; s.style.height = Math.round(rr(200, 700)) + 'px'; s.style.background = 'linear-gradient(180deg, rgba(90,160,130,.35), rgba(70,130,110,.12) 60%, transparent)'; s.style.filter = 'blur(6px)'; }
    }
  }

  function objects() {
    var ids = Object.keys(placed), near = function () { var p = placed[pick(ids)]; return [p.x + rr(-80, 160) * SCALE, p.y + rr(-60, 120) * SCALE]; };
    var plan = { photo: 7, gold: 2, mirror: 2, key: 2, leaf: 3, feather: 2, stone: 4, shell: 1, beads: 2, crystal: 2, coil: 1, wax: 3, coin: 2, match: 2, nail: 2, label: 3, stain: 7 };
    Object.keys(plan).forEach(function (k) {
      var n = MOBILE ? Math.ceil(plan[k] * .55) : plan[k];
      if (k === 'photo') n = Math.min(n, IMAGES.length);
      for (var i = 0; i < n; i++) {
        var pos = chance(.55) ? near() : [rr(0, .95) * W, rr(.02, .98) * H];
        OBJ[k](pos[0], pos[1]);
      }
    });
  }

  function hints() {
    var g = layers.under, ins = MOBILE
      ? ['hold a scrap of paper to pick it up', 'tap the bare wall twice', 'tap a line, then a red word']
      : ['drag the paper. things are under things', 'touch the wall twice. something falls out', 'click a line, then a red word'];
    // instructions, written on the wall in somebody else's hand
    ins.forEach(function (t, i) {
      scrawl(g, rr(.08, .85) * W, rr(150, 520) + i * 60, t, rr(17, 24) * SCALE, pick(['#3b3530', '#55504a', '#6e1c12']), rr(.55, .8), rr(-9, 9), HANDS.reenie.f);
    });
    scrawl(g, rr(.1, .7) * W, H * rr(.66, .74), MOBILE ? 'touch the dark' : 'carry the light down here', 22 * SCALE, '#cfc6b4', .5, rr(-12, 12), HANDS.reenie.f);
  }

  function returning() { // fragments you met long ago get a note from the wall
    Object.keys(placed).forEach(function (id) {
      var s = SEEN[id], p = placed[id];
      if (!s || (Date.now() - s[1]) < 10 * 864e5) return;
      scrawl(layers.over, p.x - 10, p.y - 12, pick(['again.', 'still here', 'you again', '(back)']), 15 * SCALE, p.depth > .55 ? '#e8e1d2' : '#6e1c12', .7, rr(-20, 10), HANDS.reenie.f);
    });
  }

  function boxOf(node) {
    var s = stage.getBoundingClientRect(), b = node.getBoundingClientRect();
    return { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height, cx: b.left - s.left + b.width / 2, cy: b.top - s.top + b.height / 2 };
  }

  function afterFonts(fn) {
    var done = false, go = function () { if (!done) { done = true; requestAnimationFrame(fn); } };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    setTimeout(go, 2500);
  }

  function marks() {
    var under = layers.under, over = layers.over, ids = Object.keys(placed), m = MOBILE ? .55 : 1, i, p, b;
    var count = function (n) { return Math.max(1, Math.round(n * m)); };

    for (i = 0; i < count(16); i++) {
      var big = i < 3, y = rr(0, 1) * H, c = markInk(y / H);
      scribble(big ? over : under, rr(0, 1) * W, y, big ? rr(140, 460) : rr(20, 160), big ? rr(80, 300) : rr(14, 110), big ? ri(40, 120) : ri(8, 40), c, big ? rr(2.5, 7) : rr(.6, 2.4), big ? rr(.45, .85) : chance(.3) ? rr(.04, .12) : rr(.3, .8));
    }
    for (i = 0; i < count(7); i++) { y = rr(0, 1) * H; spiralMark(under, rr(0, 1) * W, y, rr(2, 9), rr(5, 18), markInk(y / H), rr(.6, 2), rr(.25, .8)); }
    for (i = 0; i < count(6); i++) { y = rr(0, 1) * H; diagram(under, rr(.05, .95) * W, y, markInk(y / H)); }
    for (i = 0; i < count(3); i++) { y = rr(0, 1) * H; tally(under, rr(0, .9) * W, y, ri(6, 47), markInk(y / H), rr(14, 26)); }
    for (i = 0; i < count(2); i++) { y = rr(0, .9) * H; grid(under, rr(0, .85) * W, y, markInk(y / H)); }
    for (i = 0; i < count(7); i++) { y = rr(0, 1) * H; hatch(under, rr(0, .95) * W, y, rr(40, 260), rr(30, 140), markInk(y / H)); }
    for (i = 0; i < count(5); i++) { // lines that cross things that have nothing to do with each other
      var x1 = rr(-.1, 1.1) * W, y1 = rr(0, 1) * H;
      curve(chance(.5) ? over : under, x1, y1, x1 + rr(-1, 1) * W * .8, y1 + rr(-.25, .25) * H, rr(-1.5, 1.5), markInk(y1 / H), rr(.6, 2.2), rr(.2, .6), chance(.3));
    }

    ids.forEach(function (id) {
      p = placed[id];
      if (p.treat === 'tape' || !p.el.isConnected) return;
      b = p.box = boxOf(p.el);
      var c = markInk(p.depth);
      if (chance(.07) && b.w > 60) zigzag(over, b, c, rr(1.2, 3.4), rr(.5, .85));
      else if (chance(.05)) circles(under, b.cx, b.cy, b.w * .6 + 10, b.h * .7 + 10, ri(1, 4), c, rr(.8, 1.6), rr(.4, .8));
      else if (chance(.04)) { var wd = p.el.querySelector('.w.echo'); if (wd) { var wb = boxOf(wd); circles(over, wb.cx, wb.cy, wb.w * .7 + 6, wb.h * .7 + 4, ri(2, 5), '#7a1f16', rr(1, 2), .75); } }
      else if (chance(.04)) pencil(over, smooth([[b.x, b.y + b.h + 4], [b.cx, b.y + b.h + rr(0, 8)], [b.x + b.w, b.y + b.h + rr(-2, 6)]]), c, rr(1, 2.5), .7);
    });

    // a few correspondences the wall already knows about
    var pairs = 0, tries = 0;
    while (pairs < count(9) && tries++ < 400) {
      var a = placed[pick(ids)];
      if (!a || !a.box) continue;
      var ws = P.words(a.f.text).filter(function (w) { return ECHO[w]; });
      if (!ws.length) continue;
      var w = pick(ws), other = ECHO[w].map(function (x) { return placed[x]; }).filter(function (q) { return q && q !== a && q.box; });
      if (!other.length) continue;
      var bq = pick(other).box;
      if (Math.hypot(bq.cx - a.box.cx, bq.cy - a.box.cy) > 1600) continue;
      curve(under, a.box.cx, a.box.cy, bq.cx, bq.cy, rr(-1, 1), markInk(a.depth), rr(.6, 1.2), rr(.25, .5), true);
      if (chance(.6)) scrawl(under, (a.box.cx + bq.cx) / 2 + rr(-20, 20), (a.box.cy + bq.cy) / 2, w, rr(11, 16) * SCALE, markInk(a.depth), .6, rr(-30, 30));
      pairs++;
    }
  }

  /* ---------------- interaction ---------------- */
  function lift(rec) {
    unlift();
    if (!rec || rec.treat === 'tape') return;
    lifted = rec;
    var n = rec.el;
    n.classList.add('is-lifted');
    n.style.setProperty('--r', fmt(rec.r * .2) + 'deg');
    n.style.setProperty('--s', rec.size < 15 ? 2.1 : rec.size > 70 ? 1 : 1.2);
    n.style.setProperty('--halo', rec.depth > .5 && !rec.surface ? 'rgba(12,10,8,.95)' : 'rgba(255,250,236,.95)');
    var b = boxOf(n), ws = P.words(rec.f.text).filter(function (w) { return ECHO[w]; }), seenK = {};
    ws.forEach(function (w) {
      ECHO[w].forEach(function (id) {
        var q = placed[id];
        if (!q || q === rec || seenK[id] || Object.keys(seenK).length > 7) return;
        seenK[id] = 1;
        var qb = boxOf(q.el), sag = Math.min(260, Math.hypot(qb.cx - b.cx, qb.cy - b.cy) * .18);
        stroke(layers.threads, 'M' + fmt(b.cx) + ' ' + fmt(b.cy) + ' Q' + fmt((b.cx + qb.cx) / 2) + ' ' + fmt((b.cy + qb.cy) / 2 + sag) + ' ' + fmt(qb.cx) + ' ' + fmt(qb.cy), '#b3261e', 1.4, .85);
        svg('circle', { cx: fmt(qb.cx), cy: fmt(qb.cy), r: 4, fill: '#b3261e' }, layers.threads);
        q.el.classList.add('is-kin');
      });
    });
    if (Object.keys(seenK).length) svg('circle', { cx: fmt(b.cx), cy: fmt(b.cy), r: 5, fill: '#b3261e' }, layers.threads);
  }
  function unlift() {
    if (!lifted) return;
    var n = lifted.el;
    n.classList.remove('is-lifted');
    n.style.setProperty('--r', fmt(lifted.r) + 'deg');
    n.style.removeProperty('--s');
    lifted = null;
    layers.threads.innerHTML = '';
    stage.querySelectorAll('.is-kin').forEach(function (k) { k.classList.remove('is-kin'); });
  }

  function lookAt(rec) {
    var b = boxOf(rec.el);
    room.scrollTo({ left: b.cx - room.clientWidth / 2, top: b.cy - room.clientHeight / 2, behavior: reduce ? 'auto' : 'smooth' });
  }

  function follow(word) {
    var list = ECHO[word]; if (!list) return;
    var from = lifted;
    var others = list.filter(function (id) { return !from || id !== from.f.id; });
    if (!others.length) return;
    var i = (echoTurn[word] = ((echoTurn[word] == null ? -1 : echoTurn[word]) + 1) % others.length);
    var id = others[i], rec = placed[id];
    if (!rec) { // not on the wall this time: it falls out next to where you are
      var bx = from ? from.x : room.scrollLeft + room.clientWidth / 2, by = from ? from.y : room.scrollTop + room.clientHeight / 2;
      rec = land(BYID[id], bx + rr(-1, 1) * 320 * SCALE, by + rr(.3, 1) * 260 * SCALE);
    } else lookAt(rec);
    if (rec) setTimeout(function () { lift(rec); }, reduce ? 0 : 420);
  }

  function land(f, x, y) {
    if (!f) return null;
    var rec = renderFragment(f, clamp(x, 0, W - 120), clamp(y, 60, H - 80), { z: ri(380, 520) });
    if (rec && !reduce) rec.el.classList.add('is-landing');
    if (chance(.3)) OBJ[pick(['leaf', 'beads', 'stone', 'match', 'feather', 'gold'])](x + rr(-60, 140), y + rr(-30, 90));
    markSeen([f.id]);
    return rec;
  }

  function chanceAt(x, y) {
    var pool = selectFragments(1, placed);
    if (!pool.length) pool = [pick(FRAGS)];
    var rec = land(pool[0], x - 40, y - 20);
    if (rec) setTimeout(function () { lift(rec); }, reduce ? 0 : 700);
  }

  function drift() {
    seed = newSeed();
    unlift();
    if (!reduce) { driftBtn.classList.remove('is-rolling'); void driftBtn.offsetWidth; driftBtn.classList.add('is-rolling'); }
    if (reduce) { compose(); return; }
    stage.classList.add('is-fading');
    setTimeout(function () { compose(); requestAnimationFrame(function () { stage.classList.remove('is-fading'); }); }, 560);
  }

  function stagePoint(e) { var s = stage.getBoundingClientRect(); return [e.clientX - s.left, e.clientY - s.top]; }
  var lightRaf = 0, lastLight = null;
  function light(e) {
    lastLight = stagePoint(e);
    if (lightRaf) return;
    lightRaf = requestAnimationFrame(function () {
      lightRaf = 0;
      if (!layers.buried) return;
      layers.buried.style.setProperty('--lx', fmt(lastLight[0]) + 'px');
      layers.buried.style.setProperty('--ly', fmt(lastLight[1]) + 'px');
      layers.buried.style.setProperty('--lr', Math.round((150 + (lastLight[1] / H) * 140) * (MOBILE ? .8 : 1)) + 'px');
    });
  }

  function bindRoom() {
    var down = null, drag = null, pan = null, pressTimer = 0, lastTap = { t: 0, x: 0, y: 0 };

    function draggable(t) {
      var n = t.closest('.o, .f');
      if (!n || !stage.contains(n)) return null;
      if (n.classList.contains('o--stain') || n.classList.contains('o--tape')) return null;
      if (n.classList.contains('f') && !n.dataset.surface) return null;
      return n;
    }
    function startDrag(n, e) {
      drag = { n: n, x0: e.clientX, y0: e.clientY, l: parseFloat(n.style.left), t: parseFloat(n.style.top) };
      n.classList.add('is-dragging');
      n.style.zIndex = 600 + (++uid % 300);
      unlift();
    }

    room.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, t: e.target, type: e.pointerType, moved: false };
      light(e);
      var n = draggable(e.target);
      if (e.pointerType === 'mouse') {
        if (n) { startDrag(n, e); e.preventDefault(); }
        else if (!e.target.closest('.f')) { pan = { x: e.clientX, y: e.clientY, l: room.scrollLeft, t: room.scrollTop }; room.classList.add('is-panning'); }
      } else if (n) {
        pressTimer = setTimeout(function () { if (down && !down.moved) startDrag(n, e); }, 320);
      }
    });
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' || drag) light(e);
      if (!down) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; if (!drag) clearTimeout(pressTimer); }
      if (drag) {
        drag.n.style.left = Math.round(drag.l + e.clientX - drag.x0) + 'px';
        drag.n.style.top = Math.round(drag.t + e.clientY - drag.y0) + 'px';
      } else if (pan) {
        room.scrollLeft = pan.l - (e.clientX - pan.x);
        room.scrollTop = pan.t - (e.clientY - pan.y);
      }
    });
    room.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    function end(e) {
      clearTimeout(pressTimer);
      if (!down) return;
      var wasDrag = drag && down.moved, d = down;
      if (drag) {
        drag.n.classList.remove('is-dragging'); drag = null;
        if (wasDrag) { room.dataset.justDragged = '1'; setTimeout(function () { room.dataset.justDragged = ''; }, 60); }
      }
      if (pan) { pan = null; room.classList.remove('is-panning'); }
      down = null;
      if (wasDrag || d.moved || e.type === 'pointercancel') return;
      click(d, e);
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    room.addEventListener('click', function (e) { // keep dragged links from opening
      if (e.target.closest('.o--tapebox') && room.dataset.justDragged === '1') e.preventDefault();
    });

    function click(d, e) {
      var t = d.t, word = t.closest && t.closest('.w.echo');
      var fn = t.closest && t.closest('.f');
      if (word && lifted && fn === lifted.el) { follow(word.dataset.w); return; }
      if (fn && stage.contains(fn) && !layers.buried.contains(fn)) {
        var rec = placed[fn.dataset.id];
        if (rec && rec.el === fn) { if (lifted === rec) unlift(); else { lift(rec); markSeen([rec.f.id]); } }
        return;
      }
      if (t.closest && t.closest('.o')) return;
      // bare wall: one touch drops what you were holding up; two, and something falls out
      var now = Date.now(), pt = stagePoint(e);
      unlift();
      if (now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) { chanceAt(pt[0], pt[1]); lastTap.t = 0; }
      else lastTap = { t: now, x: e.clientX, y: e.clientY };
    }

    var sy = 0;
    room.addEventListener('scroll', function () {
      if (sy) return;
      sy = requestAnimationFrame(function () { sy = 0; stage.style.setProperty('--sy', fmt(room.scrollTop / Math.max(1, H) * 100)); });
    }, { passive: true });

    room.addEventListener('keydown', function (e) { if (e.key === 'Escape') unlift(); });
    driftBtn.addEventListener('click', drift);
    // the die and the plain-reading scrap belong to the wall: put them away below it
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      document.body.classList.toggle('self-off-wall', !es[0].isIntersecting);
    }, { threshold: .35 }).observe(room);
  }

  /* ---------------- data ---------------- */
  function fetchJSON(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function fetchDoc(d, snap) {
    var fallback = function () { var s = (snap.docs || []).filter(function (x) { return x.id === d.id; })[0]; return s ? { id: d.id, name: d.name, group: d.group, text: s.text, live: false } : null; };
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(d.id)) return Promise.resolve(null);
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 3500);
    return fetch('https://docs.google.com/document/d/' + d.id + '/export?format=txt', { signal: ctl && ctl.signal, credentials: 'omit', cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) { clearTimeout(timer); if (t.length < 3 || /<html/i.test(t.slice(0, 400))) throw new Error('not text'); return { id: d.id, name: d.name, group: d.group, text: t, live: true }; })
      .catch(function () { clearTimeout(timer); return fallback(); });
  }

  function load() {
    return Promise.all([fetchJSON('sources.json'), fetchJSON('snapshot.json').catch(function () { return { docs: [] }; })]).then(function (res) {
      var src = res[0], snap = res[1];
      IMAGES = (src.images || []).filter(function (i) { return /^img\/[\w.-]+$/.test(i.src); });
      return Promise.all((src.docs || []).map(function (d) { return fetchDoc(d, snap); })).then(function (docs) {
        DOCS = docs.filter(Boolean);
        DOCS.forEach(function (d) {
          d.frags = P.parseDoc(d.text, d.id.slice(0, 6));
          FRAGS = FRAGS.concat(d.frags);
        });
        var hand = (src.fragments || []).filter(function (x) { return x && typeof x.text === 'string' && x.text.trim(); }).map(function (x, i) {
          var t = x.text.replace(/\r\n?/g, '\n');
          return { id: 'hand-' + P.hash(t), src: 'hand', ord: i, kind: t.indexOf('\n') >= 0 ? 'verse' : 'saying', text: t };
        });
        if (hand.length) { DOCS.push({ id: 'hand', name: 'added by hand', frags: hand, live: false }); FRAGS = FRAGS.concat(hand); }
        FRAGS.forEach(function (f) { BYID[f.id] = f; });
        ECHO = P.echoIndex(FRAGS);
        return { snap: snap };
      });
    });
  }

  function plain(info) {
    var live = DOCS.filter(function (d) { return d.live; }).length, total = DOCS.filter(function (d) { return d.id !== 'hand'; }).length;
    var count = FRAGS.filter(function (f) { return f.kind !== 'label'; }).length;
    plainNote.textContent = live === total
      ? 'Read live from ' + total + ' source pages just now. ' + count + ' fragments, in the order they were written.'
      : 'From the last saved copy' + (info.snap.fetched ? ' (' + new Date(info.snap.fetched).toLocaleDateString() + ')' : '') + '. ' + count + ' fragments, in the order they were written.';
    // docs that share a group read as one section; their own title lines are dropped
    var sections = [], byName = {};
    DOCS.forEach(function (d) {
      var name = d.group || d.name;
      if (!byName[name]) { byName[name] = { name: name, frags: [] }; sections.push(byName[name]); }
      byName[name].frags = byName[name].frags.concat(d.frags.filter(function (f) { return f.kind !== 'label'; }));
    });
    sections.forEach(function (d) {
      var det = el('details', '', plainEl), sum = el('summary', '', det);
      sum.textContent = d.name + ' (' + d.frags.length + ')';
      var ol = el('ol', '', det);
      d.frags.forEach(function (f) {
        var li = el('li', '', ol);
        if (f.kind === 'tape' && /^https:\/\//.test(f.url)) { var a = el('a', '', li); a.href = f.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'A recording (opens ' + new URL(f.url).hostname.replace(/^www\./, '') + ')'; }
        else li.textContent = f.text;
      });
    });
    if (IMAGES.length) {
      var det = el('details', '', plainEl), sum = el('summary', '', det);
      sum.textContent = 'Images on the wall (' + IMAGES.length + ')';
      var grid = el('div', 'self-grid', det);
      IMAGES.forEach(function (im) {
        var b = el('button', 'self-grid__item', grid), img = el('img', '', b);
        b.type = 'button';
        b.setAttribute('aria-label', 'Open image: ' + im.alt);
        img.src = im.src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
        b.addEventListener('click', function () { openImage(im, b); });
      });
    }
  }

  // one viewer for every image: the picture, then its blurb underneath
  var viewer = null;
  function openImage(im, opener) {
    if (!viewer) {
      viewer = el('dialog', 'self-viewer', document.body);
      viewer.setAttribute('aria-label', 'Image');
      var close = el('button', 'self-viewer__close', viewer);
      close.type = 'button'; close.setAttribute('aria-label', 'Close'); close.textContent = '\u00d7';
      close.addEventListener('click', function () { viewer.close(); });
      var fig = el('figure', '', viewer);
      viewer._img = el('img', '', fig);
      viewer._cap = el('figcaption', '', fig);
      viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
      viewer.addEventListener('close', function () { if (viewer._opener) viewer._opener.focus(); });
    }
    viewer._img.src = im.src; viewer._img.alt = im.alt;
    viewer._cap.textContent = im.alt;
    viewer._opener = opener;
    if (viewer.showModal) viewer.showModal(); else viewer.setAttribute('open', '');
  }

  // the drift die: shows a different face for each wall
  var PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
  function dieFace(n) {
    var g = driftBtn.querySelector('.self-die__pips');
    if (!g) return;
    while (g.firstChild) g.removeChild(g.firstChild);
    PIPS[n].forEach(function (p) {
      svg('circle', { cx: p[0] + (Math.random() - .5) * 2, cy: p[1] + (Math.random() - .5) * 2, r: n === 1 ? 10 : 7.5 }, g);
    });
  }

  function noise() {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 140;
      var x = c.getContext('2d'), d = x.createImageData(140, 140);
      for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 70; }
      x.putImageData(d, 0, 0);
      document.documentElement.style.setProperty('--self-noise', 'url(' + c.toDataURL() + ')');
    } catch (e) {}
  }

  noise();
  seed = initSeed();
  load().then(function (info) {
    if (!FRAGS.length) { statusEl.textContent = 'the wall is bare right now'; return; }
    plain(info);
    compose();
    bindRoom();
  }).catch(function () { statusEl.textContent = 'the wall is bare right now'; });
})();
