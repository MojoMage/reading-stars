# Reading Stars

A talking, listening ABC and reading game for four young players. It runs in a
browser on a laptop, tablet or phone. No install, no accounts, no build step.

**Play:** https://mojomage.github.io/reading-stars/

## Who plays what

| Player | What they do | Worlds |
| --- | --- | --- |
| **Zain** | Meets each letter with a picture and a sound, says the picture word, says the letter name, then plays a tapping game. | 8 stages: Car Garage (A–D), Hockey Rink (E–H), Soccer Field (I–L), Truck Yard (M–P), Race Track (Q–T), Snowy Road (U–W), Big Stadium (X–Z), ABC Grand Prix (mixed review) |
| **Emaan** | Reads short stories aloud. The word to read is highlighted; when it is heard, the next one lights up. | 6 levels × 3 stories, from "I see a hat." up to 12-word sentences |
| **Hamza** | The same reading game, starting harder and going further. | 6 levels × 3 stories about hockey, soccer, baseball, karate and Canada |

| **Hasan** | Reads a serial novel aloud, a paragraph at a time: *Leo K. Doyle: The Open Door*, about a ten-year-old Canadian hockey kid on trial at a London football academy, with his pet lizard Messi. | 6 parts × 3 chapters (about 4,500 words), unlocked in order; each chapter opens with a spoken recap |

Each stage takes about three to five minutes and ends with stars and a sticker.

## How it listens

1. **Sound check** at the start: the buddy says hello, the child answers, then says two warm-up
   words. This confirms the speaker and microphone work and tunes the matching to that child.
2. **Checking words** (Chrome, Edge, Safari): the browser's speech recogniser returns what it
   heard and `js/match.js` decides whether it is close enough. Matching is deliberately forgiving of
   young children's speech ("bawl" for ball, "tar" for car, "wed" for red), of small words the
   recogniser drops, and of words it masks. Each miss makes the next try more lenient.
3. **It never dead-ends.** After a couple of tries the buddy says the word and moves on. Tapping
   the highlighted word (or 👂) says it; 👍 moves on if the game missed a word that was said well.
4. **It learns.** If the recogniser keeps hearing the same wrong word from a child, that is saved
   as an accepted alternative for that child.
5. **Fallbacks.** No speech recognition in the browser (for example Firefox) → the game listens
   for a voice by microphone level. No microphone → read aloud and tap 👍.

## Reading levels adapt

After each story the game looks at how many words were read without help:

- 90% or more → level up to the next world
- 60–89% → another story at the same level
- under 60% → step back to an easier story

## For grown-ups

On the map, **press and hold "Grown-ups"** to:

- open every stage and start anywhere
- choose how the game listens (auto, check words, any voice, taps only)
- set how strict the matching is
- turn the read-back, music and "zed" on or off
- re-run the sound check or reset a player's progress

Laptop shortcuts while playing: `Space` = 👍, `H` = hear the word, `Esc` = back to the map.

## Changing the content

Everything the children see is in [`js/content.js`](js/content.js): the players, the 26 letters
with their pictures and words, and every story (each page is `['Sentence.', '🖼️']`). Edit, commit,
and GitHub Pages redeploys.

## Files

```
index.html        page shell and all screens
css/style.css     look and layout (laptop, tablet, phone, portrait and landscape)
js/content.js     players, letters, stories
js/story-leo.js   Hasan's serial novel (add new parts at the bottom to continue it)
js/match.js       child-speech word matching and sentence following
js/speech.js      speech recogniser wrapper, microphone level detector, mode switching
js/audio.js       sound effects and music (Web Audio), talking voice (browser text-to-speech)
js/game.js        screens, the letter game, the reading game, rewards, saved progress
tests/            unit tests for matching + headless-Chrome play-throughs
```

## Tests

```
node tests/match.test.js                 # matching rules and every story sentence
python3 -m http.server 8765 &            # then:
node tests/e2e.js                        # full play-throughs with a simulated voice (needs Playwright)
node tests/scenarios.js                  # silence, quitting mid-stage, switching players and modes, failures
node tests/playtest.js                   # every player, 17 stages, 7 screen sizes; reports clipped or overlapping content
```

## Good to know

- The letter sounds ("B says buh") are spoken by the device's built-in voice, so they are
  approximations. Short vowel sounds cannot be said cleanly that way, so vowels are taught through
  their picture word instead.
- Speech recognition is provided by the browser (Google's service in Chrome, Apple's in Safari)
  and processes audio online while the microphone is on. The game keeps only stars, stickers and
  settings, in the browser's local storage on that device.
- The page asks search engines not to index it.
