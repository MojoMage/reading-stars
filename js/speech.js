/* Reading Stars — listening.
 *
 * Three ways to "hear" a child, chosen automatically and switchable by a parent:
 *   speech — the browser's speech recogniser tells us the words (Chrome, Edge, Safari)
 *   voice  — no recogniser available: we watch the microphone level and treat a burst of
 *            voice as "they said it" (works anywhere a microphone works)
 *   tap    — no microphone: the child reads aloud and taps a thumbs-up
 */
(function () {
  'use strict';
  var RS = window.RS = window.RS || {};
  var M = RS.Match;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var ua = navigator.userAgent || '';
  var isMobile = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));

  var H = RS.Hear = {
    srSupported: !!SR,
    isMobile: isMobile,
    mode: 'tap',
    micOk: false, micError: null,
    level: 0, noise: 0.008,
    lang: /^en\b/i.test(navigator.language || '') ? navigator.language : 'en-US',
    onLevel: null, onFatal: null, onModeChange: null,
    stats: { results: 0, starts: 0 }
  };

  var sink = null;        // whoever is currently listening for events
  var want = false;       // a prompt is waiting for speech
  var paused = 0;         // >0 while the game itself is talking
  var resumedAt = 0;
  var fatal = null;

  function emit(name, a, b) {
    if (sink && typeof sink[name] === 'function') {
      try { sink[name](a, b); } catch (e) { if (window.console) console.error(e); }
    }
  }

  /* ---------------------------------------------------------------- microphone level */
  var stream = null, analyser = null, srcNode = null, buf = null, levelTimer = null;
  var vad = { on: false, hot: 0, startAt: 0, lastVoice: 0 };
  var voiceRun = 0;       // consecutive "speaking" samples, for waitForVoice

  H.openMic = function () {
    if (stream) return Promise.resolve(true);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      H.micOk = false; H.micError = 'unsupported';
      return Promise.resolve(false);
    }
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function (s) {
      stream = s; H.micOk = true; H.micError = null;
      var ctx = RS.Audio.context();
      if (ctx) {
        RS.Audio.wake();
        srcNode = ctx.createMediaStreamSource(s);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        srcNode.connect(analyser);
        buf = analyser.getFloatTimeDomainData ? new Float32Array(analyser.fftSize) : new Uint8Array(analyser.fftSize);
        clearInterval(levelTimer);
        levelTimer = setInterval(sample, 50);
      }
      return true;
    }).catch(function (err) {
      H.micOk = false; H.micError = (err && err.name) || 'error';
      return false;
    });
  };

  H.closeMic = function () {
    clearInterval(levelTimer); levelTimer = null;
    if (srcNode) { try { srcNode.disconnect(); } catch (e) {} }
    if (stream) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
    stream = null; analyser = null; srcNode = null; H.level = 0; vad.on = false; voiceRun = 0;
  };

  function sample() {
    if (!analyser) return;
    var sum = 0, i, n = buf.length;
    if (analyser.getFloatTimeDomainData) {
      analyser.getFloatTimeDomainData(buf);
      for (i = 0; i < n; i++) sum += buf[i] * buf[i];
    } else {
      analyser.getByteTimeDomainData(buf);
      for (i = 0; i < n; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
    }
    var rms = Math.sqrt(sum / n);
    H.level = H.level * 0.55 + rms * 0.45;
    var threshold = Math.max(H.noise * 2.6 + 0.006, 0.018);
    var quiet = paused > 0 || (performance.now() - resumedAt) < 350;   // ignore our own voice
    var speaking = !quiet && H.level > threshold;
    // Learn the room's background noise slowly; never let a long noise lock us out.
    H.noise = speaking ? H.noise * 0.998 + H.level * 0.002 : H.noise * 0.96 + H.level * 0.04;
    voiceRun = speaking ? voiceRun + 1 : 0;
    if (H.onLevel) H.onLevel(Math.min(1, H.level * 5), speaking);

    var now = performance.now();
    if (speaking) {
      vad.hot++; vad.lastVoice = now;
      if (!vad.on && vad.hot >= 2) { vad.on = true; vad.startAt = now - 100; if (H.mode === 'voice') emit('onVoice', true); }
    } else {
      vad.hot = 0;
      if (vad.on && (quiet || now - vad.lastVoice > 320)) {
        vad.on = false;
        var ms = vad.lastVoice - vad.startAt;
        if (H.mode === 'voice') {
          emit('onVoice', false);
          if (!quiet && ms >= 150 && want) emit('onBurst', ms);
        }
      }
    }
  }

  /** Resolves true once a voice is heard for about a fifth of a second, false on timeout. */
  H.waitForVoice = function (ms) {
    return new Promise(function (resolve) {
      var t0 = performance.now();
      var timer = setInterval(function () {
        if (voiceRun >= 4) { clearInterval(timer); resolve(true); }
        else if (performance.now() - t0 > ms || !stream) { clearInterval(timer); resolve(false); }
      }, 60);
    });
  };

  /* ---------------------------------------------------------------- speech recogniser */
  var rec = null, respawnTimer = null, startedAt = 0, quickEnds = 0, netErrors = 0;

  function shouldRun() { return want && paused === 0 && H.mode === 'speech' && !fatal && !!SR; }

  function spawn() {
    clearTimeout(respawnTimer);
    if (!shouldRun() || rec) return;
    var r;
    try { r = new SR(); } catch (e) { return fail('unsupported'); }
    r.lang = H.lang;
    r.interimResults = true;
    r.maxAlternatives = 5;
    r.continuous = !isMobile;       // continuous mode repeats results on Android
    var gotAny = false;

    r.onstart = function () { if (rec !== r) return; startedAt = Date.now(); emit('onState', 'listening'); };
    r.onspeechstart = function () { if (rec === r) emit('onVoice', true); };
    r.onspeechend = function () { if (rec === r) emit('onVoice', false); };
    r.onresult = function (ev) {
      if (rec !== r) return;
      gotAny = true; quickEnds = 0; netErrors = 0; H.stats.results++;
      var interim = '', i, k;
      for (i = ev.resultIndex; i < ev.results.length; i++) {
        var res = ev.results[i];
        if (!res.isFinal) continue;
        var alts = [], top = String(res[0] ? res[0].transcript : '').trim();
        // Some Android builds send the same final result twice in a row.
        if (top && top.toLowerCase() === r._lastFinal && Date.now() - r._lastFinalAt < 1500) continue;
        r._lastFinal = top.toLowerCase(); r._lastFinalAt = Date.now();
        for (k = 0; k < res.length; k++) alts.push(M.tokens(res[k].transcript));
        emit('onFinal', alts, top);
        if (rec !== r) return;      // the listener moved on while handling it
      }
      for (i = 0; i < ev.results.length; i++) {
        if (!ev.results[i].isFinal && ev.results[i][0]) interim += ' ' + ev.results[i][0].transcript;
      }
      interim = interim.trim();
      if (interim) emit('onInterim', M.tokens(interim), interim);
    };
    r.onerror = function (ev) {
      if (rec !== r) return;
      var e = ev && ev.error;
      if (e === 'not-allowed' || e === 'service-not-allowed' || e === 'audio-capture') fail(e);
      else if (e === 'network') { if (++netErrors >= 2) fail('network'); }
      else if (e === 'language-not-supported') { H.lang = 'en-US'; }
      // "no-speech" and "aborted" are normal: onend restarts us.
    };
    r.onend = function () {
      if (rec !== r) return;
      rec = null;
      emit('onSegmentEnd');
      if (!gotAny && Date.now() - startedAt < 400) { if (++quickEnds >= 6) return fail('unstable'); }
      if (shouldRun()) respawnTimer = setTimeout(spawn, quickEnds ? 400 : 120);
    };
    try { r.start(); rec = r; startedAt = Date.now(); H.stats.starts++; }
    catch (e) { rec = null; respawnTimer = setTimeout(spawn, 500); }
  }

  function kill() {
    clearTimeout(respawnTimer);
    if (!rec) return;
    var r = rec; rec = null;
    try { r.abort(); } catch (e) { try { r.stop(); } catch (e2) {} }
  }

  function fail(reason) {
    fatal = reason;
    kill();
    emit('onFatal', reason);
    if (H.onFatal) H.onFatal(reason);
  }

  /* ---------------------------------------------------------------- public API */
  /** Start sending events to `handlers`:
   *  onInterim(tokens, text) · onFinal(alternatives, text) · onSegmentEnd()
   *  onBurst(ms) · onVoice(bool) · onState(str) · onFatal(reason) */
  H.listen = function (handlers) {
    sink = handlers; want = true;
    if (H.mode === 'speech') spawn();
  };
  H.unlisten = function () { want = false; sink = null; kill(); };

  /** The game is about to talk: stop listening so it does not hear itself. */
  H.pause = function () {
    paused++;
    if (paused === 1) { kill(); emit('onSegmentEnd'); vad.on = false; vad.hot = 0; }
  };
  H.resume = function () {
    if (paused > 0) paused--;
    if (paused === 0) {
      resumedAt = performance.now();
      if (shouldRun()) { clearTimeout(respawnTimer); respawnTimer = setTimeout(spawn, 180); }
    }
  };

  /** Used when a tap interrupts the game's own speech and listening must start right now. */
  H.clearPause = function () { paused = 0; resumedAt = performance.now(); };

  H.reset = function () { fatal = null; quickEnds = 0; netErrors = 0; };
  H.fatal = function () { return fatal; };

  /** Switch listening mode; falls back if the requested one cannot work. */
  H.setMode = function (mode) {
    if (mode === 'speech' && (!SR || fatal)) mode = 'voice';
    var p;
    if (mode === 'voice') {
      kill();
      p = H.openMic().then(function (ok) { H.mode = ok ? 'voice' : 'tap'; return H.mode; });
    } else {
      H.closeMic();           // let the recogniser have the microphone to itself
      H.mode = mode;
      if (mode === 'speech') { if (want) spawn(); } else kill();
      p = Promise.resolve(mode);
    }
    return p.then(function (m) { if (H.onModeChange) H.onModeChange(m); return m; });
  };
})();
