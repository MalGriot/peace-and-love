/* Self: turns the raw text of a source doc into fragments.
   Shared by the page (self.js) and the snapshot script (scripts/self/sync.mjs),
   so the live pull and the fallback snapshot always split text the same way.

   The text is never corrected, completed or reworded. The only things removed
   are invisible characters (BOM, zero-width space/non-joiner) and the export's
   bullet markers, which are formatting, not writing. */
(function (root) {
  'use strict';

  // FNV-1a, base36. Content-addressed ids: an edited line becomes a new
  // fragment, nothing is ever overwritten or lost.
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }

  function clean(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[﻿​‌]/g, '');
  }

  var BULLET = /^\s*[*•●◦-]\s+/;
  var RULE = /^\s*_{6,}\s*$/;
  var URL_ONLY = /^\s*<?(https?:\/\/[^\s>]+)>?\s*$/;

  // Split a long block into nearly equal pieces of at most `max` lines.
  function chunk(lines, max) {
    if (lines.length <= max) return [lines];
    var parts = Math.ceil(lines.length / max), size = Math.ceil(lines.length / parts), out = [];
    for (var i = 0; i < lines.length; i += size) out.push(lines.slice(i, i + size));
    return out;
  }

  function parseDoc(text, src) {
    var lines = clean(text).split('\n');
    var isList = lines.some(function (l) { return BULLET.test(l); });
    var raw = []; // {lines:[], kind}

    if (isList) {
      var cur = null, seenBullet = false;
      lines.forEach(function (l) {
        if (RULE.test(l)) return;
        if (BULLET.test(l)) {
          seenBullet = true;
          cur = { lines: [l.replace(BULLET, '').replace(/\s+$/, '')], kind: 'saying' };
          raw.push(cur);
        } else if (!l.trim()) {
          // blank line inside a list: keep it as part of the thought
          if (cur && cur.lines[cur.lines.length - 1] !== '') cur.lines.push('');
        } else if (!seenBullet) {
          raw.push({ lines: [l.trim()], kind: 'label' });
        } else if (cur) {
          cur.lines.push(l.replace(/\s+$/, ''));
        }
      });
      raw.forEach(function (r) { while (r.lines.length && r.lines[r.lines.length - 1] === '') r.lines.pop(); });
    } else {
      var block = [];
      var flush = function () {
        if (!block.length) return;
        chunk(block, 7).forEach(function (c) { raw.push({ lines: c, kind: 'verse' }); });
        block = [];
      };
      lines.forEach(function (l) {
        if (RULE.test(l)) { flush(); return; }
        var u = l.match(URL_ONLY);
        if (u) { flush(); raw.push({ lines: [u[1]], kind: 'tape', url: u[1] }); return; }
        if (!l.trim()) { flush(); return; }
        block.push(l.replace(/\s+$/, ''));
      });
      flush();
    }

    var count = {};
    return raw.filter(function (r) { return r.lines.join('').trim(); }).map(function (r, i) {
      var t = r.lines.join('\n');
      var base = src + '-' + hash(t);
      count[base] = (count[base] || 0) + 1;
      var f = { id: count[base] > 1 ? base + '-' + count[base] : base, src: src, ord: i, kind: r.kind, text: t };
      if (r.kind === 'verse' && r.lines.length === 1) f.kind = 'line';
      if (r.url) f.url = r.url;
      return f;
    });
  }

  var STOP = ('that this with your from have they what when will just like than then there their them were been '
    + 'into only some more most over also very each about would could should which while where because ever '
    + 'every even does doesn dont didn cant aint gonna imma your youre yours mine thats it\'s i\'m you\'re '
    + 'can\'t don\'t ain\'t won\'t isn\'t wasn\'t i\'ve i\'ll you\'ll we\'re they\'re what\'s it\'ll let\'s '
    + 'these those here being make made upon still though cuz yeah need know got get gets said say says much many '
    + 'through never right take around come always first last long think show turn keep better back gone going '
    + 'want wanna give really nothing something everything thing things done ever whole might shit fuck fucking').split(' ');
  var stopSet = {};
  STOP.forEach(function (w) { stopSet[w] = 1; });

  function words(text) {
    return (text.toLowerCase().match(/[a-zÀ-ɏ][a-zÀ-ɏ'’]{3,}/g) || [])
      .map(function (w) { return w.replace(/[’]/g, "'").replace(/'s$/, ''); })
      .filter(function (w) { return w.length > 3 && !stopSet[w]; });
  }

  // word -> [fragment ids]; only words that recur across 2..max fragments.
  function echoIndex(frags, max) {
    max = max || 24;
    var idx = {};
    frags.forEach(function (f) {
      var seen = {};
      words(f.text).forEach(function (w) {
        if (seen[w]) return; seen[w] = 1;
        (idx[w] = idx[w] || []).push(f.id);
      });
    });
    Object.keys(idx).forEach(function (w) { if (idx[w].length < 2 || idx[w].length > max) delete idx[w]; });
    return idx;
  }

  var api = { parseDoc: parseDoc, echoIndex: echoIndex, words: words, hash: hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SelfParse = api;
})(this);
