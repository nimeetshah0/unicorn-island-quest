# Unicorn Island Quest 🦄🏔️❄️

An open-source, offline-first web app designed for 7-year-old explorers to play independently over winter break — aligned with the **British Columbia (BC) Grade 2 & Grade 3 Curriculum**!

**Live site:** [https://unicorns.nimhq.com](https://unicorns.nimhq.com)

## Features

- **Guided 3-Step Onboarding:** Pick a unicorn or BC animal buddy (*Starlight*, *Aurora*, *Frosty*, *Coral*, *Spirit Bear*, *Snowy Owl*), enter your name, choose Grade 2 or Grade 3, and enter your snowy Unicorn Island.
- **🔊 Read-to-Me Audio Support:** Built-in browser speech buttons on prompts and stories so early readers can play without adult help.
- **Unicorn Island Gamification:**
  - **8 Collectible Hatchable Unicorns:** Every **3 wins** in any lodge charges a **Mystery Unicorn Egg** — tap to hatch a brand-new unicorn and welcome it onto your island!
  - **Magic Gems (`✨`), Streaks (`🔥` / `🌈`), & 6 Keeper Levels:** Correct streaks earn bonus Gems; Keeper Level tracks *lifetime* Gems earned so feeding treats never drops your level.
  - **Unicorn Stables:** Spend Magic Gems on **Starlight Apples**, **Maple Carrots**, and **Rainbow Cupcakes** to fill Friendship Hearts (5 hearts earns a golden crown on the island!).
  - **14-Day Winter Adventure Map & 12 Island Decorations** tucked cleanly inside accessible modals.
- **4 Focused BC Curriculum Lodges (one mini-game on screen at a time):**
  - **🔢 Math Lodge:** *Number Magic* (Double Ten-Frames & Base-10 Blocks), *Cocoa Shop* (real Canadian coins, no penny!), *Patterns & Balance Scale*, *Berry Pies & Cookie Arrays*.
  - **📖 Story Cabin:** *Story Maker* (with Save & Read Aloud), *Word Snowflakes* (word families, compound sentences, prefixes/suffixes, complex sentences), *Story Detective* (clue highlighting).
  - **🔬 Science Lab:** *Animal Life Cycles* (metamorphic vs non-metamorphic), *Kitchen Changes* (physical vs chemical), *Ice to Steam* thermometer, *Water Cycle*, *Sled Forces*.
  - **🧭 World & Inventor:** *Canada Postcards*, *Indigenous Innovations* (respectful BC & global Indigenous engineering), *Winter Inventor* (ADST design missions).
- **☕ Grown-Ups Corner:** Switch Grade 2/3 mode, toggle Snowy Day / Cozy Night theme, replay kid welcome, browse everyday conversation starters (Car, Grocery, Kitchen, Walk, Bedtime, Play), review BC’s 4-point Proficiency Scale & curriculum roadmap, and print a 1-page fridge cheat sheet.

## Run Locally (No Build Step!)

1. Double-click `index.html` in Finder/Explorer — works 100% offline with progress saved in `localStorage`.
2. Or serve locally with Python:
   ```bash
   python3 -m http.server 8000
   ```

## Deploy to Firebase Hosting

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest deploy --only hosting
```

## License

MIT License — see [LICENSE](LICENSE).
