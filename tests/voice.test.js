/* Run with: node tests/voice.test.js — checks which narrator each kind of device ends up with. */
const vm = require('vm'), fs = require('fs'), path = require('path');
function pick(names) {
  const voices = names.map(n => { const m = /^(.*)\|(.*)$/.exec(n); return { name: m[1], lang: m[2], localService: !/Online|Google/.test(m[1]) }; });
  const win = { speechSynthesis: { getVoices: () => voices, addEventListener() {} }, SpeechSynthesisUtterance: function () {}, navigator: { language: 'en-CA' } };
  win.window = win;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'audio.js'), 'utf8'), win);
  return win.RS.Audio.voiceName();
}
let fail = 0;
function expect(label, names, want) { const got = pick(names); const ok = want.test(got); if (!ok) fail++; console.log((ok ? '  ok: ' : '  FAIL: ') + label + ' -> ' + got); }
const macNovelty = ['Albert|en-US', 'Bad News|en-US', 'Bahh|en-US', 'Eddy (English (UK))|en-GB', 'Flo (English (UK))|en-GB', 'Grandma (English (UK))|en-GB', 'Reed (English (UK))|en-GB', 'Rocko (English (UK))|en-GB', 'Sandy (English (UK))|en-GB', 'Shelley (English (UK))|en-GB', 'Zarvox|en-US', 'Fred|en-US'];
expect('Chrome on a Mac', macNovelty.concat(['Samantha|en-US', 'Aaron|en-US', 'Arthur|en-GB', 'Daniel|en-GB', 'Karen|en-AU', 'Moira|en-IE', 'Google US English|en-US', 'Google UK English Female|en-GB', 'Google UK English Male|en-GB']), /Google UK English Female/);
expect('Mac with a premium British voice installed', macNovelty.concat(['Samantha|en-US', 'Daniel|en-GB', 'Serena (Premium)|en-GB', 'Google UK English Female|en-GB']), /Serena \(Premium\)/);
expect('Safari on a Mac, stock voices', macNovelty.concat(['Samantha|en-US', 'Daniel|en-GB', 'Kate|en-GB', 'Karen|en-AU']), /Kate/);
expect('iPhone / iPad stock', ['Samantha|en-US', 'Daniel|en-GB', 'Arthur|en-GB', 'Martha|en-GB', 'Karen|en-AU', 'Moira|en-IE', 'Rishi|en-IN'], /Martha/);
expect('Microsoft Edge', ['Microsoft David - English (United States)|en-US', 'Microsoft Zira - English (United States)|en-US', 'Microsoft Aria Online (Natural) - English (United States)|en-US', 'Microsoft Ryan Online (Natural) - English (United Kingdom)|en-GB', 'Microsoft Sonia Online (Natural) - English (United Kingdom)|en-GB', 'Microsoft Libby Online (Natural) - English (United Kingdom)|en-GB', 'Microsoft Thomas Online (Natural) - English (United Kingdom)|en-GB'], /Sonia|Libby/);
expect('Chrome on Windows', ['Microsoft David - English (United States)|en-US', 'Microsoft Zira - English (United States)|en-US', 'Microsoft Hazel - English (United Kingdom)|en-GB', 'Google US English|en-US', 'Google UK English Female|en-GB', 'Google UK English Male|en-GB'], /Google UK English Female/);
expect('Android', ['English United States|en_US', 'English United Kingdom|en_GB', 'English Australia|en_AU'], /United Kingdom/);
expect('no British voice at all', ['Samantha|en-US', 'Aaron|en-US', 'Fred|en-US'], /Samantha/);
expect('only a British man and an American woman', ['Daniel|en-GB', 'Samantha|en-US'], /Samantha|Daniel/);
console.log(fail ? fail + ' failed' : 'all narrator picks as intended');
process.exit(fail ? 1 : 0);
