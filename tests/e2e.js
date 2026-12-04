/* End-to-end play-through in headless Chrome with a simulated child's voice.
 * Run: node tests/e2e.js   (expects a static server on http://localhost:8765)
 */
const { chromium } = require(process.env.PW || '/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0, checks = 0;
function ok(cond, label) { checks++; if (!cond) { failures++; console.log('  FAIL: ' + label); } else console.log('  ok: ' + label); }

// Runs inside the page before any game code: a controllable recogniser and an instant talking voice.
function fakes(opts) {
  window.__srs = [];
  if (opts.sr) {
    class FakeSR {
      constructor() { this.continuous = false; this.interimResults = false; this.maxAlternatives = 1; this.lang = 'en-US'; window.__srs.push(this); }
      start() {
        if (this._on) throw new Error('already started');
        if (opts.srDenied) { setTimeout(() => { this.onerror && this.onerror({ error: 'not-allowed' }); this.onend && this.onend({}); }, 5); return; }
        this._on = true; window.__sr = this;
        setTimeout(() => { if (this._on && this.onstart) this.onstart({}); }, 5);
      }
      stop() { this._end(); }
      abort() { this._end(); }
      _end() { if (!this._on) return; this._on = false; if (window.__sr === this) window.__sr = null; setTimeout(() => { this.onend && this.onend({}); }, 5); }
      // Mirrors Chrome: in continuous mode results pile up in one list; an interim result
      // keeps being replaced until it is marked final.
      _emit(text, isFinal, alts) {
        if (!this._on) return false;
        if (!this._results) this._results = [];
        const res = [{ transcript: text, confidence: 0.9 }].concat((alts || []).map(t => ({ transcript: t, confidence: 0.4 })));
        res.isFinal = !!isFinal;
        let idx = this._results.length - 1;
        if (idx < 0 || this._results[idx].isFinal) { this._results.push(res); idx = this._results.length - 1; }
        else this._results[idx] = res;
        this.onresult && this.onresult({ resultIndex: idx, results: this._results });
        if (isFinal && !this.continuous) this._end();
        return true;
      }
    }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  } else {
    delete window.SpeechRecognition; delete window.webkitSpeechRecognition;
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true });
  }
  window.__say = (text, o) => { o = o || {}; const sr = window.__sr; if (!sr) return false; return sr._emit(text, o.final !== false, o.alts); };
  window.__spoken = [];
  if (opts.tts !== 'real') {
    const fake = {
      speaking: false, pending: false,
      getVoices() { return []; }, cancel() {}, addEventListener() {},
      speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onstart && u.onstart({}), 1); setTimeout(() => u.onend && u.onend({}), opts.ttsMs || 25); }
    };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  }
  if (opts.micDenied) {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const state = page => page.evaluate(() => {
  const S = window.RS.game.state, p = S.prompt;
  return {
    screen: S.screen, mode: window.RS.Hear.mode, reward: !document.getElementById('reward').hidden,
    kind: p ? p.kind : null, expect: p && p.expect ? p.expect() : null, rest: p && p.rest ? p.rest() : null,
    listening: !!window.__sr, played: S.played
  };
});

/** Play the current stage to its reward. `style` controls how the simulated child speaks. */
async function playStage(page, style, shotName) {
  let guard = 0, shot = { say: false, read: false, choice: false }, lastKey = '', stuck = 0;
  const t0 = Date.now();
  while (guard++ < 4000) {
    const s = await state(page);
    if (s.reward) return { ms: Date.now() - t0 };
    if (s.screen !== 'play') throw new Error('left play screen: ' + s.screen);
    if (s.kind === 'choice') {
      if (shotName && !shot.choice) { shot.choice = true; await page.screenshot({ path: path.join(SHOTS, shotName + '-quiz.png') }); }
      if (style === 'wrongFirst') { const wrong = await page.$(`.choice:not([data-choice="${s.expect}"]):not(.wrong)`); if (wrong) await wrong.click({ force: true }); await sleep(30); }
      await page.click(`.choice[data-choice="${s.expect}"]`, { force: true });
      await sleep(60);
    } else if (s.kind === 'say' && (s.listening || s.mode !== 'speech')) {
      if (shotName && !shot.say) { shot.say = true; await page.screenshot({ path: path.join(SHOTS, shotName + '-letter.png') }); }
      if (s.mode === 'speech') {
        if (style === 'mumble') await page.evaluate(n => window.__say('blah zz' + n), guard);
        else await page.evaluate(w => window.__say(w), s.expect);
      } else if (s.mode === 'tap') await page.click('#btn-assist', { force: true });
      else await sleep(120);                       // voice mode: the fake microphone beeps by itself
      await sleep(40);
    } else if (s.kind === 'read' && (s.listening || s.mode !== 'speech')) {
      if (shotName && !shot.read && s.rest.length <= 3) { shot.read = true; await page.screenshot({ path: path.join(SHOTS, shotName + '-read.png') }); }
      if (s.mode === 'speech') {
        if (style === 'fluent') await page.evaluate(w => window.__say(w), s.rest.join(' '));
        else if (style === 'mumble') await page.evaluate(n => window.__say('zzz qq' + n), guard);
        else if (style === 'interim') { await page.evaluate(w => window.__say(w, { final: false }), s.expect); }
        else await page.evaluate(w => window.__say(w), s.expect);
      } else if (s.mode === 'tap') await page.click('#btn-assist', { force: true });
      else await sleep(120);
      await sleep(40);
    } else await sleep(30);
    const key = s.kind + '|' + s.expect + '|' + (s.rest ? s.rest.length : '');
    if (key === lastKey) { if (++stuck > 900) throw new Error('stuck at ' + key); } else { stuck = 0; lastKey = key; }
  }
  throw new Error('stage did not finish');
}

async function newPage(browser, opts) {
  const ctx = await browser.newContext({
    viewport: opts.viewport || { width: 1366, height: 768 },
    deviceScaleFactor: opts.dpr || 1, hasTouch: !!opts.touch, isMobile: !!opts.touch,
    permissions: opts.micDenied ? [] : ['microphone'],
    userAgent: opts.ua
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.addInitScript(fakes, Object.assign({ sr: true }, opts.fakes || {}));
  await page.goto(BASE);
  await page.waitForSelector('.pcard');
  return { ctx, page, errors };
}

async function soundCheck(page, who, sayHello) {
  await page.click(`.pcard-${who}`, { force: true });
  await page.waitForSelector('#check.is-on');
  await sleep(120);
  await page.click('#check-mic', { force: true });
  if (sayHello === false) return;
  for (let i = 0; i < 400; i++) {
    const s = await state(page);
    if (s.screen === 'map') return;
    if ((s.kind === 'hello' || s.kind === 'warmup') && s.listening) { await page.evaluate(w => window.__say(w), s.expect); await sleep(60); }
    else await sleep(30);
  }
  throw new Error('sound check did not reach the map');
}

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--no-sandbox']
  });

  /* ---------- 1. Laptop: Zain, whole first stage, word recognition */
  console.log('\n[1] laptop · Zain · speech recognition');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await page.screenshot({ path: path.join(SHOTS, 'desktop-home.png') });
    await page.click('.pcard-zain', { force: true });
    await page.waitForSelector('#check.is-on');
    await sleep(150);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-check.png') });
    await page.click('#check-mic', { force: true });
    for (let i = 0; i < 400; i++) {
      const s = await state(page);
      if (s.screen === 'map') break;
      if (s.kind === 'warmup' && s.listening) await page.screenshot({ path: path.join(SHOTS, 'desktop-check-word.png') });
      if ((s.kind === 'hello' || s.kind === 'warmup') && s.listening) { await page.evaluate(w => window.__say(w), s.expect); await sleep(60); } else await sleep(30);
    }
    let s = await state(page);
    ok(s.screen === 'map', 'sound check ends on the map');
    ok(s.mode === 'speech', 'mode is speech');
    await sleep(200);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-map-zain.png') });
    const locked = await page.$$eval('.wcard.locked', els => els.length);
    ok(locked === 7, 'seven of eight stages locked at first (' + locked + ')');
    await page.click('#map-play', { force: true });
    const r = await playStage(page, 'word', 'desktop-zain');
    await sleep(2300);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-reward-zain.png') });
    const stars = await page.$$eval('#reward-stars .lit', els => els.length);
    ok(stars === 3, 'three stars for a clean run (' + stars + ')');
    const msg = await page.textContent('#reward-msg');
    ok(/Hockey Rink/.test(msg), 'next stop is the Hockey Rink: ' + msg);
    const spoken = await page.evaluate(() => window.__spoken.join(' | '));
    ok(/This is the letter A\./.test(spoken) && /B says buh\./.test(spoken) && /Apple starts with the letter A\./.test(spoken), 'letter script spoken');
    ok(/Bus starts with the letter B, too!/.test(spoken), 'second picture spoken');
    // next stage via reward button
    await page.click('#reward-next', { force: true });
    await sleep(100);
    s = await state(page);
    ok(s.screen === 'play' && !s.reward, 'next stage starts from the reward');
    await page.click('#play-exit', { force: true });
    await sleep(100);
    const lockedNow = await page.$$eval('.wcard.locked', els => els.length);
    ok(lockedNow === 6, 'second stage unlocked (' + lockedNow + ' locked)');
    // stage 7 holds Z: check "And Z is for Zain"
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 2. Laptop: Zain mumbles — attempts ladder lets him through, fewer stars */
  console.log('\n[2] laptop · Zain · unclear speech still gets through');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await soundCheck(page, 'zain');
    await page.click('#map-play', { force: true });
    await playStage(page, 'mumble');
    await sleep(2300);
    const stars = await page.$$eval('#reward-stars .lit', els => els.length);
    ok(stars < 3, 'fewer stars when nothing was recognised first time (' + stars + ')');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 3. Laptop: Emaan reads fluently → levels up; grown-up panel; later start */
  console.log('\n[3] laptop · Emaan · fluent reading levels up');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await soundCheck(page, 'emaan');
    await sleep(150);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-map-emaan.png') });
    await page.click('#map-play', { force: true });
    await playStage(page, 'word', 'desktop-emaan');
    await sleep(2300);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-reward-emaan.png') });
    let msg = await page.textContent('#reward-msg');
    ok(/Level up/.test(msg) && /Cupcake Kitchen/.test(msg), 'clean read levels up: ' + msg);
    await page.click('#reward-next', { force: true });
    await playStage(page, 'fluent');
    await sleep(300);
    msg = await page.textContent('#reward-msg');
    ok(/Dance Studio/.test(msg), 'fluent whole-sentence reading levels up again: ' + msg);
    await page.click('#reward-map', { force: true });
    await sleep(150);
    // grown-ups: press and hold
    const hold = await page.$('#map-parent');
    const box = await hold.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down(); await sleep(1300); await page.mouse.up();
    ok(await page.isVisible('#parent'), 'press and hold opens the grown-ups panel');
    await page.screenshot({ path: path.join(SHOTS, 'desktop-parent.png') });
    await page.click('#set-openall + span', { force: true }).catch(async () => { await page.check('#set-openall', { force: true }); });
    const checked = await page.$eval('#set-openall', e => e.checked);
    if (!checked) await page.evaluate(() => { const c = document.getElementById('set-openall'); c.checked = true; c.dispatchEvent(new Event('change')); });
    await page.click('#parent [data-close]', { force: true });
    const locked = await page.$$eval('.wcard.locked', els => els.length);
    ok(locked === 0, 'every stage open after the grown-up switch');
    await page.screenshot({ path: path.join(SHOTS, 'desktop-map-open.png') });
    // start at world 5, story 2
    await page.click('.wcard:nth-child(5) .unit:nth-child(2)', { force: true });
    await sleep(150);
    let s = await state(page);
    ok(s.screen === 'play', 'grown-up can start at a later stage');
    await playStage(page, 'interim', 'desktop-emaan5');
    await sleep(300);
    msg = await page.textContent('#reward-msg');
    ok(/Star Stage/.test(msg), 'interim-only results still follow the reader: ' + msg);
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 4. Emaan struggles → steps down a level */
  console.log('\n[4] laptop · Emaan · struggling reader steps back');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await page.evaluate(() => localStorage.setItem('readingStars.v1', JSON.stringify({ v: 1, settings: {}, players: { emaan: { done: {}, aliases: {}, unlocked: 2, next: { w: 2, s: 0 } } } })));
    await page.reload(); await page.waitForSelector('.pcard');
    await soundCheck(page, 'emaan');
    await page.click('#map-play', { force: true });
    await playStage(page, 'mumble');
    await sleep(2300);
    const msg = await page.textContent('#reward-msg');
    const stars = await page.$$eval('#reward-stars .lit', els => els.length);
    ok(/easier story/.test(msg), 'low accuracy recommends an easier story: ' + msg);
    ok(stars === 1, 'one star (' + stars + ')');
    const helped = await page.evaluate(() => window.__spoken.filter(t => /^[A-Za-z']+$/.test(t)).length);
    ok(helped > 5, 'the buddy modelled the hard words aloud (' + helped + ')');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 5. Phone portrait: Hamza */
  console.log('\n[5] phone portrait · Hamza');
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, dpr: 2, touch: true,
      ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' });
    await page.screenshot({ path: path.join(SHOTS, 'phone-home.png') });
    await page.tap('.pcard-hamza', { force: true });
    await page.waitForSelector('#check.is-on'); await sleep(150);
    await page.screenshot({ path: path.join(SHOTS, 'phone-check.png') });
    await page.tap('#check-mic', { force: true });
    for (let i = 0; i < 400; i++) {
      const s = await state(page);
      if (s.screen === 'map') break;
      if ((s.kind === 'hello' || s.kind === 'warmup') && s.listening) { await page.evaluate(w => window.__say(w), s.expect); await sleep(60); } else await sleep(30);
    }
    await sleep(200);
    await page.screenshot({ path: path.join(SHOTS, 'phone-map-hamza.png') });
    await page.tap('#map-play', { force: true });
    await playStage(page, 'word', 'phone-hamza');
    await sleep(2300);
    await page.screenshot({ path: path.join(SHOTS, 'phone-reward-hamza.png') });
    const msg = await page.textContent('#reward-msg');
    ok(/Baseball Diamond/.test(msg), 'Hamza levels up on phone: ' + msg);
    // overflow check
    const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok(!over, 'no sideways overflow on phone');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 6. Phone landscape + long sentences */
  console.log('\n[6] phone landscape · Hamza level 6 · Zain letters');
  {
    const { ctx, page, errors } = await newPage(browser, { viewport: { width: 844, height: 390 }, dpr: 2, touch: true });
    await page.evaluate(() => localStorage.setItem('readingStars.v1', JSON.stringify({ v: 1, settings: {}, players: { hamza: { done: {}, aliases: {}, unlocked: 5, next: { w: 5, s: 0 } }, zain: { done: {}, aliases: {}, unlocked: 2, next: { w: 2, s: 0 } } } })));
    await page.reload(); await page.waitForSelector('.pcard');
    await page.screenshot({ path: path.join(SHOTS, 'land-home.png') });
    await soundCheck(page, 'hamza');
    await page.tap('#map-play', { force: true });
    await playStage(page, 'word', 'land-hamza6');
    await page.tap('#reward-done', { force: true });
    await sleep(100);
    await soundCheck(page, 'zain');
    await page.screenshot({ path: path.join(SHOTS, 'land-map-zain.png') });
    await page.tap('#map-play', { force: true });
    await playStage(page, 'word', 'land-zain3');
    await sleep(500);
    await page.screenshot({ path: path.join(SHOTS, 'land-reward.png') });
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 7. Browser without speech recognition → listens for a voice */
  console.log('\n[7] no speech recognition (Firefox-like) → voice level mode');
  {
    const { ctx, page, errors } = await newPage(browser, { fakes: { sr: false } });
    await page.click('.pcard-emaan', { force: true });
    await page.waitForSelector('#check.is-on'); await sleep(100);
    await page.click('#check-mic', { force: true });
    for (let i = 0; i < 500; i++) { const s = await state(page); if (s.screen === 'map') break; await sleep(40); }
    let s = await state(page);
    ok(s.screen === 'map' && s.mode === 'voice', 'falls back to voice mode (' + s.screen + ', ' + s.mode + ')');
    await page.click('#map-play', { force: true });
    const r = await playStage(page, 'word');
    ok(true, 'story completes from microphone level alone in ' + Math.round(r.ms / 1000) + 's');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 8. Microphone blocked → taps */
  console.log('\n[8] microphone blocked → taps');
  {
    const { ctx, page, errors } = await newPage(browser, { fakes: { sr: true, srDenied: true, micDenied: true } });
    await page.click('.pcard-zain', { force: true });
    await page.waitForSelector('#check.is-on'); await sleep(100);
    await page.click('#check-mic', { force: true });
    await page.waitForSelector('#check-actions:not([hidden])', { timeout: 8000 });
    await page.screenshot({ path: path.join(SHOTS, 'desktop-check-blocked.png') });
    ok(/can't use the microphone/.test(await page.textContent('#check .bubble-text')), 'explains that the microphone is blocked');
    await page.click('#check-taps', { force: true });
    for (let i = 0; i < 200; i++) { const s = await state(page); if (s.screen === 'map') break; await sleep(40); }
    let s = await state(page);
    ok(s.screen === 'map' && s.mode === 'tap', 'continues in tap mode');
    await page.click('#map-play', { force: true });
    await sleep(400);
    await playStage(page, 'word', 'desktop-tap');
    ok(true, 'stage completes with taps only');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 9. No working talking voice (as in this headless browser) */
  console.log('\n[9] device without a talking voice still plays');
  {
    const { ctx, page, errors } = await newPage(browser, { fakes: { sr: true, tts: 'real' } });
    const t0 = Date.now();
    await soundCheck(page, 'emaan');
    await page.click('#map-play', { force: true });
    await playStage(page, 'fluent');
    ok(true, 'story completes without text-to-speech in ' + Math.round((Date.now() - t0) / 1000) + 's');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 10. Progress persists across reloads; help buttons */
  console.log('\n[10] saved progress, hear-it and thumbs-up buttons');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await soundCheck(page, 'hamza');
    await page.click('#map-play', { force: true });
    // wait for first reading prompt
    for (let i = 0; i < 300; i++) { const s = await state(page); if (s.kind === 'read' && s.listening) break; await sleep(30); }
    let before = await state(page);
    await page.click('#btn-hear', { force: true });
    await sleep(200);
    const modelled = await page.evaluate(() => window.__spoken[window.__spoken.length - 1]);
    ok(modelled.toLowerCase() === before.expect, '👂 says the current word ("' + modelled + '")');
    await page.click('#btn-assist', { force: true });
    await sleep(100);
    let after = await state(page);
    ok(after.rest.length === before.rest.length - 1, '👍 moves to the next word');
    await page.click('.word.now', { force: true });
    await sleep(150);
    ok((await page.evaluate(() => window.__spoken[window.__spoken.length - 1])).toLowerCase() === after.expect, 'tapping the yellow word says it');
    await playStage(page, 'word');
    await sleep(200);
    await page.reload(); await page.waitForSelector('.pcard');
    const badge = await page.textContent('.pcard-hamza .pcard-stars');
    ok(/⭐\s*\d/.test(badge), 'stars survive a reload: ' + badge.trim());
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 10b. Hasan's serial novel: chapters in order, recap spoken, no read-back */
  console.log('\n[10b] Hasan · serial story');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    ok((await page.$$eval('.pcard', e => e.length)) === 4, 'four players on the home screen');
    await soundCheck(page, 'hasan');
    ok((await page.$$eval('.wcard', e => e.length)) === 6 && (await page.$$eval('.unit', e => e.length)) === 18, 'six parts, eighteen chapters');
    ok((await page.$$eval('.unit.shut', e => e.length)) === 17, 'only chapter one is open at first');
    ok(/Chapter 1: The Kid Who Skated/.test(await page.textContent('#map-play-label')), 'Play button names the chapter');
    await page.click('.wcard:nth-child(1) .unit:nth-child(2)', { force: true }); await sleep(150);
    ok((await state(page)).screen === 'map', 'a later chapter cannot be opened early');
    await page.click('#map-play', { force: true });
    await playStage(page, 'fluent', 'desktop-hasan');
    await sleep(2300);
    await page.screenshot({ path: path.join(SHOTS, 'desktop-reward-hasan.png') });
    const msg = await page.textContent('#reward-msg');
    ok(/chapter 2: The Email/.test(msg), 'reward points to the next chapter: ' + msg);
    const spoken = await page.evaluate(() => window.__spoken);
    ok(spoken.some(t => /^Chapter 1\. The Kid Who Skated\./.test(t)) && spoken.some(t => /begins in a small Canadian town/.test(t)), 'chapter title and recap are spoken');
    ok(!spoken.some(t => /^In Pine Harbour, winter arrived/.test(t)), 'paragraphs are not read back to him');
    await page.click('#reward-next', { force: true });
    await playStage(page, 'word');
    await sleep(300);
    await page.click('#reward-map', { force: true }); await sleep(200);
    ok((await page.$$eval('.unit.shut', e => e.length)) === 15, 'two chapters read, the third is open');
    await page.screenshot({ path: path.join(SHOTS, 'desktop-map-hasan.png') });
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 11. Realistic streaming: growing interim text, revisions, dropped words, repeats */
  console.log('\n[11] streaming recogniser behaviour (interim revisions, dropped words, duplicate finals)');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await page.evaluate(() => localStorage.setItem('readingStars.v1', JSON.stringify({ v: 1, settings: {}, players: { hamza: { done: {}, aliases: {}, unlocked: 3, next: { w: 3, s: 1 } } } })));
    await page.reload(); await page.waitForSelector('.pcard');
    await soundCheck(page, 'hamza');
    await page.click('#map-play', { force: true });
    let guard = 0;
    const small = new Set(['a', 'the', 'is', 'it', 'in', 'on', 'to', 'of', 'and']);
    while (guard++ < 3000) {
      const s = await state(page);
      if (s.reward) break;
      if (s.kind === 'read' && s.listening && s.rest.length) {
        const words = s.rest;
        // 1) interim text grows word by word, with the newest word often garbled first
        for (let k = 1; k <= words.length; k++) {
          const soFar = words.slice(0, k);
          if (k % 3 === 0) await page.evaluate(t => window.__say(t, { final: false }), soFar.slice(0, k - 1).concat(['mmph']).join(' '));
          await page.evaluate(t => window.__say(t, { final: false }), soFar.join(' '));
        }
        // 2) the final transcript drops little words, and arrives twice
        const fin = words.filter((w, i) => !(small.has(w) && i % 2 === 0)).join(' ');
        await page.evaluate(t => { window.__say(t); }, fin);
        await page.evaluate(t => { window.__say(t); }, fin);
        await sleep(40);
      } else await sleep(30);
    }
    await sleep(2300);
    const stars = await page.$$eval('#reward-stars .lit', els => els.length);
    ok(stars === 3, 'reader followed through revisions and dropped words with no false misses (' + stars + ' stars)');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  /* ---------- 12. A four-year-old's pronunciation, gentle leniency */
  console.log('\n[12] young-child pronunciations are accepted first time');
  {
    const { ctx, page, errors } = await newPage(browser, {});
    await soundCheck(page, 'zain');
    await page.click('#map-play', { force: true });
    const kid = { apple: 'appo', ball: 'bawl', car: 'tar', dog: 'dod', a: 'hey', b: 'bee', c: 'see', d: 'dee' };
    let guard = 0, used = 0;
    while (guard++ < 3000) {
      const s = await state(page);
      if (s.reward) break;
      if (s.kind === 'choice') { await page.click(`.choice[data-choice="${s.expect}"]`, { force: true }); await sleep(60); }
      else if (s.kind === 'say' && s.listening) { if (kid[s.expect]) used++; await page.evaluate(w => window.__say(w), kid[s.expect] || s.expect); await sleep(50); }
      else await sleep(30);
    }
    await sleep(2300);
    const stars = await page.$$eval('#reward-stars .lit', els => els.length);
    ok(used >= 8 && stars === 3, 'child-speech forms matched first time (' + used + ' prompts, ' + stars + ' stars)');
    ok(errors.length === 0, 'no page errors: ' + errors.join('; '));
    await ctx.close();
  }

  await browser.close();
  console.log(`\n${checks - failures}/${checks} checks passed`);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('E2E crashed:', e); process.exit(2); });
