/* Reading Stars — the game itself: screens, the letter game, the reading game, rewards. */
(function () {
  'use strict';
  var RS = window.RS, M = RS.Match, A = RS.Audio, H = RS.Hear;

  /* ================================================================ helpers */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function picHTML(pic) { return typeof pic === 'string' ? pic : pic.svg; }
  function numWord(n) { return ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] || String(n); }
  function buddyHTML(p) { return '<span class="' + (p.buddy.flip ? 'flip' : '') + '">' + p.buddy.pic + '</span>'; }
  function starsHTML(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<span class="' + (i < n ? '' : 'off') + '">⭐</span>'; return s; }

  /* ================================================================ saved progress */
  var KEY = 'readingStars.v1';
  function defaults() {
    return {
      v: 1,
      settings: {
        music: true, mode: 'auto', strict: 'auto', readBack: true,
        zed: /^en-(CA|GB|AU|NZ|IE|IN|ZA)/i.test(navigator.language || '')
      },
      players: {}
    };
  }
  var save = (function () {
    var d = defaults();
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && raw.v === 1) {
        for (var k in raw.settings || {}) d.settings[k] = raw.settings[k];
        d.players = raw.players || {};
      }
    } catch (e) {}
    return d;
  })();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  function pdata(id) {
    var p = save.players[id];
    if (!p) p = save.players[id] = {};
    if (!p.done) p.done = {};
    if (!p.aliases) p.aliases = {};
    if (typeof p.unlocked !== 'number') p.unlocked = 0;
    return p;
  }
  function totalStars(pd) { var n = 0; for (var k in pd.done) n += pd.done[k].stars || 0; return n; }

  /* ================================================================ state */
  var S = {
    player: null, pd: null,       // who is playing + their saved data
    run: 0,                       // bumps whenever we leave a flow, so old async work stops
    screen: 'home',
    prompt: null,                 // the thing currently waiting on the child
    checked: {},                  // players who did the sound check since this page loaded
    openAll: false,               // grown-up opened every stage
    played: 0,                    // stages finished since this page loaded
    cur: null,                    // { w, s, world, unit }
    silentAssists: 0
  };

  function newRun() {
    S.run++;
    if (S.prompt) { var p = S.prompt; S.prompt = null; try { p.cancel(); } catch (e) {} }
    H.unlisten();
    A.hush();
    return S.run;
  }
  function alive(run) { return run === S.run; }

  function worldsOf(p) {
    if (p.kind === 'letters') {
      return RS.ZAIN_STAGES.map(function (st) {
        return { id: st.id, name: st.name, icon: st.icon, theme: st.theme,
          sub: st.review ? 'All the letters' : st.letters.toUpperCase().split('').join(' '),
          units: [{ id: st.id, title: st.name, sticker: st.sticker, stage: st }] };
      });
    }
    var chapter = 0;
    return RS.WORLDS[p.id].map(function (w, i) {
      if (p.serial) w.stories.forEach(function (st) { st.chapter = ++chapter; });
      return { id: w.id, name: w.name, icon: w.icon, theme: w.theme, sub: (p.serial ? 'Part ' : 'Level ') + (i + 1), units: w.stories };
    });
  }
  function nextRef() {
    var ws = worldsOf(S.player), n = S.pd.next;
    if (n && ws[n.w] && ws[n.w].units[n.s]) return n;
    return { w: 0, s: 0 };
  }

  function wantMode() {
    var m = save.settings.mode;
    if (m === 'auto') return H.srSupported ? 'speech' : 'voice';
    if (m === 'speech' && !H.srSupported) return 'voice';
    return m;
  }
  function baseLev() {
    var s = save.settings.strict;
    if (s === 'gentle') return 2;
    if (s === 'normal') return 1;
    if (s === 'exact') return 0;
    return (S.pd && typeof S.pd.lev === 'number') ? S.pd.lev : (S.player ? S.player.leniency : 1);
  }
  function aliasFor(target) { return S.pd ? S.pd.aliases[target] : null; }
  /** Remember what the recogniser hears when this child says a word, so it passes first time next time. */
  function learnAlias(target, heardText, isLetter) {
    if (!S.pd || !target || !heardText) return;
    var toks = M.tokens(heardText);
    if (toks.length !== 1) return;
    var h = toks[0];
    if (h.length < 1 || h.length > 12 || h.indexOf('*') >= 0) return;
    if (isLetter) { if (h.length > 5) return; }
    else {
      if (h === target || h.length < 2) return;
      var near = M.editDistance(h, target) <= Math.max(2, Math.floor(target.length / 2)) ||
        M.phon(h, true).charAt(0) === M.phon(target, true).charAt(0);
      if (!near) return;
    }
    var key = isLetter ? '_' + target : target;
    var list = S.pd.aliases[key] || (S.pd.aliases[key] = []);
    if (list.indexOf(h) < 0) { list.push(h); if (list.length > 6) list.shift(); persist(); }
  }

  /* ================================================================ screens + scenery */
  function show(id) {
    $$('.screen').forEach(function (s) { s.classList.toggle('is-on', s.id === id); });
    S.screen = id;
    document.body.dataset.screen = id;
  }
  function setTheme(theme) {
    if (document.body.dataset.theme === theme && $('#floaters').childElementCount) return;
    document.body.dataset.theme = theme;
    var box = $('#floaters'); box.innerHTML = '';
    var bits = RS.THEME_BITS[theme] || (S.player ? S.player.icons : RS.THEME_BITS.home);
    var n = window.innerWidth < 720 ? 7 : 12;
    for (var i = 0; i < n; i++) {
      var f = el('span', 'floater');
      f.textContent = bits[i % bits.length];
      f.style.left = (3 + Math.random() * 90) + '%';
      f.style.top = (2 + Math.random() * 88) + '%';
      f.style.fontSize = (1.3 + Math.random() * 1.7).toFixed(2) + 'rem';
      f.style.animationDuration = (9 + Math.random() * 10).toFixed(1) + 's';
      f.style.animationDelay = (-Math.random() * 10).toFixed(1) + 's';
      box.appendChild(f);
    }
  }
  var toastTimer = null;
  function toast(text, ms) {
    var t = $('#toast'); t.textContent = text; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ms || 4500);
  }
  function openOverlay(id) { $('#' + id).hidden = false; }
  function closeOverlay(id) { $('#' + id).hidden = true; }

  /* ================================================================ talking */
  function setBubble(text) {
    var b = $('#' + S.screen + ' .bubble-text');
    if (b) b.textContent = text;
  }
  /** The buddy says something out loud (and shows it). Listening pauses meanwhile. */
  function say(text, o) {
    o = o || {};
    if (o.show !== false) setBubble(o.show || text);
    document.body.classList.add('talking');
    H.pause();
    A.music.duck(true);
    return A.speak(text, o).then(function () {
      document.body.classList.remove('talking');
      H.resume();
      A.music.duck(false);
    });
  }

  /* ================================================================ home */
  function buildLogo() {
    var logo = $('#logo'); logo.innerHTML = '';
    ['Reading', 'Stars'].forEach(function (word) {
      var w = el('span', 'logo-word');
      word.split('').forEach(function (ch) { w.appendChild(el('span', 'logo-tile', ch)); });
      logo.appendChild(w);
    });
  }
  function buildHome() {
    var box = $('#player-cards'); box.innerHTML = '';
    RS.PLAYER_ORDER.forEach(function (id) {
      var p = RS.PLAYERS[id], stars = totalStars(pdata(id));
      var b = el('button', 'pcard pcard-' + id);
      b.type = 'button';
      b.setAttribute('aria-label', p.name + ', ' + p.blurb);
      b.innerHTML = '<span class="pcard-art"><span class="' + (p.buddy.flip ? 'flip' : '') + '">' + p.buddy.pic + '</span></span>' +
        '<span class="pcard-name">' + esc(p.name) + '</span>' +
        '<span class="pcard-blurb">' + esc(p.blurb) + '</span>' +
        '<span class="pcard-icons">' + p.icons.join(' ') + '</span>' +
        '<span class="pcard-stars">' + (stars ? '⭐ ' + stars : 'New') + '</span>';
      b.addEventListener('click', function () { choosePlayer(id); });
      box.appendChild(b);
    });
  }
  function goHome() {
    newRun();
    closeOverlay('reward'); stopConfetti();
    H.closeMic();
    S.player = null; S.pd = null;
    document.body.dataset.player = '';
    buildHome();
    show('home'); setTheme('home');
    A.music.start('home');
  }
  function choosePlayer(id) {
    A.unlock(); A.sfx('tap');
    S.player = RS.PLAYERS[id]; S.pd = pdata(id);
    document.body.dataset.player = id;
    if (S.checked[id]) showMap(); else soundCheck();
  }

  /* ================================================================ sound check */
  function setStep(name) {
    var order = ['speaker', 'mic', 'voice', 'done'], at = order.indexOf(name);
    $$('.check-steps li').forEach(function (li) {
      var i = order.indexOf(li.dataset.step);
      li.classList.toggle('done', i < at);
      li.classList.toggle('on', i === at);
    });
  }
  function isDenied(reason) { return reason === 'not-allowed' || reason === 'service-not-allowed' || reason === 'audio-capture' || reason === 'denied'; }

  function soundCheck() {
    var run = newRun(), p = S.player;
    show('check'); setTheme('p-' + p.id); A.music.stop();
    H.reset(); H.onLevel = null;
    var mic = $('#check-mic'), word = $('#check-word'), note = $('#check-note');
    $('#check-buddy').innerHTML = buddyHTML(p);
    mic.hidden = false; mic.dataset.state = 'wait'; mic.style.removeProperty('--lv');
    word.hidden = true; $('#check-heard').textContent = ''; note.textContent = '';
    $('#check-actions').hidden = true; $('#check-skip').hidden = false;
    setStep('speaker');

    var mode = wantMode();
    if (mode === 'tap') {
      mic.hidden = true;
      H.setMode('tap');
      say('Hi ' + p.name + '! I am ' + p.buddy.name + '. Read out loud, then tap the thumbs up.').then(function () {
        if (alive(run)) finishCheck(run, 'tap');
      });
      return;
    }

    var gotTap, tapped = new Promise(function (r) { gotTap = r; });
    mic.onclick = function () {
      if (mic.dataset.state !== 'wait') return;
      A.unlock(); A.hush(); H.clearPause();
      mic.dataset.state = 'on'; setStep('mic');
      note.textContent = 'If the browser asks to use the microphone, choose Allow.';
      // Start listening inside the tap itself: some browsers only allow it there.
      gotTap(mode === 'speech' ? helloBySpeech(run) : helloByVoice(run));
    };
    say('Hi ' + p.name + '! I am ' + p.buddy.name + '. Tap the microphone, then say hello!');

    tapped.then(function (r) {
      if (!alive(run)) return;
      note.textContent = '';
      if (r.ok && mode === 'speech') {
        A.sfx('ding'); setStep('voice');
        return warmUp(run).then(function (w) {
          if (!alive(run) || !w) return;
          if (w.broken) return fallbackToVoice(run, true);
          S.pd.lev = (w.hits < w.total) ? Math.min(2, p.leniency + 1) : p.leniency;
          persist();
          finishCheck(run, 'speech');
        });
      }
      if (r.ok) {
        A.sfx('ding');
        return H.setMode('voice').then(function (m) { if (alive(run)) finishCheck(run, m); });
      }
      // Word recognition did not start or heard nothing (on Safari it also fails when dictation is
      // switched off). Try the plain microphone: if that is blocked too, we explain how to fix it.
      if (mode === 'speech' && r.reason !== 'cancel') return fallbackToVoice(run, false);
      if (r.reason !== 'cancel') checkProblem(run, isDenied(r.reason) ? 'denied' : 'quiet');
    });
  }

  function meter(level, speaking) {
    var mic = $('#check-mic');
    mic.style.setProperty('--lv', level.toFixed(2));
    if (mic.dataset.state === 'on' || mic.dataset.state === 'hearing') mic.dataset.state = speaking ? 'hearing' : 'on';
  }

  /** Listen for a first "hello" with the speech recogniser. Starts synchronously. */
  function helloBySpeech(run) {
    return new Promise(function (resolve) {
      var started = false, done = false, timer = null, tries = 0;
      function fin(v) {
        if (done) return; done = true; clearTimeout(timer); S.prompt = null; H.unlisten(); resolve(v);
      }
      S.prompt = { kind: 'hello', expect: function () { return 'hello'; }, cancel: function () { fin({ ok: false, reason: 'cancel' }); } };
      function arm() {
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (done) return;
          if (++tries >= 2) return fin({ ok: false, reason: 'silent' });
          say('I can\'t hear you yet. Say hello!').then(function () { if (!done) arm(); });
        }, 8000);
      }
      H.closeMic();
      H.mode = 'speech';
      document.body.dataset.mode = 'speech';
      H.listen({
        onState: function (s) {
          if (s === 'listening' && !started) { started = true; setBubble('Say hello!'); arm(); }
        },
        onInterim: function (toks, text) { $('#check-heard').textContent = 'I heard: ' + text; if (toks.length) fin({ ok: true, heard: text }); },
        onFinal: function (alts, text) { if (alts.some(function (a) { return a.length; })) fin({ ok: true, heard: text }); },
        onVoice: function (on) { $('#check-mic').dataset.state = on ? 'hearing' : 'on'; },
        onFatal: function (reason) { fin({ ok: false, reason: reason }); }
      });
      // The permission prompt may sit on screen for a while before listening starts.
      timer = setTimeout(function () { if (!started) fin({ ok: false, reason: 'nostart' }); }, 30000);
    });
  }

  /** Listen for a first "hello" by microphone level only. */
  function helloByVoice(run) {
    return H.openMic().then(function (ok) {
      if (!alive(run)) return { ok: false, reason: 'cancel' };
      if (!ok) return { ok: false, reason: 'denied' };
      H.onLevel = meter;
      setBubble('Say hello!');
      return H.waitForVoice(9000).then(function (v) {
        if (v || !alive(run)) return { ok: v };
        return say('I can\'t hear you yet. Say hello, nice and loud!').then(function () { return H.waitForVoice(9000); })
          .then(function (v2) { return { ok: v2, reason: 'silent' }; });
      });
    });
  }

  function fallbackToVoice(run, micKnownGood) {
    H.unlisten();
    var step = micKnownGood ? Promise.resolve({ ok: true }) : helloByVoice(run);
    return step.then(function (r) {
      if (!alive(run)) return;
      if (!r.ok) return checkProblem(run, r.reason === 'denied' ? 'denied' : 'quiet');
      return H.setMode('voice').then(function (m) {
        if (!alive(run)) return;
        if (m === 'voice') { A.sfx('ding'); finishCheck(run, 'voice'); } else checkProblem(run, 'denied');
      });
    });
  }

  /** One spoken try at a word or phrase during the warm-up. */
  function listenOnce(run, exp, ms) {
    return new Promise(function (resolve) {
      var done = false, last = '', started = false, timer;
      function fin(v) {
        if (done) return; done = true; clearTimeout(timer); S.prompt = null; H.unlisten();
        v.started = started; resolve(v);
      }
      S.prompt = { kind: 'warmup', expect: function () { return exp.join(' '); }, cancel: function () { fin({ matched: false, heard: '', cancelled: true }); } };
      var lev = baseLev();
      function full(toks) { return M.align(toks, exp, 0, 0, lev, lev, aliasFor).pos >= exp.length; }
      function heard(text) { if (text) { last = text; $('#check-heard').textContent = 'I heard: ' + text; } }
      H.listen({
        onState: function (s) { if (s === 'listening') started = true; },
        onInterim: function (toks, text) { started = true; heard(text); if (full(toks)) fin({ matched: true, heard: text }); },
        onFinal: function (alts, text) {
          started = true; heard(text);
          if (alts.some(full)) return fin({ matched: true, heard: last });
          if (alts.some(function (a) { return a.length; })) fin({ matched: false, heard: last });
        },
        onVoice: function (on) { $('#check-mic').dataset.state = on ? 'hearing' : 'on'; },
        onFatal: function () { fin({ matched: false, heard: last, fatal: true }); }
      });
      timer = setTimeout(function () { fin({ matched: false, heard: last }); }, ms);
    });
  }

  /** A couple of practice words: confirms word recognition works and tunes it to this child. */
  async function warmUp(run) {
    var phrases = S.player.warmup, hits = 0, word = $('#check-word'), sawRecogniser = false;
    for (var i = 0; i < phrases.length; i++) {
      var phrase = phrases[i];
      var exp = M.sentenceWords(phrase).map(function (w) { return w.norm; });
      word.hidden = false; word.textContent = phrase; word.className = 'check-word';
      $('#check-heard').textContent = '';
      await say('Now say: ' + phrase + '!', { show: 'Say: ' + phrase });
      if (!alive(run)) return null;
      var r = await listenOnce(run, exp, 8000);
      if (!alive(run) || r.cancelled) return null;
      if (r.fatal || !r.started) {
        if (!sawRecogniser) return { broken: true };
        break;
      }
      sawRecogniser = true;
      if (!r.heard && i === 0) {
        await say('One more time. Say: ' + phrase + '!', { show: 'Say: ' + phrase });
        if (!alive(run)) return null;
        r = await listenOnce(run, exp, 8000);
        if (!alive(run) || r.cancelled) return null;
      }
      if (r.matched) { hits++; word.classList.add('ok'); A.sfx('ding'); }
      else if (r.heard) { if (exp.length === 1) learnAlias(exp[0], r.heard); word.classList.add('meh'); A.sfx('pop'); }
      await sleep(650);
      if (!alive(run)) return null;
    }
    return { hits: hits, total: phrases.length };
  }

  function checkProblem(run, kind) {
    var mic = $('#check-mic');
    mic.dataset.state = 'off'; H.onLevel = null; H.closeMic();
    $('#check-word').hidden = true;
    setBubble(kind === 'denied' ? 'I can\'t use the microphone.' : 'I still can\'t hear you.');
    $('#check-note').textContent = kind === 'denied'
      ? 'The microphone is blocked or missing. Allow it from the icon beside the web address, then try again.'
      : 'Check that the right microphone is chosen and not muted, then try again.';
    $('#check-actions').hidden = false;
  }

  function finishCheck(run, mode) {
    S.checked[S.player.id] = true;
    H.onLevel = null;
    document.body.dataset.mode = H.mode;
    setStep('done');
    $('#check-mic').dataset.state = 'done';
    $('#check-word').hidden = true; $('#check-skip').hidden = true;
    A.sfx('star');
    var line = mode === 'speech' ? 'I can hear you! Let\'s play!' : mode === 'voice' ? 'I can hear your voice! Let\'s play!' : 'Let\'s play!';
    if (mode === 'voice' && H.srSupported === false) {
      S.mapNote = 'This browser cannot recognise words, so the game listens for any voice. Chrome, Edge or Safari can check each word.';
    } else if (mode === 'voice') {
      S.mapNote = 'Word recognition is not responding here, so the game is listening for any voice instead.';
    } else if (mode === 'tap') {
      S.mapNote = 'Playing with taps: read out loud, then tap 👍.';
    } else S.mapNote = '';
    say(line).then(function () { if (alive(run)) showMap(); });
  }

  /* ================================================================ map */
  function modeLabel() { return H.mode === 'speech' ? '🎤 Words' : H.mode === 'voice' ? '🎤 Voice' : '👆 Taps'; }
  function modeTitle() {
    return H.mode === 'speech' ? 'The game checks each word with speech recognition'
      : H.mode === 'voice' ? 'The game listens for any voice' : 'The game uses taps instead of the microphone';
  }

  function showMap() {
    lastStartKey = '';
    newRun();
    closeOverlay('reward'); stopConfetti();
    show('map'); setTheme('p-' + S.player.id);
    document.body.dataset.mode = H.mode;
    A.music.duck(false);
    A.music.start(S.player.tune);
    buildMap();
    if (S.mapNote) { toast(S.mapNote, 7000); S.mapNote = ''; }
  }

  function buildMap() {
    var p = S.player, pd = S.pd, ws = worldsOf(p), next = nextRef();
    $('#map-buddy').innerHTML = buddyHTML(p);
    $('#map-name').textContent = p.name;
    var got = 0; ws.forEach(function (w) { w.units.forEach(function (u) { if (pd.done[u.id]) got++; }); });
    $('#map-stats').textContent = '⭐ ' + totalStars(pd) + '  ·  ' + got + ' sticker' + (got === 1 ? '' : 's');
    var chip = $('#map-mode'); chip.textContent = modeLabel(); chip.title = modeTitle(); chip.setAttribute('aria-label', modeTitle());
    var banner = $('#map-banner');
    banner.hidden = !S.openAll;
    banner.textContent = 'Every stage is open. Tap one to start there.';

    var list = $('#map-list'); list.innerHTML = '';
    var currentCard = null;
    // A serial story opens one chapter at a time: everything read so far, plus the next one.
    var reach = 0;
    if (p.serial) ws.forEach(function (w) { w.units.forEach(function (u) { if (pd.done[u.id] && u.chapter > reach) reach = u.chapter; }); });
    ws.forEach(function (w, wi) {
      var open = S.openAll || wi <= pd.unlocked;
      if (p.serial) open = S.openAll || w.units[0].chapter <= reach + 1;
      var card = el('div', 'wcard theme-' + w.theme + (open ? '' : ' locked') + (wi === next.w ? ' current' : ''));
      card.innerHTML = '<div class="wcard-head"><span class="wcard-icon">' + w.icon + '</span><div><h3>' + esc(w.name) + '</h3><p>' + esc(w.sub) + '</p></div>' +
        (open ? '' : '<span class="wcard-lock" aria-label="locked">🔒</span>') + '</div>';
      var row = el('div', 'wcard-units');
      w.units.forEach(function (u, ui) {
        var d = pd.done[u.id];
        var isNext = wi === next.w && ui === next.s;
        var unitOpen = open && (!p.serial || S.openAll || u.chapter <= reach + 1);
        var b = el('button', 'unit' + (d ? ' done' : '') + (isNext ? ' next' : '') + (unitOpen ? '' : ' shut'));
        b.type = 'button';
        b.innerHTML = '<span class="unit-title">' + (isNext ? '▶ ' : '') + (p.kind === 'letters' ? 'Play' : (p.serial ? u.chapter + '. ' : '') + esc(u.title)) + '</span>' +
          '<span class="unit-stars">' + (unitOpen ? starsHTML(d ? d.stars : 0) : '🔒') + '</span>';
        b.addEventListener('click', function () {
          if (!unitOpen) {
            card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
            A.sfx('nope');
            toast(p.serial ? 'This chapter opens when the one before it has been read. Grown-ups can open any chapter: press and hold “Grown-ups”.'
              : 'This one opens after the stage before it. Grown-ups can open any stage: press and hold “Grown-ups”.');
            return;
          }
          startUnit(wi, ui);
        });
        row.appendChild(b);
      });
      card.appendChild(row);
      list.appendChild(card);
      if (wi === next.w) currentCard = card;
    });
    var nu = ws[next.w].units[next.s];
    $('#map-play-label').textContent = p.kind === 'letters' ? 'Play ' + nu.title : p.serial ? 'Chapter ' + nu.chapter + ': ' + nu.title : 'Read “' + nu.title + '”';
    if (currentCard && currentCard.scrollIntoView) { try { currentCard.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }

  function openStickers() {
    var grid = $('#sticker-grid'); grid.innerHTML = '';
    worldsOf(S.player).forEach(function (w) {
      w.units.forEach(function (u) {
        var got = !!S.pd.done[u.id];
        var s = el('div', 'sticker' + (got ? ' got' : ''));
        s.textContent = got ? u.sticker : '?';
        s.title = u.title;
        grid.appendChild(s);
      });
    });
    openOverlay('stickers');
  }

  /* ================================================================ grown-ups */
  function setSeg(id, value) { $$('#' + id + ' button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === value); b.setAttribute('aria-pressed', b.dataset.v === value ? 'true' : 'false'); }); }
  function openParent() {
    var st = save.settings;
    $('#set-openall').checked = S.openAll;
    $('#set-readback').checked = !!st.readBack;
    $('#set-music').checked = !!st.music;
    $('#set-zed').checked = !!st.zed;
    fillVoices();
    setSeg('set-mode', st.mode); setSeg('set-strict', st.strict);
    describeMode();
    var r = $('#set-reset'); r.textContent = 'Reset ' + S.player.name + '’s progress'; r.dataset.armed = '';
    openOverlay('parent');
  }
  function fillVoices() {
    var sel = $('#set-voice'), list = A.voices(), current = A.voiceName(), note = $('#set-voice-note');
    sel.innerHTML = '';
    var auto = el('option'); auto.value = ''; auto.textContent = 'Best available (automatic)'; sel.appendChild(auto);
    list.forEach(function (v) {
      var o = el('option'); o.value = v.name;
      o.textContent = v.name.replace(/\s*\(English.*?\)|\s+-\s+English.*$/i, '') + (v.british ? ' · British' : '') + (v.natural ? ' · natural' : '');
      sel.appendChild(o);
    });
    sel.value = save.settings.voice || '';
    if (sel.value !== (save.settings.voice || '')) sel.value = '';
    sel.disabled = !list.length;
    var top = list[0];
    if (!list.length) note.textContent = 'This device has no talking voice, so the game shows its words instead.';
    else if (top.british && top.natural) note.textContent = 'Using “' + current + '”, a natural British voice.';
    else if (top.british) note.textContent = 'Using “' + current + '”. For a warmer, more lifelike narrator, play in Microsoft Edge, or add an “Enhanced” or “Premium” British voice in this device’s speech settings.';
    else note.textContent = 'This device has no British voice. Using “' + current + '”. Microsoft Edge includes lifelike British voices.';
  }
  function describeMode() {
    var now = H.mode === 'speech' ? 'checking each word with speech recognition' : H.mode === 'voice' ? 'listening for any voice' : 'taps only';
    var extra = H.srSupported ? '' : ' This browser has no speech recognition, so “Check words” is not available.';
    $('#set-mode-now').textContent = 'Right now: ' + now + '.' + extra;
  }
  function wireParent() {
    var hold = $('#map-parent'), timer = null;
    function start(e) {
      if (e && e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      if (e && e.type === 'keydown') { e.preventDefault(); openParent(); return; }
      hold.classList.add('holding');
      clearTimeout(timer);
      timer = setTimeout(function () { hold.classList.remove('holding'); openParent(); }, 1100);
    }
    function stop() { clearTimeout(timer); hold.classList.remove('holding'); }
    hold.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { hold.addEventListener(ev, stop); });
    hold.addEventListener('keydown', start);
    hold.addEventListener('click', function () { if (!$('#parent').hidden) return; toast('Grown-ups: press and hold this button.', 2500); });
    hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    $('#set-openall').addEventListener('change', function () { S.openAll = this.checked; buildMap(); });
    $('#set-readback').addEventListener('change', function () { save.settings.readBack = this.checked; persist(); });
    $('#set-music').addEventListener('change', function () { save.settings.music = this.checked; persist(); A.setMusic(this.checked); });
    $('#set-zed').addEventListener('change', function () { save.settings.zed = this.checked; persist(); });
    $('#set-voice').addEventListener('change', function () {
      save.settings.voice = this.value; persist(); A.setVoice(this.value); fillVoices();
      say('Hello! I am your reading buddy. Shall we read a story?', { show: false });
    });
    $('#set-voice-try').addEventListener('click', function () { say('Hello! I am your reading buddy. Shall we read a story?', { show: false }); });
    $('#set-mode').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      save.settings.mode = b.dataset.v; persist(); setSeg('set-mode', b.dataset.v);
      H.reset();
      H.setMode(wantMode()).then(function () { document.body.dataset.mode = H.mode; describeMode(); buildMap(); });
    });
    $('#set-strict').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      save.settings.strict = b.dataset.v; persist(); setSeg('set-strict', b.dataset.v);
    });
    $('#set-check').addEventListener('click', function () { closeOverlay('parent'); S.checked[S.player.id] = false; soundCheck(); });
    $('#set-reset').addEventListener('click', function () {
      if (this.dataset.armed !== '1') { this.dataset.armed = '1'; this.textContent = 'Tap again to erase stars and stickers'; return; }
      var keep = S.pd.aliases;
      save.players[S.player.id] = { aliases: keep };
      S.pd = pdata(S.player.id); persist();
      this.dataset.armed = ''; this.textContent = 'Progress reset';
      buildMap();
    });
  }

  /* ================================================================ play: shared pieces */
  function setProgress(done, total) {
    var p = total ? Math.max(0, Math.min(1, done / total)) : 0;
    var t = $('#track'); t.style.setProperty('--p', p.toFixed(3)); t.setAttribute('aria-valuenow', Math.round(p * 100));
  }
  function setCount(text) { $('#hud-count').textContent = text; }
  function micState(state) { $('#mic').dataset.state = state; }
  function setHeard(text) { $('#play-heard').textContent = text ? 'I heard: ' + text : ''; }
  function setAssist(fn) {
    var b = $('#btn-assist');
    b.classList.remove('pulse');
    b.hidden = !fn; b.onclick = fn ? function () { A.sfx('tap'); fn(); } : null;
  }
  function setHear(fn) { var b = $('#btn-hear'); b.hidden = !fn; b.onclick = fn || null; }
  function wobbleSheet() { var s = $('#sheet'); s.classList.remove('wobble'); void s.offsetWidth; s.classList.add('wobble'); }
  function sparkle() {
    var sheet = $('#sheet');
    for (var i = 0; i < 6; i++) {
      var s = el('span', 'spark emo', pick(['⭐', '✨', '🌟']));
      s.style.left = '50%'; s.style.top = '45%';
      var ang = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 130;
      s.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      s.style.setProperty('--dy', Math.round(Math.sin(ang) * dist) + 'px');
      sheet.appendChild(s);
      (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 900); })(s);
    }
  }
  /** If a grown-up keeps having to press 👍 and the recogniser never reports any speech, stop relying on it. */
  function noteAssist(sawSpeech) {
    if (H.mode !== 'speech' || save.settings.mode !== 'auto') return;
    if (sawSpeech) { S.silentAssists = 0; return; }
    if (++S.silentAssists >= 3) {
      S.silentAssists = 0;
      H.setMode('voice').then(function (m) {
        document.body.dataset.mode = m;
        toast(m === 'voice' ? 'I am having trouble hearing words here, so I will listen for a voice instead.' : 'Playing with taps: read out loud, then tap 👍.', 6000);
      });
    }
  }

  var lastStart = 0, lastStartKey = '';
  async function startUnit(w, s) {
    // A child hammering the button should start one stage, not several.
    var now = Date.now(), key = w + ':' + s;
    if (key === lastStartKey && now - lastStart < 400) return;
    lastStart = now; lastStartKey = key;
    A.unlock();
    var p = S.player, pd = S.pd, world = worldsOf(p)[w], unit = world.units[s];
    if (w > pd.unlocked) { pd.unlocked = w; persist(); }
    var run = newRun();
    S.cur = { w: w, s: s, world: world, unit: unit };
    closeOverlay('reward'); stopConfetti();
    show('play'); setTheme(world.theme); A.music.stop();
    document.body.dataset.mode = H.mode;
    $('#play-buddy').innerHTML = buddyHTML(p);
    var runner = $('#track-runner'); runner.textContent = p.track.runner; runner.classList.toggle('flip', !!p.track.flip);
    $('#track-goal').textContent = p.track.goal;
    setProgress(0, 1); setCount(''); setHeard(''); micState('off'); setAssist(null); setHear(null);
    $('#sheet').innerHTML = '';
    if (H.mode === 'voice') { await H.openMic(); if (!alive(run)) return; }
    try {
      if (p.kind === 'letters') await runLetters(run, unit.stage);
      else await runStory(run, unit);
    } catch (err) {
      if (window.console) console.error(err);
      if (alive(run)) { toast('Something went wrong. Back to the map.'); showMap(); }
    }
  }

  /**
   * Wait for the child to say one of the targets.
   * spec: { fuzzy: [words], exact: [words], extraFor(target), learn, learnLetter }
   * Resolves { how: 'match' | 'voice' | 'tap' | 'cancel', attempts, heard }.
   */
  function promptSay(run, spec, o) {
    o = o || {};
    return new Promise(function (resolve) {
      var attempts = 0, done = false, lastHeard = '', idle = null, nudges = 0, sawSpeech = false;
      var maxMiss = S.player.maxMiss;
      function fin(how) {
        if (done) return;
        done = true; clearTimeout(idle); S.prompt = null; H.unlisten(); micState('off'); setAssist(null);
        if ((how === 'voice' || how === 'tap') && lastHeard && spec.learn) learnAlias(spec.learn, lastHeard, spec.learnLetter);
        if (how === 'tap') noteAssist(sawSpeech);
        if (how === 'match' || how === 'voice') S.silentAssists = 0;
        resolve({ how: how, attempts: attempts, heard: lastHeard });
      }
      S.prompt = { kind: 'say', expect: function () { return (spec.exact && spec.exact[0]) || spec.fuzzy[0]; }, cancel: function () { fin('cancel'); } };
      function check(toks) {
        var lev = Math.min(3, baseLev() + attempts);
        return (spec.exact && M.anyMatch(toks, spec.exact, 0)) || M.anyMatch(toks, spec.fuzzy, lev, spec.extraFor);
      }
      function arm() {
        clearTimeout(idle);
        idle = setTimeout(function () {
          if (done) return;
          nudges++;
          if (o.hint) o.hint();
          if (nudges <= 2 && o.remodel) say(o.remodel).then(function () { if (!done) arm(); });
          else $('#btn-assist').classList.add('pulse');
        }, 9000);
      }
      setAssist(function () { fin('tap'); });
      micState(H.mode === 'voice' ? 'on' : 'off');
      if (H.mode === 'tap') setBubble((o.tapHint || 'Say it out loud') + ', then tap 👍');
      H.listen({
        onState: function (st) { if (!done && st === 'listening') micState('on'); },
        onInterim: function (toks, text) { sawSpeech = true; setHeard(text); if (check(toks)) fin('match'); },
        onFinal: function (alts, text) {
          sawSpeech = true;
          if (text) { lastHeard = text; setHeard(text); }
          for (var i = 0; i < alts.length; i++) if (check(alts[i])) return fin('match');
          if (!alts.some(function (a) { return a.length; })) return;
          attempts++;
          wobbleSheet();
          if (o.hint) o.hint();
          if (attempts >= maxMiss) return fin('voice');      // they tried: that counts
          A.sfx('nope');
          if (o.remodel) say(o.remodel).then(function () { if (!done) arm(); }); else arm();
        },
        onBurst: function (ms) { if (ms >= 180) fin('voice'); },
        onVoice: function (on) { if (!done) micState(on ? 'hearing' : 'on'); },
        onFatal: function () {}
      });
      arm();
    });
  }

  async function cheer(run, r, line) {
    A.sfx('ding'); sparkle();
    await say(line || pick(Math.random() < 0.35 ? S.player.praise : RS.PRAISE));
  }

  /* ================================================================ Zain: letters */
  function letterName(ch) { return ch === 'z' ? (save.settings.zed ? 'zed' : 'zee') : ch.toUpperCase(); }
  function lineFor(ch) {
    var L = RS.LETTERS[ch], name = letterName(ch);
    if (L.ends) return cap(L.word) + ' ends with the letter ' + name + '.';
    if (ch === 'a') return cap(L.word) + ' starts with the letter ' + name + '.';   // "A is for…" gets read as "uh is for"
    return name + ' is for ' + L.word + '.';
  }
  function markWord(word, ch, ends) {
    var i = ends ? word.lastIndexOf(ch) : word.indexOf(ch);
    if (i < 0) return esc(word);
    return esc(word.slice(0, i)) + '<b>' + esc(word.charAt(i)) + '</b>' + esc(word.slice(i + 1));
  }
  function showLetter(ch, phase, useAlso) {
    var L = RS.LETTERS[ch], o = useAlso ? L.also : L;
    $('#sheet').innerHTML = '<div class="letter-view phase-' + phase + '">' +
      '<div class="glyph" aria-label="letter ' + ch + '"><span class="up">' + ch.toUpperCase() + '</span><span class="lo">' + ch + '</span></div>' +
      '<div class="obj"><div class="pic">' + picHTML(o.pic) + '</div><div class="objword">' + markWord(o.word, ch, L.ends) + '</div></div></div>';
  }
  function setPhase(phase) { var v = $('#sheet .letter-view'); if (v) v.className = 'letter-view phase-' + phase; }
  function wordSpec(ch) {
    var L = RS.LETTERS[ch], main = L.say || [M.norm(L.word)];
    return {
      fuzzy: main.concat([M.norm(L.also.word)]),
      learn: main[0],
      extraFor: function (t) { var learned = aliasFor(t) || []; return main.indexOf(t) >= 0 ? L.hear.concat(learned) : learned; }
    };
  }
  function letterSpec(ch) {
    var w = wordSpec(ch);
    return { exact: RS.LETTER_HEAR[ch].concat(aliasFor('_' + ch) || []), fuzzy: w.fuzzy, extraFor: w.extraFor, learn: ch, learnLetter: true };
  }
  function firstTry(r) { return r.attempts === 0 && r.how !== 'cancel' && (r.how === 'match' || H.mode !== 'speech'); }

  async function runLetters(run, stage) {
    var p = S.player;
    var letters = stage.review ? shuffle(stage.letters.split('')).slice(0, stage.review) : stage.letters.split('');
    var quizCount = stage.review ? 0 : 4;
    var total = letters.length * (stage.review ? 1 : 2) + quizCount, step = 0, first = 0, asked = 0;
    function bump() { step++; setProgress(step, total); }
    function score(r) { asked++; if (firstTry(r)) first++; }

    await say(stage.review ? 'Welcome to the A B C Grand Prix! Tell me each letter.'
      : 'Welcome to the ' + stage.name + '! Let\'s meet ' + numWord(letters.length) + ' letters.');
    if (!alive(run)) return;

    for (var i = 0; i < letters.length; i++) {
      var ch = letters[i], L = RS.LETTERS[ch], name = letterName(ch), r;
      setCount((i + 1) + ' of ' + letters.length);
      A.sfx('whoosh');

      if (stage.review) {
        showLetter(ch, 'guess');
        await say('What letter is this?'); if (!alive(run)) return;
        r = await promptSay(run, letterSpec(ch), {
          remodel: 'What letter is this?', tapHint: 'Say the letter',
          hint: function () { var v = $('#sheet .letter-view'); if (v) v.classList.add('reveal'); }
        });
        if (!alive(run)) return;
        score(r); setPhase('meet');
        await cheer(run, r, 'Yes! ' + lineFor(ch)); if (!alive(run)) return;
        bump();
        continue;
      }

      // Meet the letter
      showLetter(ch, 'meet');
      await say('This is the letter ' + name + '.'); if (!alive(run)) return;
      if (L.sound) {
        await say(name + ' says ' + L.sound + '.', { show: ch.toUpperCase() + ' says “' + L.sound + '”' });
        if (!alive(run)) return;
      }
      await say(lineFor(ch)); if (!alive(run)) return;

      // Say the picture word
      setPhase('word');
      await say('Your turn! Say, ' + L.word + '!', { show: 'Your turn! Say: ' + L.word }); if (!alive(run)) return;
      r = await promptSay(run, wordSpec(ch), { remodel: 'Say, ' + L.word + '!', tapHint: 'Say “' + L.word + '”' });
      if (!alive(run)) return;
      score(r); await cheer(run, r); if (!alive(run)) return; bump();

      // Say the letter name
      setPhase('letter');
      await say('Now say the letter ' + name + '!', { show: 'Now say the letter: ' + ch.toUpperCase() }); if (!alive(run)) return;
      r = await promptSay(run, letterSpec(ch), { remodel: 'Say the letter ' + name + '!', tapHint: 'Say the letter ' + ch.toUpperCase() });
      if (!alive(run)) return;
      score(r); await cheer(run, r); if (!alive(run)) return; bump();

      // A second picture for the same letter
      showLetter(ch, 'also', true); A.sfx('pop');
      await say(cap(L.also.word) + (L.ends ? ' ends with the letter ' : ' starts with the letter ') + name + ', too!'); if (!alive(run)) return;
      if (ch === p.name.charAt(0).toLowerCase()) {
        await say('And the letter ' + name + ' is for ' + p.name + '. That\'s you!', { show: ch.toUpperCase() + ' is for ' + p.name + '. That’s you!' });
        if (!alive(run)) return;
      }
    }

    if (quizCount) {
      var q = await runQuiz(run, letters, quizCount, bump);
      if (!alive(run)) return;
      asked += q.asked; first += q.first;
    }
    finishUnit(run, asked ? first / asked : 1);
  }

  async function runQuiz(run, letters, count, bump) {
    var all = 'abcdefghijklmnopqrstuvwxyz'.split('');
    var qs = shuffle(letters);
    while (qs.length < count) qs.push(pick(letters));
    qs = qs.slice(0, count);
    var first = 0;
    setCount('Tap!');
    await say('Now a tapping game. Tap the right one!');
    if (!alive(run)) return { asked: 0, first: 0 };
    for (var i = 0; i < qs.length; i++) {
      var ch = qs[i], type = i % 2 === 0 ? 'letter' : 'pic';
      var others = shuffle(letters.filter(function (c) { return c !== ch; }));
      while (others.length < 2) { var c = pick(all); if (c !== ch && others.indexOf(c) < 0) others.push(c); }
      var res = await askChoice(run, ch, type, shuffle([ch, others[0], others[1]]));
      if (!alive(run)) return { asked: i, first: first };
      if (res.tries === 0) first++;
      bump();
    }
    return { asked: qs.length, first: first };
  }

  function askChoice(run, ch, type, choices) {
    return new Promise(function (resolve) {
      var tries = 0, done = false, L = RS.LETTERS[ch], name = letterName(ch);
      var spoken = type === 'letter' ? 'Tap the letter ' + name + '.' : 'Which one ' + (L.ends ? 'ends' : 'starts') + ' with the letter ' + name + '?';
      var sheet = $('#sheet'); sheet.innerHTML = '';
      var box = el('div', 'quiz quiz-' + type);
      var q = el('p', 'quiz-q', type === 'letter' ? '<span>Tap the letter you hear</span>'
        : '<span>Which one ' + (L.ends ? 'ends' : 'starts') + ' with</span> <b>' + ch.toUpperCase() + '</b>');
      var again = el('button', 'btn-round quiz-again', '🔊'); again.type = 'button'; again.setAttribute('aria-label', 'Hear it again');
      again.addEventListener('click', function () { if (!done) say(spoken); });
      q.appendChild(again);
      var row = el('div', 'choices');
      var buttons = {};
      choices.forEach(function (c) {
        var b = el('button', 'choice');
        b.type = 'button';
        b.innerHTML = type === 'letter' ? '<span><span class="up">' + c.toUpperCase() + '</span><span class="lo">' + c + '</span></span>'
          : '<span class="pic">' + picHTML(RS.LETTERS[c].pic) + '</span>';
        b.setAttribute('aria-label', type === 'letter' ? 'letter ' + c : RS.LETTERS[c].word);
        b.dataset.choice = c;
        buttons[c] = b;
        b.addEventListener('click', function () {
          if (done || b.classList.contains('wrong')) return;
          if (c === ch) {
            done = true; S.prompt = null;
            b.classList.add('right'); A.sfx('ding'); sparkle();
            say(pick(RS.PRAISE)).then(function () { resolve({ tries: tries }); });
          } else {
            tries++; b.classList.add('wrong'); A.sfx('nope');
            if (tries >= 2) buttons[ch].classList.add('hint');
          }
        });
        row.appendChild(b);
      });
      box.appendChild(q); box.appendChild(row); sheet.appendChild(box);
      S.prompt = { kind: 'choice', expect: function () { return ch; }, cancel: function () { done = true; resolve({ tries: 9 }); } };
      micState('off'); setHeard('');
      say(spoken);
    });
  }

  /* ================================================================ Emaan + Hamza: reading */
  function renderPage(page) {
    var words = M.sentenceWords(page[0]);
    var sheet = $('#sheet');
    sheet.innerHTML = '<div class="read-view"><div class="scene">' + page[1] + '</div><p class="sentence"></p></div>';
    var line = $('.sentence', sheet);
    var n = words.length;
    line.classList.add(n <= 5 ? 'len-s' : n <= 8 ? 'len-m' : n <= 12 ? 'len-l' : n <= 18 ? 'len-xl' : 'len-p');
    if (n > 18) $('.read-view', sheet).classList.add('is-para');
    words.forEach(function (w) {
      w.el = el('span', 'word');
      w.el.textContent = w.raw;
      line.appendChild(w.el);
      if (!w.glue) line.appendChild(document.createTextNode(' '));
    });
    return words;
  }

  /**
   * Follow the child through one sentence, word by word.
   * Resolves an array with one entry per word: 'ok' | 'soft' (a small word the
   * recogniser dropped) | 'helped' (needed the word read out, or was skipped).
   */
  function followSentence(run, words) {
    return new Promise(function (resolve) {
      var n = words.length, exp = words.map(function (w) { return w.norm; });
      var pos = 0, segBase = 0, attempts = 0, done = false, advancedThisSeg = false;
      var status = [], helped = {}, lastHeard = '', sawSpeech = false, idle = null, idleStage = 0;
      var maxMiss = S.player.maxMiss;

      function mark() {
        words.forEach(function (w, i) {
          w.el.classList.toggle('now', i === pos);
          w.el.onclick = i === pos ? modelWord : null;
        });
      }
      function finish() {
        if (done) return;
        done = true; clearTimeout(idle); S.prompt = null; H.unlisten(); micState('off'); setAssist(null); setHear(null);
        words.forEach(function (w) { w.el.classList.remove('now'); w.el.onclick = null; });
        resolve(status);
      }
      function advance(to, soft, how) {
        if (done || to <= pos) return;
        for (var i = pos; i < to; i++) {
          var st = helped[i] ? 'helped' : (how || (soft && soft.indexOf(i) >= 0 ? 'soft' : 'ok'));
          status[i] = st;
          var e = words[i].el;
          e.classList.remove('now', 'wobble');
          e.classList.add('done', 'pop');
          if (st === 'helped') e.classList.add('was-helped');
        }
        if (n <= 18) A.sfx('pop');            // a pop per word is too much inside a paragraph
        pos = to; attempts = 0; idleStage = 0; advancedThisSeg = true; lastHeard = '';
        if (pos >= n) return finish();
        mark(); arm();
      }
      function wobble() { var e = words[pos].el; e.classList.remove('wobble'); void e.offsetWidth; e.classList.add('wobble'); }
      /** Read the current word aloud for the child to copy. */
      function modelWord() {
        if (done) return;
        helped[pos] = true; idleStage = Math.max(idleStage, 2);
        clearTimeout(idle);
        A.sfx('tap');
        say(words[pos].raw.replace(/[^A-Za-z'’-]/g, ''), { show: false, rate: 0.8 }).then(function () { if (!done) arm(); });
      }
      function arm() {
        clearTimeout(idle);
        idle = setTimeout(function () {
          if (done) return;
          idleStage++;
          if (idleStage === 1) { wobble(); setBubble('Tap the yellow word to hear it.'); arm(); }
          else if (idleStage === 2) { modelWord(); }
          else { $('#btn-assist').classList.add('pulse'); setBubble('Tap 👍 to keep going.'); }
        }, idleStage === 0 ? 10000 : 9000);
      }
      function handle(alts, isFinal, text) {
        if (done) return;
        sawSpeech = true;
        if (text) { lastHeard = text; setHeard(text); }
        var lev = baseLev(), levNow = Math.min(3, lev + attempts), best = pos, bestSoft = null;
        alts.forEach(function (toks) {
          var r = M.align(toks, exp, segBase, pos, lev, levNow, aliasFor);
          if (r.pos <= pos && toks.length) {
            // The earlier part of this utterance no longer lines up; judge its last words on their own.
            var r2 = M.align(toks.slice(-2), exp, pos, pos, lev, levNow, aliasFor);
            if (r2.pos > r.pos) r = r2;
          }
          if (r.pos > best) { best = r.pos; bestSoft = r.soft; }
        });
        if (best > pos) advance(best, bestSoft);
        if (isFinal && !done) {
          var missed = !advancedThisSeg && alts.some(function (a) { return a.length; });
          if (missed && pos > 0) {
            // Re-reading words that were already accepted (or the recogniser repeating itself) is not a miss.
            var top = alts[0] || [];
            var echo = top.length > 0 && top.every(function (t) {
              for (var i = Math.max(0, pos - 8); i < pos; i++) if (M.wordMatch(t, exp[i], 2)) return true;
              return false;
            });
            if (echo) missed = false;
          }
          segBase = pos; advancedThisSeg = false;
          if (missed) miss();
        }
      }
      function miss() {
        attempts++;
        wobble();
        if (attempts >= maxMiss) {                 // they have tried: move on rather than frustrate
          helped[pos] = true;
          learnAlias(exp[pos], lastHeard);
          return advance(pos + 1, null, 'helped');
        }
        if (attempts === maxMiss - 1) modelWord(); else A.sfx('nope');
      }

      S.prompt = { kind: 'read', expect: function () { return exp[pos]; }, rest: function () { return exp.slice(pos); },
        cancel: function () { if (!done) { done = true; clearTimeout(idle); resolve(status); } } };
      setHear(modelWord);
      setAssist(function () {
        if (done) return;
        var vouched = H.mode !== 'speech' || !!lastHeard;      // a grown-up heard it even if we did not
        if (H.mode === 'speech') { noteAssist(sawSpeech); if (lastHeard) learnAlias(exp[pos], lastHeard); }
        segBase = pos + 1;
        advance(pos + 1, null, vouched && !helped[pos] ? 'ok' : 'helped');
        segBase = pos; advancedThisSeg = false;
      });
      micState(H.mode === 'voice' ? 'on' : 'off');
      H.listen({
        onState: function (st) { if (!done && st === 'listening') micState('on'); },
        onInterim: function (toks, text) { handle([toks], false, text); },
        onFinal: function (alts, text) { handle(alts, true, text); },
        onSegmentEnd: function () { segBase = pos; advancedThisSeg = false; },
        onBurst: function (ms) {
          if (done) return;
          var k = Math.max(1, Math.min(3, Math.round(ms / 480)));
          advance(Math.min(n, pos + k), null, 'ok');
        },
        onVoice: function (on) { if (!done) micState(on ? 'hearing' : 'on'); },
        onFatal: function () {}
      });
      mark(); arm();
    });
  }

  /** The buddy reads the finished sentence back smoothly while the words light up. */
  async function readBack(words, text) {
    var rate = 0.95, total = Math.max(900, text.length * 62 / rate), sum = 0, t = 120, timers = [];
    words.forEach(function (w) { sum += w.norm.length + 2; });
    words.forEach(function (w) {
      timers.push(setTimeout(function () {
        words.forEach(function (x) { x.el.classList.remove('echo'); });
        w.el.classList.add('echo');
      }, t));
      t += total * (w.norm.length + 2) / sum;
    });
    await say(text, { show: false, rate: rate });
    timers.forEach(clearTimeout);
    words.forEach(function (x) { x.el.classList.remove('echo'); });
    await sleep(250);
  }

  async function runStory(run, unit) {
    var p = S.player, pages = unit.pages, stats = { good: 0, total: 0 };
    var tip = H.mode === 'tap' ? 'Read the yellow word out loud, then tap 👍' : 'Read the yellow word out loud.';
    setProgress(0, pages.length);
    var heading = p.serial ? '<span class="chapter-no">Chapter ' + unit.chapter + '</span>' : '';
    $('#sheet').innerHTML = '<div class="read-view"><div class="scene">' + unit.sticker + '</div><p class="sentence len-s">' + heading + '<b>' + esc(unit.title) + '</b></p></div>';
    if (p.serial) {
      await say('Chapter ' + unit.chapter + '. ' + unit.title + '.', { show: 'Chapter ' + unit.chapter + ': ' + unit.title });
      if (!alive(run)) return;
      if (unit.recap) { await say((unit.chapter > 1 ? 'The story so far. ' : '') + unit.recap, { show: unit.recap }); if (!alive(run)) return; }
      if (!S.pd.readTip) { await say('Read the yellow word out loud.'); if (!alive(run)) return; }
    } else {
      await say(unit.title + '. ' + (S.pd.readTip ? 'Here we go!' : 'Read the yellow word out loud.'), { show: unit.title });
      if (!alive(run)) return;
    }
    S.pd.readTip = true;

    for (var i = 0; i < pages.length; i++) {
      setCount((i + 1) + ' of ' + pages.length);
      var words = renderPage(pages[i]);
      setBubble(i === 0 ? tip : pick(['Your turn!', 'Keep going!', 'Read this one!', 'You can do it!']));
      setHeard('');
      var status = await followSentence(run, words);
      if (!alive(run)) return;
      for (var k = 0; k < words.length; k++) { stats.total++; if (status[k] !== 'helped') stats.good++; }
      A.sfx('ding'); sparkle();
      var scene = $('#sheet .scene'); if (scene) scene.classList.add('cheer');
      setProgress(i + 1, pages.length);
      setBubble(pick(p.praise.concat(RS.PRAISE)));
      if (save.settings.readBack && p.readBack !== false) await readBack(words, pages[i][0]); else await sleep(900);
      if (!alive(run)) return;
    }
    finishUnit(run, stats.total ? stats.good / stats.total : 1);
  }

  /* ================================================================ rewards + what comes next */
  /** Choose the next stage from how well this one went. */
  function recommend(w, s, ratio) {
    var p = S.player, pd = S.pd, ws = worldsOf(p);
    function firstUndone(wi) {
      var us = ws[wi].units;
      for (var i = 0; i < us.length; i++) if (!pd.done[us[i].id]) return i;
      return -1;
    }
    function weakest(wi) {
      var us = ws[wi].units, best = 0, low = 99;
      for (var i = 0; i < us.length; i++) { var st = pd.done[us[i].id] ? pd.done[us[i].id].stars : 0; if (st < low) { low = st; best = i; } }
      return best;
    }
    function up() {
      if (w + 1 >= ws.length) return { ref: { w: w, s: weakest(w) }, why: 'finished' };
      var f = firstUndone(w + 1);
      return { ref: { w: w + 1, s: f < 0 ? 0 : f }, why: 'up' };
    }
    if (p.kind === 'letters') return up();
    if (p.serial) {
      if (s + 1 < ws[w].units.length) return { ref: { w: w, s: s + 1 }, why: 'chapter' };
      if (w + 1 < ws.length) return { ref: { w: w + 1, s: 0 }, why: 'chapter' };
      return { ref: { w: 0, s: 0 }, why: 'book' };
    }

    var measured = H.mode === 'speech';
    var und = firstUndone(w);
    if (measured && ratio >= 0.9) return up();                         // reading this level well: harder passages
    if (!measured || ratio >= 0.6) {                                   // doing fine: more practice at this level
      if (und >= 0) return { ref: { w: w, s: und }, why: 'same' };
      return up();
    }
    if (w > 0) return { ref: { w: w - 1, s: weakest(w - 1) }, why: 'down' };   // finding it hard: step back
    return { ref: { w: w, s: und >= 0 ? und : s }, why: 'again' };
  }

  function finishUnit(run, ratio) {
    var p = S.player, pd = S.pd, cur = S.cur, unit = cur.unit, ws = worldsOf(p);
    var hi = p.kind === 'letters' ? 0.75 : 0.9, lo = p.kind === 'letters' ? 0.4 : 0.7;
    var stars = ratio >= hi ? 3 : ratio >= lo ? 2 : 1;
    var prev = pd.done[unit.id];
    pd.done[unit.id] = { stars: Math.max(stars, prev ? prev.stars : 0), n: (prev ? prev.n : 0) + 1, last: Math.round(ratio * 100) };
    var rec = recommend(cur.w, cur.s, ratio);
    pd.next = rec.ref;
    pd.unlocked = Math.max(pd.unlocked, rec.ref.w);
    persist();
    S.played++;

    var nextWorld = ws[rec.ref.w], nextUnit = nextWorld.units[rec.ref.s];
    var msg;
    if (rec.why === 'up') msg = (p.kind === 'letters' ? 'Next stop: ' : 'Level up! Next stop: ') + nextWorld.name + '.';
    else if (rec.why === 'same') msg = 'Next story: ' + nextUnit.title + '.';
    else if (rec.why === 'chapter') msg = 'Next, chapter ' + nextUnit.chapter + ': ' + nextUnit.title + '.';
    else if (rec.why === 'book') msg = 'You have read the whole book! Start again, or pick a favourite chapter.';
    else if (rec.why === 'down') msg = 'Let\'s warm up with an easier story next.';
    else if (rec.why === 'finished') msg = 'You finished the whole map! Play your favourites again.';
    else msg = 'Let\'s read one more here.';

    $('#reward-title').textContent = stars === 3 ? pick(['Amazing!', 'Superstar!', 'Fantastic!']) : stars === 2 ? pick(['Great job!', 'Well done!']) : 'You did it!';
    var starBox = $('#reward-stars'); starBox.innerHTML = '<span>⭐</span><span>⭐</span><span>⭐</span>';
    $('#reward-sticker').innerHTML = '<span class="sticker new">' + unit.sticker + '</span><span>' + (prev ? 'Sticker earned again!' : 'New sticker!') + '</span>';
    $('#reward-msg').textContent = msg;
    var brk = $('#reward-break');
    brk.hidden = S.played < 2;
    brk.textContent = 'That is ' + numWord(S.played) + ' done today. Time for a wiggle break?';
    $('#reward-next-label').textContent = rec.why === 'finished' ? 'Play again' : rec.why === 'book' ? 'Read it again' : rec.why === 'chapter' ? 'Chapter ' + nextUnit.chapter : nextUnit.title;
    $('#reward-next').onclick = function () { startUnit(rec.ref.w, rec.ref.s); };
    $('#reward-again').onclick = function () { startUnit(cur.w, cur.s); };

    openOverlay('reward');
    confetti();
    A.sfx('fanfare');
    setTimeout(function () { if (alive(run)) A.sfx(p.cheer); }, 1300);
    $$('span', starBox).forEach(function (sp, i) {
      setTimeout(function () { if (alive(run) && i < stars) { sp.classList.add('lit'); A.sfx('star'); } }, 500 + i * 380);
    });
    setTimeout(function () {
      if (!alive(run)) return;
      A.music.start(p.tune);
      say($('#reward-title').textContent + ' You earned a sticker! ' + msg, { show: false });
    }, 2000);
  }

  /* ================================================================ confetti */
  var confettiRaf = null;
  function stopConfetti() {
    cancelAnimationFrame(confettiRaf);
    var c = $('#confetti'), ctx = c.getContext && c.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, c.width, c.height);
  }
  function confetti() {
    var c = $('#confetti'), ctx = c.getContext && c.getContext('2d');
    if (!ctx || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var W = c.width = window.innerWidth, Hh = c.height = window.innerHeight;
    var colors = ['#ffd23f', '#ff5a4e', '#2fbf71', '#2fb4ff', '#ff5fa8', '#7a5cff'];
    var parts = [], n = Math.min(140, Math.round(W / 7));
    for (var i = 0; i < n; i++) {
      parts.push({ x: Math.random() * W, y: -20 - Math.random() * Hh * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4,
        s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colors[i % colors.length] });
    }
    var t0 = performance.now();
    cancelAnimationFrame(confettiRaf);
    (function frame(now) {
      var age = now - t0;
      ctx.clearRect(0, 0, W, Hh);
      if (age > 3600) return;
      ctx.globalAlpha = age > 2800 ? Math.max(0, 1 - (age - 2800) / 800) : 1;
      parts.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.03;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); ctx.restore();
      });
      confettiRaf = requestAnimationFrame(frame);
    })(t0);
  }

  /* ================================================================ wiring */
  function init() {
    buildLogo(); buildHome(); setTheme('home');
    A.setMusic(save.settings.music);
    A.setVoice(save.settings.voice || '');
    A.onVoices(function () { if (!$('#parent').hidden) fillVoices(); });
    A.music.start('home');

    document.addEventListener('pointerdown', function () { A.unlock(); }, { once: false, passive: true });

    $('#btn-about').addEventListener('click', function () { openOverlay('about'); });
    $$('[data-close]').forEach(function (b) { b.addEventListener('click', function () { b.closest('.overlay').hidden = true; }); });
    $$('.overlay').forEach(function (o) {
      o.addEventListener('click', function (e) { if (e.target === o && o.id !== 'reward') o.hidden = true; });
    });

    $('#check-back').addEventListener('click', goHome);
    $('#check-skip').addEventListener('click', function () {
      var run = newRun();
      H.onLevel = null;
      H.reset();
      // No test: trust the browser. Word recognition asks for the microphone itself when first used.
      var m = wantMode() === 'voice' ? 'voice' : wantMode();
      H.setMode(m).then(function () { if (alive(run)) { S.checked[S.player.id] = true; S.mapNote = ''; showMap(); } });
    });
    $('#check-retry').addEventListener('click', soundCheck);
    $('#check-taps').addEventListener('click', function () {
      var run = newRun();
      H.setMode('tap').then(function () { if (alive(run)) { show('check'); finishCheck(run, 'tap'); } });
    });

    $('#map-home').addEventListener('click', goHome);
    $('#map-stickers').addEventListener('click', openStickers);
    $('#map-play').addEventListener('click', function () { var n = nextRef(); startUnit(n.w, n.s); });
    wireParent();

    $('#play-exit').addEventListener('click', showMap);
    $('#reward-map').addEventListener('click', showMap);
    $('#reward-done').addEventListener('click', goHome);

    // Laptop helpers for a grown-up sitting alongside: space = 👍, H = hear the word.
    document.addEventListener('keydown', function (e) {
      if (S.screen !== 'play' || !$('#reward').hidden) return;
      if (e.target && /^(BUTTON|INPUT)$/.test(e.target.tagName) && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.key === ' ' && !$('#btn-assist').hidden) { e.preventDefault(); $('#btn-assist').click(); }
      else if ((e.key === 'h' || e.key === 'H') && !$('#btn-hear').hidden) $('#btn-hear').click();
      else if (e.key === 'Escape') showMap();
    });

    // Recogniser gave up for good mid-game: keep playing by voice level (or taps).
    H.onFatal = function (reason) {
      if (S.screen !== 'play') return;
      H.setMode('voice').then(function (m) {
        document.body.dataset.mode = m;
        toast(m === 'voice' ? 'Word recognition stopped (' + reason + '), so I will listen for a voice instead.' : 'The microphone stopped. Read out loud, then tap 👍.', 6000);
      });
    };
    H.onModeChange = function (m) { document.body.dataset.mode = m; };

    // Do not listen or talk while the tab is in the background.
    var hiddenPause = false;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (!hiddenPause) { hiddenPause = true; H.pause(); } A.sleep(); }
      else { A.wake(); if (hiddenPause) { hiddenPause = false; H.resume(); } }
    });
  }

  // A small handle for testing and for curious grown-ups in the console.
  RS.game = { state: S, save: save, goHome: goHome, showMap: showMap, startUnit: startUnit, recommend: recommend };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
