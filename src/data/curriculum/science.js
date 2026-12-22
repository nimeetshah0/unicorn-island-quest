/* =====================================================================
   BC Grade 2 & Grade 3 Science — 7 Full Curriculum Units
   Life cycles, Biodiversity, Matter, Forces, Water, Thermal & Landforms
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

export const SCIENCE_TOPICS = [
  { id: 'sci_lifecycles', subject: 'science', emoji: '🦋', name: 'Life Cycles & Offspring', grades: '2–3', bigIdea: 'Metamorphic (frog, butterfly) vs non-metamorphic (salmon, bear) & plant cycles.' },
  { id: 'sci_biodiversity', subject: 'science', emoji: '🌲', name: 'Biodiversity & Food Chains', grades: '2–3', bigIdea: 'Producers, consumers, decomposers, pollination & healthy BC ecosystems.' },
  { id: 'sci_matter', subject: 'science', emoji: '🧪', name: 'Matter, States & Changes', grades: '2–3', bigIdea: 'Solids, liquids, gases, properties of materials & physical vs chemical changes.' },
  { id: 'sci_forces', subject: 'science', emoji: '🧲', name: 'Forces & Simple Machines', grades: '2–3', bigIdea: 'Contact vs at-a-distance forces, friction, gravity, magnets & ramps/levers.' },
  { id: 'sci_water', subject: 'science', emoji: '💧', name: 'Water Cycle & Watersheds', grades: '2–3', bigIdea: 'Evaporation, condensation, precipitation, glaciers & conserving BC water.' },
  { id: 'sci_thermal', subject: 'science', emoji: '🔥', name: 'Thermal Energy & Temperature', grades: '2–3', bigIdea: 'Conduction, convection, radiation, insulators & Celsius (°C) temperature.' },
  { id: 'sci_landforms', subject: 'science', emoji: '🏔️', name: 'Landforms, Erosion & Glaciers', grades: '2–3', bigIdea: 'How wind, rivers & glaciers shape BC fjords, valleys, mountains & deltas.' },
];

export const SCIENCE_DATA = {
  lifeCycles: [
    { id: 'salmon', name: 'BC Sockeye Salmon', icon: '🐟', type: 'non-metamorphic', stages: ['Egg', 'Alevin', 'Fry', 'Smolt', 'Adult'], explanation: 'BC classifies salmon as non-metamorphic because they grow bigger through recognizable fish stages!', fpplNote: 'First Peoples along BC rivers care for salmon streams because salmon feed eagles, bears, and forests.' },
    { id: 'frog', name: 'Pacific Tree Frog', icon: '🐸', type: 'metamorphic', stages: ['Eggs', 'Tadpole', 'Froglet', 'Adult Frog'], explanation: 'A frog is METAMORPHIC — it transforms from a water tadpole into an air-breathing frog with legs!', fpplNote: 'Spring chorus frogs remind coastal communities that warmer seasons have arrived.' },
    { id: 'butterfly', name: 'Painted Lady Butterfly', icon: '🦋', type: 'metamorphic', stages: ['Egg', 'Caterpillar', 'Chrysalis', 'Butterfly'], explanation: 'A butterfly is METAMORPHIC — inside the chrysalis it transforms completely into a winged pollinator!', fpplNote: 'Pollinators and wildflowers rely on each other in healthy BC meadows.' },
    { id: 'bear', name: 'BC Black Bear', icon: '🐻', type: 'non-metamorphic', stages: ['Cub', 'Yearling', 'Adult Bear'], explanation: 'A bear is NON-METAMORPHIC — cubs look like smaller versions of their parents!', fpplNote: 'Bears spread berry seeds and bring salmon nutrients into BC forests.' },
    { id: 'dragonfly', name: 'Blue Darner Dragonfly', icon: '🪰', type: 'metamorphic', stages: ['Egg', 'Underwater Nymph', 'Adult Dragonfly'], explanation: 'A dragonfly undergoes metamorphosis from a water-dwelling nymph to a flying adult!', fpplNote: 'Wetlands give dragonflies clean places to grow.' },
    { id: 'eagle', name: 'Bald Eagle', icon: '🦅', type: 'non-metamorphic', stages: ['Egg', 'Eaglet', 'Juvenile', 'Adult Eagle'], explanation: 'An eagle grows larger with similar bird body features — non-metamorphic!', fpplNote: 'Bald eagles are honoured symbols of vision and strength across many BC Nations.' },
  ],
  biodiversity: [
    { q: 'In a BC forest, a Douglas-fir tree makes its own food using sunlight. It is a:', opts: ['Producer', 'Consumer', 'Decomposer', 'Mineral'], ans: 'Producer', why: 'Plants produce their own food using sunlight, water, and air!' },
    { q: 'Mushrooms, worms, and moss break down dead logs into rich soil. They are:', opts: ['Decomposers', 'Producers', 'Clouds', 'Top predators'], ans: 'Decomposers', why: 'Decomposers recycle nutrients right back into healthy forest soil!' },
    { q: 'A black bear eats berries AND salmon. In a food chain, the bear is a:', opts: ['Consumer', 'Producer', 'Decomposer', 'Rock'], ans: 'Consumer', why: 'Animals that eat plants or other animals are consumers!' },
    { q: 'Why are bees, hummingbirds, and butterflies SO important to BC orchards?', opts: ['They pollinate flowers so fruit can grow', 'They carve valleys', 'They freeze lakes', 'They make steel'], ans: 'They pollinate flowers so fruit can grow', why: 'Pollinators help plants reproduce and make apples, berries, and seeds!' },
    { q: 'What does BIODIVERSITY mean in a healthy rainforest?', opts: ['Many different kinds of living things working together', 'Only one kind of tree everywhere', 'Zero insects or fungi', 'Paving over creeks'], ans: 'Many different kinds of living things working together', why: 'High biodiversity makes ecosystems resilient and healthy!' },
    { q: 'How do salmon help giant coastal cedar trees grow?', opts: ['Eagles and bears carry salmon nutrients onto the forest floor', 'Salmon climb up tree trunks', 'Salmon paint the bark', 'Trees drink salt water directly'], ans: 'Eagles and bears carry salmon nutrients onto the forest floor', why: 'Everything in a BC watershed is deeply interconnected!' },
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
    { item: 'An iron nail rusting in winter rain', icon: '🌧️', answer: 'chemical', why: 'Rust is a brand new reddish-brown substance!' },
    { item: 'Chopping a crisp red apple into slices', icon: '🍎', answer: 'physical', why: 'Smaller pieces, still the exact same apple!' },
  ],
  matterExtra: [
    { q: 'In which state of matter are particles packed tightly and vibrating in place?', opts: ['Solid (like ice)', 'Liquid (like juice)', 'Gas (like steam)', 'Rainbow'], ans: 'Solid (like ice)', why: 'Solids keep their shape because particles hold tightly together!' },
    { q: 'Which state of matter spreads out to fill ANY size room or balloon?', opts: ['Gas (like air)', 'Solid (like rock)', 'Liquid (like milk)', 'Brick'], ans: 'Gas (like air)', why: 'Gas particles zip around freely with lots of space!' },
    { q: 'Which property makes rubber rain boots great for Vancouver puddles?', opts: ['Waterproof', 'Absorbent (soaks water)', 'Magnetic', 'Edible'], ans: 'Waterproof', why: 'Waterproof materials block water from soaking through!' },
  ],
  forcesChallenges: [
    { item: 'Pushing a friend on a toboggan', icon: '🛷', answer: 'contact', why: 'Your hands touch the sled directly — that is a contact force!' },
    { item: 'A magnet pulling a paperclip', icon: '🧲', answer: 'distance', why: 'Magnetism pulls without touching — an at-a-distance force!' },
    { item: 'Static electricity lifting your hair', icon: '🧢', answer: 'distance', why: 'Static electric force works through the air without touching!' },
    { item: 'Gravity pulling snowflakes down', icon: '❄️', answer: 'distance', why: 'Earth’s gravity pulls everything downward from a distance!' },
    { item: 'Zipping up your winter coat', icon: '🧥', answer: 'contact', why: 'Your fingers physically pull the zipper teeth together!' },
    { item: 'Friction slowing boots on sand', icon: '🥾', answer: 'contact', why: 'Friction happens where two surfaces rub together!' },
    { item: 'Two kids push a box with EQUAL force from opposite sides. What happens?', icon: '⚖️', opts: ['It stays still (balanced forces)', 'It flies to Mars', 'It turns into ice', 'It shrinks'], ans: 'It stays still (balanced forces)', why: 'Balanced forces cancel each other out!' },
    { item: 'Which simple machine makes lifting a heavy crate onto a cabin porch easier?', icon: '📐', opts: ['A ramp (inclined plane)', 'A flat rug', 'A balloon', 'A mirror'], ans: 'A ramp (inclined plane)', why: 'A ramp spreads the work out over a gentler distance!' },
  ],
  waterQuiz: [
    { q: 'What gives the water cycle the energy to keep moving?', opts: ['The Sun', 'Flashlights', 'Snow shovels', 'Traffic lights'], ans: 'The Sun', why: 'The Sun heats liquid water so it evaporates upward!' },
    { q: 'When invisible water vapour cools to form clouds, that is:', opts: ['Condensation', 'Melting', 'Friction', 'Magnetism'], ans: 'Condensation', why: 'Gas cooling into tiny liquid droplets makes clouds!' },
    { q: 'Rain, snow, sleet, and hail falling from clouds are:', opts: ['Precipitation', 'Evaporation', 'Conduction', 'Erosion'], ans: 'Precipitation', why: 'Think "P" for pouring down from clouds!' },
    { q: 'Which habit helps save clean BC watershed water?', opts: ['Turn off the tap while brushing', 'Leave hoses running', 'Drop litter in drains', 'Take extra-long hot showers'], ans: 'Turn off the tap while brushing', why: 'Small habits save dozens of litres every week!' },
    { q: 'When warm sunlight turns puddle water into invisible vapour, that is:', opts: ['Evaporation', 'Freezing', 'Precipitation', 'Gravity'], ans: 'Evaporation', why: 'Liquid → gas rising into the sky is evaporation!' },
    { q: 'Why does mountain snowpack matter to BC communities in summer?', opts: ['Slowly melting snow fills rivers and drinking reservoirs', 'It blocks the ocean', 'It turns into gold', 'It stops wind forever'], ans: 'Slowly melting snow fills rivers and drinking reservoirs', why: 'BC’s snowpack acts like a giant natural water tower!' },
  ],
  thermalChallenges: [
    { q: 'Warm cocoa mug heats your hands straight through your skin:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Conduction', why: 'Conduction moves heat by DIRECT touch!' },
    { q: 'Warm air rises from a heater vent, cools, and sinks in a loop:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Convection', why: 'Convection swirls heat through air or liquids!' },
    { q: 'Sunlight warms your cheeks outside without touching you:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Radiation', why: 'Radiation travels as invisible energy waves!' },
    { q: 'When ice melts at 0°C, tiny water particles:', opts: ['Speed up & slide past each other', 'Stop moving', 'Disappear', 'Turn to metal'], ans: 'Speed up & slide past each other', why: 'Heat gives particles more energy to move!' },
    { q: 'At what metric temperature does pure water freeze into ice?', opts: ['0°C', '100°C', '20°C', '37°C'], ans: '0°C', why: '0°C = freezing, 20°C = cozy room, 37°C = body, 100°C = boiling!' },
    { q: 'Which material is the BEST insulator to keep your hands warm in winter?', opts: ['Thick wool mittens', 'Thin metal foil', 'Wet cotton', 'Ice cubes'], ans: 'Thick wool mittens', why: 'Wool traps tiny pockets of still air that slow heat loss!' },
  ],
  landformsChallenges: [
    { q: 'How were BC’s U-shaped fjords carved?', opts: ['Moving glaciers (Ice)', 'Tiny ants', 'Lightning', 'Car tires'], ans: 'Moving glaciers (Ice)', why: 'Heavy ice glaciers scrape deep valleys over millennia!' },
    { q: 'When wind, rain, or ice BREAKS rocks into smaller pieces, that is called:', opts: ['Weathering', 'Condensation', 'Pollination', 'Cooking'], ans: 'Weathering', why: 'Weathering breaks rock down; erosion carries it away!' },
    { q: 'When a fast river CARRIES sand and pebbles downstream, that is called:', opts: ['Erosion', 'Melting', 'Radiation', 'Magnetism'], ans: 'Erosion', why: 'Erosion moves weathered rock & soil to new places!' },
    { q: 'Where a river slows down meeting the ocean and drops mud into a fan shape, it builds a:', opts: ['Delta (like the Fraser River Delta)', 'Volcano', 'Glacier', 'Tornado'], ans: 'Delta (like the Fraser River Delta)', why: 'Deposition of sand and silt builds fertile river deltas!' },
    { q: 'Which landform is completely surrounded by water on all sides?', opts: ['An island (like Vancouver Island)', 'A peninsula', 'A valley', 'A plateau'], ans: 'An island (like Vancouver Island)', why: 'Islands sit completely inside ocean or lake water!' },
  ],
};

export function getScienceQuest(topicId, grade = 2) {
  const g = grade === 3 ? 3 : 2;
  if (topicId === 'sci_lifecycles') {
    const animal = pick(SCIENCE_DATA.lifeCycles);
    return {
      subject: 'science', topicId, grade: g, badge: `${animal.icon} Life Cycles`, title: animal.name,
      prompt: `How does BC classify the ${animal.name} (${animal.stages.join(' → ')})?`,
      options: shuffle(['metamorphic', 'non-metamorphic']), answer: animal.type,
      hint: 'Does it completely transform body shape, or grow bigger in similar stages?',
      why: `${animal.explanation} ${animal.fpplNote}`,
    };
  }
  if (topicId === 'sci_biodiversity') {
    const it = pick(SCIENCE_DATA.biodiversity);
    return { subject: 'science', topicId, grade: g, badge: '🌲 Biodiversity', title: 'Rainforest Web', prompt: it.q, options: shuffle(it.opts), answer: it.ans, hint: 'Think about how plants, animals & fungi help each other!', why: it.why };
  }
  if (topicId === 'sci_matter') {
    if (Math.random() < 0.35) {
      const ex = pick(SCIENCE_DATA.matterExtra);
      return { subject: 'science', topicId, grade: g, badge: '🧪 States of Matter', title: 'Particle Lab', prompt: ex.q, options: shuffle(ex.opts), answer: ex.ans, hint: 'Picture tiny invisible particles inside!', why: ex.why };
    }
    const ch = pick(SCIENCE_DATA.materialChanges);
    return { subject: 'science', topicId, grade: g, badge: `${ch.icon} Matter Lab`, title: 'Physical or Chemical?', prompt: `"${ch.item}" — is this a physical or chemical change?`, options: shuffle(['physical', 'chemical']), answer: ch.answer, hint: 'Is a brand-new substance created that you cannot easily reverse?', why: ch.why };
  }
  if (topicId === 'sci_forces') {
    const fc = pick(SCIENCE_DATA.forcesChallenges);
    if (fc.opts) {
      return { subject: 'science', topicId, grade: g, badge: `${fc.icon} Forces & Machines`, title: 'Glacier Physics', prompt: fc.q || fc.item, options: shuffle(fc.opts), answer: fc.ans, hint: 'Think about pushes, pulls, and simple machines!', why: fc.why };
    }
    return { subject: 'science', topicId, grade: g, badge: `${fc.icon} Forces`, title: 'Contact or At-a-Distance?', prompt: `"${fc.item}" — what kind of force is this?`, options: shuffle(['contact', 'distance']), answer: fc.answer, hint: 'Does it push or pull by touching directly, or across empty space?', why: fc.why };
  }
  if (topicId === 'sci_water') {
    const wq = pick(SCIENCE_DATA.waterQuiz);
    return { subject: 'science', topicId, grade: g, badge: '💧 Water Cycle', title: 'BC Watershed Quiz', prompt: wq.q, options: shuffle(wq.opts), answer: wq.ans, hint: 'Picture how water moves from oceans to clouds to mountains!', why: wq.why };
  }
  if (topicId === 'sci_thermal') {
    const th = pick(SCIENCE_DATA.thermalChallenges);
    return { subject: 'science', topicId, grade: g, badge: '🔥 Thermal Energy', title: 'Heat Detective', prompt: th.q, options: shuffle(th.opts), answer: th.ans, hint: 'Conduction = touch, Convection = swirling air/liquid, Radiation = invisible waves.', why: th.why };
  }
  const lf = pick(SCIENCE_DATA.landformsChallenges);
  return { subject: 'science', topicId: 'sci_landforms', grade: g, badge: '🏔️ Landforms & Erosion', title: 'Mountain Shapers', prompt: lf.q, options: shuffle(lf.opts), answer: lf.ans, hint: 'Water, wind, and ice slowly sculpt Earth over thousands of years!', why: lf.why };
}
