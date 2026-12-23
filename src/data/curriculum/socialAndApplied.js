/* =====================================================================
   BC Grade 2 & Grade 3 Social Studies, ADST/Coding, Arts & PHE/Career
   11 Full Curriculum Units (world: 4, adst: 3, artsPhe: 4)
   Respectful present-tense Indigenous perspectives & Canadian spelling.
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

export const SOCIAL_APPLIED_TOPICS = [
  // Social Studies (4 units -> 'world')
  { id: 'soc_regions', subject: 'world', emoji: '🗺️', name: 'Canada Regions, Maps & Capitals', grades: '2–3', bigIdea: 'Canada’s 6 regions, BC & Canada capitals, compass rose & urban vs rural life.' },
  { id: 'soc_citizenship', subject: 'world', emoji: '🤝', name: 'Communities & Citizenship', grades: '2–3', bigIdea: 'Rights, responsibilities, local actions → global impact & community helpers.' },
  { id: 'soc_indigenous_cultures', subject: 'world', emoji: '🌿', name: 'First Peoples & Global Cultures', grades: '2–3', bigIdea: 'Present-tense BC First Nations, Inuit & Métis heritage, oral history & stewardship.' },
  { id: 'soc_indigenous_innovations', subject: 'world', emoji: '🛶', name: 'Indigenous Innovations', grades: '2–3', bigIdea: 'Cedar canoes, bentwood boxes, snowshoes, Three Sisters, Inukshuk & salmon weirs.' },

  // ADST & Coding (3 units -> 'adst')
  { id: 'adst_design_cycle', subject: 'adst', emoji: '🛠️', name: 'Design Cycle & Materials', grades: '2–3', bigIdea: 'Ideate, prototype, test, improve & choose the best materials for real problems.' },
  { id: 'adst_structures', subject: 'adst', emoji: '🌉', name: 'Strong Structures & Mechanisms', grades: '2–3', bigIdea: 'Triangles, arches, wide bases, gears, wheels & levers that stay sturdy.' },
  { id: 'adst_coding_digital', subject: 'adst', emoji: '💻', name: 'Coding Loops & Digital Safety', grades: '2–3', bigIdea: 'Step-by-step algorithms, repeat loops, debugging & staying kind/safe online.' },

  // Arts Education & PHE / Career (4 units -> 'artsPhe')
  { id: 'art_visual', subject: 'artsPhe', emoji: '🎨', name: 'Colour, Line & Visual Art', grades: '2–3', bigIdea: 'Primary/secondary colours, warm vs cool moods, symmetry, pattern & perspective.' },
  { id: 'art_music_drama', subject: 'artsPhe', emoji: '🎶', name: 'Music, Rhythm & Drama', grades: '2–3', bigIdea: 'Beat, tempo, pitch, dynamics, instrument families & expressive storytelling.' },
  { id: 'phe_health_safety', subject: 'artsPhe', emoji: '🥦', name: 'Healthy Living & Safety', grades: '2–3', bigIdea: 'Canada’s Food Guide, movement, sleep, winter/bike safety & trusted adults.' },
  { id: 'phe_feelings_mindset', subject: 'artsPhe', emoji: '💛', name: 'Feelings, Teamwork & Growth Mindset', grades: '2–3', bigIdea: 'Calming strategies, empathy, resolving conflicts, “yet!” mindset & careers.' },
];

export const SOCIAL_APPLIED_DATA = {
  soc_regions: [
    { q: 'Which region has wide flat grasslands, bison, and sunny skies?', ans: 'The Prairies', opts: ['The Prairies', 'The Arctic North', 'BC Coast & Mountains', 'Atlantic Coast'], why: 'The Prairies stretch across flat golden farmland!' },
    { q: 'Where would you spot puffins, red cliffs, and lighthouses?', ans: 'Atlantic Coast', opts: ['Atlantic Coast', 'Canadian Shield', 'The Prairies', 'BC Coast & Mountains'], why: 'Atlantic provinces border the Atlantic Ocean!' },
    { q: 'Which northern region has tundra, polar bears, and sea ice?', ans: 'The Arctic North', opts: ['The Arctic North', 'Great Lakes–St. Lawrence', 'The Prairies', 'Atlantic Coast'], why: 'The Arctic North is famous for snow, ice, and Northern Lights!' },
    { q: 'Which region has temperate rainforests, mountains, and Pacific salmon?', ans: 'BC Coast & Mountains', opts: ['BC Coast & Mountains', 'The Prairies', 'Canadian Shield', 'Atlantic Coast'], why: 'That is right here in British Columbia!' },
    { q: 'What is the capital city of British Columbia?', ans: 'Victoria', opts: ['Victoria', 'Vancouver', 'Ottawa', 'Toronto'], why: 'Victoria (on Vancouver Island) is BC’s capital!' },
    { q: 'What is the capital city of Canada?', ans: 'Ottawa', opts: ['Ottawa', 'Victoria', 'Montreal', 'Calgary'], why: 'Ottawa is Canada’s capital city in Ontario!' },
    { q: 'On a map compass rose, which direction is straight UP (top)?', ans: 'North', opts: ['North', 'South', 'East', 'West'], why: 'Remember: Never Eat Soggy Waffles (N, E, S, W)!' },
    { q: 'A quiet farm area with wide fields and fewer buildings is called:', ans: 'Rural', opts: ['Rural', 'Urban', 'Subway', 'Skyline'], why: 'Rural = countryside/farms; Urban = busy cities!' },
    { q: 'A busy city area with tall buildings, buses, and lots of neighbourhoods is called:', ans: 'Urban', opts: ['Urban', 'Rural', 'Tundra', 'Glacier'], why: 'Urban = city; Rural = countryside!' },
    { q: 'Which region of Canada has rocky lakes, pine forests, and moose?', ans: 'Canadian Shield', opts: ['Canadian Shield', 'The Prairies', 'Atlantic Coast', 'BC Coast & Mountains'], why: 'The Canadian Shield is a huge horseshoe of ancient rock and lakes!' },
    { q: 'On a compass rose, which direction is the sun usually rising in the morning?', ans: 'East', opts: ['East', 'West', 'North', 'South'], why: 'The Sun rises in the East and sets in the West!' },
    { q: 'On a map, what explains what tiny symbols (like a tree or tent) mean?', ans: 'A map legend (key)', opts: ['A map legend (key)', 'A compass needle', 'A ruler', 'A title page'], why: 'The legend unlocks every symbol on a map!' },
  ],
  soc_citizenship: [
    { q: 'Every kid has the RIGHT to be safe and learn. What is a matching RESPONSIBILITY?', ans: 'Help keep the classroom kind and safe for everyone', opts: ['Help keep the classroom kind and safe for everyone', 'Ignore class rules', 'Leave garbage on the floor', 'Hide library books'], why: 'Rights and responsibilities go hand in hand!' },
    { q: 'How can one small LOCAL action make a positive GLOBAL difference?', ans: 'Recycling & reducing plastic keeps oceans cleaner for sea life worldwide', opts: ['Recycling & reducing plastic keeps oceans cleaner for sea life worldwide', 'Leaving lights on all night', 'Tossing wrappers into creeks', 'Wasting clean water'], why: 'Local choices ripple out to our whole planet!' },
    { q: 'When a group makes a choice where EVERYONE talks respectfully until all agree, that is:', ans: 'Consensus decision-making', opts: ['Consensus decision-making', 'Shouting loudest', 'Flipping a rock', 'Ignoring quiet friends'], why: 'Many Indigenous communities use consensus so every voice matters!' },
    { q: 'Which community helper designs and checks safe drinking water systems?', ans: 'Civil engineer / Water worker', opts: ['Civil engineer / Water worker', 'Rollercoaster clown', 'Video game villain', 'Pirate'], why: 'Many caring workers keep our communities healthy and safe!' },
    { q: 'What is the BEST way to be a fair neighbour?', ans: 'Include others, share turns, and listen kindly', opts: ['Include others, share turns, and listen kindly', 'Take all the toys first', 'Never say thank you', 'Blame someone else'], why: 'Strong communities grow from kindness and fairness!' },
    { q: 'Why do communities have rules like speed limits and crosswalks?', ans: 'To keep everyone safe and treat neighbours fairly', opts: ['To keep everyone safe and treat neighbours fairly', 'To stop people from smiling', 'Only for winter', 'For no reason'], why: 'Fair rules help communities live together peacefully!' },
    { q: 'Which is an example of volunteering to help your neighbourhood?', ans: 'Helping pick up park litter with a grown-up', opts: ['Helping pick up park litter with a grown-up', 'Leaving wrappers on the slide', 'Breaking flower beds', 'Hiding library books'], why: 'Helping hands make shared spaces wonderful for all!' },
    { q: 'Who helps keep people safe from fires and rescues climbers in BC?', ans: 'Firefighters and Search & Rescue teams', opts: ['Firefighters and Search & Rescue teams', 'Snowmen', 'Pirates', 'Dragons'], ans: 'Firefighters and Search & Rescue teams', why: 'Many brave community helpers care for our safety!' },
    { q: 'What does it mean to celebrate diversity in our classroom?', ans: 'Welcoming and learning from everyone’s cultures, languages, and traditions', opts: ['Welcoming and learning from everyone’s cultures, languages, and traditions', 'Making everyone dress identically', 'Only listening to one friend', 'Ignoring new classmates'], ans: 'Welcoming and learning from everyone’s cultures, languages, and traditions', why: 'Diversity makes our communities richer and kinder!' },
  ],
  soc_indigenous_cultures: [
    { q: 'BC First Nations, Inuit, and Métis peoples live and thrive:', ans: 'Right here today across Canada, sharing living cultures and knowledge', opts: ['Right here today across Canada, sharing living cultures and knowledge', 'Only in old movies', 'Only on the moon', 'Only in one single town'], why: 'Indigenous Nations are vibrant, modern communities with deep traditions today!' },
    { q: 'How do Elders and Knowledge Keepers often pass down laws, maps, and science?', ans: 'Through oral storytelling, songs, and ceremonies', opts: ['Through oral storytelling, songs, and ceremonies', 'Only through text messages', 'By hiding everything underground', 'Only on TV ads'], why: 'Oral history carefully preserves wisdom across generations!' },
    { q: 'What does “land stewardship” mean in First Peoples Principles of Learning?', ans: 'Caring for land, water, and animals so future generations thrive', opts: ['Caring for land, water, and animals so future generations thrive', 'Taking more than you need', 'Never visiting nature', 'Paving every meadow'], ans: 'Caring for land, water, and animals so future generations thrive', why: 'Respect and reciprocity guide stewardship of the Earth!' },
    { q: 'What is an ARTIFACT that helps historians learn about a community?', ans: 'An object made or used by people, like a woven basket or carved tool', opts: ['An object made or used by people, like a woven basket or carved tool', 'A cloud shaped like a dragon', 'A gust of wind', 'A blank sheet'], why: 'Artifacts and oral stories both serve as valuable historical evidence!' },
    { q: 'Seasonal rounds mean moving gently with the seasons to:', ans: 'Harvest berries, fish salmon, and gather resources when each is ready', opts: ['Harvest berries, fish salmon, and gather resources when each is ready', 'Take everything in one day', 'Stay asleep all summer', 'Ignore nature'], why: 'Living in balance with seasons lets ecosystems stay abundant!' },
    { q: 'Who are the three Indigenous groups recognized across Canada?', ans: 'First Nations, Inuit, and Métis', opts: ['First Nations, Inuit, and Métis', 'Only one single group', 'Tourists and sailors', 'Astronauts'], ans: 'First Nations, Inuit, and Métis', why: 'Each group has distinct histories, languages, and living cultures!' },
    { q: 'Why are Indigenous languages so valuable to communities today?', ans: 'They carry unique stories, place names, and knowledge of the land', opts: ['They carry unique stories, place names, and knowledge of the land', 'They are secret codes only for robots', 'They never describe nature', 'No one speaks them anymore'], ans: 'They carry unique stories, place names, and knowledge of the land', why: 'Language connects generations and holds deep wisdom!' },
    { q: 'In the First Peoples Principle “Learning takes patience and time,” what helps you learn?', ans: 'Practising thoughtfully and giving yourself time to grow', opts: ['Practising thoughtfully and giving yourself time to grow', 'Rushing without thinking', 'Quitting on the first try', 'Comparing yourself angrily'], ans: 'Practising thoughtfully and giving yourself time to grow', why: 'Real understanding grows step by step!' },
    { q: 'How do people show respect during a land acknowledgement?', ans: 'Listening thoughtfully and honouring the First Nations whose land we share', opts: ['Listening thoughtfully and honouring the First Nations whose land we share', 'Talking loudly over it', 'Ignoring where we live', 'Running around the room'], ans: 'Listening thoughtfully and honouring the First Nations whose land we share', why: 'It is a moment of gratitude, respect, and learning!' },
  ],
  soc_indigenous_innovations: [
    { q: 'Which invention uses wide woven frames so you don’t sink in deep snow?', ans: 'Woven Snowshoes', opts: ['Woven Snowshoes', 'Bentwood Box', 'Inukshuk Stone Markers', 'Cedar Dugout Canoe'], why: 'Wide frames spread weight across snowy powder!' },
    { q: 'Which grows corn, beans, and squash together so each helps the others?', ans: 'Three Sisters Planting', opts: ['Three Sisters Planting', 'Oral Storytelling', 'Woven Snowshoes', 'Bentwood Box'], why: 'Corn supports beans, beans feed soil, squash shades weeds!' },
    { q: 'Which stone landmarks guide travellers across snowy Arctic tundra?', ans: 'Inukshuk Stone Markers', opts: ['Inukshuk Stone Markers', 'Cedar Dugout Canoe', 'Three Sisters Planting', 'Bentwood Box'], why: 'Balanced Inuit stone cairns act as trusted trail markers!' },
    { q: 'Which box is folded from a single steamed cedar plank with no nails?', ans: 'Steamed Bentwood Box', opts: ['Steamed Bentwood Box', 'Woven Snowshoes', 'Inukshuk Stone Markers', 'Oral Storytelling'], why: 'Steam softens cedar so it bends cleanly into waterproof storage!' },
    { q: 'Which traditional boat is carved from a single coastal cedar log for rivers and inlets?', ans: 'Cedar Dugout Canoe', opts: ['Cedar Dugout Canoe', 'Paper airplane', 'Tin raft', 'Ice skate'], why: 'Cedar resists rot and glides smoothly through BC waters!' },
    { q: 'Why did BC First Nations build woven wooden salmon weirs across streams?', ans: 'To harvest only what was needed while letting many salmon swim upriver', opts: ['To harvest only what was needed while letting many salmon swim upriver', 'To stop all water forever', 'To freeze the fish solid', 'To block eagles from flying'], why: 'Sustainable engineering keeps salmon runs strong for generations!' },
    { q: 'In coastal BC First Nations weaving, what flexible material is often spun from red cedar?', ans: 'Soft inner cedar bark', opts: ['Soft inner cedar bark', 'Solid iron bars', 'Plastic wrap', 'Wet sand'], ans: 'Soft inner cedar bark', why: 'Cedar bark weaves into waterproof hats, capes, and baskets!' },
    { q: 'How do Inuit sleds (qamutiik) glide smoothly across bumpy sea ice without snapping?', ans: 'Lashed wooden cross-pieces bend slightly over bumps', opts: ['Lashed wooden cross-pieces bend slightly over bumps', 'Glued glass sheets', 'Flat concrete blocks', 'Heavy stone slabs'], ans: 'Lashed wooden cross-pieces bend slightly over bumps', why: 'Flexible lashing makes the qamutiik tough and adaptable!' },
    { q: 'What ingenious domed snow shelter reflects body heat to stay cozy inside?', ans: 'An iglu (snow house)', opts: ['An iglu (snow house)', 'A paper tent', 'A wire cage', 'A glass jar'], ans: 'An iglu (snow house)', why: 'Packed snow traps tiny air pockets that insulate brilliantly!' },
  ],
  adst_design_cycle: [
    { q: 'Help baby Sprinkle cross a 20 cm icy creek safely! Which material works BEST?', ans: 'Folded accordion paper + sticks', opts: ['Folded accordion paper + sticks', 'Single flat sheet of paper', 'Loose pile of dry leaves'], why: 'Folded ridges hold WAY more weight than flat sheets!' },
    { q: 'Keep unicorn hot cocoa warm during a chilly walk!', ans: 'Wool sleeve + snug lid', opts: ['Wool sleeve + snug lid', 'Bare metal cup, no lid', 'Wet cold paper towels'], why: 'Wool traps warm air and the lid stops rising steam!' },
    { q: 'Build a bird feeder that keeps winter seeds dry for chickadees!', ans: 'Sloped cedar roof + wire perch', opts: ['Sloped cedar roof + wire perch', 'Open bowl on the ground', 'Closed jar with no hole'], why: 'A sloped roof sheds rain while birds easily reach the perch!' },
    { q: 'Design a fast AND safe winter toboggan!', ans: 'Smooth waxed base + curved front + brakes', opts: ['Smooth waxed base + curved front + brakes', 'Sandpaper glued underneath', 'Flat square board'], why: 'Low friction glides fast, curved front rides over snow, brakes stop safely!' },
    { q: 'Your first paper tower tipped over during testing. What do engineers do NEXT?', ans: 'Look at why it tipped, improve the design, and test again!', opts: ['Look at why it tipped, improve the design, and test again!', 'Give up forever', 'Throw the paper away', 'Hide the tower'], why: 'ADST follows: Ideate → Prototype → Test → Improve → Share!' },
    { q: 'Which step comes FIRST in the ADST design cycle?', ans: 'Understand the problem & brainstorm ideas', opts: ['Understand the problem & brainstorm ideas', 'Paint the trophy', 'Quit immediately', 'Skip testing'], why: 'Great designs always begin by understanding the user’s need!' },
    { q: 'What is a PROTOTYPE in engineering?', ans: 'A quick first model you build to test your idea', opts: ['A quick first model you build to test your idea', 'The final store box', 'A broken pencil', 'A secret password'], ans: 'A quick first model you build to test your idea', why: 'Prototypes let inventors test and improve fast!' },
    { q: 'Which material makes the BEST cozy scarf to keep heat trapped?', ans: 'Soft wool yarn', opts: ['Soft wool yarn', 'Aluminium foil', 'Wet tissue', 'Cardboard'], why: 'Wool traps warm air pockets against your skin!' },
    { q: 'Why do inventors ask friends to TEST their creation?', ans: 'To spot ways to make it safer, stronger, or easier to use', opts: ['To spot ways to make it safer, stronger, or easier to use', 'Only to hide mistakes', 'To stop improving', 'Because testing is banned'], ans: 'To spot ways to make it safer, stronger, or easier to use', why: 'Fresh eyes catch bugs and spark better ideas!' },
    { q: 'Which material is BEST for building a waterproof boat hull?', ans: 'Waxed cedar wood or plastic', opts: ['Waxed cedar wood or plastic', 'Paper towel', 'Cotton candy', 'Sponge'], ans: 'Waxed cedar wood or plastic', why: 'Boats need light materials that block water!' },
  ],
  adst_structures: [
    { q: 'Which shape is the STRONGEST for building bridges and towers because it won’t squish?', ans: 'Triangle', opts: ['Triangle', 'Loose circle', 'Floppy line', 'Flat paper'], why: 'Triangles distribute weight evenly along all three sides!' },
    { q: 'How can you make a tall block tower more stable so it doesn’t fall?', ans: 'Make the bottom base wide and heavy', opts: ['Make the bottom base wide and heavy', 'Balance it on one tiny marble', 'Put the heaviest blocks at the very top', 'Tilt it sideways'], why: 'A wide, sturdy base lowers the centre of gravity!' },
    { q: 'Which real-world structure uses a curved stone/steel shape to carry weight down both sides?', ans: 'An arch bridge', opts: ['An arch bridge', 'A wet noodle', 'A loose ribbon', 'A flat leaf'], why: 'Arches squeeze forces outward into strong side supports!' },
    { q: 'A seesaw on the playground is an example of which simple machine?', ans: 'A lever', opts: ['A lever', 'A battery', 'A magnet', 'A sail'], why: 'A lever pivots on a fulcrum to lift loads easily!' },
    { q: 'When two meshed gears spin, if the first gear turns clockwise, the second turns:', ans: 'Counter-clockwise (the opposite way)', opts: ['Counter-clockwise (the opposite way)', 'It stops forever', 'Up into the sky', 'The exact same way'], why: 'Gear teeth push each other in opposite directions!' },
    { q: 'Why do tall pine trees have deep spreading roots?', ans: 'To anchor the tree firmly against strong winds', opts: ['To anchor the tree firmly against strong winds', 'To paint the soil', 'To hold balloons', 'To make noise'], ans: 'To anchor the tree firmly against strong winds', why: 'Wide bases and anchors resist tipping forces!' },
    { q: 'A wheelbarrow uses a wheel at the front to make moving heavy rocks:', ans: 'Much easier with less friction', opts: ['Much easier with less friction', 'Ten times heavier', 'Impossible to steer', 'Frozen solid'], ans: 'Much easier with less friction', why: 'Wheels roll smoothly instead of dragging!' },
    { q: 'Folding a flat sheet of paper into a cylinder tube makes it:', ans: 'Much stronger for holding books on top', opts: ['Much stronger for holding books on top', 'Softer like cotton', 'Impossible to bend', 'Smaller than a coin'], ans: 'Much stronger for holding books on top', why: 'Shape changes how well a material carries weight!' },
    { q: 'A flagpole uses a pulley (wheel + rope) at the top to:', ans: 'Pull the flag up smoothly from the ground', opts: ['Pull the flag up smoothly from the ground', 'Freeze the rope', 'Make it invisible', 'Paint the sky'], ans: 'Pull the flag up smoothly from the ground', why: 'Pulleys change the direction of your pulling force!' },
  ],
  adst_coding_digital: [
    { q: 'In coding, what is a step-by-step list of instructions called?', ans: 'An algorithm', opts: ['An algorithm', 'A sandwich', 'A glacier', 'A sneeze'], why: 'Computers follow exact step-by-step algorithms!' },
    { q: 'Starlight needs to hop forward 4 times. Which code block is cleanest?', ans: 'REPEAT 4 times: Hop Forward', opts: ['REPEAT 4 times: Hop Forward', 'Spin upside down once', 'Hop Backward 2 times', 'Delete the trail'], why: 'A LOOP repeats actions cleanly without writing duplicates!' },
    { q: 'Your unicorn robot went LEFT when you wanted RIGHT. Fixing that mistake is called:', ans: 'Debugging', opts: ['Debugging', 'Freezing', 'Painting', 'Snoozing'], why: 'Finding and fixing code bugs is called debugging!' },
    { q: 'A stranger online asks for your full name, school, and home address. What do you do?', ans: 'Never share it — tell a trusted grown-up right away!', opts: ['Never share it — tell a trusted grown-up right away!', 'Tell them everything', 'Send a photo of your house', 'Keep it a secret'], why: 'Private info always stays safe with you and trusted adults!' },
    { q: 'How do you show good digital citizenship in a kids’ game?', ans: 'Be kind, respectful, and ask before sharing photos', opts: ['Be kind, respectful, and ask before sharing photos', 'Call other players mean names', 'Click weird pop-up links', 'Share your password'], why: 'Online kindness makes games fun for everyone!' },
    { q: 'If a tablet says “Download FREE 1,000,000 gems NOW — click here!”, what should you do?', ans: 'Do NOT click — close it and check with a grown-up', opts: ['Do NOT click — close it and check with a grown-up', 'Click it ten times', 'Type your parents’ email', 'Share your password'], why: 'Tricky pop-ups can be unsafe — trusted adults help check!' },
    { q: 'What makes a STRONG password?', ans: 'A mix of silly words, numbers, and symbols only you and parents know', opts: ['A mix of silly words, numbers, and symbols only you and parents know', '1234', 'Your first name only', 'password'], ans: 'A mix of silly words, numbers, and symbols only you and parents know', why: 'Strong passwords keep your account safe!' },
    { q: 'Putting steps in the exact right order (like socks THEN shoes!) is called:', ans: 'Sequencing', opts: ['Sequencing', 'Deleting', 'Crashing', 'Drawing'], why: 'Order matters when computers follow instructions!' },
    { q: 'A coding rule like “IF it is raining, THEN open umbrella” is called a:', ans: 'Conditional (if/then choice)', opts: ['Conditional (if/then choice)', 'Loop', 'Bug', 'Monitor'], ans: 'Conditional (if/then choice)', why: 'Conditionals help programs make smart decisions!' },
  ],
  art_visual: [
    { q: 'What SECONDARY colour do you get when you mix YELLOW + BLUE paint?', ans: 'Green', opts: ['Green', 'Orange', 'Purple', 'Brown'], why: 'Yellow + Blue = Green (just like BC evergreens)!' },
    { q: 'What colour do you get when you mix RED + YELLOW paint?', ans: 'Orange', opts: ['Orange', 'Green', 'Purple', 'Grey'], why: 'Red + Yellow = sunny sunset Orange!' },
    { q: 'What colour do you get when you mix RED + BLUE paint?', ans: 'Purple', opts: ['Purple', 'Green', 'Orange', 'Pink'], why: 'Red + Blue = magical royal Purple!' },
    { q: 'Which colours are called COOL colours that feel like snow, water, and calm skies?', ans: 'Blue, green & purple', opts: ['Blue, green & purple', 'Red, orange & yellow', 'Black & neon pink', 'Brown & gold'], why: 'Blues, greens, and purples feel chilly and peaceful!' },
    { q: 'Adding WHITE to a colour to make it lighter (like dark blue → sky blue) creates a:', ans: 'Tint', opts: ['Tint', 'Shadow', 'Square', 'Sound'], why: 'Adding white makes a lighter tint; adding black makes a darker shade!' },
    { q: 'In a drawing of mountains and a cabin, things in the FRONT (foreground) usually look:', ans: 'Bigger and lower on the page', opts: ['Bigger and lower on the page', 'Tiny and invisible', 'Upside down', 'Behind the sky'], why: 'Foreground = close & big; background = far & smaller!' },
    { q: 'Red, yellow, and blue are called what kind of colours?', ans: 'Primary colours', opts: ['Primary colours', 'Invisible colours', 'Neon shadows', 'Texture colours'], why: 'You cannot mix other paints to make primary colours!' },
    { q: 'Which colours are called WARM colours that feel like sunshine and campfires?', ans: 'Red, orange & yellow', opts: ['Red, orange & yellow', 'Blue, green & purple', 'Grey & black', 'White & silver'], why: 'Warm colours feel bright, cozy, and energetic!' },
    { q: 'When both sides of a butterfly wing match like a mirror, that design has:', ans: 'Symmetry', opts: ['Symmetry', 'Gravity', 'Friction', 'Tempo'], why: 'Symmetry means both halves mirror each other!' },
    { q: 'Adding BLACK to a colour to make it darker (like blue → midnight blue) creates a:', ans: 'Shade', opts: ['Shade', 'Tint', 'Rhythm', 'Pitch'], why: 'White makes a tint; black makes a darker shade!' },
  ],
  art_music_drama: [
    { q: 'In music, what tells us whether a song is FAST or SLOW?', ans: 'Tempo', opts: ['Tempo', 'Colour', 'Shape', 'Temperature'], why: 'Tempo is the speed of the music!' },
    { q: 'In music, what tells us whether a sound is LOUD or SOFT?', ans: 'Dynamics', opts: ['Dynamics', 'Rhyme', 'Gravity', 'Friction'], why: 'Dynamics add excitement — soft tiptoes vs loud thunder!' },
    { q: 'In music, what tells us whether a note is HIGH (bird chirp) or LOW (bear growl)?', ans: 'Pitch', opts: ['Pitch', 'Perimeter', 'Erosion', 'Mass'], why: 'High pitch = tiny fast vibrations; low pitch = big slow vibrations!' },
    { q: 'Drums, shakers, and xylophones belong to which instrument family?', ans: 'Percussion', opts: ['Percussion', 'Strings', 'Brass', 'Trees'], why: 'Percussion instruments make sound when struck, shaken, or scraped!' },
    { q: 'In drama, using big arm movements, facial expressions, and different voices helps show:', ans: 'Your character’s feelings and personality', opts: ['Your character’s feelings and personality', 'What time lunch is', 'Nothing at all', 'Only math answers'], why: 'Actors tell stories with body, face, AND voice!' },
    { q: 'Clapping along to the steady pulse you feel in a song is following the:', ans: 'Beat', opts: ['Beat', 'Colour', 'Texture', 'Radius'], why: 'The steady beat is the heartbeat of music!' },
    { q: 'Guitars, violins, and harps belong to which instrument family?', ans: 'Strings', opts: ['Strings', 'Percussion', 'Brass', 'Rocks'], why: 'Plucking or bowing strings makes them vibrate into notes!' },
    { q: 'In music, playing softly like tiptoeing snowflakes is called:', ans: 'Piano (soft dynamics)', opts: ['Piano (soft dynamics)', 'Forte (loud)', 'Fast tempo', 'High jump'], why: 'Piano = soft; Forte = loud and strong!' },
    { q: 'In a story skit, freezing silently like a statue to show a key moment is called a:', ans: 'Tableau', opts: ['Tableau', 'Chorus', 'Rhyme', 'Gradient'], ans: 'Tableau', why: 'A tableau tells a dramatic story without a single word!' },
  ],
  phe_health_safety: [
    { q: 'According to Canada’s Food Guide, what should be your drink of choice every day?', ans: 'Water', opts: ['Water', 'Sugary soda all day', 'Only syrup', 'Melted snow off the street'], why: 'Clean water keeps your brain and muscles hydrated!' },
    { q: 'Half your plate in Canada’s Food Guide is filled with:', ans: 'Vegetables and fruits', opts: ['Vegetables and fruits', 'Only candy', 'Only butter', 'Only chips'], why: 'Colourful veggies and fruits give vitamins and energy!' },
    { q: 'What MUST you always wear when riding a bike, scooter, or skiing?', ans: 'A properly fitted helmet', opts: ['A properly fitted helmet', 'Flip-flops only', 'A blindfold', 'Nothing on your head'], why: 'Helmets protect your amazing brain!' },
    { q: 'Why do growing 7-year-olds need about 9–11 hours of sleep each night?', ans: 'Sleep helps your brain lock in learning and your body grow strong!', opts: ['Sleep helps your brain lock in learning and your body grow strong!', 'Only to miss morning', 'Because beds are magic rockets', 'Sleep does nothing'], why: 'Rest boosts memory, mood, and energy for play!' },
    { q: 'When crossing a snowy street, the safest step is to:', ans: 'Stop, look left-right-left, and make eye contact with drivers', opts: ['Stop, look left-right-left, and make eye contact with drivers', 'Run across without looking', 'Close your eyes', 'Walk between parked trucks'], why: 'Stopping and making eye contact keeps you seen and safe!' },
    { q: 'Washing your hands with soap for 20 seconds helps stop:', ans: 'Germs from spreading', opts: ['Germs from spreading', 'Rainbows from glowing', 'Trees from growing', 'Snow from melting'], why: 'Sing “Happy Birthday” twice while scrubbing!' },
    { q: 'How does wearing layers in winter keep you warmer?', ans: 'Layers trap warm air and let you adjust easily', opts: ['Layers trap warm air and let you adjust easily', 'They make you disappear', 'They stop gravity', 'They attract rain'], ans: 'Layers trap warm air and let you adjust easily', why: 'Base layer + fleece + waterproof shell works best in BC!' },
    { q: 'Who are TRUSTED ADULTS you can always ask if you feel unsafe or worried?', ans: 'Parents, teachers, coaches, or school helpers', opts: ['Parents, teachers, coaches, or school helpers', 'A stranger online', 'A noisy raccoon', 'Nobody ever'], ans: 'Parents, teachers, coaches, or school helpers', why: 'Safe adults always listen and help!' },
    { q: 'About how many minutes of active play (running, riding, dancing) help kids stay strong each day?', ans: 'At least 60 minutes (1 hour)', opts: ['At least 60 minutes (1 hour)', '0 minutes', '2 minutes', '24 hours straight'], ans: 'At least 60 minutes (1 hour)', why: 'Daily movement builds strong hearts, bones, and happy moods!' },
  ],
  phe_feelings_mindset: [
    { q: 'You feel super frustrated because a math puzzle feels tricky. Which calming tool helps BEST?', ans: 'Take 3 slow belly breaths and ask for a hint', opts: ['Take 3 slow belly breaths and ask for a hint', 'Throw the tablet', 'Shout at your sibling', 'Quit forever'], why: 'Slow breaths calm your brain so your thinking power turns back on!' },
    { q: 'Which sentence shows a GROWTH MINDSET?', ans: '“I can’t do it YET — I’ll try a new strategy!”', opts: ['“I can’t do it YET — I’ll try a new strategy!”', '“I’m bad at this forever.”', '“Mistakes are terrible.”', '“I’ll never try hard things.”'], why: 'Adding the magic word YET helps your brain grow stronger!' },
    { q: 'Two friends both want the last swing at recess. What is the FAIREST solution?', ans: 'Take turns using a timer or count to 20', opts: ['Take turns using a timer or count to 20', 'Push each other', 'Hide the swing', 'Stop being friends'], why: 'Listening and taking turns solves conflicts peacefully!' },
    { q: 'A classmate looks sad sitting alone on the buddy bench. What is empathy?', ans: 'Imagining how they feel and inviting them to play', opts: ['Imagining how they feel and inviting them to play', 'Laughing and walking away', 'Taking their snack', 'Ignoring them'], why: 'Empathy helps us care for others and build kind friendships!' },
    { q: 'Setting a small goal like “I will read 10 minutes after dinner” helps you build:', ans: 'Confidence and healthy habits', opts: ['Confidence and healthy habits', 'A taller volcano', 'More homework forever', 'Zero free time'], why: 'Small daily steps lead to big proud achievements!' },
    { q: 'When your team works together on a group project, the BEST habit is to:', ans: 'Listen to everyone’s ideas and share jobs fairly', opts: ['Listen to everyone’s ideas and share jobs fairly', 'Do everything alone without talking', 'Laugh at others’ ideas', 'Quit halfway'], why: 'Teamwork makes projects stronger and way more fun!' },
    { q: 'Using “I feel ___ when ___” helps you:', ans: 'Share feelings calmly so others can understand and help', opts: ['Share feelings calmly so others can understand and help', 'Start a shouting match', 'Hide forever', 'Blame the weather'], ans: 'Share feelings calmly so others can understand and help', why: '“I-messages” solve problems kindly!' },
    { q: 'What happens in your brain when you try a tricky puzzle and make a mistake?', ans: 'Your brain grows stronger new pathways as you learn!', opts: ['Your brain grows stronger new pathways as you learn!', 'Your brain shrinks', 'You can never try again', 'Nothing ever happens'], ans: 'Your brain grows stronger new pathways as you learn!', why: 'Mistakes are actually proof that you are learning!' },
    { q: 'Naming your feeling (“I feel nervous right now”) helps you:', ans: 'Choose a calm tool that works for you', opts: ['Choose a calm tool that works for you', 'Make the feeling worse', 'Forget your name', 'Run away'], ans: 'Choose a calm tool that works for you', why: '“Name it to tame it” helps kids self-regulate!' },
  ],
};

export function getSocialAppliedQuest(topicId, grade = 2, recentRankMap = null) {
  const g = grade === 3 ? 3 : 2;
  const list = SOCIAL_APPLIED_DATA[topicId] || SOCIAL_APPLIED_DATA.soc_regions;
  const it = pickLeastRecent(list, (x) => x.q, recentRankMap);
  const subject = topicId.startsWith('adst_') ? 'adst' : topicId.startsWith('art_') || topicId.startsWith('phe_') ? 'artsPhe' : 'world';
  const badgeMap = {
    soc_regions: '🗺️ Canada Regions',
    soc_citizenship: '🤝 Citizenship',
    soc_indigenous_cultures: '🌿 First Peoples',
    soc_indigenous_innovations: '🛶 Indigenous Innovations',
    adst_design_cycle: '🛠️ ADST Design',
    adst_structures: '🌉 Structures & Machines',
    adst_coding_digital: '💻 Coding & Safety',
    art_visual: '🎨 Visual Art',
    art_music_drama: '🎶 Music & Drama',
    phe_health_safety: '🥦 Health & Safety',
    phe_feelings_mindset: '💛 Mindset & Teamwork',
  };
  return {
    subject,
    topicId,
    grade: g,
    badge: badgeMap[topicId] || '✨ BC Quest',
    title: 'BC Explorer Challenge',
    prompt: it.q,
    options: shuffle(it.opts),
    answer: it.ans,
    hint: 'Think about what helps people, communities, and nature thrive!',
    why: it.why,
  };
}
