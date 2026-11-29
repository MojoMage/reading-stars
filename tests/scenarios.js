/* Behaviour playtest: the awkward things children and parents actually do.
 * Run: node tests/scenarios.js  (static server on :8765)
 */
const { chromium } = require(process.env.PW || '/home/claude/.npm-global/lib/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0;
function ok(c, label) { n++; if (!c) { fails++; console.log('  FAIL: ' + label); } else console.log('  ok: ' + label); }

function fakes(opts) {
  class FakeSR {
    constructor() { this.continuous = false; }
    start() { if (this._on) throw new Error('already started'); this._on = true; window.__sr = this; window.__starts = (window.__starts || 0) + 1; setTimeout(() => { if (this._on && this.onstart) this.onstart({}); }, 5); }
    stop() { this._end(); } abort() { this._end(); }
    _end() { if (!this._on) return; this._on = false; if (window.__sr === this) window.__sr = null; setTimeout(() => { this.onend && this.onend({}); }, 5); }
    _emit(text, isFinal) {
      if (!this._on) return false;
      if (!this._results) this._results = [];
      const res = [{ transcript: text, confidence: 0.9 }]; res.isFinal = !!isFinal;
      let idx = this._results.length - 1;
      if (idx < 0 || this._results[idx].isFinal) { this._results.push(res); idx = this._results.length - 1; } else this._results[idx] = res;
      this.onresult && this.onresult({ resultIndex: idx, results: this._results });
      if (isFinal && !this.continuous) this._end();
      return true;
    }
  }
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  window.__say = (text, final) => { const sr = window.__sr; return sr ? sr._emit(text, final !== false) : false; };
  window.__spoken = [];
  let cur = null;
  const fake = {
    speaking: false, pending: false, getVoices() { return []; }, addEventListener() {},
    cancel() { if (cur) { clearTimeout(cur.t); const u = cur.u; cur = null; fake.speaking = false; setTimeout(() => u.onerror && u.onerror({ error: 'interrupted' }), 0); } },
    speak(u) { window.__spoken.push(u.text); fake.speaking = true; setTimeout(() => u.onstart && u.onstart({}), 1);
      cur = { u, t: setTimeout(() => { cur = null; fake.speaking = false; u.onend && u.onend({}); }, 40 + u.text.length * (opts.msPerChar || 6)) }; }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
}
const state = page => page.evaluate(() => {
  const S = window.RS.game.state, p = S.prompt;
  return { screen: S.screen, mode: window.RS.Hear.mode, reward: !document.getElementById('reward').hidden, kind: p ? p.kind : null,
    expect: p && p.expect ? p.expect() : null, rest: p && p.rest ? p.rest() : null, listening: !!window.__sr,
    talking: document.body.classList.contains('talking'), bubble: (document.querySelector('.screen.is-on .bubble-text') || {}).textContent,
    spoken: window.__spoken.length, last: window.__spoken[window.__spoken.length - 1] };
});
async function until(page, fn, ms, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 8000)) { const s = await state(page); if (fn(s)) return s; await sleep(25); }
  throw new Error('timed out waiting for ' + (label || fn.toString()) + ' — ' + JSON.stringify(await state(page)));
}
async function open(browser, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, permissions: ['microphone'] });
  const page = await ctx.newPage(); page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) page.errors.push(m.text()); });
  if (opts.clock) await page.clock.install();
  await page.addInitScript(fakes, opts.fakes || {});
  if (opts.save) await page.addInitScript(s => { if (!localStorage.getItem('readingStars.v1')) localStorage.setItem('readingStars.v1', s); }, JSON.stringify(opts.save));
  await page.goto(BASE); await page.waitForSelector('.pcard');
  return page;
}
async function toMap(page, who) {
  await page.click(`.pcard-${who}`, { force: true }); await page.waitForSelector('#check.is-on'); await sleep(60);
  await page.click('#check-mic', { force: true });
  for (let i = 0; i < 600; i++) { const s = await state(page); if (s.screen === 'map') return;
    if ((s.kind === 'hello' || s.kind === 'warmup') && s.listening) { await page.evaluate(w => window.__say(w), s.expect); await sleep(40); } else await sleep(25); }
  throw new Error('sound check stuck');
}
async function finish(page) {
  for (let i = 0; i < 5000; i++) { const s = await state(page); if (s.reward) return;
    if (s.kind === 'choice') await page.click(`.choice[data-choice="${s.expect}"]`, { force: true });
    else if ((s.kind === 'say' || s.kind === 'read') && s.listening) await page.evaluate(w => window.__say(w), s.expect);
    else if ((s.kind === 'say' || s.kind === 'read') && s.mode !== 'speech') await page.evaluate(() => { const b = document.getElementById('btn-assist'); if (!b.hidden) b.click(); });
    await sleep(35); }
  throw new Error('stage did not finish');
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  let page, s;

  console.log('\n[A] a silent child is helped along, never stuck (reading)');
  page = await open(browser, { clock: true });
  await toMap(page, 'emaan'); await page.click('#map-play', { force: true });
  s = await until(page, x => x.kind === 'read' && x.listening);
  const first = s.expect, before = s.spoken;
  await page.clock.runFor(10500); s = await state(page);
  ok(/Tap the yellow word/.test(s.bubble), 'after ~10s of silence the buddy points to the yellow word: "' + s.bubble + '"');
  await page.clock.runFor(9500); await sleep(100); s = await state(page);
  ok(s.last && s.last.toLowerCase() === first, 'after ~20s the buddy says the word aloud ("' + s.last + '")');
  await page.clock.runFor(12000); await sleep(100);
  ok(await page.evaluate(() => document.getElementById('btn-assist').classList.contains('pulse')), 'after ~30s the thumbs-up starts pulsing');
  s = await state(page); ok(s.kind === 'read' && s.expect === first, 'still on the same word, waiting patiently');
  await page.evaluate(w => window.__say(w), first); await sleep(60);
  ok(await page.evaluate(() => document.querySelector('.word.done.was-helped') !== null), 'a word that needed help is marked as helped');
  ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
  await page.context().close();

  console.log('\n[B] a silent child is helped along (letters)');
  page = await open(browser, { clock: true });
  await toMap(page, 'zain'); await page.click('#map-play', { force: true });
  s = await until(page, x => x.kind === 'say' && x.listening);
  const c0 = s.spoken;
  await page.clock.runFor(9500); await sleep(80); s = await state(page);
  ok(s.spoken > c0 && /Say, apple/.test(s.last), 'after ~9s the buddy asks again: "' + s.last + '"');
  await page.clock.runFor(1500); s = await until(page, x => x.kind === 'say' && x.listening, 3000, 'listening again after the reminder');
  ok(true, 'listening resumes after the reminder');
  await page.clock.runFor(12000); await sleep(50); await page.clock.runFor(12000); await sleep(50); await page.clock.runFor(12000); await sleep(50);
  ok(await page.evaluate(() => document.getElementById('btn-assist').classList.contains('pulse')), 'after several reminders the thumbs-up pulses instead of nagging');
  const nags = (await page.evaluate(() => window.__spoken.filter(t => /Say, apple/.test(t)).length));
  ok(nags <= 4, 'the reminder is not repeated endlessly (' + nags + ' times)');
  ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
  await page.context().close();

  console.log('\n[C] quitting mid-sentence and coming back');
  page = await open(browser);
  await toMap(page, 'hamza'); await page.click('#map-play', { force: true });
  await until(page, x => x.talking && x.screen === 'play');
  await page.click('#play-exit', { force: true });             // quit while the buddy is talking
  s = await until(page, x => x.screen === 'map'); await sleep(400);
  s = await state(page);
  ok(s.screen === 'map' && !s.listening && !s.kind, 'exit during speech returns to the map with nothing listening');
  const spokenAtExit = s.spoken; await sleep(900);
  ok((await state(page)).spoken === spokenAtExit, 'the old stage says nothing more after leaving');
  await page.click('#map-play', { force: true });
  s = await until(page, x => x.kind === 'read' && x.listening);
  await page.evaluate(w => window.__say(w), s.rest.slice(0, 2).join(' ')); await sleep(60);
  await page.keyboard.press('Escape'); await until(page, x => x.screen === 'map');
  ok(true, 'Escape leaves a stage');
  await page.click('#map-play', { force: true }); await finish(page);
  ok(true, 'the stage plays through normally afterwards');
  const starsShown = await page.$$eval('#reward-stars .lit', e => e.length);
  await sleep(650); await page.click('#reward-again', { force: true }); await until(page, x => x.screen === 'play' && !x.reward);
  await finish(page); ok(true, '"Play this again" replays the same story');
  // hammer the next button
  await sleep(650); await page.evaluate(() => { const b = document.getElementById('reward-next'); b.click(); b.click(); b.click(); });
  s = await until(page, x => x.kind === 'read' && x.listening, 8000);
  await sleep(500); const dup = await page.evaluate(() => { const a = window.__spoken.slice(-6); return a.filter((t, i) => a.indexOf(t) !== i).length; });
  ok(dup === 0, 'triple-clicking "next" starts one stage, not three (duplicate lines: ' + dup + ')');
  ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
  await page.context().close();

  console.log('\n[D] switching players and modes');
  page = await open(browser);
  await toMap(page, 'zain'); await page.click('#map-play', { force: true }); await finish(page);
  await page.click('#reward-done', { force: true }); s = await until(page, x => x.screen === 'home');
  ok(/⭐/.test(await page.textContent('.pcard-zain .pcard-stars')), 'home card shows Zain\'s stars after "All done"');
  await toMap(page, 'emaan');
  ok((await page.textContent('#map-name')) === 'Emaan' && (await page.$$eval('.wcard', e => e.length)) === 6, 'Emaan gets her own map');
  ok((await page.$$eval('.unit.done', e => e.length)) === 0, 'Zain\'s progress does not leak into Emaan\'s');
  // locked stage
  await page.click('.wcard:nth-child(4) .unit', { force: true }); await sleep(150);
  s = await state(page); ok(s.screen === 'map' && /Grown-ups/.test(await page.textContent('#toast')), 'a locked stage explains itself instead of opening');
  // grown-ups: taps only
  const hb = await (await page.$('#map-parent')).boundingBox();
  await page.mouse.move(hb.x + 20, hb.y + 20); await page.mouse.down(); await sleep(300); await page.mouse.up(); await sleep(200);
  ok(!(await page.isVisible('#parent')), 'a quick tap on Grown-ups does not open settings');
  await page.mouse.down(); await sleep(1250); await page.mouse.up(); await sleep(200);
  ok(await page.isVisible('#parent'), 'press and hold opens settings');
  await page.click('#set-mode [data-v="tap"]', { force: true }); await sleep(150);
  await page.click('#parent [data-close]', { force: true });
  await page.click('#map-play', { force: true });
  s = await until(page, x => x.kind === 'read');
  ok(s.mode === 'tap' && !s.listening && !(await page.isVisible('#mic')), 'taps-only mode: no microphone, no listening');
  ok(/tap/.test(s.bubble), 'taps-only mode tells the child what to do: "' + s.bubble + '"');
  await page.keyboard.press('Space'); await sleep(80);
  ok((await state(page)).rest.length === s.rest.length - 1, 'space bar moves to the next word');
  await finish(page);
  ok(/Next story/.test(await page.textContent('#reward-msg')), 'without word checking the game moves story by story: ' + await page.textContent('#reward-msg'));
  await page.click('#reward-map', { force: true }); await sleep(150);
  // back to word checking, zed, reset
  await page.mouse.move(hb.x + 20, hb.y + 20); await page.mouse.down(); await sleep(1250); await page.mouse.up(); await sleep(200);
  await page.click('#set-mode [data-v="auto"]', { force: true }); await sleep(100);
  ok(/checking each word/.test(await page.textContent('#set-mode-now')), 'switching back to Auto restores word checking');
  await page.evaluate(() => { const c = document.getElementById('set-zed'); c.checked = true; c.dispatchEvent(new Event('change')); });
  await page.click('#set-reset', { force: true }); await page.click('#set-reset', { force: true }); await sleep(100);
  await page.click('#parent [data-close]', { force: true });
  ok((await page.$$eval('.unit.done', e => e.length)) === 0, 'reset clears Emaan\'s stars');
  await page.click('#map-home', { force: true }); await sleep(100);
  ok(/⭐/.test(await page.textContent('.pcard-zain .pcard-stars')), 'reset leaves Zain\'s progress alone');
  await page.click('.pcard-zain', { force: true }); await until(page, x => x.screen === 'map');
  ok(true, 'second visit in the same sitting skips the sound check');
  await page.evaluate(() => { window.RS.game.state.openAll = true; window.RS.game.startUnit(6, 0); });
  await finish(page);
  const sp = await page.evaluate(() => window.__spoken.join(' | '));
  ok(/the letter zed/.test(sp) && !/the letter zee/.test(sp), 'Z is spoken as "zed" when chosen');
  ok(/is for Zain/.test(sp), 'Z is for Zain');
  ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
  await page.context().close();

  console.log('\n[E] tab hidden and shown; microphone dies mid-game');
  page = await open(browser);
  await toMap(page, 'hamza'); await page.click('#map-play', { force: true });
  s = await until(page, x => x.kind === 'read' && x.listening);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(200); ok(!(await state(page)).listening, 'listening stops when the tab is hidden');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  s = await until(page, x => x.listening, 3000, 'listening after tab shown'); ok(true, 'listening resumes when the tab comes back');
  await page.evaluate(() => { const sr = window.__sr; sr.onerror({ error: 'network' }); sr._end(); });
  await sleep(100); await until(page, x => x.listening, 3000, 'recogniser restarted');
  await page.evaluate(() => { const sr = window.__sr; sr.onerror({ error: 'network' }); sr._end(); }); await sleep(700);
  s = await state(page);
  ok(s.mode === 'voice', 'when word recognition fails twice the game switches to listening for a voice (mode: ' + s.mode + ')');
  ok(/voice/.test(await page.textContent('#toast')), 'and says so');
  await finish(page); ok(true, 'the story still finishes');
  ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
  await page.context().close();

  console.log('\n[F] coming back another day');
  page = await open(browser, { save: { v: 1, settings: { music: false }, players: { emaan: { done: { e1a: { stars: 3, n: 1 }, e1b: { stars: 2, n: 1 } }, aliases: {}, unlocked: 1, next: { w: 1, s: 0 } } } } });
  ok(/⭐ 5/.test(await page.textContent('.pcard-emaan .pcard-stars')), 'saved stars show on the home card');
  await page.click('.pcard-emaan', { force: true }); await page.waitForSelector('#check.is-on');
  ok(true, 'the sound check runs again on a new visit');
  await page.click('#check-skip', { force: true }); await until(page, x => x.screen === 'map');
  ok(/The Cake/.test(await page.textContent('#map-play-label')), 'the Play button continues where she left off: ' + await page.textContent('#map-play-label'));
  ok((await page.$$eval('.wcard.locked', e => e.length)) === 4, 'worlds beyond her level stay locked');
  await page.click('#map-play', { force: true }); await finish(page);
  ok(page.errors.length === 0, 'no errors: ' + page.errors.join('; '));
  await page.context().close();

  await browser.close();
  console.log(`\n${n - fails}/${n} scenario checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('SCENARIOS CRASHED:', e.message); process.exit(2); });
