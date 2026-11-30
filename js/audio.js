/* Reading Stars — sound: effects and music made with Web Audio (no audio files),
 * and the talking voice (the browser's built-in text-to-speech).
 */
(function () {
  'use strict';
  var RS = window.RS = window.RS || {};
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, sfxBus = null, musicBus = null;
  var prefs = { music: true };
  var MUSIC_LEVEL = 0.5;

  function ensure() {
    if (ctx || !AC) return ctx;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    } catch (e) { ctx = null; }
    return ctx;
  }

  /** Call from a tap: browsers only allow sound after the user touches the page. */
  function unlock() {
    ensure();
    primeSpeech();
    if (!ctx) return;
    var kick = function () { if (seq.want && !seq.timer) startMusic(seq.want); };
    if (ctx.state === 'suspended') {
      try { var p = ctx.resume(); if (p && p.then) p.then(kick, function () {}); } catch (e) {}
    } else kick();
  }

  /* ---------------------------------------------------------------- effects */
  function tone(freq, at, dur, o) {
    o = o || {};
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + dur);
    var peak = o.gain || 0.3, attack = o.attack || 0.008;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    var out = g;
    if (o.lowpass) {
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass;
      g.connect(f); out = f;
    }
    osc.connect(g); out.connect(o.bus || sfxBus);
    osc.start(at); osc.stop(at + dur + 0.05);
  }

  var noiseBuf = null;
  function noise(at, dur, o) {
    o = o || {};
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = ctx.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.from || 800, at);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.2, at + Math.min(0.05, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(at); src.stop(at + dur + 0.05);
  }

  var N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77,
    C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, C7: 2093 };

  var SFX = {
    tap: function (t) { tone(520, t, 0.07, { type: 'triangle', gain: 0.22 }); },
    pop: function (t) { tone(480, t, 0.1, { to: 920, gain: 0.25 }); },
    ding: function (t) { tone(N.C6, t, 0.4, { gain: 0.28 }); tone(N.G6, t + 0.02, 0.5, { gain: 0.14 }); },
    nope: function (t) { tone(330, t, 0.2, { type: 'triangle', to: 240, gain: 0.16 }); },
    star: function (t) { tone(N.E6, t, 0.22, { gain: 0.25 }); tone(N.G6, t + 0.09, 0.32, { gain: 0.22 }); },
    whoosh: function (t) { noise(t, 0.38, { from: 400, to: 2600, gain: 0.16, q: 0.8 }); },
    coin: function (t) { tone(N.B5, t, 0.09, { type: 'square', gain: 0.12 }); tone(N.E6, t + 0.08, 0.35, { type: 'square', gain: 0.12 }); },
    fanfare: function (t) {
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f, i) { tone(f, t + i * 0.13, 0.2, { type: 'triangle', gain: 0.3 }); });
      [N.C5, N.E5, N.G5, N.C6].forEach(function (f) { tone(f, t + 0.56, 0.9, { type: 'triangle', gain: 0.2 }); });
      tone(N.C4, t + 0.56, 0.9, { type: 'sawtooth', gain: 0.08, lowpass: 900 });
    },
    levelup: function (t) {
      [N.G4, N.B4, N.D5, N.G5, N.B5, N.D6].forEach(function (f, i) { tone(f, t + i * 0.08, 0.22, { type: 'triangle', gain: 0.26 }); });
    },
    // Player cheers
    vroom: function (t) {
      tone(70, t, 0.75, { type: 'sawtooth', to: 240, gain: 0.22, lowpass: 900, attack: 0.03 });
      tone(72, t, 0.75, { type: 'square', to: 250, gain: 0.07, lowpass: 700, attack: 0.03 });
      noise(t + 0.5, 0.4, { from: 600, to: 3000, gain: 0.08 });
    },
    twinkle: function (t) {
      [N.C6, N.E6, N.G6, N.C7, N.G6, N.C7].forEach(function (f, i) { tone(f, t + i * 0.07, 0.3, { gain: 0.16 }); });
    },
    horn: function (t) {
      [146.8, 148.6, 220.5].forEach(function (f) { tone(f, t, 0.85, { type: 'sawtooth', gain: 0.13, lowpass: 1400, attack: 0.04 }); });
    },
    honk: function (t) {
      [0, 0.2].forEach(function (d) { tone(392, t + d, 0.14, { type: 'square', gain: 0.1, lowpass: 1800 }); tone(494, t + d, 0.14, { type: 'square', gain: 0.1, lowpass: 1800 }); });
    }
  };

  function sfx(name) {
    if (!ensure() || ctx.state === 'closed' || !SFX[name]) return;
    try { SFX[name](ctx.currentTime + 0.01); } catch (e) {}
  }

  /* ---------------------------------------------------------------- music */
  // Tiny step sequencer. "-" holds the previous note, "." is a rest.
  var TUNES = {
    home: { bpm: 104, div: 2, wave: 'triangle',
      lead: 'E5 - G5 - C6 - G5 - | A5 - G5 - E5 - . . | F5 - A5 - G5 - E5 - | D5 - E5 - C5 - . .',
      bass: 'C3 . . . G3 . . . | F3 . . . C3 . . . | F3 . . . C3 . . . | G3 . . . C3 . . .' },
    drive: { bpm: 124, div: 2, wave: 'square',
      lead: 'G4 B4 D5 B4 G4 B4 D5 . | E5 D5 B4 G4 A4 - . . | G4 B4 D5 G5 F#5 D5 B4 . | A4 B4 A4 F#4 G4 - . .',
      bass: 'G2 . G2 . G2 . G2 . | C3 . C3 . D3 . D3 . | G2 . G2 . B2 . B2 . | D3 . D3 . G2 . G2 .' },
    waltz: { bpm: 132, div: 1, wave: 'sine',
      lead: 'A5 - C6 | A5 - F5 | G5 - A#5 | A5 - - | F5 - A5 | G5 - E5 | F5 - - | . . .',
      bass: 'F3 A3 A3 | F3 A3 A3 | C3 G3 G3 | F3 A3 A3 | D3 A3 A3 | C3 G3 G3 | F3 A3 A3 | F3 . .' },
    march: { bpm: 112, div: 2, wave: 'triangle',
      lead: 'C5 . C5 E5 G5 - E5 . | F5 . F5 A5 G5 - . . | E5 . E5 G5 C6 - A5 . | G5 F5 E5 D5 C5 - . .',
      bass: 'C3 . G2 . C3 . G2 . | F2 . C3 . G2 . D3 . | C3 . G2 . A2 . E3 . | G2 . G2 . C3 . C3 .' }
  };
  var SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freqOf(name) {
    var m = /^([A-G]#?)(\d)$/.exec(name);
    if (!m) return 0;
    var midi = 12 * (parseInt(m[2], 10) + 1) + SEMI[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  function parse(str) { return str.replace(/\|/g, ' ').trim().split(/\s+/); }

  var seq = { timer: null, name: null, want: null, lead: null, bass: null, step: 0, next: 0, stepDur: 0.25, wave: 'triangle', ducked: false };

  function scheduleLine(line, i, at, gain, wave, lowpass) {
    var tok = line[i];
    if (tok === '.' || tok === '-') return;
    var hold = 1;
    while (hold < line.length && line[(i + hold) % line.length] === '-') hold++;
    var f = freqOf(tok);
    if (f) tone(f, at, seq.stepDur * hold * 0.92, { type: wave, gain: gain, bus: musicBus, attack: 0.012, lowpass: lowpass });
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    if (seq.next < ctx.currentTime) seq.next = ctx.currentTime + 0.05; // tab was asleep
    while (seq.next < ctx.currentTime + 0.2) {
      scheduleLine(seq.lead, seq.step, seq.next, 0.1, seq.wave, seq.wave === 'square' ? 2200 : 0);
      scheduleLine(seq.bass, seq.step, seq.next, 0.16, 'triangle', 0);
      seq.step = (seq.step + 1) % seq.lead.length;
      seq.next += seq.stepDur;
    }
  }
  function setMusicGain(v, secs) {
    if (!ctx) return;
    var g = musicBus.gain, now = ctx.currentTime;
    try { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(v, now + (secs || 0.25)); } catch (e) { g.value = v; }
  }
  function startMusic(name) {
    seq.want = name;
    if (!prefs.music || !ensure() || ctx.state !== 'running') return;
    if (seq.timer && seq.name === name) { if (!seq.ducked) setMusicGain(MUSIC_LEVEL, 0.4); return; }
    var t = TUNES[name] || TUNES.home;
    clearInterval(seq.timer);
    seq.name = name; seq.lead = parse(t.lead); seq.bass = parse(t.bass);
    seq.stepDur = 60 / t.bpm / t.div; seq.wave = t.wave; seq.step = 0; seq.next = ctx.currentTime + 0.1;
    seq.timer = setInterval(tick, 50);
    setMusicGain(seq.ducked ? 0 : MUSIC_LEVEL, 0.6);
  }
  function stopMusic() {
    seq.want = null;
    if (!seq.timer) return;
    setMusicGain(0, 0.25);
    var timer = seq.timer; seq.timer = null; seq.name = null;
    setTimeout(function () { clearInterval(timer); }, 300);
  }
  /** Quiet the music while someone is talking or the microphone is listening. */
  function duck(on) {
    seq.ducked = !!on;
    if (seq.timer) setMusicGain(on ? 0 : MUSIC_LEVEL, on ? 0.15 : 0.5);
  }

  /* ---------------------------------------------------------------- talking voice */
  var synth = ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) ? window.speechSynthesis : null;
  var voice = null, primed = false, ttsFails = 0, ttsBroken = false, current = null, voicesListener = null;

  /* Choosing the narrator.
   * The voice comes from the device, so quality varies a lot. We want a warm young British
   * woman, and we score every English voice the device offers to find the closest thing:
   * modern "natural" voices first, the robotic novelty voices never. */
  var unusable = {};         // online voices that failed to start (for example with no internet)
  var ROBOTIC = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;
  var MALE = /\b(Daniel|Arthur|Oliver|George|Ryan|Thomas|Alfie|Elliot|Ethan|Noah|Oscar|Malcolm|Gordon|Aaron|Alex|Tom|Evan|Nathan|Guy|Eric|Brian|Andrew|Christopher|Roger|Steffan|David|Mark|James|Rishi|Male)\b/i;
  var BRITISH_WOMEN = /\b(Sonia|Libby|Maisie|Bella|Hollie|Olivia|Abbi|Serena|Kate|Stephanie|Martha|Hazel|Susan|Emily|Amy|Emma)\b/i;

  function scoreVoice(v) {
    var name = String(v.name || ''), lang = String(v.lang || '').replace('_', '-');
    if (!/^en(-|$)/i.test(lang) || ROBOTIC.test(name) || unusable[name]) return -1;
    var gb = /^en-GB/i.test(lang), score = 0;
    var natural = /natural|neural|premium|enhanced|siri/i.test(name);
    var male = MALE.test(name) && !/female/i.test(name);
    if (gb) score += 100;
    else if (/^en-(IE|AU|NZ|ZA)/i.test(lang)) score += 25;      // closer in sound than American
    if (natural) score += 60;
    if (male) score -= 95;
    if (gb && BRITISH_WOMEN.test(name)) score += 30;
    if (/Microsoft (Sonia|Libby|Maisie).*(Online|Natural)/i.test(name)) score += 25;   // the warmest ones around
    if (/Google UK English Female/i.test(name)) score += 45;
    if (/female/i.test(name)) score += 15;
    if (!gb && /Samantha|Karen|Moira|Tessa|Ava|Allison|Aria|Jenny|Zira|Google US English/i.test(name)) score += 10;
    if (/compact/i.test(name)) score -= 10;
    if (v.localService === false && !natural && !/Google/i.test(name)) score -= 5;
    return score;
  }

  var wantedVoice = '';      // a name chosen by a grown-up, or '' for automatic
  function englishVoices() {
    var list = [];
    try { list = (synth && synth.getVoices()) || []; } catch (e) {}
    return list.map(function (v) { return { v: v, score: scoreVoice(v) }; })
      .filter(function (x) { return x.score >= 0; })
      .sort(function (a, b) { return b.score - a.score || String(a.v.name).localeCompare(String(b.v.name)); });
  }
  function pickVoice() {
    if (!synth) return;
    var ranked = englishVoices();
    voice = null;
    if (!ranked.length) return;
    if (wantedVoice) {
      for (var i = 0; i < ranked.length; i++) if (ranked[i].v.name === wantedVoice) { voice = ranked[i].v; return; }
    }
    voice = ranked[0].v;
  }
  if (synth) {
    var refresh = function () { pickVoice(); if (voicesListener) voicesListener(); };
    pickVoice();
    try { synth.addEventListener('voiceschanged', refresh); } catch (e) { synth.onvoiceschanged = refresh; }
  }

  function primeSpeech() {
    if (primed || !synth) return;
    primed = true;
    try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) {}
  }

  /**
   * Say something out loud. Always resolves — when the speech ends, fails, or
   * (if this device has no voice) after a short reading pause.
   */
  function speak(text, o) {
    o = o || {};
    var rate = o.rate || 0.92;
    var estimate = Math.max(900, String(text).length * 70 / rate);
    return new Promise(function (resolve) {
      if (!synth || ttsBroken) { setTimeout(resolve, Math.min(estimate, 1600)); return; }
      var u = new SpeechSynthesisUtterance(String(text));
      if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-US'; }
      u.rate = rate; u.pitch = o.pitch || 1.12; u.volume = 1;
      var done = false, started = false, tStart, tMax;
      function fin() {
        if (done) return;
        done = true; clearTimeout(tStart); clearTimeout(tMax);
        if (current && current.u === u) current = null;
        resolve();
      }
      u.onstart = function () { started = true; ttsFails = 0; };
      u.onend = fin;
      u.onerror = fin;
      // If speech never starts, this device/browser has no working voice.
      tStart = setTimeout(function () {
        if (started || done) return;
        if (voice && voice.localService === false) {
          // An online voice that will not start: drop it and carry on with one built into the device.
          unusable[voice.name] = true; pickVoice();
        } else if (++ttsFails >= 2) ttsBroken = true;
        try { synth.cancel(); } catch (e) {}
        fin();
      }, 4000);
      tMax = setTimeout(fin, estimate + 7000);
      current = { u: u, fin: fin };
      try {
        if (synth.speaking || synth.pending) {
          synth.cancel();
          setTimeout(function () { if (!done) { try { synth.speak(u); } catch (e) { fin(); } } }, 80);
        } else {
          synth.speak(u);
        }
      } catch (e) { fin(); }
    });
  }

  function hush() {
    try { if (synth) synth.cancel(); } catch (e) {}
    if (current) current.fin();
  }

  RS.Audio = {
    unlock: unlock, sfx: sfx, speak: speak, hush: hush,
    context: function () { return ensure(); },
    music: { start: startMusic, stop: stopMusic, duck: duck },
    setMusic: function (on) { prefs.music = !!on; if (!on) { var w = seq.want; stopMusic(); seq.want = w; } else if (seq.want) startMusic(seq.want); },
    sleep: function () { hush(); if (ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (e) {} } },
    wake: function () { if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } },
    hasVoice: function () { return !!synth && !ttsBroken; },
    /** English voices on this device, best narrator first: [{ name, lang, natural }]. */
    voices: function () {
      return englishVoices().map(function (x) {
        return { name: x.v.name, lang: x.v.lang, british: /^en[-_]GB/i.test(x.v.lang || ''), natural: /natural|neural|premium|enhanced|siri/i.test(x.v.name) };
      });
    },
    voiceName: function () { return voice ? voice.name : ''; },
    setVoice: function (name) { wantedVoice = name || ''; pickVoice(); },
    onVoices: function (fn) { voicesListener = fn; },
    _score: scoreVoice
  };
})();
