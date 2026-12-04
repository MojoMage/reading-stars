/* Reading Stars — "Leo K. Doyle: The Open Door", a serial novel for Hasan.
 *
 * Written for a strong young reader (text level roughly ages 10 to 14, content suitable for 8).
 * Six parts, three chapters each. Chapters unlock in order, so the story moves on as he reads.
 * Each chapter has a one-line "recap" the narrator says first, then six pages to read aloud.
 * Each page is [text, picture]. To continue the story, add a new part at the bottom.
 */
(function () {
  'use strict';
  var RS = window.RS = window.RS || {};

  RS.PLAYERS.hasan = {
    id: 'hasan', name: 'Hasan', kind: 'reading', serial: true, readBack: false,
    blurb: 'Leo’s story',
    buddy: { name: 'Messi the lizard', pic: '🦎' },
    track: { runner: '⚽', goal: '🥅' },
    icons: ['⚽', '🏒', '🦎'],
    tune: 'march', cheer: 'horn',
    warmup: ['football', 'I can read'],
    leniency: 1, maxMiss: 3,
    praise: ['Brilliant reading!', 'What a pass!', 'Top corner!', 'Leo would be proud!', 'Smashing!']
  };
  RS.PLAYER_ORDER.push('hasan');

  RS.THEME_BITS.london = ['☔', '🚌', '💧'];
  RS.THEME_BITS.dawn = ['⚽', '☁️', '✨'];
  RS.THEME_BITS['p-hasan'] = ['⚽', '🏒', '🦎'];

  RS.WORLDS.hasan = [
    /* ------------------------------------------------------------ Part 1 */
    { id: 'l1', name: 'The Frozen Pond', icon: '🏒', theme: 'snow', stories: [
      { id: 'l01', title: 'The Kid Who Skated', sticker: '⛸️',
        recap: 'This is the story of Leo K. Doyle. It begins in a small Canadian town, in the middle of winter.',
        pages: [
          ["In Pine Harbour, winter arrived early and stayed late. By November the pond behind Leo Doyle's house had frozen solid, and every kid on Birch Street could skate before they could ride a bicycle. Leo was ten, and hockey was simply what you did.", '🏒'],
          ["He was not the fastest skater or the hardest shooter. What Leo had was something his coach called vision. He always seemed to know where the puck was going next, as if the game were a puzzle he had already solved.", '👀'],
          ["His other great talent was looking after Messi, a bearded dragon the colour of desert sand. Messi lived in a glass tank beside Leo's bed, basked under a heat lamp like a tiny dinosaur on holiday, and listened to every secret Leo told him.", '🦎'],
          ["The lizard had earned his name on the day Leo discovered soccer. A snowstorm had cancelled hockey practice, so the school opened the gymnasium instead. Somebody rolled out a ball, and Leo, who had never played a real match, could not stop smiling.", '⚽'],
          ["A soccer ball did not glide like a puck. It bounced, it spun, and it escaped whenever he tried to control it. Yet the feeling was familiar. The spaces between players opened and closed exactly the way they did on the ice.", '❄️'],
          ["That night he watched highlights until his eyes ached. One small player danced past defenders as though they were standing still. Leo looked at the lizard blinking calmly in the tank. From now on, he announced, your name is Messi.", '🌙']
        ] },
      { id: 'l02', title: 'The Email', sticker: '📧',
        recap: 'Leo, a hockey kid from Pine Harbour, has fallen in love with soccer and named his pet lizard Messi.',
        pages: [
          ["For two years Leo played both sports. In winter he chased pucks across the pond, and in summer he chased a ball across bumpy fields where dandelions grew in the penalty area. He was still learning, and he knew it.", '🌼'],
          ["Then, one evening in March, his father called him to the kitchen in a voice Leo had never heard before. Dad was staring at the laptop as if it had started speaking. Read this, he said, and tell me I am not dreaming.", '💻'],
          ["The email came from a youth football club in London called Kingsbridge Rovers. A scout visiting relatives in Canada had watched Leo at a summer tournament. He was not the most skilful boy on the field, the scout wrote, but he saw passes nobody else could see.", '📧'],
          ["The club was inviting him to a three week trial at its academy. If he impressed the coaches, he might earn a place. Leo read the message four times. London was an ocean away. He had never even been on an aeroplane.", '✈️'],
          ["His mother worried about school, about money, and about a ten year old feeling lonely so far from home. His little sister Nora worried about only one thing. Who, she demanded, is going to feed Messi his crickets?", '🦗'],
          ["Nobody decided anything that night. Leo lay awake listening to the wind rattle the window. Part of him wanted to shout yes. Another part, the quieter and more honest part, whispered a question. What if you are simply not good enough?", '🌬️']
        ] },
      { id: 'l03', title: "Granda's Boots", sticker: '👞',
        recap: 'A London club called Kingsbridge Rovers has invited Leo to a three week trial, and his family cannot decide whether he should go.',
        pages: [
          ["On Saturday, Granda Kieran came for lunch. He was eighty years old, born in Dublin, and he still argued with the television whenever a referee made a mistake. Leo's middle name was Kieran too, which was what the K in Leo K. Doyle stood for.", '👴'],
          ["After the dishes were cleared, Granda placed a dusty shoebox on the table. Inside lay a pair of ancient leather football boots, cracked and darkened with age. I wore these, he said quietly, the last time a Doyle was invited to London.", '📦'],
          ["Leo stared at him. Granda had never mentioned playing football seriously. I was seventeen, the old man continued. A club offered me a trial. But the ferry was expensive, my mother was unwell, and I convinced myself there would be another chance.", '⛴️'],
          ["Was there, asked Leo. Granda shook his head slowly. There was not. I have had a wonderful life, and I regret very little. But I have always wondered. Wondering, Leo, weighs more than failing ever could.", '💭'],
          ["The kitchen was silent except for the ticking clock. Leo's mother wiped her eyes and pretended she was not crying. His father reached across the table and squeezed her hand. Then both of them looked at Leo and nodded.", '🕰️'],
          ["So it was settled. Dad would travel with him, and Messi would come too, with a certificate from the vet and a special carrier. Leo carried the old boots upstairs. They were far too big, but he placed them where he could see them.", '👞']
        ] }
    ] },

    /* ------------------------------------------------------------ Part 2 */
    { id: 'l2', name: 'Far From Home', icon: '✈️', theme: 'london', stories: [
      { id: 'l04', title: 'Seven Hours East', sticker: '✈️',
        recap: 'Granda Kieran once missed his own chance at a London trial. Now Leo, his dad and Messi the lizard are going.',
        pages: [
          ["The airport at dawn was brighter and louder than Leo expected. Suitcases rumbled, announcements echoed, and a security officer peered suspiciously into Messi's carrier. Messi peered back, entirely unimpressed, and flicked his tongue as though he travelled internationally every week.", '🧳'],
          ["Saying goodbye was the difficult part. Nora hugged him so fiercely that his ribs hurt, then pressed a folded drawing into his hand. It showed a lizard wearing a football shirt. Mom straightened his collar three times, although it was perfectly straight already.", '🤗'],
          ["When the aeroplane lifted off, Leo's stomach dropped as if he had skated over a bump. Pine Harbour shrank beneath the wing until the pond was only a pale coin among the trees. Then clouds swallowed everything he had ever known.", '☁️'],
          ["Somewhere above the Atlantic he could not sleep. He kept imagining the other boys at the trial. They had probably been kicking a ball since they could walk. He had been learning for two years, mostly on a field shared with a herd of curious cows.", '🐄'],
          ["Dad noticed his fidgeting. You know what I admire about hockey players, he murmured. They fall down forty times in every game, and they get up forty one. Nobody in London has fallen on as much ice as you have.", '🧊'],
          ["Leo laughed despite himself. After seven hours in the air, the sky outside the window was turning from black to violet to gold. They were flying towards the morning. He pressed his forehead to the cold glass and waited for England.", '🌅']
        ] },
      { id: 'l05', title: 'Football, Not Soccer', sticker: '🚌',
        recap: 'Leo has left Pine Harbour for the first time, flying across the Atlantic with his dad and Messi.',
        pages: [
          ["London greeted them with rain. It was not the dramatic rain of a Canadian thunderstorm but a soft, patient drizzle that seemed to hang in the air. Red buses hissed along the wet streets, twice as tall as any bus Leo had seen.", '🚌'],
          ["They were staying in a narrow flat above a bakery, arranged by the club. The stairs creaked, the radiators clanked, and the whole building smelled of warm bread. Leo set Messi's tank near the window so the lizard could watch the pigeons.", '🥖'],
          ["That afternoon they walked to the academy. Behind a tall iron gate lay four perfect pitches, striped in two shades of green and smoother than any carpet. Leo thought of the bumpy field at home and felt his confidence wobble.", '🏟️'],
          ["A group of boys in blue training kit jogged past. One of them, a tall kid with a confident grin, slowed down to inspect the newcomer. You must be the Canadian, he said. Is it true you call it soccer over there?", '👟'],
          ["Leo admitted that it was. The boys groaned as though he had insulted the King. It is football, the tall one declared. You play it with your feet. He jogged away laughing, and somebody called after him, nice one, Freddie.", '👑'],
          ["Leo's ears burned, but another boy hung back. He was small and quick, with a gap between his front teeth. Ignore Freddie Marsh, he said. He is brilliant, and unfortunately he knows it. My name is Kofi. Welcome to Kingsbridge.", '🤝']
        ] },
      { id: 'l06', title: 'The First Touch', sticker: '📋',
        recap: 'In rainy London, Leo has seen the academy, been teased by a boy called Freddie Marsh, and made a friend named Kofi.',
        pages: [
          ["Trials began at eight o'clock the next morning. Twenty four boys stood in a line while Coach Harper studied them over the top of her clipboard. She was tall and calm, with grey eyes that appeared to notice absolutely everything.", '📋'],
          ["For three weeks, she said, you will train together, eat together, and compete against one another. At the end, I can keep six of you. I am not looking for the flashiest player. I am looking for the footballer you might become.", '🧢'],
          ["The first drill looked simple. Receive the ball, control it with one touch, and pass it on. But the ball arrived fast, and Leo's first touch bounced off his shin and rolled away. Somebody snorted. He did not need to guess who.", '⚽'],
          ["It happened again, and then again. Around him the London boys cushioned every pass as though their boots were made of pillows. Leo's face grew hot. On the ice he had always felt graceful. Here he felt like a moose on roller skates.", '🛼'],
          ["During the water break a girl in goalkeeper gloves wandered over from the next pitch. You are stiff, she observed. You are stopping the ball like it is your enemy. Try welcoming it instead. She shrugged. I am Amara. I notice things.", '🧤'],
          ["Leo tried it. On the next pass he let his foot drift backwards as the ball arrived, the way he would soften his stick to catch a hard pass on the ice. The ball stopped dead at his feet. Coach Harper wrote something down.", '✍️']
        ] }
    ] },

    /* ------------------------------------------------------------ Part 3 */
    { id: 'l3', name: 'Trial Week', icon: '⚽', theme: 'field', stories: [
      { id: 'l07', title: 'Two Left Feet', sticker: '🩹',
        recap: "Trials have begun. Coach Harper can keep only six of twenty four boys, and Leo's first touch needs a great deal of work.",
        pages: [
          ["By the end of the first week, every muscle Leo owned was complaining. He had blisters on both heels and a bruise on his thigh shaped remarkably like Australia. Each night he fell asleep before Dad had finished saying goodnight.", '🩹'],
          ["His touch was improving, but another weakness had been discovered. Leo did everything with his right foot. Whenever the ball arrived on his left side, he twisted his whole body around like a dog chasing its tail.", '🐕'],
          ["Freddie Marsh noticed first, naturally. In a practice match he simply stood on Leo's right and waited. Leo swivelled, hesitated, and lost the ball. Freddie scored ten seconds later and celebrated by bowing in Leo's direction.", '🙇'],
          ["Afterwards Coach Harper called Leo over. She did not shout, which was somehow worse. Defenders at this level will find your weakness in a minute, she said. A footballer with one foot is half a footballer. What do you intend to do about it?", '📋'],
          ["Leo had no answer. He trudged back to the flat through the drizzle with his boots hanging around his neck. Half a footballer. The words circled inside his head like skaters who refused to leave the rink.", '🌧️'],
          ["Messi was waiting on his favourite rock. Leo slumped beside the tank and confessed everything. The lizard listened with one golden eye, perfectly still, perfectly patient. He never offered advice. That, Leo sometimes thought, was the best thing about him.", '🦎']
        ] },
      { id: 'l08', title: 'The Hockey Trick', sticker: '🧠',
        recap: 'Leo is exhausted, his left foot is weak, and Coach Harper has told him that a player with one foot is half a footballer.',
        pages: [
          ["The second week brought a new exercise. Coach Harper squeezed eight players into a tiny square and gave them a single ball. Two touches only, she ordered. Think quickly, or lose it. Within seconds the square became a storm of legs and shouting.", '🌀'],
          ["Most of the boys panicked. They were used to having space and time. But Leo had grown up on a crowded pond where twelve kids chased one puck. Tight spaces did not frighten him. Tight spaces felt like home.", '🏒'],
          ["He stopped watching the ball and started watching the gaps, exactly as he did on the ice. A pass to Kofi. A step into space. The ball returned, and he slid it sideways before a defender could close him down.", '👀'],
          ["For the first time, the game slowed down. Leo was not the quickest or the most skilful player in that square, but he always seemed to be standing in the right place. Even Freddie stopped grinning and began to concentrate.", '⏳'],
          ["Where did you learn to move like that, Kofi panted afterwards. Leo wiped the rain from his eyes. Hockey, he said. You never get more than a second on the puck. Kofi looked astonished. You should have told us you had a secret weapon.", '🤫'],
          ["Across the pitch, Coach Harper was speaking to her assistant and pointing in Leo's direction. He could not hear the words. Still, as he jogged to collect the cones, he noticed that his legs no longer felt quite so heavy.", '🙂']
        ] },
      { id: 'l09', title: 'Messi Goes Missing', sticker: '🦎',
        recap: "Leo's hockey instincts have finally helped him. In a crowded drill, he saw gaps that the other boys missed.",
        pages: [
          ["Leo returned to the flat that evening in the best mood he had known since leaving Canada. He bounded up the creaking stairs, pushed open the bedroom door, and stopped. The lid of the tank was open. The favourite rock was empty.", '😨'],
          ["Messi, he called, trying to sound calm. There was no reply, since lizards rarely answer. Leo searched under the bed, behind the curtains, and inside both of his shoes. His heart thumped harder than it had during any drill.", '🔦'],
          ["Dad joined the hunt. They checked the kitchen cupboards, the laundry basket, and the gap behind the refrigerator. An hour passed. Leo imagined Messi lost somewhere in the enormous grey city, a small desert creature alone in the English rain.", '🌧️'],
          ["Stop, said Dad at last. Charging about is not working. Think like a lizard. Where would you go if you were cold and bored? Leo forced himself to stand still. He closed his eyes and listened to the clanking radiator.", '🤔'],
          ["The radiator. He knelt and peered behind it. There, balanced on the warm pipe with his eyes half closed, lay Messi, looking extremely pleased with himself. He had not been lost at all. He had merely found a better heat lamp.", '🦎'],
          ["Leo laughed until his sides ached. Later, lying in the dark, he realised something. He had found Messi by being still and noticing, not by rushing. Perhaps football worked the same way. Perhaps patience was a skill, just like passing.", '😂']
        ] }
    ] },

    /* ------------------------------------------------------------ Part 4 */
    { id: 'l4', name: 'Rain and Doubt', icon: '🌧️', theme: 'dawn', stories: [
      { id: 'l10', title: 'The List', sticker: '📄',
        recap: 'Messi escaped and was found dozing behind the radiator, which taught Leo something about patience.',
        pages: [
          ["On Friday of the second week, a sheet of paper appeared on the changing room door. Nobody had warned them. Twelve names were typed on it in neat black letters. Those twelve would stay for the final week. The others were going home.", '📄'],
          ["The boys crowded around in silence. Leo could not make himself look. He studied his laces instead, counting the eyelets, until Kofi gripped his elbow. You are on it, Kofi whispered. Right at the bottom, but you are on it.", '👟'],
          ["Leo breathed out slowly. Then he saw Kofi's face, and his relief turned to ice. Kofi was smiling, but his eyes were wet. His own name was missing. He was the quickest player in the group, and it had not been enough.", '🥺'],
          ["It is fine, Kofi said, in a voice that meant it was not fine at all. My mum says there are other clubs. He picked up his bag. Then he pulled something from his pocket, a blue captain's armband, faded and frayed.", '🎒'],
          ["My brother gave me this for luck, he said. It obviously does not work for me. Maybe it will work for you. He pressed it into Leo's hand before Leo could argue, and walked out into the rain without looking back.", '💙'],
          ["Leo sat alone on the bench for a long time. He had wanted to be on that list more than anything. He had never imagined that getting what he wanted could feel so much like losing something.", '🪑']
        ] },
      { id: 'l11', title: 'Homesick', sticker: '🏠',
        recap: 'Only twelve boys remain. Leo is one of them, but his friend Kofi has been sent home.',
        pages: [
          ["That weekend the rain never stopped. Without Kofi, the academy felt colder. Freddie and his friends ate lunch at one table, and Leo ate at another with a book he was not really reading.", '📖'],
          ["On Sunday night the family appeared on the laptop screen, crowded together on the sofa at home. Behind them, through the window, Leo could see snow falling on the pond. Nora held up a medal. Her hockey team had won that morning.", '🏅'],
          ["She described every goal twice. Leo smiled and nodded, but something tightened in his chest. He should have been there, banging on the glass and shouting her name. Instead he was five hours ahead and thousands of kilometres away.", '💻'],
          ["After the call ended, the flat was terribly quiet. Dad, he said, staring at the ceiling, what if we just went home? I am bottom of the list. Everybody knows I am the worst one left. Maybe the scout made a mistake.", '🛏️'],
          ["Dad took a while to answer. We can go home tomorrow if that is truly what you want, he said. Nobody will be disappointed in you. But decide in the morning, not at midnight. Nothing looks hopeful at midnight.", '🌃'],
          ["Leo turned over. On the windowsill, lit by the orange streetlamp, sat Granda's cracked old boots. Wondering weighs more than failing. He looked at them for a long while. Then he set his alarm for half past five.", '⏰']
        ] },
      { id: 'l12', title: 'Extra Hours', sticker: '🧱',
        recap: 'Lonely and homesick, Leo nearly asked to go home. Instead, he has set his alarm for half past five.',
        pages: [
          ["The pitches were empty at dawn, silver with dew and wrapped in mist. Leo found a brick wall behind the equipment shed. He placed the ball on his left side, took a breath, and kicked. It skidded away at a ridiculous angle.", '🧱'],
          ["He fetched it and tried again. And again. Fifty passes with his left foot, then fifty more. His leg felt as if it belonged to somebody else, somebody clumsy. But slowly, stubbornly, the ball began returning to roughly where he wanted it.", '🔁'],
          ["You are leaning back, said a voice. Amara was perched on the fence with her goalkeeper gloves tucked under one arm. Lean over the ball. And stop glaring at it. She hopped down. I will throw, you volley. My record is forty saves.", '🧤'],
          ["They practised every morning that week. On Wednesday a third figure emerged from the mist, hands in his pockets, looking as though he would rather be anywhere else. It was Freddie Marsh. Leo braced himself for an insult.", '☁️'],
          ["Instead Freddie scuffed the grass with his boot. My left foot was rubbish as well, he muttered. Two years ago. My dad made me do this every day. He glanced up. You are doing it wrong, by the way. Open your hips. Here, watch.", '👟'],
          ["So the three of them trained together as the sun burned through the fog. Freddie was still arrogant, and Leo still did not entirely like him. But a rival who helps you improve, Leo decided, is worth more than a friend who lets you stay the same.", '🌄']
        ] }
    ] },

    /* ------------------------------------------------------------ Part 5 */
    { id: 'l5', name: 'The Match', icon: '🏟️', theme: 'stadium', stories: [
      { id: 'l13', title: 'Team Sheet', sticker: '📝',
        recap: 'With help from Amara, and surprisingly from Freddie, Leo has spent every dawn training his weaker left foot.',
        pages: [
          ["The trial would finish with a real match against the academy of Ashdown United, their fiercest rivals. Parents were invited. Scouts would be watching. Coach Harper would announce her decisions the following morning, so everything depended on a single match.", '🏟️'],
          ["Leo barely touched his breakfast. In the changing room the team sheet was taped to the wall. He searched the starting eleven twice. His name was not there. He found it lower down, among the substitutes, and his heart sank into his boots.", '📝'],
          ["He sat on the bench in a clean kit, feeling invisible. Dad waved from the touchline, holding a small plastic carrier. Inside, Messi was sunbathing beneath a borrowed lamp, wearing the expression of a supporter who expected to be entertained.", '🦎'],
          ["Ashdown were enormous. Their defenders looked old enough to drive. Within ten minutes they had scored, a thumping header from a corner, and their supporters roared. Kingsbridge chased shadows. Even Freddie could not find a way through.", '😬'],
          ["From the bench, Leo watched the way he used to watch from the boards at the rink. He noticed that Ashdown's left back kept wandering forward. He noticed the space that opened behind him every time. Nobody on the pitch seemed to see it.", '👀'],
          ["At half time the score was still one nil. The boys trudged in, soaked and silent. Coach Harper scanned the substitutes, and her grey eyes settled on Leo. Doyle, she said. Get warm. You are going on.", '🔥']
        ] },
      { id: 'l14', title: 'Second Half', sticker: '🎯',
        recap: 'In the final trial match, Kingsbridge are losing one nil at half time. Leo, a substitute, has spotted a gap in the opposing defence.',
        pages: [
          ["Leo tugged Kofi's armband from his sock, where he had hidden it for luck, and tucked it back again. His legs trembled as he crossed the white line. The grass was slick, the rain was slanting sideways, and the noise felt like weather.", '💙'],
          ["His first touch was terrible. The ball squirmed away and an Ashdown midfielder flattened him. Leo lay in the mud for exactly one second. Forty times down, forty one times up. He scrambled to his feet before the referee had finished blowing the whistle.", '💪'],
          ["After that, something settled. He stopped trying to be brilliant and concentrated on being useful. One touch, pass. Two touches, pass. He kept the ball moving the way a puck moves around a power play, quick and simple and maddening.", '🏒'],
          ["Then he saw it. The Ashdown left back had drifted forward again, and behind him lay a corridor of empty grass. Leo did not look at Freddie. He looked the other way, to fool the defence, and slid the ball into the space without warning.", '🎯'],
          ["Freddie was already sprinting. He collected the pass without breaking stride, rounded the goalkeeper, and rolled the ball into the net. One all. The Kingsbridge parents exploded. Freddie ran straight to Leo and thumped him on the back so hard it stung.", '🥅'],
          ["How did you know I would run, Freddie gasped. Leo shrugged, grinning through the rain. I did not know, he said. I only knew where you should be. From the touchline came a familiar voice, hoarse with shouting. It was Dad.", '📣']
        ] },
      { id: 'l15', title: 'Left Foot', sticker: '🦶',
        recap: "Leo came off the bench and set up Freddie's equalising goal. The score is one all, and time is running out.",
        pages: [
          ["Five minutes remained. Both teams were exhausted, and the pitch had become a swamp. Every scout along the touchline had a pen in hand. Leo knew that one more moment of magic might decide which boys stayed and which went home.", '⏱️'],
          ["The moment arrived from nowhere. A clearance spun high into the grey sky and dropped towards him at the edge of the penalty area. He killed it with one touch, a soft, welcoming touch, and suddenly he was through.", '⚽'],
          ["There was only the goalkeeper to beat. But the ball was on his left side. His weak side. The foot that had embarrassed him for three weeks. A defender was thundering in from the right, and there was no time to swivel.", '😰'],
          ["In that heartbeat Leo noticed something else. Freddie was arriving at the far post, completely unmarked. A shot with his left foot might score. It might also fly over the bar. A pass would be certain. But a pass would make Freddie the hero.", '💓'],
          ["Leo opened his hips, leaned over the ball, and struck it with his left foot. It was not a shot. It was a low, perfect pass that curved around the goalkeeper's fingertips. Freddie could not have missed it with his eyes closed.", '🦶'],
          ["Two goals to one. The final whistle blew moments later. Leo stood in the rain with his hands on his knees, laughing and gasping. He had not scored. Nobody would remember his name tomorrow. And yet he had never felt more like a footballer.", '🏁']
        ] }
    ] },

    /* ------------------------------------------------------------ Part 6 */
    { id: 'l6', name: 'The Open Door', icon: '🚪', theme: 'grandprix', stories: [
      { id: 'l16', title: 'The Office', sticker: '✉️',
        recap: 'With the last kick of the match, Leo chose to pass with his left foot, and Freddie scored the winner.',
        pages: [
          ["The next morning the twelve boys waited on a row of plastic chairs outside Coach Harper's office. One by one they were called inside. Some emerged beaming. Others emerged pale and quiet, and walked quickly towards their parents.", '🪑'],
          ["Freddie went in and came out punching the air. He paused beside Leo's chair. For what it is worth, he said gruffly, I told her that pass was the best thing anybody did all month. Then he hurried away, embarrassed by his own kindness.", '👊'],
          ["Doyle. Leo stood. His knees felt unreliable. The office was small and tidy, with photographs of former players on every wall. Coach Harper gestured to a chair and folded her hands. She did not smile. Leo's heart sank.", '🚪'],
          ["I have six places, she began, and I have given them to six boys who are, today, more complete footballers than you. Leo nodded. He had expected it. Still, the words landed like a puck against bare skin.", '😔'],
          ["However, she went on, I have coached for twenty years, and I have met perhaps three players who see the game as you do. Technique can be taught. Vision cannot. Yesterday you had a chance to be the hero, and you chose to be a teammate.", '👀'],
          ["She slid an envelope across the desk. This is an invitation to our development squad. It is not a place in the academy. It is a door, left open. Come back in the autumn, Leo K. Doyle, and show me what your left foot has learned.", '✉️']
        ] },
      { id: 'l17', title: 'Goodbye, For Now', sticker: '🧤',
        recap: 'Leo did not win one of the six places, but Coach Harper has invited him to return in the autumn with the development squad.',
        pages: [
          ["Leo walked out into rare London sunshine, clutching the envelope. Dad was waiting by the iron gate. He read his son's face, then the letter, then his son's face again. A door left open, he repeated softly. I think Granda will like that.", '☀️'],
          ["Their last day was spent saying goodbye. Amara gave him one of her old goalkeeper gloves, signed in purple marker. So you remember who taught you to welcome the ball, she said. Leo promised to practise volleys against the garage door.", '🧤'],
          ["That evening there was a knock at the flat. Kofi stood on the landing with a football under his arm and a grin that showed the gap in his teeth. Another club had offered him a trial. I came to collect my armband, he said.", '🚪'],
          ["Leo fetched it at once. It worked, he admitted. Sort of. Kofi laughed and tied it around his wrist. Then keep the luck, he said, and give me back the cloth. They played keep away on the pavement until the streetlamps flickered on.", '💙'],
          ["Packing took longer than expected, mostly because Messi kept climbing into the suitcase. Leo wrapped Granda's boots in a towel and laid them carefully on top. They had crossed an ocean and never touched a pitch, but somehow they had done their job.", '🧳'],
          ["At the airport he looked back once at the grey city, its red buses and wet rooftops gleaming. Three weeks ago it had frightened him. Now it felt like a place that was holding something for him. See you in the autumn, he whispered.", '🚌']
        ] },
      { id: 'l18', title: 'The Pond Again', sticker: '🏆',
        recap: 'Leo has said goodbye to Amara, Kofi and London, and he is flying home with an invitation to come back.',
        pages: [
          ["Pine Harbour was exactly as he had left it, and yet it seemed smaller. The snow had begun to melt. The pond wore a ring of dark water around its edge, and the hockey nets leaned in the slush like tired old men.", '🏒'],
          ["Nora nearly knocked him over at the door. She demanded to inspect Messi for damage, then demanded stories, then demanded a present. Leo gave her a key ring shaped like a red London bus, and she declared it acceptable.", '🎁'],
          ["Granda Kieran arrived on Sunday. Leo handed him the envelope without a word. The old man read it slowly, his lips moving. When he looked up, his eyes were shining. A door left open, he said. That is more than I ever gave myself.", '✉️'],
          ["I did not get in, Granda, Leo reminded him. Not yet, said Granda. Those are the two most important words in sport, and possibly in life. He patted the shoebox on his knee. Keep the boots. They prefer travelling to gathering dust.", '👞'],
          ["That spring Leo chalked a goal on the garage door and aimed at it with his left foot until the paint wore away. Sometimes Nora played goalkeeper in her hockey pads. Messi supervised from the windowsill, basking and blinking, saying nothing as usual.", '🥅'],
          ["On the first warm evening of May, Leo stood beside the thawing pond with a ball beneath his boot. Somewhere beyond the trees and the ocean, London was waiting. He was ten years old. He was not good enough yet. He smiled, and began to practise.", '🌅']
        ] }
    ] }
  ];
})();
