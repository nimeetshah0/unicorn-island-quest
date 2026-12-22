/* =====================================================================
   Unicorn Island 3D — BC Grade 2 & Grade 3 Curriculum Data & Generators
   Canadian spelling, metric units, real Canadian coins (multiples of 5¢, NO penny).
   ===================================================================== */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeNumericOptions(correct, spread = 5, minVal = 0) {
  const set = new Set([correct]);
  let guard = 0;
  while (set.size < 4 && guard < 60) {
    guard++;
    const delta = randInt(-spread, spread);
    if (delta === 0) continue;
    const candidate = correct + delta;
    if (candidate >= minVal) set.add(candidate);
  }
  return shuffle([...set]);
}

function makeCoinOptions(correctCents) {
  const set = new Set([correctCents]);
  const deltas = [-15, -10, -5, 5, 10, 15, 20, 25];
  let guard = 0;
  while (set.size < 4 && guard < 60) {
    guard++;
    const candidate = correctCents + pick(deltas);
    if (candidate >= 5 && candidate % 5 === 0) set.add(candidate);
  }
  return shuffle([...set]).map((c) => `${c}¢`);
}

export const MATH_BANKS = {
  canadianCoins: [
    { name: 'Nickel', value: 5, emoji: '🪙', desc: 'Beaver — 5¢' },
    { name: 'Dime', value: 10, emoji: '🪙', desc: 'Bluenose schooner — 10¢' },
    { name: 'Quarter', value: 25, emoji: '🪙', desc: 'Caribou — 25¢' },
    { name: 'Loonie', value: 100, emoji: '🟡', desc: 'Loon — $1 (100¢)' },
    { name: 'Toonie', value: 200, emoji: '⚪', desc: 'Polar bear — $2 (200¢)' },
  ],
  generators: {
    mental(grade = 2) {
      if (grade === 3) {
        const type = pick(['add', 'sub', 'mult', 'div']);
        if (type === 'mult') {
          const a = randInt(2, 6);
          const b = randInt(3, 8);
          const ans = a * b;
          return {
            subject: 'math',
            grade: 3,
            badge: '🔢 Arrays & Groups',
            title: 'Starlight Apple Crates',
            prompt: `${a} unicorns each carry ${b} Starlight Apples. How many apples altogether?`,
            options: makeNumericOptions(ans, 6, 1).map(String),
            answer: String(ans),
            hint: `Try skip-counting by ${b}s, ${a} times!`,
            why: `${a} equal groups of ${b} is ${a} × ${b} = ${ans}.`,
          };
        }
        if (type === 'div') {
          const groups = randInt(2, 5);
          const perGroup = randInt(3, 7);
          const total = groups * perGroup;
          return {
            subject: 'math',
            grade: 3,
            badge: '🔢 Equal Sharing',
            title: 'Berry Muffin Basket',
            prompt: `${total} berry muffins are shared equally among ${groups} friends. How many does each friend get?`,
            options: makeNumericOptions(perGroup, 3, 1).map(String),
            answer: String(perGroup),
            hint: `Think: ${groups} × ? = ${total}`,
            why: `${total} ÷ ${groups} = ${perGroup} muffins each!`,
          };
        }
        if (type === 'sub') {
          const a = randInt(240, 580);
          const b = randInt(40, 180);
          const ans = a - b;
          return {
            subject: 'math',
            grade: 3,
            badge: '🔢 Mental Math',
            title: 'Cloud Gem Subtraction',
            prompt: `The sanctuary had ${a} sparkles and used ${b} to light the rainbow bridge. How many are left?`,
            options: makeNumericOptions(ans, 20, 0).map(String),
            answer: String(ans),
            hint: 'Subtract the hundreds, then tens, then ones!',
            why: `${a} − ${b} = ${ans}.`,
          };
        }
        const a = randInt(125, 460);
        const b = randInt(110, 320);
        const ans = a + b;
        return {
          subject: 'math',
          grade: 3,
          badge: '🔢 Mental Math',
          title: 'Island Gem Counter',
          prompt: `You found ${a} gems in Meadow and ${b} gems near the waterfall. How many in total?`,
          options: makeNumericOptions(ans, 20, 1).map(String),
          answer: String(ans),
          hint: 'Break into hundreds, tens, and ones to add easily!',
          why: `${a} + ${b} = ${ans}.`,
        };
      }

      // Grade 2
      const type = pick(['add', 'sub', 'skip']);
      if (type === 'skip') {
        const step = pick([2, 5, 10]);
        const start = step * randInt(2, 6);
        const seq = [start, start + step, start + step * 2, start + step * 3];
        const ans = start + step * 4;
        return {
          subject: 'math',
          grade: 2,
          badge: '🔢 Skip-Counting',
          title: 'Glowing Hoofprints',
          prompt: `Follow the pattern! What comes next? ${seq.join(', ')}, ___`,
          options: makeNumericOptions(ans, step * 2, 0).map(String),
          answer: String(ans),
          hint: `Count forward by ${step}s!`,
          why: `Adding ${step} each time gives ${ans}.`,
        };
      }
      if (type === 'sub') {
        const a = randInt(28, 75);
        const b = randInt(8, 22);
        const ans = a - b;
        return {
          subject: 'math',
          grade: 2,
          badge: '🔢 Number Magic',
          title: 'Snowball Countdown',
          prompt: `There were ${a} glowing snowflakes. ${b} melted in the sunbeam. How many are left?`,
          options: makeNumericOptions(ans, 6, 0).map(String),
          answer: String(ans),
          hint: 'Jump back by tens first, then ones!',
          why: `${a} − ${b} = ${ans}.`,
        };
      }
      const a = randInt(14, 49);
      const b = randInt(7, 29);
      const ans = a + b;
      return {
        subject: 'math',
        grade: 2,
        badge: '🔢 Make-10 Math',
        title: 'Rainbow Star Sum',
        prompt: `Starlight collected ${a} stars and Vaani collected ${b} stars. How many together?`,
        options: makeNumericOptions(ans, 6, 1).map(String),
        answer: String(ans),
        hint: 'Try bridging to a friendly ten first!',
        why: `${a} + ${b} = ${ans}.`,
      };
    },
    coins(grade = 2) {
      // Always multiples of 5¢ (no penny in Canada!)
      const combosGr2 = [
        { q: '1 quarter (25¢) + 1 dime (10¢) = ?', total: 35, why: '25¢ + 10¢ = 35¢.' },
        { q: '2 dimes (10¢) + 1 nickel (5¢) = ?', total: 25, why: '10¢ + 10¢ + 5¢ = 25¢.' },
        { q: '1 quarter (25¢) + 2 dimes (10¢) = ?', total: 45, why: '25¢ + 20¢ = 45¢.' },
        { q: '2 quarters (25¢) + 1 nickel (5¢) = ?', total: 55, why: '50¢ + 5¢ = 55¢.' },
        { q: '3 quarters (25¢) = ?', total: 75, why: '25¢ + 25¢ + 25¢ = 75¢.' },
        { q: '1 quarter (25¢) + 3 nickels (5¢) = ?', total: 40, why: '25¢ + 15¢ = 40¢.' },
      ];
      const combosGr3 = [
        { q: '3 quarters (25¢) + 2 dimes (10¢) = ?', total: 95, why: '75¢ + 20¢ = 95¢.' },
        { q: '1 loonie ($1) + 1 quarter (25¢) + 1 dime (10¢) = ?', total: 135, why: '100¢ + 25¢ + 10¢ = 135¢ ($1.35).' },
        { q: '2 quarters (25¢) + 3 dimes (10¢) + 1 nickel (5¢) = ?', total: 85, why: '50¢ + 30¢ + 5¢ = 85¢.' },
        { q: 'How many cents is 1 quarter + 4 dimes + 1 nickel?', total: 70, why: '25¢ + 40¢ + 5¢ = 70¢.' },
      ];
      const item = pick(grade === 3 ? combosGr3 : combosGr2);
      return {
        subject: 'math',
        grade,
        badge: '🪙 Canadian Coins',
        title: 'Island Cocoa Shop',
        prompt: `${item.q} (Remember: Canada has no 1¢ penny!)`,
        options: makeCoinOptions(item.total),
        answer: `${item.total}¢`,
        hint: 'Start counting with the biggest coin first.',
        why: item.why,
      };
    },
    fractions() {
      const bank = [
        {
          prompt: 'A berry pie is cut into 4 equal quarters. Vaani eats 1 slice. What fraction did she eat?',
          options: ['1/4', '1/2', '3/4', '1/3'],
          answer: '1/4',
          hint: 'Count 1 slice out of 4 equal slices!',
          why: '1 out of 4 equal pieces is one quarter (1/4).',
        },
        {
          prompt: 'A unicorn toast is cut into 2 equal halves. Both halves are equal in size. What is 1 piece?',
          options: ['1/2', '1/4', '1/3', '2/4'],
          answer: '1/2',
          hint: '1 piece out of 2 equal pieces.',
          why: 'Two equal parts are called halves (1/2 each)!',
        },
        {
          prompt: 'A rainbow ribbon is split into 3 equal pieces. What fraction is 1 piece?',
          options: ['1/3', '1/2', '1/4', '2/3'],
          answer: '1/3',
          hint: 'Three equal parts = thirds!',
          why: 'One of three equal pieces is one third (1/3).',
        },
        {
          prompt: 'Which fraction is EQUAL to 1/2 of the same pie?',
          options: ['2/4', '1/4', '3/4', '1/3'],
          answer: '2/4',
          hint: 'Picture a pie cut into 4 quarters — how many make half?',
          why: 'Two quarters (2/4) cover the exact same space as one half (1/2)!',
        },
      ];
      const f = pick(bank);
      return {
        subject: 'math',
        grade: 2,
        badge: '🥧 Berry Pie Fractions',
        title: 'Fair Share Bakery',
        ...f,
      };
    },
    equations(grade = 2) {
      const ans = randInt(3, grade === 3 ? 12 : 9);
      const add = randInt(4, grade === 3 ? 15 : 10);
      const sum = ans + add;
      return {
        subject: 'math',
        grade,
        badge: '⚖️ Balance Scale',
        title: 'Crystal Mystery Box',
        prompt: `What number hides in the box?  □ + ${add} = ${sum}`,
        options: makeNumericOptions(ans, 4, 1).map(String),
        answer: String(ans),
        hint: `Think: ${sum} − ${add} = ?`,
        why: `${ans} + ${add} = ${sum}! Both sides balance.`,
      };
    },
  },
};

export const ELA_DATA = {
  wordFamiliesGr2: [
    { prompt: 'Pick the word that rhymes with "light": "The unicorn’s horn shone ___ in the winter sky."', options: ['bright', 'boat', 'bake', 'band'], answer: 'bright', hint: 'Look for the -ight word family!' },
    { prompt: 'Pick the -ound word: "The lost golden horseshoe was ___ near the waterfall."', options: ['found', 'fast', 'fold', 'fawn'], answer: 'found', hint: 'Same ending as round and sound.' },
    { prompt: 'Pick the -ake word: "Starlight watched a rainbow shimmer on the ___."', options: ['lake', 'lock', 'lamp', 'leaf'], answer: 'lake', hint: 'Same ending as cake and make.' },
    { prompt: 'Pick the "sh-" word: "Slip into your warm ___ before walking through the snow."', options: ['shoes', 'sled', 'scarf', 'sock'], answer: 'shoes', hint: 'Listen for the quiet "sh" sound at the start.' },
    { prompt: 'Pick the -oat word: "The tiny cedar ___ floated calmly to Unicorn Island."', options: ['boat', 'bell', 'book', 'bird'], answer: 'boat', hint: 'Same ending as coat and goat.' },
    { prompt: 'Join this compound sentence: "It snowed all night, ___ we wore our warm boots."', options: ['so', 'or', 'if', 'at'], answer: 'so', hint: 'Which connecting word shows a result?' },
    { prompt: 'Join this compound sentence: "Aurora loves flying, ___ her hooves get chilly fast."', options: ['but', 'so', 'an', 'in'], answer: 'but', hint: 'Which word connects two different ideas?' },
    { prompt: 'Join this compound sentence: "We fed the unicorns apples ___ read a bedtime story."', options: ['and', 'but', 'or', 'no'], answer: 'and', hint: 'Which word adds two happy ideas together?' },
  ],
  wordAffixesGr3: [
    { prompt: 'Prefix "re-" means AGAIN. What does "rebuild" mean?', options: ['build again', 'never build', 'build too fast', 'before building'], answer: 'build again', hint: 're- + build = ?' },
    { prompt: 'Prefix "un-" means NOT. What does "unhappy" mean?', options: ['not happy', 'very happy', 'happy again', 'happy later'], answer: 'not happy', hint: 'un- flips a word to its opposite.' },
    { prompt: 'Prefix "pre-" means BEFORE. What does "preview" mean?', options: ['look before', 'look after', 'stop looking', 'look sadly'], answer: 'look before', hint: 'pre- happens before the main event!' },
    { prompt: 'Suffix "-ful" means FULL OF. What does "helpful" mean?', options: ['full of help', 'without help', 'help again', 'tiny help'], answer: 'full of help', hint: 'Think of cheerful, thankful, colourful.' },
    { prompt: 'Suffix "-less" means WITHOUT. What does "fearless" mean?', options: ['without fear', 'full of fear', 'very tiny fear', 'fear before'], answer: 'without fear', hint: '-less means zero or none!' },
    { prompt: 'Pick the complex connector: "The salmon swim upriver ___ they need calm gravel for eggs."', options: ['because', 'unless', 'before', 'until'], answer: 'because', hint: 'Which word explains the REASON why?' },
    { prompt: 'Pick the complex connector: "___ it was foggy on Unicorn Island, Starlight found the path."', options: ['Although', 'Because', 'Then', 'So'], answer: 'Although', hint: 'Shows a surprising contrast right at the start.' },
    { prompt: 'Suffix "-ly" tells HOW. Pick the word meaning "in a gentle way":', options: ['gently', 'gentler', 'gentleful', 'ungentle'], answer: 'gently', hint: 'Add -ly to describe an action.' },
  ],
  microStories: [
    {
      grade: 2,
      title: 'The Missing Rainbow Saddle',
      text: 'One crisp morning on Unicorn Island, Starlight trotted into the stables and gasped. Her sparkly rainbow saddle was gone! She spotted glittering pink hoofprints leading right toward the cedar porch. Sure enough, baby foal Sprinkle had tucked the saddle onto a bench as a super-soft pillow for her nap.',
      question: 'What clue helped Starlight find her rainbow saddle?',
      options: ['Glittering pink hoofprints leading to the porch', 'A loud storm cloud rolled in', 'An eagle flew over the ocean', 'The saddle was floating in a cup'],
      answer: 'Glittering pink hoofprints leading to the porch',
      why: 'Good detectives look for clues right inside the story!',
    },
    {
      grade: 2,
      title: 'The Missing Mitten',
      text: 'Amira stepped outside her cabin after a fresh snowfall. She pulled on her red toque and green jacket, then noticed one mitten was missing! She spotted tiny paw prints leading toward the porch swing. Sure enough, her puppy had tucked the warm wool mitten behind a pillow for a cozy nap.',
      question: 'What clue helped Amira find her missing mitten?',
      options: ['Tiny paw prints leading to the porch swing', 'A neighbour rang the doorbell', 'The mitten was floating in a puddle', 'An owl dropped it from a tree'],
      answer: 'Tiny paw prints leading to the porch swing',
      why: 'Story details tell us what happened step by step!',
    },
    {
      grade: 2,
      title: 'Raincoat Day in Tofino',
      text: 'In Tofino, winter brings singing rain! Leo zipped his yellow raincoat and stepped onto the misty beach. He counted seven shiny driftwood logs and spotted a bald eagle perched high in a Sitka spruce.',
      question: 'What is the main setting of this story?',
      options: ['A misty, rainy beach in Tofino', 'A hot desert canyon', 'A busy downtown subway', 'A frozen Arctic igloo'],
      answer: 'A misty, rainy beach in Tofino',
      why: 'The setting tells us WHERE and WHEN a story happens.',
    },
    {
      grade: 3,
      title: 'Two Views of the Crystal Apple',
      text: 'On Unicorn Island, Aurora spotted one last glowing Starlight Apple hanging high on a snowy branch. "Yay, a snack for my flight!" she neighed happily. Below, tiny Maple frowned. "My wings aren’t grown yet! How can I reach?" Aurora smiled, plucked the apple gently, and cut it into two exact halves to share.',
      question: 'How was Maple’s perspective different from Aurora’s?',
      options: ['Maple felt left out because she could not fly up to reach the apple', 'Maple did not like apples', 'Aurora wanted to hide the apple', 'Both unicorns were asleep'],
      answer: 'Maple felt left out because she could not fly up to reach the apple',
      why: 'Grade 3 readers think about how each character sees the same moment differently!',
    },
    {
      grade: 3,
      title: 'The Bentwood Story Box',
      text: 'Elder Margaret showed the class a smooth red-cedar bentwood box made without a single metal nail. Steam softens one plank so it bends into four crisp corners. "Our ancestors designed things to last for generations and respect the cedar tree," she said.',
      question: 'What is the main idea of Elder Margaret’s lesson?',
      options: ['Careful steaming lets cedar last for generations', 'Cedar boxes need metal nails', 'Trees cannot bend when warmed', 'Boxes were only used in summer'],
      answer: 'Careful steaming lets cedar last for generations',
      why: 'Main idea captures the big message while details prove it!',
    },
  ],
};

export const SCIENCE_DATA = {
  lifeCycles: [
    { id: 'salmon', name: 'BC Sockeye Salmon', icon: '🐟', type: 'non-metamorphic', stages: ['Egg', 'Alevin', 'Fry', 'Smolt', 'Adult'], explanation: 'BC classifies salmon as non-metamorphic because they grow bigger through recognizable fish stages!', fpplNote: 'First Peoples along BC rivers care for salmon streams because salmon feed eagles, bears, and forests.' },
    { id: 'frog', name: 'Pacific Tree Frog', icon: '🐸', type: 'metamorphic', stages: ['Eggs', 'Tadpole', 'Froglet', 'Adult Frog'], explanation: 'A frog is METAMORPHIC — it transforms from a water tadpole into an air-breathing frog with legs!', fpplNote: 'Spring chorus frogs remind coastal communities that warmer seasons have arrived.' },
    { id: 'butterfly', name: 'Painted Lady Butterfly', icon: '🦋', type: 'metamorphic', stages: ['Egg', 'Caterpillar', 'Chrysalis', 'Butterfly'], explanation: 'A butterfly is METAMORPHIC — inside the chrysalis it transforms completely into a winged pollinator!', fpplNote: 'Pollinators and wildflowers rely on each other in healthy BC meadows.' },
    { id: 'bear', name: 'BC Black Bear', icon: '🐻', type: 'non-metamorphic', stages: ['Cub', 'Yearling', 'Adult Bear'], explanation: 'A bear is NON-METAMORPHIC — cubs look like smaller versions of their parents!', fpplNote: 'Bears spread berry seeds and bring salmon nutrients into BC forests.' },
  ],
  materialChanges: [
    { item: 'Melting a snowman in the sun', icon: '⛄', answer: 'physical', why: 'It is still water! No new substance is created, and it can freeze again.' },
    { item: 'Baking rainbow unicorn cookies', icon: '🍪', answer: 'chemical', why: 'Heat changes dough into cookies — you cannot un-bake them!' },
    { item: 'Folding a paper snowflake', icon: '❄️', answer: 'physical', why: 'Only the shape changes — it is still paper!' },
    { item: 'Burning a campfire log', icon: '🪵', answer: 'chemical', why: 'Wood turns into ash, smoke, and heat — brand new materials!' },
    { item: 'Freezing water into icicles', icon: '🧊', answer: 'physical', why: 'Liquid water just changes state to solid ice — still water!' },
    { item: 'Toasting a marshmallow golden', icon: '🔥', answer: 'chemical', why: 'Sugar cooks and browns into a new flavour and colour!' },
    { item: 'Stirring cocoa powder into milk', icon: '☕', answer: 'physical', why: 'Dissolving mixes particles without creating a new chemical!' },
    { item: 'Baking soda + vinegar snow volcano', icon: '🌋', answer: 'chemical', why: 'Those fizzy bubbles are a brand new gas!' },
  ],
  forcesChallenges: [
    { item: 'Pushing a friend on a toboggan', icon: '🛷', answer: 'contact', why: 'Your hands touch the sled directly — that is a contact force!' },
    { item: 'A magnet pulling a paperclip', icon: '🧲', answer: 'distance', why: 'Magnetism pulls without touching — an at-a-distance force!' },
    { item: 'Static electricity lifting your hair', icon: '🧢', answer: 'distance', why: 'Static electric force works through the air without touching!' },
    { item: 'Gravity pulling snowflakes down', icon: '❄️', answer: 'distance', why: 'Earth’s gravity pulls everything downward from a distance!' },
    { item: 'Zipping up your winter coat', icon: '🧥', answer: 'contact', why: 'Your fingers physically pull the zipper teeth together!' },
    { item: 'Friction slowing boots on sand', icon: '🥾', answer: 'contact', why: 'Friction happens where two surfaces rub together!' },
  ],
  waterQuiz: [
    { q: 'What gives the water cycle the energy to keep moving?', opts: ['The Sun', 'Flashlights', 'Snow shovels', 'Traffic lights'], ans: 'The Sun', why: 'The Sun heats liquid water so it evaporates upward!' },
    { q: 'When invisible water vapour cools to form clouds, that is:', opts: ['Condensation', 'Melting', 'Friction', 'Magnetism'], ans: 'Condensation', why: 'Gas cooling into tiny liquid droplets makes clouds!' },
    { q: 'Rain, snow, sleet, and hail falling from clouds are:', opts: ['Precipitation', 'Evaporation', 'Conduction', 'Erosion'], ans: 'Precipitation', why: 'Think "P" for pouring down from clouds!' },
    { q: 'Which habit helps save clean BC watershed water?', opts: ['Turn off the tap while brushing', 'Leave hoses running', 'Drop litter in drains', 'Take extra-long hot showers'], ans: 'Turn off the tap while brushing', why: 'Small habits save dozens of litres every week!' },
  ],
  thermalChallenges: [
    { q: 'Warm cocoa mug heats your hands straight through your skin:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Conduction', why: 'Conduction moves heat by DIRECT touch!' },
    { q: 'Warm air rises from a heater vent, cools, and sinks in a loop:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Convection', why: 'Convection swirls heat through air or liquids!' },
    { q: 'Sunlight warms your cheeks outside without touching you:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Radiation', why: 'Radiation travels as invisible energy waves!' },
    { q: 'When ice melts at 0°C, tiny water particles:', opts: ['Speed up & slide past each other', 'Stop moving', 'Disappear', 'Turn to metal'], ans: 'Speed up & slide past each other', why: 'Heat gives particles more energy to move!' },
  ],
  landformsChallenges: [
    { q: 'How were BC’s U-shaped fjords carved?', opts: ['Moving glaciers (Ice)', 'Tiny ants', 'Lightning', 'Car tires'], ans: 'Moving glaciers (Ice)', why: 'Heavy ice glaciers scrape deep valleys over millennia!' },
  ],
};

export const WORLD_DATA = {
  canadaRegions: [
    { id: 'bc', icon: '🏔️', name: 'BC Coast & Mountains', climate: 'Mild & rainy on the coast, snowy in peaks!', wildlife: 'Orcas, salmon, spirit bears, eagles', landforms: 'Fjords, rainforests, Coast Mountains' },
    { id: 'prairies', icon: '🌾', name: 'The Prairies', climate: 'Cold sunny winters, warm breezy summers', wildlife: 'Bison, prairie dogs, hawks', landforms: 'Wide flat grasslands & wheat farms' },
    { id: 'arctic', icon: '🐻‍❄️', name: 'The Arctic North', climate: 'Long icy winters, midnight sun in summer', wildlife: 'Polar bears, caribou, snowy owls', landforms: 'Tundra, sea ice, Northern Lights' },
    { id: 'shield', icon: '🛶', name: 'Canadian Shield', climate: 'Crisp snowy winters, warm lake summers', wildlife: 'Moose, loons, beavers', landforms: 'Ancient rock, sparkling lakes & forests' },
    { id: 'greatlakes', icon: '🏙️', name: 'Great Lakes–St. Lawrence', climate: 'Four snowy-to-sunny seasons', wildlife: 'Red foxes, squirrels, herons', landforms: 'Huge freshwater lakes & orchards' },
    { id: 'atlantic', icon: '🦞', name: 'Atlantic Coast', climate: 'Breezy ocean air & foggy mornings', wildlife: 'Puffins, lobsters, whales', landforms: 'Red cliffs, coves & lighthouses' },
  ],
  regionQuiz: [
    { q: 'Which region has wide flat grasslands, bison, and sunny skies?', ans: 'The Prairies', opts: ['The Prairies', 'The Arctic North', 'BC Coast & Mountains', 'Atlantic Coast'] },
    { q: 'Where would you spot puffins, red cliffs, and lighthouses?', ans: 'Atlantic Coast', opts: ['Atlantic Coast', 'Canadian Shield', 'The Prairies', 'BC Coast & Mountains'] },
    { q: 'Which northern region has tundra, polar bears, and sea ice?', ans: 'The Arctic North', opts: ['The Arctic North', 'Great Lakes–St. Lawrence', 'The Prairies', 'Atlantic Coast'] },
    { q: 'Which region has rainforests, mountains, and Pacific salmon?', ans: 'BC Coast & Mountains', opts: ['BC Coast & Mountains', 'The Prairies', 'Canadian Shield', 'Atlantic Coast'] },
  ],
  indigenousInnovations: [
    { id: 'canoe', icon: '🛶', name: 'Cedar Dugout Canoe', how: 'Carved from a single cedar log and steamed wide for balance.', connection: 'Travels smoothly across BC rivers and inlets for fishing and visiting communities.' },
    { id: 'bentwood', icon: '📦', name: 'Steamed Bentwood Box', how: 'One cedar board is softened with steam and folded tightly with no nails.', connection: 'Strong waterproof storage for dried salmon, berries, and family treasures.' },
    { id: 'snowshoes', icon: '❄️', name: 'Woven Snowshoes', how: 'Wide bentwood frames spread your weight across deep snow.', connection: 'Made winter travel possible across snowy northern lands.' },
    { id: 'sisters', icon: '🌽', name: 'Three Sisters Planting', how: 'Corn gives height, beans feed soil, and squash leaves shade the ground.', connection: 'A brilliant team where three plants help each other thrive.' },
    { id: 'inukshuk', icon: '🪨', name: 'Inukshuk Stone Markers', how: 'Balanced stone cairns stacked across wide Arctic tundra.', connection: 'Trusted landmarks guiding travellers safely through snow and fog.' },
    { id: 'oral', icon: '🗣️', name: 'Oral Storytelling', how: 'Laws, maps, science, and memories are shared aloud across generations.', connection: 'Keeps languages, Elders’ wisdom, and care for the land alive today.' },
  ],
  indigenousQuiz: [
    { q: 'Which invention uses wide woven frames so you don’t sink in deep snow?', ans: 'Woven Snowshoes', opts: ['Woven Snowshoes', 'Bentwood Box', 'Inukshuk Stone Markers', 'Cedar Dugout Canoe'] },
    { q: 'Which grows corn, beans, and squash together so each helps the others?', ans: 'Three Sisters Planting', opts: ['Three Sisters Planting', 'Oral Storytelling', 'Woven Snowshoes', 'Bentwood Box'] },
    { q: 'Which stone landmarks guide travellers across snowy Arctic tundra?', ans: 'Inukshuk Stone Markers', opts: ['Inukshuk Stone Markers', 'Cedar Dugout Canoe', 'Three Sisters Planting', 'Bentwood Box'] },
    { q: 'Which box is folded from a single steamed cedar plank with no nails?', ans: 'Steamed Bentwood Box', opts: ['Steamed Bentwood Box', 'Woven Snowshoes', 'Inukshuk Stone Markers', 'Oral Storytelling'] },
  ],
  adstChallenges: [
    {
      id: 'bridge',
      icon: '🌉',
      title: 'Unicorn Stream Bridge',
      goal: 'Help baby Sprinkle cross a 20 cm icy creek safely!',
      options: [
        { label: 'Single flat sheet of paper', result: 'Oops! Flat paper bent right into the creek.', good: false },
        { label: 'Folded accordion paper + sticks', result: 'Yay! Folded ridges and triangles hold tons of weight!', good: true },
        { label: 'Loose pile of dry leaves', result: 'Whoosh! The breeze blew the leaves away.', good: false },
      ],
    },
    {
      id: 'cocoa',
      icon: '☕',
      title: 'Cozy Cocoa Cup Sleeve',
      goal: 'Keep unicorn cocoa warm during a chilly walk!',
      options: [
        { label: 'Bare metal cup, no lid', result: 'Chilly! Metal lets heat escape fast.', good: false },
        { label: 'Wool sleeve + snug lid', result: 'Toasty! Wool traps air pockets and the lid keeps steam in!', good: true },
        { label: 'Wet cold paper towels', result: 'Brrr! Wet towels cooled it even faster.', good: false },
      ],
    },
    {
      id: 'feeder',
      icon: '🐦',
      title: 'Rain-Safe Bird Feeder',
      goal: 'Keep winter seeds dry for chickadees!',
      options: [
        { label: 'Open bowl on the ground', result: 'Rain soaked the seeds and squirrels gobbled them!', good: false },
        { label: 'Sloped cedar roof + wire perch', result: 'Awesome! Rain slides right off and birds perch easily!', good: true },
        { label: 'Closed jar with no hole', result: 'Dry seeds, but birds cannot reach them!', good: false },
      ],
    },
    {
      id: 'sled',
      icon: '🛷',
      title: 'Fast & Safe Toboggan',
      goal: 'Glide smoothly AND stop safely at the bottom!',
      options: [
        { label: 'Smooth waxed base + curved front + brakes', result: 'Woohoo! Low friction glides smoothly and brakes stop safely!', good: true },
        { label: 'Sandpaper glued underneath', result: 'Screech! Too much friction — barely moves!', good: false },
        { label: 'Flat square board', result: 'Plop! The front edge dug straight into the snow.', good: false },
      ],
    },
  ],
};

export const PARENT_DATA = {
  proficiencyScale: [
    { level: 'Emerging', icon: '🌱', meaning: 'Initial understanding — just meeting a concept and needing hands-on support.', sayAtHome: '“Your brain is growing a new pathway here! Let’s try it with blocks or drawings.”' },
    { level: 'Developing', icon: '🌿', meaning: 'Partial understanding — familiar parts are clicking, consistency is growing.', sayAtHome: '“You’ve got the first step! What trick helped you last time?”' },
    { level: 'Proficient', icon: '🌲', meaning: 'Complete grade-level understanding. This IS the provincial goal!', sayAtHome: '“I love how clearly you explained your thinking!”' },
    { level: 'Extending', icon: '🏔️', meaning: 'Deep, flexible mastery — applies ideas creatively in new ways.', sayAtHome: '“Can you invent your own tricky puzzle using that same rule?”' },
  ],
  curriculumMap: [
    {
      subject: '🔢 Mathematics',
      gr2: ['Numbers to 100 decomposed into tens & ones', 'Skip-counting forward & backward by 2s, 5s, 10s', 'Facts to 20 with mental math (Make 10, Doubles ± 1)', 'Addition & subtraction to 100', 'Patterns & equality (= and ≠)', 'Metric measurement (cm, m)', 'Canadian coins to 100¢ (no penny)'],
      gr3: ['Numbers to 1,000 (100s, 10s & 1s)', 'Skip-counting by 3s, 4s, 25s, 100s', 'Addition & subtraction to 1,000 + estimation', 'Multiplication & division (arrays & equal groups)', 'Fractions (1/2, 1/3, 1/4, sets)', 'Decreasing patterns & one-step equations (□ + 5 = 12)', 'Time, mass, capacity & Canadian money to $100'],
    },
    {
      subject: '📖 English Language Arts',
      gr2: ['Story elements (character, setting, plot, dialogue)', 'Phonics, word families & decoding', 'Predicting, rereading & retelling', 'Compound sentences (and, but, so)', 'Capitalization, punctuation & printing'],
      gr3: ['Stories from DIFFERENT perspectives', 'Prefixes, suffixes & multi-syllable words', 'Main ideas, supporting details & inferences', 'Paragraphs & complex sentences (because, although)', 'Revising & editing for an audience'],
    },
    {
      subject: '🔬 Science',
      gr2: ['Metamorphic (frog, butterfly) vs non-metamorphic (salmon, bear) life cycles', 'Physical vs chemical changes', 'Forces: contact vs at-a-distance, balanced/unbalanced', 'Water cycle & BC watersheds'],
      gr3: ['Local biodiversity (producers, consumers, decomposers)', 'Particles in solids, liquids & gases', 'Thermal energy (conduction, convection, radiation)', 'Wind, water & ice changing landforms'],
    },
    {
      subject: '🧭 Social Studies',
      gr2: ['Canada’s diverse regions & communities', 'Local actions have global consequences', 'Rights & responsibilities of citizens'],
      gr3: ['Global Indigenous peoples & BC First Peoples ways of life', 'Cultural & technological innovations', 'Oral history, stories & artifacts as evidence', 'Consensus governance & stewardship'],
    },
    {
      subject: '💡 Core Competencies, ADST & PHE',
      gr2: ['Communication, Creative & Critical Thinking', 'ADST: Ideate → Make → Test → Share', 'PHE: movement, sleep, emotional self-regulation'],
      gr3: ['Reflecting on strengths & setting small goals', 'Connecting learning to land & community (FPPL)', 'Growth mindset after mistakes'],
    },
  ],
  conversationPrompts: [
    { routine: 'car', routineLabel: '🚗 Car Ride', grade: 2, subject: 'Math', sayThis: '“We’re at 47. What’s the quickest jump to reach 50? What about 100?”', hiddenSkill: 'Make-10 / Friendly-Number bridging', followUp: 'Try it from 38 or 64 — notice how the ones always pair to 10!' },
    { routine: 'car', routineLabel: '🚗 Car Ride', grade: 2, subject: 'Math', sayThis: '“Let’s skip-count backwards by 5s from 60 before the next green light!”', hiddenSkill: 'Skip-counting forward & backward', followUp: 'Start on 23 and add 10s — what pattern do you hear?' },
    { routine: 'car', routineLabel: '🚗 Car Ride', grade: 3, subject: 'Math', sayThis: '“If 3 unicorns each carry 4 apples, how many apples altogether?”', hiddenSkill: 'Early multiplication as equal groups', followUp: 'If 20 apples arrived in bags of 4, how many bags? (Division!)' },
    { routine: 'grocery', routineLabel: '🛒 Grocery', grade: 2, subject: 'Math', sayThis: '“Which coins make 35¢? Can you make it with fewer coins?”', hiddenSkill: 'Canadian currency fluency (no penny!)', followUp: 'What does $1.98 round to when paying cash?' },
    { routine: 'grocery', routineLabel: '🛒 Grocery', grade: 3, subject: 'Math', sayThis: '“Cereal is $4.95 and milk is $5.10 — about how much together?”', hiddenSkill: 'Estimation & rounding to friendly dollars', followUp: 'Pay mentally with a $20 bill — roughly what change comes back?' },
    { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 2, subject: 'Science', sayThis: '“Is melting butter a physical or chemical change? How can you tell?”', hiddenSkill: 'Physical vs chemical changes', followUp: 'Compare melted butter to baked cookies — can you un-bake a cookie?' },
    { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 2, subject: 'Math', sayThis: '“Cut this toast into quarters — what if one slice is way bigger?”', hiddenSkill: 'Fractions need EQUAL parts', followUp: 'Show how 2 quarters equal 1 half!' },
    { routine: 'kitchen', routineLabel: '🍪 Kitchen', grade: 3, subject: 'Math', sayThis: '“Our muffin tin has 3 rows of 4 — how many WITHOUT counting one by one?”', hiddenSkill: 'Rectangular arrays & multiplication', followUp: 'Turn it sideways: is 4 rows of 3 the same?' },
    { routine: 'walk', routineLabel: '🌲 Walk', grade: 2, subject: 'Science', sayThis: '“Where does a raindrop landing here travel next toward the ocean?”', hiddenSkill: 'Local BC watersheds & water cycle', followUp: 'Spot cedars, ferns, or moss that share this water.' },
    { routine: 'walk', routineLabel: '🌲 Walk', grade: 3, subject: 'Science', sayThis: '“Spot 1 producer (plant), 1 consumer (animal), and 1 decomposer (moss/mushroom)!”', hiddenSkill: 'Ecosystem roles & biodiversity', followUp: 'What happens if there are no decomposers?' },
    { routine: 'bedtime', routineLabel: '🌙 Bedtime', grade: 2, subject: 'ELA', sayThis: '“Pause! What do you predict happens next — and which clue made you guess that?”', hiddenSkill: 'Predicting & using text clues', followUp: 'Check your prediction on the next page!' },
    { routine: 'bedtime', routineLabel: '🌙 Bedtime', grade: 3, subject: 'ELA', sayThis: '“How do you think the sidekick felt during that chapter?”', hiddenSkill: 'Understanding different perspectives', followUp: 'Unlocks empathy AND Grade 3 comprehension!' },
    { routine: 'play', routineLabel: '🎲 Play', grade: 2, subject: 'Math', sayThis: '“How did you figure out 8 + 5? Make 10 first, or a double?”', hiddenSkill: 'Explaining mental math strategies', followUp: 'Ask: “Ooh, I solved it another way — want to hear?”' },
    { routine: 'play', routineLabel: '🎲 Play', grade: 3, subject: 'Math', sayThis: '“My mystery number + 8 = 15 — what’s hiding in my hand?”', hiddenSkill: 'One-step equations with unknowns', followUp: 'Let Vaani make up the next mystery riddle for you!' },
  ],
};

export function getRandomQuest(subject = 'math', grade = 2) {
  const g = grade === 3 ? 3 : 2;

  if (subject === 'math') {
    const mode = pick(['mental', 'coins', 'fractions', 'equations']);
    return MATH_BANKS.generators[mode](g);
  }

  if (subject === 'word') {
    const mode = pick(['words', 'story']);
    if (mode === 'story') {
      const stories = ELA_DATA.microStories.filter((s) => s.grade === g);
      const st = pick(stories.length ? stories : ELA_DATA.microStories);
      return {
        subject: 'word',
        grade: st.grade,
        badge: '📖 Story Detective',
        title: st.title,
        story: st.text,
        prompt: st.question,
        options: shuffle(st.options),
        answer: st.answer,
        hint: 'Re-read the story clue carefully!',
        why: st.why,
      };
    }
    const pool = g === 3 ? ELA_DATA.wordAffixesGr3 : ELA_DATA.wordFamiliesGr2;
    const item = pick(pool);
    return {
      subject: 'word',
      grade: g,
      badge: g === 3 ? '🔤 Prefix & Suffix' : '🔤 Word Family',
      title: 'Whispering Woods Scroll',
      prompt: item.prompt,
      options: shuffle(item.options),
      answer: item.answer,
      hint: item.hint,
      why: `Yes! "${item.answer}" completes the sentence perfectly.`,
    };
  }

  if (subject === 'science') {
    const mode = pick(g === 3 ? ['lifecycle', 'matter', 'forces', 'water', 'thermal'] : ['lifecycle', 'matter', 'forces', 'water']);
    if (mode === 'lifecycle') {
      const animal = pick(SCIENCE_DATA.lifeCycles);
      return {
        subject: 'science',
        grade: g,
        badge: `${animal.icon} Life Cycles`,
        title: animal.name,
        prompt: `How does BC classify the ${animal.name} (${animal.stages.join(' → ')})?`,
        options: shuffle(['metamorphic', 'non-metamorphic']),
        answer: animal.type,
        hint: 'Does it completely transform body shape, or grow bigger in similar stages?',
        why: `${animal.explanation} ${animal.fpplNote}`,
      };
    }
    if (mode === 'matter') {
      const ch = pick(SCIENCE_DATA.materialChanges);
      return {
        subject: 'science',
        grade: g,
        badge: `${ch.icon} Matter Lab`,
        title: 'Physical or Chemical?',
        prompt: `"${ch.item}" — is this a physical or chemical change?`,
        options: shuffle(['physical', 'chemical']),
        answer: ch.answer,
        hint: 'Is a brand-new substance created that you cannot easily reverse?',
        why: ch.why,
      };
    }
    if (mode === 'forces') {
      const fc = pick(SCIENCE_DATA.forcesChallenges);
      return {
        subject: 'science',
        grade: g,
        badge: `${fc.icon} Forces`,
        title: 'Contact or At-a-Distance?',
        prompt: `"${fc.item}" — what kind of force is this?`,
        options: shuffle(['contact', 'distance']),
        answer: fc.answer,
        hint: 'Does it push or pull by touching directly, or across empty space?',
        why: fc.why,
      };
    }
    if (mode === 'thermal') {
      const th = pick(SCIENCE_DATA.thermalChallenges);
      return {
        subject: 'science',
        grade: 3,
        badge: '🔥 Thermal Energy',
        title: 'Heat Detective',
        prompt: th.q,
        options: shuffle(th.opts),
        answer: th.ans,
        hint: 'Conduction = touch, Convection = swirling fluid/air, Radiation = invisible waves.',
        why: th.why,
      };
    }
    const wq = pick(SCIENCE_DATA.waterQuiz);
    return {
      subject: 'science',
      grade: g,
      badge: '💧 Water Cycle',
      title: 'BC Watershed Quiz',
      prompt: wq.q,
      options: shuffle(wq.opts),
      answer: wq.ans,
      hint: 'Picture how water moves from oceans to clouds to mountains!',
      why: wq.why,
    };
  }

  // world (Social Studies + Indigenous Innovations + ADST)
  const mode = pick(['region', 'indigenous', 'adst']);
  if (mode === 'region') {
    const rq = pick(WORLD_DATA.regionQuiz);
    return {
      subject: 'world',
      grade: g,
      badge: '🗺️ Canada Regions',
      title: 'Aurora Postcard',
      prompt: rq.q,
      options: shuffle(rq.opts),
      answer: rq.ans,
      hint: 'Think about the landforms and wildlife in each Canadian region.',
      why: `That’s ${rq.ans}!`,
    };
  }
  if (mode === 'indigenous') {
    const iq = pick(WORLD_DATA.indigenousQuiz);
    return {
      subject: 'world',
      grade: g,
      badge: '🛶 Indigenous Innovations',
      title: 'Wisdom of the Land',
      prompt: iq.q,
      options: shuffle(iq.opts),
      answer: iq.ans,
      hint: 'Each innovation solves a real challenge with respect for the land.',
      why: `Correct! ${iq.ans} shows ingenious design.`,
    };
  }
  const ad = pick(WORLD_DATA.adstChallenges);
  return {
    subject: 'world',
    grade: g,
    badge: `${ad.icon} ADST Design`,
    title: ad.title,
    prompt: `${ad.goal} Which design works best?`,
    options: shuffle(ad.options.map((o) => o.label)),
    answer: ad.options.find((o) => o.good).label,
    hint: 'Think like an engineer: which materials stay strong, dry, or warm?',
    why: ad.options.find((o) => o.good).result,
  };
}
