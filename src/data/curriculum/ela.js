/* =====================================================================
   BC Grade 2 & Grade 3 English Language Arts — 5 Full Curriculum Units
   Phonics, Affixes, Grammar/Canadian Spelling, 12 Micro-Stories & Poetry
   ===================================================================== */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickLeastRecent(items, getKey, recentRankMap = null) {
  if (!Array.isArray(items) || items.length === 0) return null;
  if (!recentRankMap || recentRankMap.size === 0) return pick(items);
  const unseen = items.filter((it) => !recentRankMap.has(getKey(it)));
  if (unseen.length > 0) return pick(unseen);
  const sorted = [...items].sort(
    (a, b) => (recentRankMap.get(getKey(a)) ?? -1) - (recentRankMap.get(getKey(b)) ?? -1)
  );
  const poolSize = Math.max(1, Math.min(2, Math.ceil(sorted.length * 0.25)));
  return sorted[Math.floor(Math.random() * poolSize)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const ELA_TOPICS = [
  { id: 'ela_phonics', subject: 'word', emoji: '🔤', name: 'Phonics, Word Families & Homophones', grades: '2–3', bigIdea: 'Digraphs, silent letters, vowel teams, word families & sound-alike homophones.' },
  { id: 'ela_affixes', subject: 'word', emoji: '🧩', name: 'Prefixes, Suffixes & Vocabulary', grades: '2–3', bigIdea: 're-/un-/pre-/dis-, -ful/-less/-ly, compound words, synonyms & antonyms.' },
  { id: 'ela_grammar', subject: 'word', emoji: '✏️', name: 'Grammar, Sentences & Canadian Spelling', grades: '2–3', bigIdea: 'Parts of speech, contractions, punctuation, Canadian spelling & compound/complex sentences.' },
  { id: 'ela_stories', subject: 'word', emoji: '📖', name: 'Story Comprehension & Perspectives', grades: '2–3', bigIdea: 'Setting, clues, predicting, main idea, fact vs opinion & different character viewpoints.' },
  { id: 'ela_poetry_oral', subject: 'word', emoji: '🎵', name: 'Poetry, Figurative Language & Oral Stories', grades: '2–3', bigIdea: 'Rhyme, alliteration, onomatopoeia, similes & expressive reading.' },
];

export const ELA_DATA = {
  phonics: [
    { g: 2, prompt: 'Pick the word that rhymes with "light": "The unicorn’s horn shone ___ in the winter sky."', options: ['bright', 'boat', 'bake', 'band'], answer: 'bright', hint: 'Look for the -ight word family!' },
    { g: 2, prompt: 'Pick the -ound word: "The lost golden horseshoe was ___ near the waterfall."', options: ['found', 'fast', 'fold', 'fawn'], answer: 'found', hint: 'Same ending as round and sound.' },
    { g: 2, prompt: 'Pick the -ake word: "Starlight watched a rainbow shimmer on the ___."', options: ['lake', 'lock', 'lamp', 'leaf'], answer: 'lake', hint: 'Same ending as cake and make.' },
    { g: 2, prompt: 'Pick the "sh-" word: "Slip into your warm ___ before walking through the snow."', options: ['shoes', 'sled', 'scarf', 'sock'], answer: 'shoes', hint: 'Listen for the quiet "sh" digraph.' },
    { g: 2, prompt: 'Pick the -oat word: "The tiny cedar ___ floated calmly to Unicorn Island."', options: ['boat', 'bell', 'book', 'bird'], answer: 'boat', hint: 'Same ending as coat and goat.' },
    { g: 2, prompt: 'Which word has a SILENT "k"?', options: ['knight', 'kite', 'kitten', 'kick'], answer: 'knight', hint: 'You only hear the "n" sound at the start!' },
    { g: 2, prompt: 'Which word has the "ch-" digraph?', options: ['cherry', 'cat', 'cake', 'cloud'], answer: 'cherry', hint: 'Like chair and cheese!' },
    { g: 2, prompt: 'Pick the word that rhymes with "snow": "We watched the cold wind ___."', options: ['blow', 'barn', 'blue', 'boat'], answer: 'blow', hint: 'Same -ow ending as glow and slow!' },
    { g: 2, prompt: 'Pick the word with the "th-" digraph: "She wore a ___ wool scarf."', options: ['thick', 'tent', 'tree', 'tiny'], answer: 'thick', hint: 'Listen for the soft "th" sound!' },
    { g: 2, prompt: 'Pick the -eep word: "The baby foal fell fast ___."', options: ['asleep', 'apple', 'about', 'acorn'], answer: 'asleep', hint: 'Same ending as keep and sheep!' },
    { g: 2, prompt: 'Pick the -ing word: "The birds began to ___ in the spruce tree."', options: ['sing', 'sand', 'sled', 'sock'], answer: 'sing', hint: 'Same ending as ring and wing!' },
    { g: 2, prompt: 'Which word has a SILENT "b" at the end?', options: ['lamb', 'lamp', 'lake', 'leaf'], answer: 'lamb', hint: 'Say it aloud — you only hear the "m"!' },
    { g: 2, prompt: 'Pick the vowel-team word with the long /ee/ sound:', options: ['green', 'grin', 'grab', 'grass'], answer: 'green', hint: 'Double "ee" says its name!' },
    { g: 2, prompt: 'Which word rhymes with "star"?', options: ['far', 'fan', 'fog', 'fun'], answer: 'far', hint: 'Look for the -ar word family!' },
    { g: 3, prompt: 'Pick the right homophone: "We rode down to the ___ to watch the waves."', options: ['sea', 'see'], answer: 'sea', hint: 'Which one means ocean water?' },
    { g: 3, prompt: 'Pick the right homophone: "The kids hung ___ winter mittens by the hearth."', options: ['their', 'there', 'they’re'], answer: 'their', hint: 'Which one shows ownership (belongs to them)?' },
    { g: 3, prompt: 'Pick the right homophone: "I picked ___ sparkly apples for Starlight."', options: ['two', 'to', 'too'], answer: 'two', hint: 'Which one is the number 2?' },
    { g: 3, prompt: 'Which word has a silent "w" at the start?', options: ['write', 'wind', 'warm', 'wing'], answer: 'write', hint: 'Say it out loud — it sounds like "right"!' },
    { g: 3, prompt: 'Which word has the "ph" sound like /f/?', options: ['dolphin', 'pencil', 'happy', 'paper'], answer: 'dolphin', hint: 'Same sound as phone and photo!' },
    { g: 3, prompt: 'Pick the right homophone: "The tall ___ tree swayed in the breeze."', options: ['fir', 'fur'], answer: 'fir', hint: 'Which one is an evergreen tree in BC?' },
    { g: 3, prompt: 'Pick the right homophone: "Can you ___ the bells ringing in the glade?"', options: ['hear', 'here'], answer: 'hear', hint: 'Which one has the word "ear" inside it?' },
    { g: 3, prompt: 'Pick the right homophone: "She gave a shiny apple ___ her friend."', options: ['to', 'too', 'two'], answer: 'to', hint: 'Which one shows direction toward someone?' },
    { g: 3, prompt: 'Which word has a silent "g" at the start?', options: ['gnome', 'goat', 'gold', 'glow'], answer: 'gnome', hint: 'Say it out loud — you hear only the /n/!' },
  ],
  affixes: [
    { g: 2, prompt: 'Which two words make the compound word "snowflake"?', options: ['snow + flake', 'sun + flake', 'snow + lake', 'ice + flake'], answer: 'snow + flake', hint: 'Split it right down the middle!' },
    { g: 2, prompt: 'Which word is an ANTONYM (opposite) of "freezing"?', options: ['boiling', 'chilly', 'frosty', 'icy'], answer: 'boiling', hint: 'Opposite of very cold!' },
    { g: 2, prompt: 'Which word is a SYNONYM (means almost the same) for "happy"?', options: ['joyful', 'grumpy', 'sleepy', 'tired'], answer: 'joyful', hint: 'Both describe feeling glad!' },
    { g: 2, prompt: 'Suffix "-ful" means FULL OF. What does "helpful" mean?', options: ['full of help', 'without help', 'help again', 'tiny help'], answer: 'full of help', hint: 'Think of cheerful and thankful.' },
    { g: 2, prompt: 'Which two words make the compound word "rainbow"?', options: ['rain + bow', 'ray + bow', 'rain + snow', 'red + bow'], answer: 'rain + bow', hint: 'Split it right in the middle!' },
    { g: 2, prompt: 'Which two words make the compound word "sunshine"?', options: ['sun + shine', 'sky + shine', 'sun + line', 'star + shine'], answer: 'sun + shine', hint: 'Two bright weather words joined!' },
    { g: 2, prompt: 'Which word is an ANTONYM (opposite) of "whisper"?', options: ['shout', 'tiptoe', 'murmur', 'smile'], answer: 'shout', hint: 'Opposite of very quiet!' },
    { g: 2, prompt: 'Which word is a SYNONYM (almost the same) for "gigantic"?', options: ['huge', 'tiny', 'narrow', 'quiet'], answer: 'huge', hint: 'Both mean very big!' },
    { g: 2, prompt: 'Which word is an ANTONYM (opposite) of "ancient"?', options: ['brand-new', 'old', 'rusty', 'dusty'], answer: 'brand-new', hint: 'Opposite of very old!' },
    { g: 2, prompt: 'Suffix "-ful" means FULL OF. What does "cheerful" mean?', options: ['full of cheer', 'without cheer', 'cheer before', 'not cheering'], answer: 'full of cheer', hint: 'Think of a big sunny smile!' },
    { g: 3, prompt: 'Prefix "re-" means AGAIN. What does "rebuild" mean?', options: ['build again', 'never build', 'build too fast', 'before building'], answer: 'build again', hint: 're- + build = ?' },
    { g: 3, prompt: 'Prefix "un-" means NOT. What does "unhappy" mean?', options: ['not happy', 'very happy', 'happy again', 'happy later'], answer: 'not happy', hint: 'un- flips a word to its opposite.' },
    { g: 3, prompt: 'Prefix "pre-" means BEFORE. What does "preview" mean?', options: ['look before', 'look after', 'stop looking', 'look sadly'], answer: 'look before', hint: 'pre- happens before the main event!' },
    { g: 3, prompt: 'Prefix "dis-" means NOT or OPPOSITE. What does "disappear" mean?', options: ['stop being seen', 'appear twice', 'appear loudly', 'stay visible'], answer: 'stop being seen', hint: 'dis- + appear flips it!' },
    { g: 3, prompt: 'Suffix "-less" means WITHOUT. What does "fearless" mean?', options: ['without fear', 'full of fear', 'tiny fear', 'fear before'], answer: 'without fear', hint: '-less means none!' },
    { g: 3, prompt: 'Suffix "-ly" tells HOW. Pick the word meaning "in a gentle way":', options: ['gently', 'gentler', 'gentleful', 'ungentle'], answer: 'gently', hint: 'Add -ly to describe an action.' },
    { g: 3, prompt: 'How many syllables are in the word "wonderful"?', options: ['3 (won-der-ful)', '2', '4', '1'], answer: '3 (won-der-ful)', hint: 'Clap the beats: won-der-ful!' },
    { g: 3, prompt: 'Prefix "mis-" means WRONGLY. What does "misspell" mean?', options: ['spell wrongly', 'spell twice', 'never spell', 'spell loudly'], answer: 'spell wrongly', hint: 'mis- + spell = a spelling mistake!' },
    { g: 3, prompt: 'Prefix "re-" means AGAIN. What does "reread" mean?', options: ['read again', 'stop reading', 'read before', 'read quickly'], answer: 'read again', hint: 're- + read = ?' },
    { g: 3, prompt: 'Suffix "-less" means WITHOUT. What does "cloudless" mean?', options: ['without clouds', 'full of clouds', 'two clouds', 'stormy sky'], answer: 'without clouds', hint: 'A clear sunny blue sky!' },
    { g: 3, prompt: 'How many syllables are in "butterfly"?', options: ['3 (but-ter-fly)', '2', '4', '1'], answer: '3 (but-ter-fly)', hint: 'Clap the beats: but-ter-fly!' },
  ],
  grammar: [
    { g: 2, prompt: 'Join the compound sentence: "It snowed all night, ___ we wore our warm boots."', options: ['so', 'or', 'if', 'at'], answer: 'so', hint: 'Which word shows a result?' },
    { g: 2, prompt: 'Join the compound sentence: "Aurora loves flying, ___ her hooves get chilly fast."', options: ['but', 'so', 'an', 'in'], answer: 'but', hint: 'Which word connects two different ideas?' },
    { g: 2, prompt: 'Join the compound sentence: "We fed the unicorns apples ___ read a story."', options: ['and', 'but', 'or', 'no'], answer: 'and', hint: 'Which word adds two happy ideas together?' },
    { g: 2, prompt: 'Which word is a VERB (action word)?', options: ['gallop', 'blue', 'fluffy', 'cabin'], answer: 'gallop', hint: 'Which one is something you can DO?' },
    { g: 2, prompt: 'Which punctuation belongs at the end of: "Where did the rainbow go___"', options: ['?', '.', '!', ','], answer: '?', hint: 'It is asking a question!' },
    { g: 2, prompt: 'Pick the Canadian spelling:', options: ['colour', 'color'], answer: 'colour', hint: 'In Canada, we add a "u"!' },
    { g: 2, prompt: 'Which word is a NOUN (person, place, or thing)?', options: ['stable', 'sparkly', 'gallop', 'quickly'], answer: 'stable', hint: 'A noun names something you can visit or touch!' },
    { g: 2, prompt: 'Which punctuation belongs at the end of: "Watch out for that shooting star___"', options: ['!', '?', ',', ';'], answer: '!', hint: 'It shows big excitement!' },
    { g: 2, prompt: 'Pick the past tense of the verb "jump":', options: ['jumped', 'jumping', 'jumps', 'jumpy'], answer: 'jumped', hint: 'Add -ed to show it already happened!' },
    { g: 2, prompt: 'Which word should start with a CAPITAL letter?', options: ['victoria (city name)', 'apple', 'scarf', 'meadow'], answer: 'victoria (city name)', hint: 'Proper nouns like cities and names always get a capital!' },
    { g: 2, prompt: 'Pick the plural (more than one) of "bunny":', options: ['bunnies', 'bunnys', 'bunnyes', 'bunni'], answer: 'bunnies', hint: 'Change y to i and add -es!' },
    { g: 2, prompt: 'Pick the Canadian spelling for someone living next door:', options: ['neighbour', 'neighbor'], answer: 'neighbour', hint: 'Canadian spelling keeps the "u"!' },
    { g: 3, prompt: 'Pick the complex connector: "The salmon swim upriver ___ they need calm gravel for eggs."', options: ['because', 'unless', 'before', 'until'], answer: 'because', hint: 'Which word explains the REASON why?' },
    { g: 3, prompt: 'Pick the complex connector: "___ it was foggy, Starlight found the path."', options: ['Although', 'Because', 'Then', 'So'], answer: 'Although', hint: 'Shows a surprising contrast right at the start.' },
    { g: 3, prompt: 'Which word is the correct contraction for "do not"?', options: ['don’t', 'do’nt', 'dont’', 'donot’'], answer: 'don’t', hint: 'The apostrophe replaces the missing "o"!' },
    { g: 3, prompt: 'Which word in "The sparkly unicorn danced gracefully" is an ADJECTIVE?', options: ['sparkly', 'danced', 'gracefully', 'unicorn'], answer: 'sparkly', hint: 'Adjectives describe a noun!' },
    { g: 3, prompt: 'Pick the Canadian spelling for "your most loved":', options: ['favourite', 'favorite'], answer: 'favourite', hint: 'Canadian spelling keeps the "u"!' },
    { g: 3, prompt: 'Which sentence uses quotation marks correctly?', options: ['“Let’s ride!” said Vaani.', 'Let’s ride! “said Vaani.”', '“Let’s ride! said Vaani.', 'Let’s “ride!” said Vaani.'], answer: '“Let’s ride!” said Vaani.', hint: 'Quotation marks hug ONLY the exact words spoken!' },
    { g: 3, prompt: 'Which word is the correct contraction for "we are"?', options: ['we’re', 'were', 'we’ar', 'w’ere'], answer: 'we’re', hint: 'The apostrophe replaces the missing "a"!' },
    { g: 3, prompt: 'Which word in "The unicorn galloped swiftly" is an ADVERB?', options: ['swiftly', 'unicorn', 'galloped', 'the'], answer: 'swiftly', hint: 'Adverbs often end in -ly and tell HOW!' },
    { g: 3, prompt: 'Pick the Canadian spelling for the middle of a circle:', options: ['centre', 'center'], answer: 'centre', hint: 'In Canada, we spell it -re!' },
    { g: 3, prompt: 'Which word is the correct contraction for "it is"?', options: ['it’s', 'its', 'i’ts', 'its’'], answer: 'it’s', hint: 'The apostrophe replaces the missing "i" in "is"!' },
    { g: 3, prompt: 'Pick the plural (more than one) of "leaf":', options: ['leaves', 'leafs', 'leafes', 'leavs'], answer: 'leaves', hint: 'Many words ending in -f switch to -ves!' },
  ],
  microStories: [
    {
      grade: 2, title: 'The Missing Rainbow Saddle',
      text: 'One crisp morning on Unicorn Island, Starlight trotted into the stables and gasped. Her sparkly rainbow saddle was gone! She spotted glittering pink hoofprints leading right toward the cedar porch. Sure enough, baby foal Sprinkle had tucked the saddle onto a bench as a super-soft pillow for her nap.',
      question: 'What clue helped Starlight find her rainbow saddle?',
      options: ['Glittering pink hoofprints leading to the porch', 'A loud storm cloud rolled in', 'An eagle flew over the ocean', 'The saddle was floating in a cup'],
      answer: 'Glittering pink hoofprints leading to the porch',
      why: 'Good detectives look for clues right inside the story!',
    },
    {
      grade: 2, title: 'The Missing Mitten',
      text: 'Amira stepped outside her cabin after a fresh snowfall. She pulled on her red toque and green jacket, then noticed one mitten was missing! She spotted tiny paw prints leading toward the porch swing. Sure enough, her puppy had tucked the warm wool mitten behind a pillow for a cozy nap.',
      question: 'What clue helped Amira find her missing mitten?',
      options: ['Tiny paw prints leading to the porch swing', 'A neighbour rang the doorbell', 'The mitten was floating in a puddle', 'An owl dropped it from a tree'],
      answer: 'Tiny paw prints leading to the porch swing',
      why: 'Story details tell us what happened step by step!',
    },
    {
      grade: 2, title: 'Raincoat Day in Tofino',
      text: 'In Tofino, winter brings singing rain! Leo zipped his yellow raincoat and stepped onto the misty beach. He counted seven shiny driftwood logs and spotted a bald eagle perched high in a Sitka spruce.',
      question: 'What is the main setting of this story?',
      options: ['A misty, rainy beach in Tofino', 'A hot desert canyon', 'A busy downtown subway', 'A frozen Arctic igloo'],
      answer: 'A misty, rainy beach in Tofino',
      why: 'The setting tells us WHERE and WHEN a story happens.',
    },
    {
      grade: 2, title: 'The Sleepy Bear Cub',
      text: 'In late autumn, little bear cub Koda yawned three huge yawns. He nibbled sweet berries, lined his hollow cedar den with soft moss, and curled into a fuzzy ball as the first snowflakes drifted down.',
      question: 'What do you predict Koda will do next?',
      options: ['Sleep warmly through winter (hibernate)', 'Buy a surfboard at the beach', 'Climb into a helicopter', 'Plant tomatoes in the snow'],
      answer: 'Sleep warmly through winter (hibernate)',
      why: 'Using story clues helps us make smart predictions!',
    },
    {
      grade: 2, title: 'Sharing the Cocoa',
      text: 'Maya poured two mugs of hot cocoa, then noticed her friend Sam shivered without gloves. Maya lent Sam her spare wool scarf and slid the warmer mug across the table. Sam smiled widely.',
      question: 'What word BEST describes Maya?',
      options: ['Kind and thoughtful', 'Sleepy', 'Angry', 'Forgetful'],
      answer: 'Kind and thoughtful',
      why: 'A character’s actions show us what they are like inside!',
    },
    {
      grade: 2, title: 'First the Seed',
      text: 'First, Jonah dug a tiny hole in damp soil. Next, he dropped a pumpkin seed inside and patted the dirt gently. Finally, he watered it in the sunshine. Weeks later, a bright green sprout peeked out!',
      question: 'What did Jonah do RIGHT BEFORE watering the seed?',
      options: ['Dropped the seed and patted the dirt', 'Ate a pumpkin pie', 'Built a snowman', 'Picked a huge orange pumpkin'],
      answer: 'Dropped the seed and patted the dirt',
      why: 'Time words (First, Next, Finally) help us sequence events!',
    },
    {
      grade: 3, title: 'Two Views of the Crystal Apple',
      text: 'On Unicorn Island, Aurora spotted one last glowing Starlight Apple hanging high on a snowy branch. "Yay, a snack for my flight!" she neighed happily. Below, tiny Maple frowned. "My wings aren’t grown yet! How can I reach?" Aurora smiled, plucked the apple gently, and cut it into two exact halves to share.',
      question: 'How was Maple’s perspective different from Aurora’s?',
      options: ['Maple felt left out because she could not fly up to reach the apple', 'Maple did not like apples', 'Aurora wanted to hide the apple', 'Both unicorns were asleep'],
      answer: 'Maple felt left out because she could not fly up to reach the apple',
      why: 'Grade 3 readers notice how characters see the same moment differently!',
    },
    {
      grade: 3, title: 'The Bentwood Story Box',
      text: 'Elder Margaret showed the class a smooth red-cedar bentwood box made without a single metal nail. Steam softens one plank so it bends into four crisp corners. "Our ancestors designed things to last for generations and respect the cedar tree," she said.',
      question: 'What is the main idea of Elder Margaret’s lesson?',
      options: ['Careful steaming lets cedar last for generations', 'Cedar boxes need metal nails', 'Trees cannot bend when warmed', 'Boxes were only used in summer'],
      answer: 'Careful steaming lets cedar last for generations',
      why: 'The main idea captures the big message while details support it!',
    },
    {
      grade: 3, title: 'Orcas of the Salish Sea',
      text: 'Orcas live in tight family pods led by wise grandmothers. They use clicks and whistles called echolocation to navigate misty waters and locate salmon. Each pod even has its own unique family calls!',
      question: 'Which statement is a FACT from this passage?',
      options: ['Orcas use clicks and whistles called echolocation', 'Orcas are the prettiest animals ever', 'Blue whales are cooler than orcas', 'Every salmon loves jazz music'],
      answer: 'Orcas use clicks and whistles called echolocation',
      why: 'A fact can be proved true; an opinion tells what someone thinks or feels!',
    },
    {
      grade: 3, title: 'The Foggy Ferry',
      text: 'Thick grey fog wrapped around the ferry heading to Vancouver Island. Captain Lee checked the radar screen calmly while passengers watched seagulls glide beside the railing. Ten minutes later, the lighthouse beam glowed warm gold ahead.',
      question: 'What can you infer about Captain Lee?',
      options: ['She stayed calm and relied on tools to navigate safely', 'She forgot where the island was', 'She swam beside the seagulls', 'She turned off all the lights'],
      answer: 'She stayed calm and relied on tools to navigate safely',
      why: 'Inferring combines text clues with what you already know!',
    },
    {
      grade: 3, title: 'Tide Pool Explorers',
      text: 'At low tide, Nina knelt carefully beside a rocky pool. "Look, purple sea stars and tiny hermit crabs!" she whispered. Her brother reminded her, "Look with gentle eyes — put every wet rock back exactly where we found it so the creatures stay safe."',
      question: 'Why should Nina put the rocks back gently?',
      options: ['Because tiny sea creatures need those rocks as their home', 'To hide treasures from eagles', 'To make the ocean dry up', 'So boats can drive over them'],
      answer: 'Because tiny sea creatures need those rocks as their home',
      why: 'Good readers understand why characters make caring choices!',
    },
    {
      grade: 3, title: 'The Science Fair Bridge',
      text: 'Priya’s first spaghetti bridge snapped under two coins. Instead of quitting, she studied triangle braces and tested a second design. Her triangle bridge held fourteen coins! Priya cheered, "Mistakes are just clues!"',
      question: 'What is the theme (life lesson) of Priya’s story?',
      options: ['Trying again and learning from mistakes leads to success', 'Bridges should never be tested', 'First tries are always perfect', 'Coins are too heavy for science'],
      answer: 'Trying again and learning from mistakes leads to success',
      why: 'Theme is the big lesson a story leaves with the reader!',
    },
  ],
  poetryOral: [
    { g: 2, prompt: 'Which phrase is an example of ALLITERATION (same starting sound)?', options: ['“Seven silky snowflakes swirled”', '“The sky is blue today”', '“I ate an apple”', '“Unicorns sleep at night”'], answer: '“Seven silky snowflakes swirled”', hint: 'Listen to the repeated "s" sound!' },
    { g: 2, prompt: 'Which word is ONOMATOPOEIA (a sound word)?', options: ['SPLASH!', 'chair', 'yellow', 'table'], answer: 'SPLASH!', hint: 'Which word sounds like the noise it makes?' },
    { g: 2, prompt: 'When reading a poem aloud with an exclamation mark (!), how should your voice sound?', options: ['Excited and expressive', 'Whispering in monotone', 'Super sleepy', 'Silent'], answer: 'Excited and expressive', hint: 'Punctuation gives clues for reading expression!' },
    { g: 2, prompt: 'Which pair of words RHYMES?', options: ['glow / snow', 'hat / hut', 'sun / sad', 'blue / black'], answer: 'glow / snow', hint: 'Listen for matching ending sounds!' },
    { g: 2, prompt: 'Which word is a sound word (onomatopoeia) for rain hitting a roof?', options: ['PITTER-PATTER!', 'pillow', 'blanket', 'window'], answer: 'PITTER-PATTER!', hint: 'Say it out loud — it sounds like raindrops!' },
    { g: 2, prompt: 'Which line uses ALLITERATION?', options: ['“Bouncing blue butterflies buzzed”', '“I saw a butterfly”', '“The sky looks nice”', '“We walked home”'], answer: '“Bouncing blue butterflies buzzed”', hint: 'Listen to the repeating "b" sound!' },
    { g: 2, prompt: 'Why do poets often read poems slowly and clearly?', options: ['So listeners can picture every word and feel the beat', 'So nobody hears the rhymes', 'To skip the ending', 'Only to finish faster'], answer: 'So listeners can picture every word and feel the beat', hint: 'Expression brings poems to life!' },
    { g: 3, prompt: 'Which sentence is a SIMILE (comparing two things with "like" or "as")?', options: ['“Her mane shone like a golden sunrise.”', '“Her mane is gold.”', '“She ran quickly.”', '“The snow fell down.”'], answer: '“Her mane shone like a golden sunrise.”', hint: 'Look for the clue words "like" or "as"!' },
    { g: 3, prompt: 'Why do poets repeat a rhythm or chorus in a poem?', options: ['To create musical flow and highlight a feeling or image', 'Because they forgot new words', 'To make the page heavier', 'Only for spelling tests'], answer: 'To create musical flow and highlight a feeling or image', hint: 'Think about songs you love to sing!' },
    { g: 3, prompt: 'Which of these is a respectful way to listen during oral storytelling?', options: ['Eyes on the speaker, calm body, and listening for meaning', 'Interrupting every sentence', 'Looking away the whole time', 'Talking over the storyteller'], answer: 'Eyes on the speaker, calm body, and listening for meaning', hint: 'Oral stories pass wisdom across generations!' },
    { g: 3, prompt: 'Which sentence is a SIMILE using "as"?', options: ['“The lake was as smooth as glass.”', '“The lake is very big.”', '“We paddled a canoe.”', '“Waves splashed us.”'], answer: '“The lake was as smooth as glass.”', hint: 'Look for "as ___ as ___"!' },
    { g: 3, prompt: 'What is a STANZA in a poem?', options: ['A group of lines stacked together like a poem paragraph', 'The title at the very top', 'A punctuation mark', 'A single rhyme'], answer: 'A group of lines stacked together like a poem paragraph', hint: 'Poems are divided into neat groups of lines!' },
    { g: 3, prompt: '“The wind whispered secrets through the cedars.” Giving human actions to wind is called:', options: ['Personification', 'Alliteration', 'Punctuation', 'Subtraction'], answer: 'Personification', hint: 'It has the word "person" right inside it!' },
    { g: 3, prompt: 'Which phrase shows vivid sensory imagery (helping you FEEL or HEAR the scene)?', options: ['“Crisp snow crunched beneath our warm boots.”', '“We went outside.”', '“There was snow.”', '“It was cold.”'], answer: '“Crisp snow crunched beneath our warm boots.”', hint: 'Which one lets your ears imagine the sound?' },
  ],
};

export function getElaQuest(topicId, grade = 2, recentRankMap = null) {
  const g = grade === 3 ? 3 : 2;
  if (topicId === 'ela_phonics') {
    const pool = ELA_DATA.phonics.filter((i) => i.g <= g);
    const it = pickLeastRecent(pool.length ? pool : ELA_DATA.phonics, (x) => x.prompt, recentRankMap);
    return { subject: 'word', topicId, grade: it.g, badge: '🔤 Phonics & Homophones', title: 'Whispering Woods Scroll', prompt: it.prompt, options: shuffle(it.options), answer: it.answer, hint: it.hint, why: `Yes! "${it.answer}" completes it perfectly.` };
  }
  if (topicId === 'ela_affixes') {
    const pool = ELA_DATA.affixes.filter((i) => i.g <= g);
    const it = pickLeastRecent(pool.length ? pool : ELA_DATA.affixes, (x) => x.prompt, recentRankMap);
    return { subject: 'word', topicId, grade: it.g, badge: '🧩 Prefixes & Vocab', title: 'Word Builder Rune', prompt: it.prompt, options: shuffle(it.options), answer: it.answer, hint: it.hint, why: `Awesome! "${it.answer}" is the right meaning.` };
  }
  if (topicId === 'ela_grammar') {
    const pool = ELA_DATA.grammar.filter((i) => i.g <= g);
    const it = pickLeastRecent(pool.length ? pool : ELA_DATA.grammar, (x) => x.prompt, recentRankMap);
    return { subject: 'word', topicId, grade: it.g, badge: '✏️ Grammar & Spelling', title: 'Storybook Quill Check', prompt: it.prompt, options: shuffle(it.options), answer: it.answer, hint: it.hint, why: `Nice work! "${it.answer}" follows the rule.` };
  }
  if (topicId === 'ela_poetry_oral') {
    const pool = ELA_DATA.poetryOral.filter((i) => i.g <= g);
    const it = pickLeastRecent(pool.length ? pool : ELA_DATA.poetryOral, (x) => x.prompt, recentRankMap);
    return { subject: 'word', topicId, grade: it.g, badge: '🎵 Poetry & Oral Stories', title: 'Fireside Rhyme Circle', prompt: it.prompt, options: shuffle(it.options), answer: it.answer, hint: it.hint, why: `Wonderful listening! "${it.answer}".` };
  }
  // ela_stories
  const pool = ELA_DATA.microStories.filter((s) => s.grade === g);
  const st = pickLeastRecent(pool.length ? pool : ELA_DATA.microStories, (x) => x.question, recentRankMap);
  return {
    subject: 'word', topicId: 'ela_stories', grade: st.grade,
    badge: '📖 Story Detective', title: st.title, story: st.text,
    prompt: st.question, options: shuffle(st.options), answer: st.answer,
    hint: 'Re-read the story clue carefully!', why: st.why,
  };
}
