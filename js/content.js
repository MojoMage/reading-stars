/* Reading Stars — everything the children see and read lives in this file.
 * To change a word, a picture or a story, edit it here; no other file needs to change.
 */
(function () {
  'use strict';
  var RS = window.RS = window.RS || {};

  /* ------------------------------------------------------------------ players */
  RS.PLAYERS = {
    zain: {
      id: 'zain', name: 'Zain', kind: 'letters',
      blurb: 'Letters and sounds',
      buddy: { name: 'Vroom', pic: '🏎️', flip: true },
      track: { runner: '🏎️', goal: '🏁', flip: true },
      icons: ['🏒', '⚽', '🚚'],
      tune: 'drive', cheer: 'vroom',
      warmup: ['car', 'ball'],
      leniency: 2, maxMiss: 2,
      praise: ['Vroom vroom!', 'Top speed!', 'What a goal!', 'Great driving!']
    },
    emaan: {
      id: 'emaan', name: 'Emaan', kind: 'reading',
      blurb: 'First stories',
      buddy: { name: 'Sparkle', pic: '🧚' },
      track: { runner: '💃', goal: '👑' },
      icons: ['👗', '🧁', '🩰'],
      tune: 'waltz', cheer: 'twinkle',
      warmup: ['cake', 'I can read'],
      leniency: 1, maxMiss: 3,
      praise: ['Beautiful reading!', 'So sparkly!', 'You shine!', 'Lovely!']
    },
    hamza: {
      id: 'hamza', name: 'Hamza', kind: 'reading',
      blurb: 'Bigger stories',
      buddy: { name: 'Coach Bear', pic: '🐻' },
      track: { runner: '🏒', goal: '🥅' },
      icons: ['🍁', '⚾', '🥋'],
      tune: 'march', cheer: 'horn',
      warmup: ['hockey', 'I can read'],
      leniency: 1, maxMiss: 3,
      praise: ['He shoots, he scores!', 'Home run!', 'What a shot!', 'Strong reading!']
    }
  };
  RS.PLAYER_ORDER = ['zain', 'emaan', 'hamza'];

  RS.PRAISE = ['Great job!', 'You got it!', 'Super!', 'Nice one!', 'Yes!', 'Wow!', 'Well done!'];

  /* ------------------------------------------------------------------ letters */
  var IGLOO = '<svg viewBox="0 0 120 92" aria-hidden="true"><path d="M8 84a52 52 0 0 1 104 0z" fill="#e6f6ff" stroke="#1b2145" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M17 62h86M30 43h60M47 30h26M38 62V43M82 62V43M60 43V30M28 84V62M92 84V62" stroke="#86c9ee" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M46 84V64a14 14 0 0 1 28 0v20z" fill="#1b2145"/></svg>';

  // word: what the child says · pic: emoji (or svg) · also: a second picture for the same letter
  // sound: how the talking voice says the letter sound (null = no clean way to say it alone)
  // hear: extra things a recogniser tends to return when a small child says the word
  RS.LETTERS = {
    a: { word: 'apple', pic: '🍎', also: { word: 'ambulance', pic: '🚑' }, sound: null,
      hear: ['apples', 'appel', 'ample', 'happle', 'apo', 'appa', 'app'] },
    b: { word: 'ball', pic: '⚽', also: { word: 'bus', pic: '🚌' }, sound: 'buh',
      hear: ['bowl', 'bawl', 'boll', 'bol', 'paul', 'balls', 'bo', 'bow', 'baw', 'bald', 'bull'] },
    c: { word: 'car', pic: '🚗', also: { word: 'cat', pic: '🐱' }, sound: 'kuh',
      hear: ['cars', 'kar', 'ka', 'core', 'cart', 'card', 'caw', 'are'] },
    d: { word: 'dog', pic: '🐶', also: { word: 'drum', pic: '🥁' }, sound: 'duh',
      hear: ['dawg', 'doggy', 'doggie', 'dogs', 'dock', 'doc', 'dug', 'dot'] },
    e: { word: 'egg', pic: '🥚', also: { word: 'engine', pic: '🚂' }, sound: null,
      hear: ['eggs', 'ag', 'eg', 'ache', 'ed', 'ek', 'beg', 'leg', 'hague', 'a'] },
    f: { word: 'fire truck', say: ['fire', 'firetruck', 'truck'], pic: '🚒', also: { word: 'fish', pic: '🐟' }, sound: 'fuh',
      hear: ['fiya', 'fyre', 'fair', 'wire', 'higher', 'far'] },
    g: { word: 'goal', pic: '🥅', also: { word: 'goat', pic: '🐐' }, sound: 'guh',
      hear: ['gold', 'go', 'girl', 'goals', 'gall', 'coal', 'gull', 'gol', 'ghoul'] },
    h: { word: 'hockey', pic: '🏒', also: { word: 'helicopter', pic: '🚁' }, sound: 'huh',
      hear: ['hawkey', 'hawki', 'hacky', 'hokey', 'rocky', 'honky', 'ockey', 'hawk', 'hockley'] },
    i: { word: 'igloo', pic: { svg: IGLOO }, also: { word: 'insect', pic: '🐛' }, sound: null,
      hear: ['iglu', 'igloos', 'glue', 'eagle', 'iglo'] },
    j: { word: 'jeep', pic: '🚙', also: { word: 'jet', pic: '✈️' }, sound: 'juh',
      hear: ['jeeps', 'cheap', 'keep', 'deep', 'sheep', 'jip', 'gee', 'jeez'] },
    k: { word: 'key', pic: '🔑', also: { word: 'kite', pic: '🪁' }, sound: 'kuh',
      hear: ['keys', 'ki', 'kee', 'he', 'tea', 'qi', 'kie', 'quay'] },
    l: { word: 'lion', pic: '🦁', also: { word: 'light', pic: '🚦' }, sound: 'luh',
      hear: ['lying', 'line', 'lions', 'lian', 'liam', 'ryan', 'iron'] },
    m: { word: 'moon', pic: '🌙', also: { word: 'motorcycle', pic: '🏍️' }, sound: 'muh',
      hear: ['moo', 'mood', 'noon', 'moons', 'move'] },
    n: { word: 'nose', pic: '👃', also: { word: 'nut', pic: '🥜' }, sound: 'nuh',
      hear: ['knows', 'no', 'nos', 'noes', 'rose', 'those', 'nodes'] },
    o: { word: 'octopus', pic: '🐙', also: { word: 'ox', pic: '🐂' }, sound: null,
      hear: ['octapus', 'optimus', 'october', 'octo', 'octopuses'] },
    p: { word: 'police car', say: ['police', 'policecar'], pic: '🚓', also: { word: 'pizza', pic: '🍕' }, sound: 'puh',
      hear: ['please', 'polite', 'pleas', 'peace', 'pulis', 'bolice'] },
    q: { word: 'queen', pic: '👸', also: { word: 'quack', pic: '🦆' }, sound: null,
      hear: ['queens', 'quin', 'clean', 'green', 'quinn', 'ween', 'keen', 'cream'] },
    r: { word: 'race car', say: ['race', 'racecar'], pic: '🏎️', also: { word: 'rocket', pic: '🚀' }, sound: 'ruh',
      hear: ['raise', 'ways', 'rays', 'wace', 'face', 'ace', 'waste', 'rice'] },
    s: { word: 'sun', pic: '☀️', also: { word: 'skate', pic: '⛸️' }, sound: 'suh',
      hear: ['some', 'sung', 'fun', 'sum', 'sunny'] },
    t: { word: 'truck', pic: '🚚', also: { word: 'tractor', pic: '🚜' }, sound: 'tuh',
      hear: ['chuck', 'tuck', 'trucks', 'track', 'struck', 'duck', 'twuck', 'drug', 'chalk', 'trunk'] },
    u: { word: 'umbrella', pic: '☂️', also: { word: 'up', pic: '⬆️' }, sound: null,
      hear: ['umbwella', 'brella', 'umbrellas', 'ella', 'umbella'] },
    v: { word: 'van', pic: '🚐', also: { word: 'volcano', pic: '🌋' }, sound: 'vuh',
      hear: ['fan', 'ban', 'vans', 'than', 'then', 'vin', 'when', 'band'] },
    w: { word: 'whale', pic: '🐳', also: { word: 'winner', pic: '🥇' }, sound: 'wuh',
      hear: ['well', 'wail', 'wale', 'way', 'while', 'whales', 'will', 'wheel'] },
    x: { word: 'fox', pic: '🦊', also: { word: 'box', pic: '📦' }, sound: null, ends: true,
      hear: ['fax', 'folks', 'socks', 'focks', 'fuchs', 'vox', 'fogs'] },
    y: { word: 'yellow', pic: '💛', also: { word: 'yo-yo', pic: '🪀' }, sound: 'yuh',
      hear: ['yello', 'hello', 'lello', 'yeller', 'wello', 'jello', 'yell'] },
    z: { word: 'zebra', pic: '🦓', also: { word: 'zoom', pic: '💨' }, sound: 'zuh',
      hear: ['zeebra', 'debra', 'sabra', 'zebras', 'zebwa', 'zeba'] }
  };

  // What recognisers return when someone says just the letter's name.
  RS.LETTER_HEAR = {
    a: ['a', 'ay', 'eh', 'hey', 'ey', 'hay', 'eight', 'ate', 'aye'],
    b: ['b', 'be', 'bee', 'bea', 'beat', 'me', 'pee'],
    c: ['c', 'see', 'sea', 'si', 'she', 'cee', 'seat', 'say'],
    d: ['d', 'dee', 'de', 'the', 'thee', 'tea', 'deep'],
    e: ['e', 'ee', 'he', 'eat', 'eve', 'each'],
    f: ['f', 'ef', 'eff', 'if', 'have', 'half'],
    g: ['g', 'gee', 'jee', 'ji', 'jeez', 'je', 'chi'],
    h: ['h', 'aitch', 'age', 'each', 'ach', 'eight', 'etch', 'hch'],
    i: ['i', 'eye', 'aye', 'hi', 'ai', 'ay', 'my'],
    j: ['j', 'jay', 'je', 'jane', 'jade'],
    k: ['k', 'kay', 'okay', 'ok', 'que', 'cake', 'ke'],
    l: ['l', 'el', 'elle', 'ell', 'hell', 'al', 'all', 'ale'],
    m: ['m', 'em', 'am', 'um', 'im', 'them'],
    n: ['n', 'en', 'and', 'an', 'in', 'end'],
    o: ['o', 'oh', 'owe', 'ow', 'zero'],
    p: ['p', 'pee', 'pea', 'pe', 'pie', 'bee'],
    q: ['q', 'cue', 'queue', 'kyu', 'cute', 'you'],
    r: ['r', 'are', 'our', 'ar', 'or', 'arr', 'art'],
    s: ['s', 'es', 'ess', 'yes', 'as', 'is'],
    t: ['t', 'tee', 'tea', 'ti', 'te', 'tv'],
    u: ['u', 'you', 'yu', 'ew', 'yew'],
    v: ['v', 'vee', 'we', 've', 'vi', 'be', 'bee'],
    w: ['w', 'double', 'doubleu', 'doubleyou', 'dub'],
    x: ['x', 'ex', 'eggs', 'axe', 'acts', 'ax', 'ecks'],
    y: ['y', 'why', 'wai', 'wife', 'white'],
    z: ['z', 'zee', 'zed', 'said', 'zedd', 'the']
  };

  RS.ZAIN_STAGES = [
    { id: 'z1', name: 'Car Garage', icon: '🚗', theme: 'garage', letters: 'abcd', sticker: '🚗' },
    { id: 'z2', name: 'Hockey Rink', icon: '🏒', theme: 'rink', letters: 'efgh', sticker: '🏒' },
    { id: 'z3', name: 'Soccer Field', icon: '⚽', theme: 'field', letters: 'ijkl', sticker: '⚽' },
    { id: 'z4', name: 'Truck Yard', icon: '🚚', theme: 'yard', letters: 'mnop', sticker: '🚚' },
    { id: 'z5', name: 'Race Track', icon: '🏎️', theme: 'track', letters: 'qrst', sticker: '🏎️' },
    { id: 'z6', name: 'Snowy Road', icon: '🚐', theme: 'snow', letters: 'uvw', sticker: '🚐' },
    { id: 'z7', name: 'Big Stadium', icon: '🏟️', theme: 'stadium', letters: 'xyz', sticker: '🏟️' },
    { id: 'z8', name: 'ABC Grand Prix', icon: '🏆', theme: 'grandprix', letters: 'abcdefghijklmnopqrstuvwxyz', review: 8, sticker: '🏆' }
  ];

  /* ------------------------------------------------------------------ stories */
  // Each page is [sentence, picture]. Sentences get longer and harder world by world.
  RS.WORLDS = {
    emaan: [
      { id: 'e1', name: 'Dress-Up Closet', icon: '👗', theme: 'closet', stories: [
        { id: 'e1a', title: 'The Red Hat', sticker: '👒', pages: [
          ['I see a hat.', '👒'], ['The hat is red.', '👒'], ['I can get it.', '🙌'],
          ['I put it on.', '😊'], ['It is a big hat!', '👒'], ['I am glad.', '😄']] },
        { id: 'e1b', title: 'Mix It Up', sticker: '🥣', pages: [
          ['I can mix.', '🥣'], ['I mix it in a pot.', '🍲'], ['The pot is hot.', '🔥'],
          ['I can sip it.', '🥄'], ['Yum, yum, yum!', '😋'], ['I had fun.', '🎉']] },
        { id: 'e1c', title: 'Hop and Tap', sticker: '💃', pages: [
          ['I can hop.', '🐇'], ['I can tap.', '👟'], ['I hop and I tap.', '💃'],
          ['I can spin.', '🌀'], ['It is fun!', '🎵'], ['Look at me!', '✨']] }
      ] },
      { id: 'e2', name: 'Cupcake Kitchen', icon: '🧁', theme: 'kitchen', stories: [
        { id: 'e2a', title: 'The Cake', sticker: '🎂', pages: [
          ['We can make a cake.', '🎂'], ['I get a big bowl.', '🥣'], ['I add milk and an egg.', '🥛🥚'],
          ['I mix it up.', '🥄'], ['The cake is in the pan.', '🍰'], ['It is hot. Do not touch!', '🔥'],
          ['Yum! I like my cake.', '😋']] },
        { id: 'e2b', title: 'Clean Up', sticker: '🧹', pages: [
          ['Look at this big mess!', '🧸🧦'], ['I can pick it up.', '🙌'], ['I put my bear in the box.', '🧸📦'],
          ['My socks go in the bin.', '🧦🧺'], ['I mop and I dust.', '🧹'], ['Now my room is clean.', '✨'],
          ['I did a good job!', '⭐']] },
        { id: 'e2c', title: 'The Pink Dress', sticker: '👗', pages: [
          ['I have a pink dress.', '👗'], ['It has dots on it.', '🎀'], ['I put on my dress.', '😊'],
          ['I spin and spin.', '💃'], ['Look at me go!', '✨'], ['I feel like a queen.', '👑']] }
      ] },
      { id: 'e3', name: 'Dance Studio', icon: '🩰', theme: 'studio', stories: [
        { id: 'e3a', title: 'Dance Class', sticker: '🩰', pages: [
          ['Today I go to dance class.', '🩰'], ['I put on my pink shoes.', '🥿'], ['We stand in a long line.', '👭'],
          ['I clap my hands and stomp my feet.', '👏'], ['Then I spin and jump up high.', '💃'],
          ['My friends clap for me.', '😊'], ['I love to dance!', '❤️']] },
        { id: 'e3b', title: 'The Yummy Shake', sticker: '🥤', pages: [
          ['I am the chef today.', '👩‍🍳'], ['I wash my hands with soap.', '🧼'], ['I mash a banana in a dish.', '🍌'],
          ['Then I add milk and stir.', '🥛'], ['This is a yummy shake!', '🥤'], ['I will share it with you.', '🥤🥤']] },
        { id: 'e3c', title: 'Dress Up Day', sticker: '🎭', pages: [
          ['It is dress up day at school.', '🏫'], ['I have a long purple cape.', '🦸‍♀️'], ['I have a shiny gold crown.', '👑'],
          ['My friend has a black cat mask.', '🐱'], ['We march in a big parade.', '🥁'], ['Which one do you like best?', '🤔']] }
      ] },
      { id: 'e4', name: 'Bubble Clean-Up', icon: '🧼', theme: 'clean', stories: [
        { id: 'e4a', title: 'The Big Clean Up', sticker: '🛏️', pages: [
          ['My room was a big mess this morning.', '🧸🧦📚'], ['There were toys all over the floor.', '🧸'],
          ['First I made my bed nice and neat.', '🛏️'], ['Then I put the books back on the shelf.', '📚'],
          ['I swept the floor with a little broom.', '🧹'], ['Now my room shines like a star!', '🌟'],
          ['I feel proud of my hard work.', '😊']] },
        { id: 'e4b', title: 'Pancake Morning', sticker: '🥞', pages: [
          ['On Sunday we make pancakes for breakfast.', '🥞'], ['I pour the flour into a big bowl.', '🥣'],
          ['I crack two eggs and add some milk.', '🥚🥛'], ['I stir and stir until it is smooth.', '🥄'],
          ['The pancakes sizzle in the hot pan.', '🍳'], ['I put sweet berries on top.', '🍓'],
          ['Breakfast is ready. Come and eat!', '😋']] },
        { id: 'e4c', title: 'The Dance Show', sticker: '🌟', pages: [
          ['Tonight is the big dance show.', '🎭'], ['I wear a blue dress that sparkles.', '👗✨'],
          ['The music starts and the lights shine.', '🎵💡'], ['I point my toes and twirl around.', '🩰'],
          ['I leap across the stage like a deer.', '🦌'], ['Everyone claps and cheers for us.', '👏'],
          ['I take a bow and smile.', '💐']] }
      ] },
      { id: 'e5', name: 'Garden Tea Party', icon: '🌷', theme: 'garden', stories: [
        { id: 'e5a', title: 'The Tea Party', sticker: '☕', pages: [
          ['I am having a tea party in the garden today.', '🌷☕'], ['I set the table with tiny cups and plates.', '🍽️'],
          ['My teddy bear and my doll sit beside me.', '🧸'], ['I baked lemon cookies for all of my guests.', '🍋🍪'],
          ['Would you like some more tea? I ask the bear.', '☕🧸'], ['We laugh and talk until the sun goes down.', '🌇'],
          ['It is the best tea party ever!', '🎉']] },
        { id: 'e5b', title: 'The Costume Box', sticker: '🧚', pages: [
          ['I found a big box of costumes in the closet.', '📦'], ['Inside I saw a silver crown and a pair of wings.', '👑'],
          ['First I dressed up as a brave princess.', '👸'], ['Then I became a fairy with a magic wand.', '🧚'],
          ['After that I was a doctor helping sick animals.', '🩺'], ['I can be anything when I use my imagination!', '🌈']] },
        { id: 'e5c', title: 'Helping in the Kitchen', sticker: '🥗', pages: [
          ['Tonight I am helping to cook dinner for my family.', '🍽️'], ['I wash the carrots and the green beans in the sink.', '🥕'],
          ['I tear the lettuce and toss it into the salad bowl.', '🥗'], ['Then I carefully set a fork and a spoon at every place.', '🍴'],
          ['When dinner is ready, everybody sits down together.', '🍲'], ['Everyone says the salad is delicious.', '😋'],
          ['Cooking for people I love makes me happy.', '❤️']] }
      ] },
      { id: 'e6', name: 'Star Stage', icon: '🌟', theme: 'stage', stories: [
        { id: 'e6a', title: 'The Royal Ball', sticker: '👑', pages: [
          ['The palace was holding a royal ball, and everyone in the kingdom was invited.', '🏰'],
          ['I chose a sparkling purple gown and a pair of silver slippers.', '👗'],
          ['When the orchestra began to play, I stepped onto the dance floor.', '🎻'],
          ['I twirled so quickly that my gown floated around me like a cloud.', '💃'],
          ['The queen smiled and said I was the most graceful dancer of all.', '👑'],
          ['At midnight I curtsied, waved goodbye, and skipped all the way home.', '🌙']] },
        { id: 'e6b', title: 'My Little Bakery', sticker: '🧁', pages: [
          ['My dream is to open a little bakery on the corner of my street.', '🏠'],
          ['Every morning I would bake fresh bread, muffins, and chocolate cupcakes.', '🍞🧁'],
          ['I would decorate each cupcake with pink frosting and rainbow sprinkles.', '🌈'],
          ['Customers would line up outside because everything smells so wonderful.', '👃'],
          ['Before closing, I would sweep the floor and wipe every counter clean.', '🧹'],
          ['Then I would save the very last cupcake for myself!', '🧁']] },
        { id: 'e6c', title: 'The Talent Show', sticker: '🎤', pages: [
          ['Our school is having a talent show, and I decided to perform a dance.', '🎤'],
          ['I worked on my routine in front of the mirror every single afternoon.', '🩰'],
          ['On the night of the show, my stomach was full of butterflies.', '🦋'],
          ['I took a deep breath, walked onto the stage, and began to dance.', '🎭'],
          ['When the music finished, the audience stood up and cheered loudly.', '👏'],
          ['I learned that being brave feels even better than being perfect.', '⭐']] }
      ] }
    ],

    hamza: [
      { id: 'h1', name: 'Hockey Rink', icon: '🏒', theme: 'rink', stories: [
        { id: 'h1a', title: 'Game Day', sticker: '🏒', pages: [
          ['Today is the big hockey game.', '🏒'], ['I put on my skates and my helmet.', '⛸️⛑️'],
          ['I grab my stick and step on the ice.', '🏒🧊'], ['I skate fast down the rink.', '⛸️💨'],
          ['I pass the puck to my friend.', '🏒'], ['He shoots and he scores!', '🥅🚨'],
          ['We all cheer. What a game!', '🎉']] },
        { id: 'h1b', title: 'Soccer in the Park', sticker: '⚽', pages: [
          ['I like to play soccer in the park.', '⚽🌳'], ['I kick the ball with my left foot.', '🦶⚽'],
          ['The ball rolls across the green grass.', '⚽🌱'], ['My friend runs to stop it.', '🏃'],
          ['I kick it again, hard and fast.', '⚽💨'], ['Goal! The ball is in the net.', '🥅']] },
        { id: 'h1c', title: 'Karate Class', sticker: '🥋', pages: [
          ['I go to karate class after school.', '🥋'], ['I wear a white suit and a belt.', '🥋'],
          ['We bow to our teacher first.', '🙇'], ['Then we punch and kick the air.', '👊'],
          ['I shout with each kick. Hi-ya!', '💥'], ['Karate makes me feel strong.', '💪']] }
      ] },
      { id: 'h2', name: 'Baseball Diamond', icon: '⚾', theme: 'diamond', stories: [
        { id: 'h2a', title: 'Up to Bat', sticker: '⚾', pages: [
          ['It is my turn to bat in the game.', '⚾'], ['I hold the bat tight with both hands.', '🧤'],
          ['The pitcher throws the ball fast.', '⚾💨'], ['Crack! I hit the ball far into the field.', '💥'],
          ['I drop the bat and run to first base.', '🏃'], ['I slide into home plate in the dust.', '💨'],
          ['Safe! My team jumps up and down.', '🎉']] },
        { id: 'h2b', title: 'Snow Day', sticker: '☃️', pages: [
          ['In Canada, the winter is cold and snowy.', '🍁❄️'], ['I wear a warm coat, a hat, and mitts.', '🧥🧤'],
          ['My friends and I make a rink in the yard.', '🧊'], ['We play hockey until our noses are red.', '🏒'],
          ['Then we go inside to drink hot chocolate.', '☕'], ['I love snow days the best!', '☃️']] },
        { id: 'h2c', title: 'The Yellow Belt', sticker: '🎖️', pages: [
          ['Today is my karate test for a yellow belt.', '🥋'], ['I stand still and take a deep breath.', '😌'],
          ['I show my best kicks and blocks.', '🦵'], ['My teacher nods and smiles at me.', '😊'],
          ['He ties a new yellow belt around my waist.', '💛'], ['I worked hard, and I did it!', '🏆']] }
      ] },
      { id: 'h3', name: 'Soccer Stadium', icon: '⚽', theme: 'field', stories: [
        { id: 'h3a', title: 'The Big Match', sticker: '🥅', pages: [
          ['Our soccer team has a match on Saturday morning.', '⚽'],
          ['I wear my red jersey with the number seven on the back.', '👕'],
          ['The referee blows the whistle and the game begins.', '📣'],
          ['I dribble the ball past two players on the other team.', '⚽🏃'],
          ['My teammate is open, so I pass the ball to her.', '⚽'],
          ['She kicks it high into the corner of the net.', '🥅'],
          ['We win the match and shake hands with the other team.', '🤝']] },
        { id: 'h3b', title: 'The Home Run', sticker: '🏟️', pages: [
          ['The score was tied in the last inning of the game.', '⚾'],
          ['There were two outs, and it was my turn to bat.', '😬'],
          ['I watched the ball closely as it flew toward me.', '👀'],
          ['I swung the bat as hard as I could.', '💥'],
          ['The ball sailed over the fence for a home run!', '⚾🚀'],
          ['I ran around the bases while the crowd went wild.', '🏃🎉'],
          ['My team lifted me up onto their shoulders.', '🙌']] },
        { id: 'h3c', title: 'Skating on the Pond', sticker: '⛸️', pages: [
          ['When the pond freezes, we take our skates and sticks outside.', '⛸️'],
          ['The ice is smooth and shiny like a mirror.', '🧊✨'],
          ['We use our boots to mark the goals.', '🥾'],
          ['I race my friend from one side to the other.', '💨'],
          ['Cold wind blows on my face, but I do not mind.', '🌬️'],
          ['Playing hockey outside is the best part of winter.', '🏒❄️']] }
      ] },
      { id: 'h4', name: 'Karate Dojo', icon: '🥋', theme: 'dojo', stories: [
        { id: 'h4a', title: 'The Dojo', sticker: '⛩️', pages: [
          ['A karate school is called a dojo, and it is a place of respect.', '🥋'],
          ['Before each lesson, we take off our shoes and bow at the door.', '🙇'],
          ['Our teacher shows us how to stand with strong legs and quiet hands.', '🧍'],
          ['We repeat each move slowly until our bodies remember it.', '🔁'],
          ['Karate is not about fighting. It is about focus and self-control.', '🧠'],
          ['Every time I earn a new belt, I feel proud of how far I have come.', '🏅']] },
        { id: 'h4b', title: 'Penalty Shot', sticker: '🚨', pages: [
          ['There were only ten seconds left on the clock in the third period.', '⏱️'],
          ['The game was tied, and I was given a penalty shot.', '🏒'],
          ['I skated slowly toward the goalie with the puck on my stick.', '⛸️'],
          ['I moved to the left, then quickly pulled the puck to the right.', '↔️'],
          ['The goalie dove across the crease, but the puck slid under his pad.', '🥅'],
          ['The red light flashed and my whole team rushed onto the ice!', '🚨']] },
        { id: 'h4c', title: 'The Big Catch', sticker: '🧤', pages: [
          ['It was the final game of the baseball season, and we were ahead by one run.', '⚾'],
          ['The other team had a fast runner standing on third base.', '🏃'],
          ['Their best batter hit the ball high into the bright blue sky.', '☀️'],
          ['I ran backward as fast as I could and reached up with my glove.', '🧤'],
          ['The ball dropped right into the middle of my mitt.', '⚾'],
          ['I held it up for everyone to see, and the umpire shouted, Out!', '🙌']] }
      ] },
      { id: 'h5', name: 'Canada Trail', icon: '🍁', theme: 'canada', stories: [
        { id: 'h5a', title: 'O Canada', sticker: '🍁', pages: [
          ['Canada is the second largest country in the whole world.', '🌎'],
          ['The flag of Canada is red and white with a maple leaf in the middle.', '🍁'],
          ['Canada has ten provinces and three territories from coast to coast.', '🗺️'],
          ['Many Canadians speak English, and many others speak French.', '💬'],
          ['In the far north, you might see polar bears and the northern lights.', '🌌'],
          ['The beaver is a national symbol of Canada, and it is on the nickel.', '🌲']] },
        { id: 'h5b', title: 'Hockey Night', sticker: '🏆', pages: [
          ['Ice hockey is the national winter sport of Canada.', '🏒'],
          ['Long ago, children played hockey on frozen ponds and rivers.', '🧊'],
          ['The best team each year wins a famous trophy called the Stanley Cup.', '🏆'],
          ['The names of the winning players are carved into the silver cup.', '✍️'],
          ['On Saturday nights, families across the country watch hockey together.', '📺'],
          ['Maybe one day my name will be on that cup too!', '⭐']] },
        { id: 'h5c', title: 'Niagara Falls', sticker: '🌊', pages: [
          ['Last summer we drove to see Niagara Falls.', '🚗'],
          ['We could hear the roar of the water before we could even see it.', '👂'],
          ['A boat carried us so close that the mist soaked our raincoats.', '⛴️'],
          ['The water thunders over a giant cliff shaped like a horseshoe.', '🌊'],
          ['At night, bright lights turned the falls every colour of the rainbow.', '🌈'],
          ['It was the most powerful thing I have ever seen.', '😮']] }
      ] },
      { id: 'h6', name: 'Champions Arena', icon: '🏆', theme: 'stadium', stories: [
        { id: 'h6a', title: 'The Comeback', sticker: '🥇', pages: [
          ['At the end of the second period, our team was losing by three goals.', '😟'],
          ['In the dressing room, our coach told us to believe in each other and never give up.', '📋'],
          ['We skated back onto the ice with more energy than ever before.', '⚡'],
          ['One goal at a time, we fought our way back until the score was tied.', '🏒'],
          ['With only seconds remaining, I took a pass and fired the puck into the top corner.', '🥅'],
          ['That night I learned that a game is never over until the final buzzer sounds.', '🚨']] },
        { id: 'h6b', title: 'The Black Belt', sticker: '🏅', pages: [
          ['Earning a black belt in karate can take many years of patient training.', '🥋'],
          ['A student begins with a white belt and slowly works through each colour.', '🌈'],
          ['Every belt test is harder than the one that came before it.', '📈'],
          ['Sometimes I feel tired or frustrated, but I keep showing up to class.', '😤'],
          ['My teacher says that a black belt is a white belt who never quit.', '💬'],
          ['I remember those words whenever something feels too difficult.', '💪']] },
        { id: 'h6c', title: 'World Cup Dream', sticker: '🌍', pages: [
          ['Every four years, soccer teams from around the world play in the World Cup.', '🌍'],
          ['Millions of fans wear the colours of their country and cheer in giant stadiums.', '🏟️'],
          ['I imagine myself walking onto the field in a bright red Canada jersey.', '🍁'],
          ['The crowd roars as I race down the wing and cross the ball into the box.', '⚽💨'],
          ['My teammate leaps into the air and heads the ball past the goalkeeper.', '🥅'],
          ['Until that day comes, I will keep training in my own backyard.', '🏡']] }
      ] }
    ]
  };

  /* ------------------------------------------------------------------ scenery */
  // Small drifting decorations for each world's backdrop.
  RS.THEME_BITS = {
    home: ['⭐', '✨'],
    garage: ['🔧', '⛽', '🔩'], rink: ['❄️', '❄️', '🏒'], field: ['⚽', '🌱'], yard: ['🚧', '🏗️'],
    track: ['🏁', '💨'], snow: ['❄️', '❄️', '☃️'], stadium: ['⭐', '✨', '🏆'], grandprix: ['🏁', '🏆', '⭐'],
    closet: ['🎀', '👒', '👠'], kitchen: ['🧁', '🍓', '🥄'], studio: ['🎵', '🩰', '💜'], clean: ['✨', '🧼'],
    garden: ['🌷', '🦋', '🌼'], stage: ['⭐', '✨', '🌟'],
    diamond: ['⚾', '🧢'], dojo: ['🥋', '🎋'], canada: ['🍁', '🍁', '🌲']
  };
})();
