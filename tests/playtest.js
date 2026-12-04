/* Exploratory playtest: every player, several stages, several screen sizes.
 * Measures each screen for clipped or overlapping content and logs anything odd.
 * Run: node tests/playtest.js  (static server on :8765)
 */
const { chromium } = require(process.env.PW || '/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
const SHOTS = path.join(__dirname, 'shots', process.env.RUN || 'play'); fs.mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const issues = [];
function issue(where, what) { const s = where + ' :: ' + what; if (!issues.includes(s)) { issues.push(s); console.log('  ISSUE ' + s); } }

function fakes(opts) {
  class FakeSR {
    constructor() { this.continuous = false; }
    start() { if (this._on) throw new Error('already started'); this._on = true; window.__sr = this; setTimeout(() => { if (this._on && this.onstart) this.onstart({}); }, 5); }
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
  // Talking voice with believable timing: longer text takes longer, cancel() cuts it off.
  let cur = null;
  const fake = {
    speaking: false, pending: false, getVoices() { return []; }, addEventListener() {},
    cancel() { if (cur) { clearTimeout(cur.t); const u = cur.u; cur = null; fake.speaking = false; setTimeout(() => u.onerror && u.onerror({ error: 'interrupted' }), 0); } },
    speak(u) {
      window.__spoken.push(u.text); fake.speaking = true;
      setTimeout(() => u.onstart && u.onstart({}), 1);
      cur = { u, t: setTimeout(() => { cur = null; fake.speaking = false; u.onend && u.onend({}); }, 40 + u.text.length * (opts.msPerChar || 6)) };
    }
  };
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
}

const state = page => page.evaluate(() => {
  const S = window.RS.game.state, p = S.prompt;
  return { screen: S.screen, mode: window.RS.Hear.mode, reward: !document.getElementById('reward').hidden,
    kind: p ? p.kind : null, expect: p && p.expect ? p.expect() : null, rest: p && p.rest ? p.rest() : null, listening: !!window.__sr,
    talking: document.body.classList.contains('talking'), count: document.getElementById('hud-count').textContent, total: document.querySelectorAll('#sheet .word').length };
});

// Looks for content that is cut off, off-screen or overlapping on whatever screen is showing.
const audit = page => page.evaluate(() => {
  const out = [];
  const vw = innerWidth, vh = innerHeight;
  const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const R = el => el.getBoundingClientRect();
  const inside = (a, b, tol) => a.left >= b.left - tol && a.right <= b.right + tol && a.top >= b.top - tol && a.bottom <= b.bottom + tol;
  const hit = (a, b) => !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);
  if (document.documentElement.scrollWidth > vw + 1) out.push('page scrolls sideways');
  const screen = document.querySelector('.screen.is-on');
  const overlay = [...document.querySelectorAll('.overlay')].find(o => !o.hidden);
  if (overlay) {
    const card = overlay.querySelector('.card'), cr = R(card);
    if (cr.left < -1 || cr.right > vw + 1) out.push('overlay card wider than screen');
    card.querySelectorAll('button, h2, p, .reward-stars, .sticker').forEach(el => {
      if (!vis(el)) return; const r = R(el);
      if (r.left < cr.left - 2 || r.right > cr.right + 2) out.push('overlay item sticks out sideways: ' + (el.id || el.className || el.tagName));
      if (el.scrollWidth > el.clientWidth + 2 && el.tagName === 'BUTTON') out.push('overlay button text clipped: ' + el.textContent.trim().slice(0, 30));
    });
    if (overlay.id === 'reward' && overlay.scrollHeight > overlay.clientHeight + 2) out.push('overlay taller than screen (scrolls): ' + overlay.id + ' ' + overlay.scrollHeight + '>' + overlay.clientHeight);
    return out;
  }
  if (!screen) return ['no screen showing'];
  // everything interactive must be on screen
  screen.querySelectorAll('button').forEach(b => { if (!vis(b)) return; const r = R(b); const sc = b.closest('.map-list, .check-body, #home');
    if (!sc && (r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1)) out.push('button off screen: ' + (b.id || b.className)); });
  if (screen.id === 'play') {
    const sheet = document.getElementById('sheet'), sr = R(sheet);
    const pad = 6;
    sheet.querySelectorAll('.glyph, .obj, .pic, .objword, .scene, .sentence, .word, .quiz-q, .choice').forEach(el => {
      if (!vis(el)) return;
      if (!inside(R(el), sr, 1)) out.push('cut off inside the sheet: .' + el.className.split(' ')[0] + ' "' + el.textContent.trim().slice(0, 24) + '"');
    });
    const g = sheet.querySelector('.glyph'), o = sheet.querySelector('.obj');
    if (g && o && vis(g) && vis(o) && hit(R(g), R(o))) out.push('letter and picture overlap');
    const sc = sheet.querySelector('.scene'), se = sheet.querySelector('.sentence');
    if (sc && se && hit(R(sc), R(se))) out.push('picture and sentence overlap');
    const words = [...sheet.querySelectorAll('.word')];
    const dock = screen.querySelector('.dock'), hud = screen.querySelector('.hud'), stage = screen.querySelector('.stage');
    if (hit(R(dock), sr)) out.push('dock overlaps the sheet');
    if (hit(R(hud), sr)) out.push('top bar overlaps the sheet');
    if (R(dock).bottom > vh + 1) out.push('dock below the screen');
    if (sr.height < 150) out.push('sheet very short: ' + Math.round(sr.height) + 'px');
    const bt = screen.querySelector('.bubble-text');
    if (bt && bt.scrollHeight > bt.clientHeight + 4 && getComputedStyle(bt).overflow !== 'visible') out.push('bubble text clipped');
    const bub = screen.querySelector('.bubble'); if (bub && R(bub).height > vh * 0.3) out.push('speech bubble very tall: ' + Math.round(R(bub).height) + 'px');
    const ctl = [...screen.querySelectorAll('.dock-ctl > *')].filter(vis);
    for (let i = 0; i < ctl.length; i++) for (let k = i + 1; k < ctl.length; k++) if (hit(R(ctl[i]), R(ctl[k]))) out.push('dock buttons overlap');
    const runner = document.getElementById('track-runner'), goal = document.getElementById('track-goal'), count = document.getElementById('hud-count'), exit = document.getElementById('play-exit');
    if (vis(count) && vis(goal) && hit(R(goal), R(count))) out.push('goal icon overlaps the counter');
    if (hit(R(runner), R(exit))) out.push('runner overlaps the exit button');
    // font legibility
    if (se) { const fs = parseFloat(getComputedStyle(se).fontSize); if (fs < (se.classList.contains('len-p') ? 16 : 20)) out.push('sentence text small: ' + fs + 'px'); }
  }
  if (screen.id === 'map') {
    const list = document.getElementById('map-list');
    if (R(list).height < 120) out.push('map list very short: ' + Math.round(R(list).height) + 'px');
    list.querySelectorAll('.unit-title').forEach(t => { if (t.scrollWidth > t.clientWidth + 2) out.push('story title clipped: ' + t.textContent); });
    const head = screen.querySelector('.map-head'); head.querySelectorAll('h2, p, .map-mode, button').forEach(el => { if (el.scrollWidth > el.clientWidth + 2) out.push('map header text clipped: ' + el.textContent.trim().slice(0, 20)); });
    const lbl = document.getElementById('map-play-label'); if (lbl.scrollWidth > lbl.clientWidth + 2) out.push('play button label clipped: ' + lbl.textContent);
  }
  if (screen.id === 'check') {
    const body = screen.querySelector('.check-body'); if (body.scrollHeight > body.clientHeight + 2) out.push('sound check card scrolls: ' + body.scrollHeight + '>' + body.clientHeight);
    const br = R(body); if (br.top < -1 || br.bottom > vh + 1) out.push('sound check card off screen');
    const back = document.getElementById('check-back'); if (hit(R(back), br)) out.push('back button overlaps sound check card');
  }
  if (screen.id === 'home') {
    if (screen.scrollHeight > screen.clientHeight + 2) out.push('home screen scrolls: ' + screen.scrollHeight + '>' + screen.clientHeight);
    screen.querySelectorAll('.pcard-name, .pcard-blurb').forEach(el => { if (el.scrollWidth > el.clientWidth + 2) out.push('card text clipped: ' + el.textContent); });
  }
  return out;
});

async function check(page, where, shot) {
  const found = await audit(page);
  if (found.length && shot) { try { await page.screenshot({ path: path.join(SHOTS, where.replace(/[^a-z0-9]+/gi, '-') + '.png') }); } catch (e) {} }
  found.forEach(f => issue(where, f));
  return found.length;
}

async function soundCheck(page, who) { console.log('  sound check ' + who);
  await page.click(`.pcard-${who}`, { force: true });
  await page.waitForSelector('#check.is-on'); await sleep(80);
  await check(page, `${page.__tag} ${who} sound-check greeting`, true);
  await page.click('#check-mic', { force: true });
  let seenWord = false;
  for (let i = 0; i < 600; i++) {
    const s = await state(page);
    if (process.env.DEBUG && i % 50 === 0) console.log('   ', JSON.stringify(s));
    if (s.screen === 'map') return;
    if (s.kind === 'warmup' && !seenWord) { seenWord = true; await check(page, `${page.__tag} ${who} sound-check word`, true); }
    if ((s.kind === 'hello' || s.kind === 'warmup') && s.listening) { await page.evaluate(w => window.__say(w), s.expect); await sleep(40); } else await sleep(25);
  }
  throw new Error('sound check stuck');
}

/** Plays the stage that is showing. style: good | mixed | taps */
async function playStage(page, tag, style) {
  let n = 0, lastKey = '', same = 0, audited = new Set(), shots = 0;
  const t0 = Date.now();
  while (n++ < 6000) {
    const s = await state(page);
    if (s.reward) { await sleep(700); await check(page, tag + ' reward', true); return Date.now() - t0; }
    if (s.screen !== 'play') throw new Error(tag + ': left play screen for ' + s.screen);
    const key = s.kind + '|' + s.expect + '|' + (s.rest ? s.rest.length : '');
    // long paragraphs: measure the page a few times, not once per word
    const akey = s.kind === 'read' && s.total > 18 ? 'read|' + s.count + '|' + Math.floor(s.rest.length / 16) : key;
    if (s.kind && !audited.has(akey) && !s.talking) {
      audited.add(akey); await sleep(330);           // let transitions settle before measuring
      if (process.env.GALLERY && audited.size === (process.env.GSHOT ? +process.env.GSHOT : 2)) await page.screenshot({ path: path.join(SHOTS, 'g-' + tag.replace(/[^a-z0-9]+/gi, '-') + '.png') });
      const bad = await check(page, tag + ' ' + s.kind + ' "' + s.expect + '"', shots < 3);
      if (bad) shots++;
    }
    if (s.kind === 'choice') { await page.click(`.choice[data-choice="${s.expect}"]`, { force: true }); await sleep(40); }
    else if ((s.kind === 'say' || s.kind === 'read') && (s.listening || s.mode !== 'speech')) {
      if (s.mode === 'tap' || style === 'taps') await page.evaluate(() => { const b = document.getElementById('btn-assist'); if (!b.hidden) b.click(); });
      else if (style === 'mixed' && n % 5 === 0) await page.evaluate(k => window.__say('mmf ' + k), n);
      else if (style === 'mixed' && n % 7 === 0 && s.kind === 'read') await page.evaluate(() => { const w = document.querySelector('.word.now'); if (w) w.click(); });
      else await page.evaluate(w => window.__say(w), s.kind === 'read' && style === 'good' && s.rest.length > 3 && n % 2 ? s.rest.slice(0, 3).join(' ') : s.expect);
      await sleep(35);
    } else await sleep(25);
    if (key === lastKey) { if (++same > 1500) throw new Error(tag + ': stuck at ' + key + ' ' + JSON.stringify(s)); } else { same = 0; lastKey = key; }
  }
  throw new Error(tag + ': did not finish');
}

const SIZES = [
  { tag: 'laptop', viewport: { width: 1366, height: 768 } },
  { tag: 'small-laptop', viewport: { width: 1280, height: 620 } },
  { tag: 'tablet', viewport: { width: 768, height: 1024 }, touch: true },
  { tag: 'phone', viewport: { width: 390, height: 844 }, touch: true },
  { tag: 'small-phone', viewport: { width: 360, height: 640 }, touch: true },
  { tag: 'phone-landscape', viewport: { width: 844, height: 390 }, touch: true },
  { tag: 'small-landscape', viewport: { width: 667, height: 375 }, touch: true }
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  for (const size of SIZES) {
    if (only && !only.includes(size.tag)) continue;
    console.log('\n=== ' + size.tag + ' ' + size.viewport.width + 'x' + size.viewport.height);
    const ctx = await browser.newContext({ viewport: size.viewport, hasTouch: !!size.touch, isMobile: !!size.touch, permissions: ['microphone'] });
    const page = await ctx.newPage(); page.__tag = size.tag;
    page.on('pageerror', e => issue(size.tag, 'page error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) issue(size.tag, 'console error: ' + m.text().slice(0, 140)); });
    await page.addInitScript(fakes, {});
    await page.goto(BASE); await page.waitForSelector('.pcard');
    await check(page, size.tag + ' home', true); console.log('  home audited');
    await page.click('#btn-about', { force: true }); await sleep(350); await check(page, size.tag + ' about', true); await page.click('#about [data-close]', { force: true });

    const plan = {
      zain: [[0, 'good'], [1, 'mixed'], [5, 'good'], [6, 'good'], [7, 'mixed']],
      emaan: [[0, 0, 'good'], [0, 2, 'mixed'], [2, 1, 'good'], [4, 2, 'mixed'], [5, 0, 'good'], [5, 2, 'taps']],
      hamza: [[0, 0, 'mixed'], [1, 1, 'good'], [3, 0, 'good'], [4, 0, 'mixed'], [5, 0, 'good'], [5, 1, 'good']],
      hasan: [[0, 0, 'good'], [1, 0, 'mixed'], [2, 2, 'good'], [4, 2, 'good'], [5, 2, 'mixed'], [3, 1, 'taps']]   // taps last: it switches the game out of word checking
    };
    for (const who of (process.env.WHO ? process.env.WHO.split(',') : ['zain', 'emaan', 'hamza', 'hasan'])) {
      await soundCheck(page, who); await sleep(150);
      await check(page, `${size.tag} ${who} map`, true);
      await page.evaluate(() => { window.RS.game.state.openAll = true; });
      for (const step of plan[who]) {
        const w = step[0], s = who === 'zain' ? 0 : step[1], style = step[step.length - 1];
        await sleep(620); await page.evaluate(([w, s]) => { window.RS.game.startUnit(w, s); }, [w, s]);
        const tag = `${size.tag} ${who} stage ${w + 1}${who === 'zain' ? '' : '.' + (s + 1)}`;
        const ms = await playStage(page, tag, style);
        console.log('  ' + tag + ' (' + style + ') ok ' + ms + 'ms');
      }
      // sticker book, grown-ups panel, map with progress
      await page.click('#reward-map', { force: true }); await sleep(200);
      await check(page, `${size.tag} ${who} map after play`, true);
      await page.click('#map-stickers', { force: true }); await sleep(350); await check(page, `${size.tag} ${who} stickers`, true); await page.click('#stickers [data-close]', { force: true });
      const hold = await (await page.$('#map-parent')).boundingBox();
      await page.mouse.move(hold.x + hold.width / 2, hold.y + hold.height / 2); await page.mouse.down(); await sleep(1250); await page.mouse.up(); await sleep(350);
      if (!(await page.isVisible('#parent'))) issue(`${size.tag} ${who}`, 'grown-ups panel did not open on press and hold');
      else { await check(page, `${size.tag} ${who} grown-ups`, true); await page.click('#parent [data-close]', { force: true }); }
      await page.click('#map-home', { force: true }); await sleep(150);
    }
    await ctx.close();
  }
  await browser.close();
  console.log('\n' + (issues.length ? issues.length + ' distinct issues' : 'no issues found'));
  fs.writeFileSync(path.join(SHOTS, 'issues-' + (process.env.ONLY || 'all') + '.json'), JSON.stringify(issues, null, 1));
})().catch(e => { console.error('PLAYTEST CRASHED:', e.message); fs.writeFileSync(path.join(SHOTS, 'issues-' + (process.env.ONLY || 'all') + '.json'), JSON.stringify(issues.concat(['CRASH ' + e.message]), null, 1)); process.exit(2); });
