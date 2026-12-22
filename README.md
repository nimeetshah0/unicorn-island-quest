# Unicorn Island 3D — Unicorn Academy × BC Grade 2 & 3 Quest 🦄🏔️✨

An open-source, browser-based **3D open-world Unicorn Academy game** built with **Three.js + Vite + WebGL2 PBR shaders**, designed so a 7-year-old can explore independently while practicing the **British Columbia (BC) Grade 2 & Grade 3 Curriculum**!

**GitHub:** [https://github.com/nimeetshah0/unicorn-island-quest](https://github.com/nimeetshah0/unicorn-island-quest)  
**Target Live URL:** [https://unicorns.nimhq.com](https://unicorns.nimhq.com)

## Highlights

- **High-Craft Browser 3D World (`Three.js` WebGL2 PBR + Custom GLSL Shaders):**
  - Atmospheric Day ↔ Magical Twilight / Aurora sky dome with twinkling stars and Northern Lights ribbons.
  - Stylized animated coastal inlet water with Fresnel reflections, ripples, sun/moon sparkles, and shoreline foam.
  - Luminous translucent rainbow arch, soft GPU snowfall, ACES filmic tone mapping, `RoomEnvironment` PBR lighting, soft sun shadows, and calibrated `UnrealBloomPass` + `OutputPass`.
- **5 Explorable Biomes & Quest-Gated Rainbow Gates:**
  1. **Unicorn Sanctuary & Stables** `(0, 0)` — Cozy cedar cabin with glowing amber windows & chimney smoke, open-air stables, crystal fountain, and wardrobe crystal.
  2. **Whispering Math Meadow** `(-26, 12)` — Golden number monoliths, Canadian Cocoa Stand, and Math Quest Shrine.
  3. **Starlight Story Woods** `(28, 10)` — Giant lantern-lit Storybook Cedar Tree & Story Quest Shrine *(unlock via Bond Lv 2 or 2 quests)*.
  4. **Glacier Science Peaks** `(-22, -28)` — Ice crystals, waterfall ribbon, thermal spring & Science Quest Shrine *(unlock via Bond Lv 3 or 4 quests)*.
  5. **Crystal Summit** `(24, -30)` — Crystal pavilion, rainbow sky-bridge, cedar canoe dock, Inukshuk landmark & World/ADST Quest Shrine *(unlock via Bond Lv 4 or 6 quests)*.
- **Unicorn Academy Bonding, Care & Customization:**
  - Create **your own 3D kid avatar** (6 skin tones, 5 hairstyles, 8 hair colours incl. rainbow tips, 6 winter outfits, 6 accessories) and **your 3D unicorn pet** (7 coats, 7 layered manes, 4 gleaming horns, 7 accessories incl. flapping Pegasus wings!).
  - **Starter set free — deluxe upgrades gated behind BC Grade 2 & 3 puzzles** (or Magic Gems earned by playing!).
  - **Care & Bond Levels (Lv 1 → Lv 5):** Feed tossed 3D apples (unicorn trots over to eat!), brush, pet, watch it autonomously dip down to graze on snow-clover, unlock **Mount & Ride (Lv 2)**, **Sky Glide Jump (Lv 3)**, **Rainbow Magic Burst (Lv 4)**, and **Golden Royal Halo (Lv 5)**!
- **Built-in `☕ Grown-Ups` Corner:** Switch Grade 2/3 mode, toggle Alpine Day / Twilight Aurora sky, replay the 3D Welcome Studio, browse the everyday conversation deck, BC 4-point Proficiency Scale, Grade 2 → 3 curriculum roadmap, and print a 1-page fridge cheat sheet.

## Run Locally & Build

```bash
npm install
npm run dev      # local dev server
npm run build    # outputs production dist/
npm run preview  # preview dist/ locally
```

## Deploy to Firebase Hosting

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest deploy --only hosting
```

## License

MIT License — see [LICENSE](LICENSE).
