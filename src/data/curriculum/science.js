/* =====================================================================
   BC Grade 2 & Grade 3 Science — 7 Full Curriculum Units
   Life cycles, Biodiversity, Matter, Forces, Water, Thermal & Landforms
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
    { id: 'ladybug', name: 'Seven-Spot Ladybug', icon: '🐞', type: 'metamorphic', stages: ['Egg', 'Larva', 'Pupa', 'Adult Ladybug'], explanation: 'A ladybug is METAMORPHIC — its larva looks totally different before pupating into a spotted beetle!', fpplNote: 'Ladybugs protect garden leaves by eating tiny aphids.' },
    { id: 'deer', name: 'Black-Tailed Deer', icon: '🦌', type: 'non-metamorphic', stages: ['Fawn', 'Yearling', 'Adult Deer'], explanation: 'A deer is NON-METAMORPHIC — a spotted fawn grows larger keeping the same body plan!', fpplNote: 'Coastal deer graze quietly in forest meadows.' },
    { id: 'bumblebee', name: 'Western Bumblebee', icon: '🐝', type: 'metamorphic', stages: ['Egg', 'Larva', 'Pupa', 'Adult Bee'], explanation: 'A bumblebee is METAMORPHIC — it transforms from larva to pupa to fuzzy winged pollinator!', fpplNote: 'Native bees help wild berries thrive across British Columbia.' },
    { id: 'orca', name: 'Salish Sea Orca', icon: '🐋', type: 'non-metamorphic', stages: ['Calf', 'Juvenile', 'Adult Orca'], explanation: 'An orca calf is born looking like a smaller version of its mother — non-metamorphic!', fpplNote: 'Orcas travel in close family pods led by wise matriarchs.' },
  ],
  biodiversity: [
    { q: 'In a BC forest, a Douglas-fir tree makes its own food using sunlight. It is a:', opts: ['Producer', 'Consumer', 'Decomposer', 'Mineral'], ans: 'Producer', why: 'Plants produce their own food using sunlight, water, and air!' },
    { q: 'Mushrooms, worms, and moss break down dead logs into rich soil. They are:', opts: ['Decomposers', 'Producers', 'Clouds', 'Top predators'], ans: 'Decomposers', why: 'Decomposers recycle nutrients right back into healthy forest soil!' },
    { q: 'A black bear eats berries AND salmon. In a food chain, the bear is a:', opts: ['Consumer', 'Producer', 'Decomposer', 'Rock'], ans: 'Consumer', why: 'Animals that eat plants or other animals are consumers!' },
    { q: 'Why are bees, hummingbirds, and butterflies SO important to BC orchards?', opts: ['They pollinate flowers so fruit can grow', 'They carve valleys', 'They freeze lakes', 'They make steel'], ans: 'They pollinate flowers so fruit can grow', why: 'Pollinators help plants reproduce and make apples, berries, and seeds!' },
    { q: 'What does BIODIVERSITY mean in a healthy rainforest?', opts: ['Many different kinds of living things working together', 'Only one kind of tree everywhere', 'Zero insects or fungi', 'Paving over creeks'], ans: 'Many different kinds of living things working together', why: 'High biodiversity makes ecosystems resilient and healthy!' },
    { q: 'How do salmon help giant coastal cedar trees grow?', opts: ['Eagles and bears carry salmon nutrients onto the forest floor', 'Salmon climb up tree trunks', 'Salmon paint the bark', 'Trees drink salt water directly'], ans: 'Eagles and bears carry salmon nutrients onto the forest floor', why: 'Everything in a BC watershed is deeply interconnected!' },
    { q: 'Which living thing starts a typical forest food chain by turning sunlight into food?', opts: ['Green plants (producers)', 'Owls', 'Wolves', 'Mushrooms'], ans: 'Green plants (producers)', why: 'Energy enters food chains from the Sun through plants!' },
    { q: 'If all bees disappeared from a meadow, what would happen to berry bushes?', opts: ['Far fewer berries would grow because flowers need pollination', 'Berries would grow ten times bigger', 'Trees would turn blue', 'Nothing would change'], ans: 'Far fewer berries would grow because flowers need pollination', why: 'Pollination helps flowers turn into seeds and fruit!' },
    { q: 'A hollow cedar log gives shelter to salamanders, moss, and beetles. That home is called a:', opts: ['Habitat', 'Equator', 'Telescope', 'Compass'], ans: 'Habitat', why: 'A habitat provides food, water, shelter, and space!' },
    { q: 'Which animal helps spread berry seeds across BC forests?', opts: ['A bear eating berries and walking miles away', 'A snowflake falling', 'A granite boulder', 'A plastic bottle'], ans: 'A bear eating berries and walking miles away', why: 'Seed dispersal helps new bushes grow in sunny clearings!' },
    { q: 'Earthworms tunneling through garden soil help plants by:', opts: ['Letting air and water reach plant roots', 'Stealing all sunlight', 'Freezing the dirt', 'Turning leaves to stone'], ans: 'Letting air and water reach plant roots', why: 'Worms are helpful decomposers that enrich soil!' },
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
    { q: 'Which state of matter takes the shape of its container while keeping the same volume?', opts: ['Liquid (like water)', 'Solid (like rock)', 'Gas (like steam)', 'Brick'], ans: 'Liquid (like water)', why: 'Liquid particles slide freely past each other!' },
    { q: 'A sponge soaks up spilled juice easily. That property is called:', opts: ['Absorbent', 'Transparent', 'Magnetic', 'Brittle'], ans: 'Absorbent', why: 'Absorbent materials have tiny pockets that soak up liquids!' },
    { q: 'Why are cabin window panes made of glass instead of wood?', opts: ['Glass is transparent so sunlight passes right through', 'Glass is soft and fluffy', 'Wood melts in rain', 'Glass makes music'], ans: 'Glass is transparent so sunlight passes right through', why: 'Transparent materials let light travel clearly through!' },
    { q: 'When liquid water turns into steam on a stove, that change of state is:', opts: ['Evaporation (boiling)', 'Freezing', 'Condensation', 'Rusting'], ans: 'Evaporation (boiling)', why: 'Adding heat turns liquid into gas!' },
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
    { item: 'Which two poles of a magnet PULL (attract) each other together?', icon: '🧲', opts: ['North and South (opposite poles)', 'North and North', 'South and South', 'Plastic and wood'], ans: 'North and South (opposite poles)', why: 'Opposite magnetic poles attract; like poles repel!' },
    { item: 'Why do winter boots have bumpy rubber treads on the bottom?', icon: '🥾', opts: ['To increase friction so you do not slip on ice', 'To make them heavier', 'To remove colour', 'To fly faster'], ans: 'To increase friction so you do not slip on ice', why: 'Rough treads grip the ground with extra friction!' },
    { item: 'Which force pulls a dropped pinecone straight down to the ground?', icon: '🌲', opts: ['Gravity', 'Magnetism', 'Evaporation', 'Conduction'], ans: 'Gravity', why: 'Gravity pulls all objects toward Earth’s centre!' },
    { item: 'A smooth waxed sled slides farther on snow than a rough crate because there is:', icon: '🛷', opts: ['Less friction', 'More gravity', 'Stronger magnets', 'More smoke'], ans: 'Less friction', why: 'Smooth surfaces reduce friction so objects glide farther!' },
  ],
  waterQuiz: [
    { q: 'What gives the water cycle the energy to keep moving?', opts: ['The Sun', 'Flashlights', 'Snow shovels', 'Traffic lights'], ans: 'The Sun', why: 'The Sun heats liquid water so it evaporates upward!' },
    { q: 'When invisible water vapour cools to form clouds, that is:', opts: ['Condensation', 'Melting', 'Friction', 'Magnetism'], ans: 'Condensation', why: 'Gas cooling into tiny liquid droplets makes clouds!' },
    { q: 'Rain, snow, sleet, and hail falling from clouds are:', opts: ['Precipitation', 'Evaporation', 'Conduction', 'Erosion'], ans: 'Precipitation', why: 'Think "P" for pouring down from clouds!' },
    { q: 'Which habit helps save clean BC watershed water?', opts: ['Turn off the tap while brushing', 'Leave hoses running', 'Drop litter in drains', 'Take extra-long hot showers'], ans: 'Turn off the tap while brushing', why: 'Small habits save dozens of litres every week!' },
    { q: 'When warm sunlight turns puddle water into invisible vapour, that is:', opts: ['Evaporation', 'Freezing', 'Precipitation', 'Gravity'], ans: 'Evaporation', why: 'Liquid → gas rising into the sky is evaporation!' },
    { q: 'Why does mountain snowpack matter to BC communities in summer?', opts: ['Slowly melting snow fills rivers and drinking reservoirs', 'It blocks the ocean', 'It turns into gold', 'It stops wind forever'], ans: 'Slowly melting snow fills rivers and drinking reservoirs', why: 'BC’s snowpack acts like a giant natural water tower!' },
    { q: 'Water droplets forming on the outside of a cold lemonade glass is an example of:', opts: ['Condensation', 'Evaporation', 'Erosion', 'Gravity'], ans: 'Condensation', why: 'Warm moist air cools against the cold glass into droplets!' },
    { q: 'Where does most of Earth’s liquid water sit?', opts: ['In the oceans (salt water)', 'Inside clouds', 'In puddles', 'Inside volcanoes'], ans: 'In the oceans (salt water)', why: 'Over 97% of Earth’s water is salty ocean water!' },
    { q: 'When rain flows downhill through streams into a river and lake, that area of land is a:', opts: ['Watershed', 'Desert', 'Tornado', 'Glacier peak'], ans: 'Watershed', why: 'We all live inside a watershed that collects rain and snowmelt!' },
    { q: 'Why should we never pour paint or oil down a street storm drain?', opts: ['Storm drains flow straight into creeks, rivers, and oceans', 'It turns streets pink', 'It makes fish dance', 'It freezes instantly'], ans: 'Storm drains flow straight into creeks, rivers, and oceans', why: 'Protecting storm drains keeps salmon streams clean!' },
  ],
  thermalChallenges: [
    { q: 'Warm cocoa mug heats your hands straight through your skin:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Conduction', why: 'Conduction moves heat by DIRECT touch!' },
    { q: 'Warm air rises from a heater vent, cools, and sinks in a loop:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Convection', why: 'Convection swirls heat through air or liquids!' },
    { q: 'Sunlight warms your cheeks outside without touching you:', opts: ['Conduction', 'Convection', 'Radiation'], ans: 'Radiation', why: 'Radiation travels as invisible energy waves!' },
    { q: 'When ice melts at 0°C, tiny water particles:', opts: ['Speed up & slide past each other', 'Stop moving', 'Disappear', 'Turn to metal'], ans: 'Speed up & slide past each other', why: 'Heat gives particles more energy to move!' },
    { q: 'At what metric temperature does pure water freeze into ice?', opts: ['0°C', '100°C', '20°C', '37°C'], ans: '0°C', why: '0°C = freezing, 20°C = cozy room, 37°C = body, 100°C = boiling!' },
    { q: 'Which material is the BEST insulator to keep your hands warm in winter?', opts: ['Thick wool mittens', 'Thin metal foil', 'Wet cotton', 'Ice cubes'], ans: 'Thick wool mittens', why: 'Wool traps tiny pockets of still air that slow heat loss!' },
    { q: 'At what metric temperature does pure water boil into steam?', opts: ['100°C', '0°C', '20°C', '37°C'], ans: '100°C', why: '0°C = freezing, 20°C = cozy room, 37°C = body, 100°C = boiling!' },
    { q: 'A cozy room feels comfortable at about what temperature in Celsius?', opts: ['20°C', '0°C', '80°C', '100°C'], ans: '20°C', why: 'Room temperature is around 20°C!' },
    { q: 'Which object is a heat CONDUCTOR (moves heat quickly when touched)?', opts: ['A metal spoon in hot soup', 'A wooden ladle', 'A wool scarf', 'A foam cup'], ans: 'A metal spoon in hot soup', why: 'Metals conduct heat quickly from hot soup to your hand!' },
    { q: 'Rubbing your cold hands together warms them up because of:', opts: ['Friction creating thermal energy', 'Condensation', 'Gravity', 'Magnetism'], ans: 'Friction creating thermal energy', why: 'Friction turns movement energy into warmth!' },
  ],
  landformsChallenges: [
    { q: 'How were BC’s U-shaped fjords carved?', opts: ['Moving glaciers (Ice)', 'Tiny ants', 'Lightning', 'Car tires'], ans: 'Moving glaciers (Ice)', why: 'Heavy ice glaciers scrape deep valleys over millennia!' },
    { q: 'When wind, rain, or ice BREAKS rocks into smaller pieces, that is called:', opts: ['Weathering', 'Condensation', 'Pollination', 'Cooking'], ans: 'Weathering', why: 'Weathering breaks rock down; erosion carries it away!' },
    { q: 'When a fast river CARRIES sand and pebbles downstream, that is called:', opts: ['Erosion', 'Melting', 'Radiation', 'Magnetism'], ans: 'Erosion', why: 'Erosion moves weathered rock & soil to new places!' },
    { q: 'Where a river slows down meeting the ocean and drops mud into a fan shape, it builds a:', opts: ['Delta (like the Fraser River Delta)', 'Volcano', 'Glacier', 'Tornado'], ans: 'Delta (like the Fraser River Delta)', why: 'Deposition of sand and silt builds fertile river deltas!' },
    { q: 'Which landform is completely surrounded by water on all sides?', opts: ['An island (like Vancouver Island)', 'A peninsula', 'A valley', 'A plateau'], ans: 'An island (like Vancouver Island)', why: 'Islands sit completely inside ocean or lake water!' },
    { q: 'A low, green area tucked between two mountains or hills is called a:', opts: ['Valley', 'Glacier', 'Volcano', 'Island'], ans: 'Valley', why: 'Rivers and glaciers often carve cozy valleys between peaks!' },
    { q: 'Planting tree roots along a steep riverbank helps stop:', opts: ['Soil erosion washing the bank away', 'Sunlight from shining', 'Rain from falling', 'Wind from blowing'], ans: 'Soil erosion washing the bank away', why: 'Plant roots hold soil firmly together like an underground net!' },
    { q: 'When a river drops sand and pebbles along a bend because the water slows down, that is:', opts: ['Deposition', 'Evaporation', 'Conduction', 'Metamorphosis'], ans: 'Deposition', why: 'Weathering breaks, erosion moves, and deposition DROPS!' },
    { q: 'What can slowly crack a mountain boulder when water freezes inside tiny gaps?', opts: ['Ice expanding as it freezes (weathering)', 'Soft fog', 'Warm sunshine', 'Butterfly wings'], ans: 'Ice expanding as it freezes (weathering)', why: 'Freezing water expands and pushes rock apart bit by bit!' },
  ],
};

export function getScienceQuest(topicId, grade = 2, recentRankMap = null) {
  const g = grade === 3 ? 3 : 2;
  if (topicId === 'sci_lifecycles') {
    const candidates = [];
    for (const animal of SCIENCE_DATA.lifeCycles) {
      candidates.push({
        key: `lc_cls_${animal.id}`,
        build: () => ({
          subject: 'science', topicId, grade: g, badge: `${animal.icon} Life Cycles`, title: animal.name,
          prompt: `How does BC classify the ${animal.name} (${animal.stages.join(' → ')})?`,
          options: shuffle(['metamorphic', 'non-metamorphic']), answer: animal.type,
          hint: 'Does it completely transform body shape, or grow bigger in similar stages?',
          why: `${animal.explanation} ${animal.fpplNote}`,
        }),
        prompt: `How does BC classify the ${animal.name} (${animal.stages.join(' → ')})?`,
      });
      if (animal.stages.length >= 3) {
        const sIdx = 1;
        const nextStage = animal.stages[sIdx + 1];
        const distractors = ['Adult Whale', 'Chrysalis', 'Tadpole', 'Egg', 'Seedling', 'Sprout']
          .filter((d) => d !== nextStage && !animal.stages.includes(d));
        candidates.push({
          key: `lc_seq_${animal.id}`,
          prompt: `In the ${animal.name} life cycle, what stage comes RIGHT AFTER "${animal.stages[sIdx]}"?`,
          build: () => ({
            subject: 'science', topicId, grade: g, badge: `${animal.icon} Life Cycle Order`, title: animal.name,
            prompt: `In the ${animal.name} life cycle, what stage comes RIGHT AFTER "${animal.stages[sIdx]}"?`,
            options: shuffle([nextStage, ...shuffle(distractors).slice(0, 3)]), answer: nextStage,
            hint: `Trace the stages in order: ${animal.stages[0]} → ${animal.stages[1]} → ?`,
            why: `${animal.stages.join(' → ')}. ${animal.fpplNote}`,
          }),
        });
      }
    }
    const chosen = pickLeastRecent(candidates, (x) => x.prompt, recentRankMap);
    return chosen.build();
  }
  if (topicId === 'sci_biodiversity') {
    const it = pickLeastRecent(SCIENCE_DATA.biodiversity, (x) => x.q, recentRankMap);
    return { subject: 'science', topicId, grade: g, badge: '🌲 Biodiversity', title: 'Rainforest Web', prompt: it.q, options: shuffle(it.opts), answer: it.ans, hint: 'Think about how plants, animals & fungi help each other!', why: it.why };
  }
  if (topicId === 'sci_matter') {
    const combined = [
      ...SCIENCE_DATA.matterExtra.map((ex) => ({
        prompt: ex.q,
        build: () => ({ subject: 'science', topicId, grade: g, badge: '🧪 States of Matter', title: 'Particle Lab', prompt: ex.q, options: shuffle(ex.opts), answer: ex.ans, hint: 'Picture tiny invisible particles inside!', why: ex.why }),
      })),
      ...SCIENCE_DATA.materialChanges.map((ch) => ({
        prompt: `"${ch.item}" — is this a physical or chemical change?`,
        build: () => ({ subject: 'science', topicId, grade: g, badge: `${ch.icon} Matter Lab`, title: 'Physical or Chemical?', prompt: `"${ch.item}" — is this a physical or chemical change?`, options: shuffle(['physical', 'chemical']), answer: ch.answer, hint: 'Is a brand-new substance created that you cannot easily reverse?', why: ch.why }),
      })),
    ];
    return pickLeastRecent(combined, (x) => x.prompt, recentRankMap).build();
  }
  if (topicId === 'sci_forces') {
    const fc = pickLeastRecent(
      SCIENCE_DATA.forcesChallenges,
      (x) => (x.opts ? (x.q || x.item) : `"${x.item}" — what kind of force is this?`),
      recentRankMap
    );
    if (fc.opts) {
      return { subject: 'science', topicId, grade: g, badge: `${fc.icon} Forces & Machines`, title: 'Glacier Physics', prompt: fc.q || fc.item, options: shuffle(fc.opts), answer: fc.ans, hint: 'Think about pushes, pulls, and simple machines!', why: fc.why };
    }
    return { subject: 'science', topicId, grade: g, badge: `${fc.icon} Forces`, title: 'Contact or At-a-Distance?', prompt: `"${fc.item}" — what kind of force is this?`, options: shuffle(['contact', 'distance']), answer: fc.answer, hint: 'Does it push or pull by touching directly, or across empty space?', why: fc.why };
  }
  if (topicId === 'sci_water') {
    const wq = pickLeastRecent(SCIENCE_DATA.waterQuiz, (x) => x.q, recentRankMap);
    return { subject: 'science', topicId, grade: g, badge: '💧 Water Cycle', title: 'BC Watershed Quiz', prompt: wq.q, options: shuffle(wq.opts), answer: wq.ans, hint: 'Picture how water moves from oceans to clouds to mountains!', why: wq.why };
  }
  if (topicId === 'sci_thermal') {
    const th = pickLeastRecent(SCIENCE_DATA.thermalChallenges, (x) => x.q, recentRankMap);
    return { subject: 'science', topicId, grade: g, badge: '🔥 Thermal Energy', title: 'Heat Detective', prompt: th.q, options: shuffle(th.opts), answer: th.ans, hint: 'Conduction = touch, Convection = swirling air/liquid, Radiation = invisible waves.', why: th.why };
  }
  const lf = pickLeastRecent(SCIENCE_DATA.landformsChallenges, (x) => x.q, recentRankMap);
  return { subject: 'science', topicId: 'sci_landforms', grade: g, badge: '🏔️ Landforms & Erosion', title: 'Mountain Shapers', prompt: lf.q, options: shuffle(lf.opts), answer: lf.ans, hint: 'Water, wind, and ice slowly sculpt Earth over thousands of years!', why: lf.why };
}
