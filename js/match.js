/* Reading Stars — word matching tuned for young children's speech.
 *
 * Speech recognisers are trained mostly on adults, so what comes back for a
 * 4–6 year old is often "close but not exact" (bawl for ball, tar for car,
 * wed for red). This module decides whether what was heard is close enough
 * to the word we expected, at four leniency levels:
 *   0 exact-ish · 1 normal · 2 gentle (default for the youngest) · 3 very gentle
 * It has no browser dependencies so it can be unit-tested in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else (root.RS = root.RS || {}).Match = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var NUM = { '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six',
    '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', '11': 'eleven', '12': 'twelve' };
  var ORD = { '1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', '6th': 'sixth',
    '7th': 'seventh', '8th': 'eighth', '9th': 'ninth', '10th': 'tenth' };

  // Words that sound the same (or that recognisers swap freely).
  var HOMOPHONES = [
    ['a', 'uh', 'ah'], ['i', 'eye', 'aye'], ['to', 'too', 'two'], ['for', 'four', 'fore'],
    ['see', 'sea'], ['be', 'bee'], ['you', 'u', 'ewe'], ['one', 'won'], ['ate', 'eight'],
    ['no', 'know'], ['new', 'knew'], ['red', 'read'], ['there', 'their', 'theyre'], ['here', 'hear'],
    ['by', 'buy', 'bye'], ['right', 'write'], ['wear', 'where', 'ware'], ['would', 'wood'],
    ['which', 'witch'], ['whole', 'hole'], ['our', 'hour'], ['sun', 'son'], ['blue', 'blew'],
    ['flour', 'flower'], ['meet', 'meat'], ['made', 'maid'], ['pair', 'pear'], ['tale', 'tail'],
    ['plane', 'plain'], ['week', 'weak'], ['wait', 'weight'], ['night', 'knight'], ['not', 'knot'],
    ['bear', 'bare'], ['dear', 'deer'], ['hi', 'high', 'hey'], ['so', 'sew'], ['threw', 'through'],
    ['passed', 'past'], ['mist', 'missed'], ['oh', 'o', 'owe'], ['okay', 'ok'], ['colour', 'color'],
    ['colours', 'colors'], ['favourite', 'favorite'], ['the', 'da', 'duh', 'thee'],
    ['and', 'an', 'n'], ['its', 'is'], ['im', 'am'], ['yeah', 'ya', 'yah'], ['yum', 'yummy', 'young'],
    ['toes', 'tows'], ['bow', 'bough'], ['rolls', 'roles'], ['roar', 'raw'], ['steel', 'steal'],
    ['won', 'one'], ['piece', 'peace'], ['some', 'sum'], ['great', 'grate'], ['whether', 'weather'],
    ['goalie', 'goaly'], ['mitt', 'mit'], ['mitts', 'mits', 'mittens'], ['ya', 'yeah'], ['zed', 'zee', 'z'],
    ['zain', 'zane', 'zayn', 'zen', 'zayne', 'sane', 'saying', 'zion'],
    ['emaan', 'iman', 'eman', 'imaan', 'emon', 'amman', 'amen', 'imam', 'human', 'emma', 'eamon'],
    ['hamza', 'hamsa', 'hamzah', 'homza', 'hansa', 'hamster', 'amza', 'hums'],
    ['hasan', 'hassan', 'hasson', 'hussan', 'hasaan'],
    ['leo', 'lio', 'leeo'], ['leos', 'leo'], ['doyle', 'doyal', 'doil', 'boyle', 'dial'],
    ['messi', 'messy', 'macy', 'messie', 'missy'], ['messis', 'messi', 'messy', 'messys'],
    ['k', 'kay', 'okay'], ['kieran', 'kiran', 'kieron', 'keiran', 'ciaran', 'kyran', 'karen'],
    ['granda', 'grandad', 'grandpa', 'granddad', 'grandma', 'grander'], ['grandas', 'grandads', 'grandpas', 'granda'],
    ['kofi', 'coffee', 'kofie', 'coffey'], ['kofis', 'coffees', 'kofi'], ['amara', 'amira', 'tamara', 'a mara'],
    ['nora', 'norah'], ['freddie', 'freddy', 'ready'], ['kingsbridge', 'kingbridge', 'knightsbridge'],
    ['ashdown', 'ashton', 'ashdowns'], ['ashdowns', 'ashdown'], ['aeroplane', 'airplane'], ['mom', 'mum', 'mam'],
    ['metres', 'meters'], ['kilometres', 'kilometers'], ['grey', 'gray'], ['practise', 'practice'], ['oclock', 'clock']
  ];
  var HOMO = {};
  HOMOPHONES.forEach(function (group, gi) {
    group.forEach(function (w) { if (!(w in HOMO)) HOMO[w] = gi; });
  });

  // Small words recognisers often drop; the reader isn't held up waiting for them.
  var SKIPPABLE = { a: 1, an: 1, the: 1, i: 1, is: 1, it: 1, in: 1, on: 1, to: 1, of: 1, at: 1, and: 1, my: 1, am: 1, up: 1, we: 1, he: 1 };

  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  /** "41" -> "forty one", "250" -> "two hundred and fifty". Leaves anything bigger alone. */
  function numberWords(d) {
    if (d.length > 3 || (d.length > 1 && d.charAt(0) === '0')) return NUM[d] || d;
    var n = parseInt(d, 10), out = [];
    if (n >= 100) { out.push(ONES[Math.floor(n / 100)], 'hundred'); n = n % 100; if (n) out.push('and'); else return out.join(' '); }
    if (n < 20) out.push(ONES[n]);
    else { out.push(TENS[Math.floor(n / 10)]); if (n % 10) out.push(ONES[n % 10]); }
    return out.join(' ');
  }

  /** Break recogniser output into comparable tokens. */
  function tokens(text) {
    if (!text) return [];
    var s = String(text).toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[\u2019']/g, '')
      .replace(/\b\d+(st|nd|rd|th)\b/g, function (o) { return ' ' + (ORD[o] || o) + ' '; })
      .replace(/\b(\d{1,2}):00\b/g, '$1 oclock')
      .replace(/\d+/g, function (d) { return ' ' + numberWords(d) + ' '; })
      .replace(/&/g, ' and ')
      .split(/[^a-z0-9*]+/)
      .filter(Boolean);
  }

  /** Normalise one printed word ("Hi-ya!" -> "hiya", "don't" -> "dont"). */
  function norm(word) {
    var s = String(word || '').toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[^a-z]/g, '');
  }

  function editDistance(a, b) {
    if (a === b) return 0;
    var al = a.length, bl = b.length;
    if (!al) return bl;
    if (!bl) return al;
    var prev = new Array(bl + 1), curr = new Array(bl + 1), i, j;
    for (j = 0; j <= bl; j++) prev[j] = j;
    for (i = 1; i <= al; i++) {
      curr[0] = i;
      for (j = 1; j <= bl; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      var t = prev; prev = curr; curr = t;
    }
    return prev[bl];
  }

  var MAP_STD = { b: 'B', p: 'B', d: 'D', t: 'D', T: 'D', f: 'F', v: 'F', g: 'K', k: 'K',
    j: 'J', C: 'J', S: 'J', s: 'S', z: 'S', m: 'M', n: 'N', l: 'L', r: 'R', w: 'W', y: 'Y' };
  // Folds the swaps young children make: k/g -> t/d ("tar" for car), r/l -> w
  // ("wed" for red), sh/ch -> s, m/n blur.
  var MAP_KID = { b: 'B', p: 'B', d: 'D', t: 'D', T: 'D', g: 'D', k: 'D', f: 'F', v: 'F',
    j: 'S', C: 'S', S: 'S', s: 'S', z: 'S', m: 'N', n: 'N', l: 'W', r: 'W', w: 'W', y: 'W' };
  var VOWELS = 'aeiou';
  var phonCache = {};

  /** Consonant skeleton of a word. `kid` uses the child-speech folding. */
  function phon(word, kid) {
    var ck = (kid ? '1' : '0') + word;
    if (phonCache[ck] !== undefined) return phonCache[ck];
    var s = norm(word);
    if (!s) return (phonCache[ck] = '');
    s = s.replace(/^kn|^gn|^pn/, 'n').replace(/^wr/, 'r').replace(/^wh/, 'w').replace(/mb$/, 'm')
      .replace(/tch/g, 'C').replace(/ch/g, 'C').replace(/sh/g, 'S').replace(/ph/g, 'f').replace(/th/g, 'T')
      .replace(/ck/g, 'k').replace(/qu/g, 'kw').replace(/q/g, 'k').replace(/x/g, 'ks')
      .replace(/dg(?=[eiy])/g, 'j').replace(/gh(?=[aeiou])/g, 'g').replace(/gh/g, '')
      .replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/ng/g, 'n');
    var map = kid ? MAP_KID : MAP_STD, out = '', prev = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i), next = s.charAt(i + 1);
      var vowelish = VOWELS.indexOf(ch) >= 0 || ch === 'h' || (ch === 'y' && i > 0) ||
        (ch === 'w' && i > 0 && VOWELS.indexOf(next) < 0);
      if (vowelish) { if (i === 0) out += 'A'; prev = ''; continue; }
      var code = map[ch];
      if (code && code !== prev) out += code;
      prev = code || '';
    }
    return (phonCache[ck] = out);
  }

  function stem(w) {
    var s = w;
    if (s.length > 5 && /ing$/.test(s)) s = s.slice(0, -3);
    else if (s.length > 4 && /ed$/.test(s)) s = s.slice(0, -2);
    else if (s.length > 4 && /es$/.test(s)) s = s.slice(0, -2);
    else if (s.length > 3 && /s$/.test(s)) s = s.slice(0, -1);
    if (s.length > 3 && /e$/.test(s)) s = s.slice(0, -1);                      // skate / skating
    if (s.length > 3 && s.charAt(s.length - 1) === s.charAt(s.length - 2)) s = s.slice(0, -1); // run / running
    return s;
  }

  function same(h, t) {
    return h === t || (HOMO[h] !== undefined && HOMO[h] === HOMO[t]);
  }

  /**
   * Is `heard` close enough to `target`?
   * @param {string} heard   one token from the recogniser
   * @param {string} target  normalised expected word
   * @param {number} lev     leniency 0..3
   * @param {string[]=} extra  per-child learned alternatives for this target
   */
  function wordMatch(heard, target, lev, extra) {
    if (!heard || !target) return false;
    // Chrome masks words it thinks are rude ("p***"); children saying "puck" hit this.
    if (heard.indexOf('*') >= 0) return true;
    if (same(heard, target)) return true;
    if (extra && extra.indexOf(heard) >= 0) return true;
    lev = lev || 0;
    var L = target.length, hl = heard.length;
    var d = editDistance(heard, target);
    if (lev <= 0) return L >= 6 && d <= 1;

    if (stem(heard) === stem(target) && L >= 3) return true;
    var lenGap = Math.abs(hl - L);
    var k1h = phon(heard, false), k1t = phon(target, false);
    // Level 1 — same consonant skeleton and only a small spelling gap.
    if (k1h === k1t && lenGap <= 2 && d <= (L <= 3 ? 1 : 2) && L >= 2) return true;
    if (L >= 5 && d <= 1) return true;
    if (L >= 8 && d <= 2) return true;
    if (lev === 1) return false;

    // Level 2 — fold typical child-speech substitutions.
    var k2h = phon(heard, true), k2t = phon(target, true);
    if (k2h === k2t && lenGap <= 3 && d <= 3) return true;
    if (L >= 3 && d <= 1) return true;
    if (L >= 6 && d <= 2) return true;
    if (k2t.length >= 2 && k2h.charAt(0) === k2t.charAt(0) && editDistance(k2h, k2t) <= 1 && d <= 2) return true;
    if (target.indexOf('th') >= 0) {            // "fumb" for thumb, "dat" for that
      var subs = ['f', 'd', 't'];
      for (var si = 0; si < subs.length; si++) {
        var alt = target.replace(/th/g, subs[si]);
        if (heard === alt || (alt.length >= 4 && editDistance(heard, alt) <= 1)) return true;
      }
    }
    if (lev === 2) return false;

    // Level 3 — the child has already tried a couple of times; be generous.
    if (L >= 3 && d <= 2) return true;
    if (L <= 2 && d <= 1) return true;
    if (k2h && k2t && k2h.charAt(0) === k2t.charAt(0) && lenGap <= 2 && d <= 3) return true;
    return false;
  }

  /**
   * Does any heard token (or two neighbours joined, for "fire truck"/"firetruck")
   * match any of the targets? Used for single-word prompts.
   */
  function anyMatch(toks, targets, lev, extraFor) {
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], joined = i + 1 < toks.length ? t + toks[i + 1] : null;
      for (var k = 0; k < targets.length; k++) {
        var target = targets[k], extra = extraFor ? extraFor(target) : null;
        if (wordMatch(t, target, lev, extra)) return target;
        if (joined && target.length >= 5 && wordMatch(joined, target, Math.min(lev, 1), extra)) return target;
      }
    }
    return null;
  }

  /**
   * Follow a reader through a sentence.
   * Walks the heard tokens against the expected words starting at `from`.
   * Words before `pos` were already accepted, so they are matched generously;
   * the word at `pos` uses `levAtPos` (raised after failed tries); later words
   * use `lev`. Returns how far the reader got and which words were assumed.
   */
  function align(toks, words, from, pos, lev, levAtPos, extraFor) {
    var n = words.length, p = from, soft = [];
    function L(i) { return i < pos ? 3 : (i === pos ? levAtPos : lev); }
    function hit(tok, i) { return i < n && wordMatch(tok, words[i], L(i), extraFor ? extraFor(words[i]) : null); }
    for (var ti = 0; ti < toks.length && p < n; ti++) {
      var tok = toks[ti], nextTok = toks[ti + 1];
      if (hit(tok, p)) { p++; continue; }
      // "cup cake" heard for "cupcake"
      if (nextTok && words[p].length >= 4 && wordMatch(tok + nextTok, words[p], Math.min(L(p), 1))) { p++; ti++; continue; }
      // "cupcake" heard for "cup cake"
      if (p + 1 < n && tok.length >= 3 && (words[p].length + words[p + 1].length) >= 4) {
        var pair = words[p] + words[p + 1];
        if (wordMatch(tok, pair, Math.min(L(p), 1)) || (phon(tok, false) === phon(pair, false) && editDistance(tok, pair) <= 3)) { p += 2; continue; }
      }
      // A small word was dropped by the recogniser, or the word was already passed.
      if (p + 1 < n && (SKIPPABLE[words[p]] || p < pos) && hit(tok, p + 1)) { soft.push(p); p += 2; continue; }
      // Two small words in a row dropped ("of the").
      if (p + 2 < n && SKIPPABLE[words[p]] && SKIPPABLE[words[p + 1]] && hit(tok, p + 2)) { soft.push(p, p + 1); p += 3; continue; }
      // Any word dropped, but the next two words are both clearly there.
      if (p + 2 < n && nextTok && same(tok, words[p + 1]) && hit(nextTok, p + 2)) { soft.push(p); p += 3; ti++; continue; }
      // otherwise: noise, ignore this token
    }
    return { pos: p, soft: soft };
  }

  /**
   * Split a printed sentence into display words + their normalised form.
   * Hyphenated words ("Hi-ya!") become two parts; `glue` means "no space after".
   */
  function sentenceWords(text) {
    var out = [];
    String(text).split(/\s+/).filter(Boolean).forEach(function (chunk) {
      // (no regex look-behind here: older Safari cannot parse it)
      var parts = chunk.replace(/([A-Za-z])-(?=[A-Za-z])/g, '$1-\u0001').split('\u0001');
      parts.forEach(function (part, i) {
        var n = norm(part);
        if (n) out.push({ raw: part, norm: n, glue: i < parts.length - 1 });
      });
    });
    return out;
  }

  return {
    tokens: tokens, norm: norm, editDistance: editDistance, phon: phon, wordMatch: wordMatch,
    anyMatch: anyMatch, align: align, sentenceWords: sentenceWords, same: same, SKIPPABLE: SKIPPABLE
  };
});
