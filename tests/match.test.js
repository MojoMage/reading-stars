/* Run with: node tests/match.test.js */
const path = require('path');
const M = require(path.join(__dirname, '..', 'js', 'match.js'));

// Load content.js with a fake window so we can check every story against the matcher.
const vm = require('vm');
const fs = require('fs');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'content.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'story-leo.js'), 'utf8'), sandbox);
const RS = sandbox.window.RS;

let pass = 0, fail = 0;
function ok(cond, label) { if (cond) pass++; else { fail++; console.log('  FAIL: ' + label); } }
function yes(h, t, lev, extra) { ok(M.wordMatch(h, t, lev, extra) === true, `"${h}" should match "${t}" at lev ${lev}`); }
function no(h, t, lev, extra) { ok(M.wordMatch(h, t, lev, extra) === false, `"${h}" should NOT match "${t}" at lev ${lev}`); }

console.log('tokens / norm');
ok(M.tokens("I see 2 cats!").join(' ') === 'i see two cats', 'digits become words');
ok(M.tokens("Don't touch").join(' ') === 'dont touch', 'apostrophes dropped');
ok(M.tokens('p*** the').join(' ') === 'p*** the', 'masked words kept');
ok(M.norm('Hi-ya!') === 'hiya', 'norm strips punctuation');
ok(M.sentenceWords('Hi-ya! Go.').map(w => w.norm).join(' ') === 'hi ya go', 'hyphenated words split');
ok(M.sentenceWords('It is hot. Do not touch!').length === 6, 'sentence split');

ok(M.tokens('up 41 times').join(' ') === 'up forty one times', 'two-digit numbers become words');
ok(M.tokens('at 8:00 sharp').join(' ') === 'at eight oclock sharp', 'clock times become words');
console.log('exact and homophones');
yes('ball', 'ball', 0); yes('two', 'to', 0); yes('sea', 'see', 0); yes('color', 'colour', 0);
yes('zane', 'zain', 0); yes('iman', 'emaan', 0); yes('hamsa', 'hamza', 0);
no('cat', 'hat', 0); no('ball', 'car', 0);

console.log('normal leniency (readers)');
yes('had', 'hat', 1); yes('hot', 'hat', 1); yes('jumps', 'jump', 1); yes('skating', 'skate', 1);
yes('hockey', 'hockey', 1); yes('hawkey', 'hockey', 1); yes('pancake', 'pancakes', 1);
yes('breakfest', 'breakfast', 1); yes('imaginations', 'imagination', 1);
no('cat', 'hat', 1); no('dog', 'big', 1); no('so', 'see', 1); no('the', 'hat', 1); no('mop', 'mix', 1);
no('run', 'red', 1); no('pink', 'purple', 1);

console.log('gentle leniency (young child speech)');
yes('bawl', 'ball', 2); yes('bowl', 'ball', 2); yes('all', 'ball', 2); yes('tar', 'car', 2);
yes('wed', 'red', 2); yes('twuck', 'truck', 2); yes('tuck', 'truck', 2); yes('wion', 'lion', 2);
yes('appo', 'apple', 2); yes('doggy', 'dog', 2); yes('sip', 'ship', 2); yes('fumb', 'thumb', 2);
yes('jello', 'yellow', 2); yes('nana', 'banana', 3); yes('dat', 'that', 2); yes('free', 'three', 2);
no('dog', 'ball', 2); no('apple', 'car', 2); no('truck', 'moon', 2); no('ball', 'car', 3); no('zebra', 'sun', 3);

console.log('masked words pass');
yes('p***', 'puck', 1); yes('f***', 'puck', 1);

console.log('single-word prompts');
ok(M.anyMatch(M.tokens('fire truck'), ['fire', 'firetruck'], 1) !== null, 'fire truck -> fire');
ok(M.anyMatch(M.tokens('firetruck'), ['fire', 'firetruck'], 1) !== null, 'firetruck joined');
ok(M.anyMatch(M.tokens('B for ball'), ['ball'], 1) === 'ball', 'phrase containing the word');
ok(M.anyMatch(M.tokens('double you'), ['w', 'double'], 0) !== null, 'double you');
ok(M.anyMatch(M.tokens('I want juice'), ['ball'], 2) === null, 'unrelated chatter rejected');
ok(M.anyMatch(M.tokens('rays car'), ['race', 'racecar'], 2, () => ['rays']) !== null, 'learned alias');

console.log('sentence following');
function follow(heard, sentence, lev) {
  const words = M.sentenceWords(sentence).map(w => w.norm);
  return M.align(M.tokens(heard), words, 0, 0, lev === undefined ? 1 : lev, lev === undefined ? 1 : lev);
}
ok(follow('I see a hat', 'I see a hat.').pos === 4, 'perfect read');
ok(follow('I see hat', 'I see a hat.').pos === 4, 'dropped "a" is forgiven');
ok(follow('i see a', 'I see a hat.').pos === 3, 'partial read stops at the right word');
ok(follow('see a hat', 'I see a hat.').pos === 4, 'dropped leading "I" is forgiven');
ok(follow('I see a cat', 'I see a hat.').pos === 3, 'wrong word does not pass at normal leniency');
ok(follow('um I I see a hat', 'I see a hat.').pos === 4, 'fillers and repeats are ignored');
ok(follow('icy a hat', 'I see a hat.').pos === 4, '"icy" heard for "I see"');
ok(follow('we can make a cup cake', 'We can make a cupcake.').pos === 5, 'split compound');
ok(follow('i shout with each kick hiya', 'I shout with each kick. Hi-ya!').pos === 7, 'hyphenated word');
ok(follow('i shout with each kick hi yeah', 'I shout with each kick. Hi-ya!').pos === 7, 'hyphenated word heard as two');
ok(follow('it is about focus and self control', 'It is about focus and self-control.').pos === 7, 'self-control');
ok(follow('the dog ran away', 'I see a hat.').pos === 0, 'unrelated speech does not advance');
ok(follow('I pass the p*** to my friend', 'I pass the puck to my friend.').pos === 7, 'masked puck');
ok(follow('at night bright lights turned the falls every color of the rainbow',
  'At night, bright lights turned the falls every colour of the rainbow.').pos === 12, 'colour/color');
// Re-alignment mid sentence: already-passed words are matched generously.
{
  const words = M.sentenceWords('The hat is red.').map(w => w.norm);
  const r = M.align(M.tokens('da cat is red'), words, 0, 2, 1, 1);
  ok(r.pos === 4, 're-align from segment start after an earlier assisted word');
}

console.log('every story sentence follows itself, and survives dropped small words');
let sentences = 0, wordsTotal = 0;
for (const pid of Object.keys(RS.WORLDS)) {
  for (const world of RS.WORLDS[pid]) {
    for (const story of world.stories) {
      for (const [text] of story.pages) {
        sentences++;
        const words = M.sentenceWords(text).map(w => w.norm);
        wordsTotal += words.length;
        const full = M.align(M.tokens(text), words, 0, 0, 1, 1);
        ok(full.pos === words.length, `self-follow: ${story.id} "${text}" got ${full.pos}/${words.length}`);
        // Recognisers often drop little words. Drop every small word (keeping runs to two,
        // which is as much as we forgive) and make sure the reader still gets through.
        let run = 0;
        const dropped = M.tokens(text).filter(t => {
          if (M.SKIPPABLE[t] && run < 2) { run++; return false; }
          run = 0; return true;
        });
        const r2 = M.align(dropped, words, 0, 0, 1, 1);
        let tail = words.length; while (tail > 0 && M.SKIPPABLE[words[tail - 1]]) tail--;
        ok(r2.pos >= tail - (words.length > 18 ? 3 : 0), `dropped-small-words: ${story.id} "${text}" got ${r2.pos}/${words.length}`);
        // word-at-a-time reading (one token per result) must also get through
        let pos = 0;
        for (const tok of M.tokens(text)) pos = Math.max(pos, M.align([tok], words, pos, pos, 1, 1).pos);
        ok(pos === words.length, `word-at-a-time: ${story.id} "${text}" got ${pos}/${words.length}`);
      }
    }
  }
}
console.log(`  ${sentences} sentences, ${wordsTotal} words checked`);

console.log('letter data');
for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
  const L = RS.LETTERS[ch];
  ok(L && L.word && L.pic, `letter ${ch} has word + picture`);
  ok(RS.LETTER_HEAR[ch] && RS.LETTER_HEAR[ch].indexOf(ch) >= 0, `letter ${ch} has name aliases`);
  const first = L.ends ? L.word.slice(-1) : L.word.charAt(0);
  ok(first === ch, `letter ${ch} word "${L.word}" uses the letter`);
  ok(L.also.word.charAt(L.ends ? L.also.word.length - 1 : 0) === ch, `letter ${ch} second word "${L.also.word}"`);
}
const covered = RS.ZAIN_STAGES.filter(s => !s.review).map(s => s.letters).join('');
ok(covered.split('').sort().join('') === 'abcdefghijklmnopqrstuvwxyz', 'stages cover all 26 letters once');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
