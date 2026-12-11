# Alexander

A 2D dark fantasy action game for the browser. No game engine and no libraries:
only HTML, CSS and plain JavaScript (Canvas for the picture, Web Audio for the sound).

## How to run

Open `index.html` in a browser (double click). The main menu appears: choose
Singleplayer, then your hero on the hero screen (Alexander or Alex), then Fight: a black loading
screen, the map fades in, and a beam of light brings your hero down (`js/08e-intro.js`, times in `INTRO`).
Settings has the music switch and the enemy difficulty. Multiplayer opens Host and Join
(both say "Soon" for now).

## The two heroes

| Key | Alexander, Knight of the Blood Moon | Alex, Blade of the Violet Night |
| --- | --- | --- |
| J | sword combo (3 hits) | three quick cuts; in the air a spinning cut |
| K | heavy slam, plunge in the air | Rift Cleave: a rift runs along the ground and throws enemies up; plunge in the air |
| L | dash, no damage while dashing | Shadow Step: a longer dash that cuts every enemy it passes |
| U | Shadow Orb (25) | Phantom Lance (20): pierces everybody and MARKS them; his next blade hit bursts the mark |
| I | Umbral Burst (40) | Mirror Guard (35): catch a blow or an arrow, take no damage, get energy back and answer with a wide cut |
| O | Eclipse | Night Reaper: appears behind every enemy near him, one cut each, then one blow on all of them |
| X | "Ohhh...." | "Hmm...." |

Alex has 90 health (Alexander 100) and runs faster. All his numbers are in `js/05b-heroes.js`.
Keep the folders together: the game loads its files from `css/`, `js/` and `assets/`.

## Controls

| Key | Action |
| --- | --- |
| A / D | move |
| W | jump |
| S | drop through a ledge, fall faster |
| J | light attack (3 hits) |
| K | heavy attack (plunge strike in the air) |
| L | dash (no damage while dashing) |
| U | ability 1 (Shadow Orb / Phantom Lance) |
| I | ability 2 (Umbral Burst / Mirror Guard) |
| O | the ultimate (Eclipse / Night Reaper), needs a full energy bar |
| X | a 2-second scene: the view zooms on Alexander and he says "Ohhh...." |
| P / M / R / H | pause, mute, restart, show or hide the controls |
| Q (while paused) | back to the main menu |
| G | developer view: shows the floor, the ledges and the hit boxes |

## Folders

```
index.html            the page
vfx-gallery.html      open it to see all 353 effects moving, with their names
css/style.css         page style (background, centred canvas)
js/01-settings.js     numbers you can tune (speed, damage, costs) + keyboard
js/02-audio.js        every sound effect, made by code
js/03-level.js        the map pictures and where their floors and ledges are
js/04-art.js          loads the map pictures, fog, dark corners
js/05-sprites.js      the list of character animations
js/05b-heroes.js      the two heroes: their numbers, animations, move names (HEROES)
js/06-effects.js      particles, sword trails, rain
js/06a-vfx-data.js    the list of all 353 effect pictures (size, frames, speed)
js/06b-vfx.js         plays the pixel-art effects: which one, at which moment
js/07-actors.js       Alexander and the enemies (the game rules)
js/07c-boss.js        ORIOS, the boss of the cave: his arrival, his moves, his effects, his health bar
js/07b-alex.js        the moves of Alex (Shadow Step, Rift Cleave, Phantom Lance, Mirror Guard, Night Reaper)
js/08-draw.js         draws the world and the characters
js/08d-hud.js         the HUD: portrait, health, energy, the four ability slots (pixel art)
js/08b-menu.js        the main menu and its settings
js/08c-select.js      the hero screen (after Singleplayer)
js/09-main.js         keyboard events and the main loop
assets/map/sky.png              the far background: sky, moon, cathedral (fixed on the screen)
assets/map/map1.png, map2.png   the near parts of the two map pictures (they scroll)
assets/map/cave.png             the second map: the cave (one picture, as big as the screen)
assets/map/source/              the map pictures as you made them
assets/menu-bg.jpg              the picture behind the main menu
assets/sprites/alexander/       one PNG strip per animation of Alexander
assets/sprites/alex/            one PNG strip per animation of Alex, cut from his sheet (source-sheet.webp)
assets/sprites/axe-knight/      the normal enemy (red knight with the axe)
assets/sprites/shield-knight/   the big armored enemy (blue knight with the shield)
assets/sprites/archer/          Eilf, the enemy archer
assets/sprites/fx/              effect pictures (orb, vortex, eruption, arrow)
assets/sprites/_original/       the character strips as they were before tools/fix_sprites.py repaired them
tools/fix_sprites.py            repairs AI-made animation frames (see "AI frames" below)
assets/vfx/                     353 pixel-art effects (PVFX Foundry, CC0), one folder per family
assets/sounds/                  recorded sounds (dash, sword, U, I, K, X, damage, enemy death, background, menu music)
assets/sounds/alex/             the recorded sounds of Alex: README.txt says which Pixabay sound goes in which file
assets/sounds/orios/            the recorded sounds of ORIOS (optional, see its README.txt)
assets/sprites/orios/           ORIOS's animations; source/ = the three AI sheets they are cut from
tools/orios_cut.py              cuts and repairs ORIOS's sheets
tools/fix_vfx_edges.py          repairs effects whose pictures were cut at the edge (see "Effects cut at the edge")
tools/make_art_pack.py          builds art-pack/: every character and animation, ready to send to an image AI
tools/art_pack_docs/            the README.md and PROMPT.txt that go into the art pack
tools/sprite_data.json          the sprite numbers the art pack is built from
assets/fonts/                   the two game fonts and their licenses
```

## Changing things

- **Game feel**: `js/01-settings.js` (run speed, jump, dash, damage, energy costs).
- **Map**: the map is two pictures side by side. Each one was cut into a far part
  (`sky.png`: it never moves) and a near part (`map1.png`, `map2.png`: they move with
  Alexander). `MAP` in `js/03-level.js` says where the pictures sit, where the solid
  stone is (`floors`) and where the thin ledges are (`platforms`). Between the floors
  there are pits: falling costs `pitDamage` health (`js/01-settings.js`) and puts
  Alexander back on the last safe stone. Press G in the game to see all of it over
  the picture. Only Alexander can stand on a thin ledge; enemies stay on the floors.
- **The second map (the cave)**: walk to the right end of the terrace with the brazier
  (small arrows show the way) and the screen goes dark, then Alexander is in the cave.
  The cave has no enemies and no exit, so there is no way back, and the background
  music stops there (pause, mute or the settings cannot start it again). R or the
  main menu start a new game in the ruins, with music. All of it is in
  `js/03-level.js` under MORE MAPS: `exits` (where the way out is and to which map),
  `CAVE` (its floor, wall, spawn, `enemies: []`, `music: false`, `rain: false`).
  To add a third map: write it like `CAVE`, add it to `MAPS`, and give the cave an
  exit `{ x, feet, to: 'name' }`. `TRAVEL` in `js/01-settings.js` is how long the
  dark moment lasts. Press G to see the exit as a green line.
- **Heroes**: `HEROES` in `js/05b-heroes.js`. `cfg` replaces numbers of `CFG` for that hero
  (health, speed, costs, damage), `light` / `heavy` / `plunge` are his J and K, `kit` holds the
  numbers of Alex's own moves, `moves` the names shown on the hero screen, the HUD and the H panel,
  `stats` the bars on the hero screen. What Alex's moves do is in `js/07b-alex.js`.
- **Alex's animations**: `ALEX_SPRITES` in `js/05b-heroes.js` (frames, speed). `ALEX_SCALE` is his size.
- **Alex's effects**: the `alex...` lines of `VFX_USE` in `js/06b-vfx.js`.
- **Alex's sounds**: put the files in `assets/sounds/alex/` with the names of its `README.txt`
  (the list is `HERO_FILES` in `js/02-audio.js`). A missing file is fine: the usual sound plays.
- **Hero screen**: the box `#select` in `index.html`, its look in `css/style.css`, what it does in
  `js/08c-select.js` (`SELECT_SHOW` = the moves each hero shows on his card).
- **AI frames** (`tools/fix_sprites.py`): AI makes every frame on its own, so frames disagree:
  the body slides, the light changes, a weapon vanishes, loose dots sit on the edges. The tool
  reads the untouched strips in `assets/sprites/_original/` and writes repaired ones to
  `assets/sprites/<character>/`: sharp edges without loose dots (the glow of magic stays soft),
  the same light in every frame, walk and run without sliding, an idle made from ONE good frame
  that breathes (it can never flicker), and only the good frames of a strip (`KEEP`: the run
  frames where the sword or the axe is missing are left out), and a part the AI forgot is put
  back (`PROPS`: the shield knight's shield in his wind-up, attack and hurt frames). To repair a new or changed
  picture: put it in `assets/sprites/_original/<character>/`, then run
  `python tools/fix_sprites.py` (needs `pip install pillow numpy scipy`). If it prints new
  frame numbers, write them in `js/05-sprites.js` or `js/05b-heroes.js`.
- **HUD** (`js/08d-hud.js`): hand-made pixel art on a 2-pixel grid. Colours in `HC`, the icons
  in `ICON_ART` (16 x 16, `#` = colour, `+` = shade) and `ICON_FN`, the numbers and keys in the
  small pixel font `GLYPHS`. The portrait shows the part `face` of each hero (`js/05b-heroes.js`).
  `HUD_STYLE = 'classic'` brings back the first HUD.
- **ORIOS, the boss of the cave** (`js/07c-boss.js`): two seconds after you enter the cave the
  ground shakes, a rift opens, he rises, screams, and the view closes in on him while he laughs
  and his name appears; then his health bar comes in. He hovers, dashes through you, leaps over
  you and laughs at random moments. For now he does not attack and cannot die (his health stops
  at 1): `BOSS.canDie = true` changes that. His numbers (health, size, speed, how often he
  laughs, how long he waits) are in `BOSS`. His pictures were cut from the three AI sheets in
  `assets/sprites/orios/source/` by `tools/orios_cut.py`, which also repairs them: the black
  inside his halo and between his arms is made see-through (his face stays black), every frame
  gets the same size, place and light, and the laugh is put together from the frames where he
  really laughs (`ANIMS` in that file). His effects are the `boss...` lines of `VFX_USE`.
  His sounds are made by code until you put recordings in `assets/sounds/orios/` (see its README.txt).
  His music (`assets/sounds/orios/music.mp3`, "Vordt of the Boreal Valley", trimmed so it loops
  without a silent gap) starts when he appears and follows Settings > Music, M, pause and restart
  (`BOSS_MUSIC` in `js/02-audio.js`). His pictures are never still: the frames blend into each other,
  his robe ripples, he breathes, crouches, stretches, squashes when he lands and leans into his dash
  (`bossPose` in `js/07c-boss.js`).
- **ORIOS's laugh**: `laugh.mp3` and `laugh2.mp3` in `assets/sounds/orios/` are the two halves of
  your long laugh recording, cut at the pause in the middle (2.56 s and 2.01 s, no
  silence before them). He uses them one after the other. The laugh animation is stretched so it
  lasts exactly as long as the sound that plays with it: `BOSS.laughs` in `js/07c-boss.js` (sound name
  and length).
- **"Ohhh...." after his entrance**: when his name fades, the view goes to your hero by itself (like
  pressing X): the box says "Ohhh...." and the voice plays, then the fight begins and the keys work
  again. The words and the sound are `BOSS.react`. Alexander's voice is `sound_X.mp3`; Alex uses
  `assets/sounds/alex/voice_ohh.mp3` if you add one, otherwise a code-made voice (never Alexander's).
- **The ruins must be cleared**: in the first map a killed enemy stays dead (also after you die or
  respawn), and the way to the cave stays sealed (red runes) until every enemy is dead. A skull counter
  under the HUD shows how many are left; near the sealed way a box says so. When the last one falls,
  "THE WAY IS OPEN" appears. This is `clear: true` on the map in `js/03-level.js` (remove it to bring
  back the old rule). R or a new game brings all 8 enemies back.
- **Effects cut at the edge**: a few effect pictures of the pack were cut at the top or the side (the
  purple beam of both ultimates ended in a flat line). `tools/fix_vfx_edges.py` makes those frames
  bigger and lets the light fade out instead: `magic-circle`, `fire-pillar`, `ground-slam`,
  `shadow-cast`. The old pictures are in `assets/vfx/_original/`, the new sizes in
  `js/06a-vfx-data.js` (marked "fixed edges").
- **Art pack (better characters)**: `python tools/make_art_pack.py` writes `../art-pack/Alexander-Art-Pack/`:
  every character, every animation (strip, single frames, GIF at game speed), a contact sheet and a
  reference picture of each character, the untouched AI originals, the maps with their collision lines,
  `manifest.json` with all the numbers, `PROMPT.txt` to paste into the image AI and a README that says
  how the new pictures go back into the game.
- **Main menu**: the words are in `index.html` (`#menu`, with `#menu-multi` for Host / Join), the look in `css/style.css`,
  what each line does in `js/08b-menu.js`. Background: replace `assets/menu-bg.jpg`.
- **The X scene**: `EMOTE` in `js/01-settings.js` (how long, how close the view goes,
  the words). The pose is `assets/sprites/alexander/emote.png`, the voice is
  `sound_X.mp3` (the `emote` line in `FILES`, `js/02-audio.js`). While it plays the
  enemies wait and nothing can hurt Alexander.
- **Menu music**: `MENU_MUSIC` in `js/02-audio.js`. If that file is missing, the menu
  plays the game's background sound. Browsers only start sound after the first
  click or key on the page.
- **Difficulty**: the `DIFFICULTY` table in `js/01-settings.js` (enemy health, damage
  and speed for easy, medium and hard).
- **Animations**: every strip in `assets/sprites/alexander/` is a row of equal-size
  frames, facing right, feet 12 pixels above the bottom edge. The number of frames
  and the speed of each animation are in `js/05-sprites.js`.
- **Enemies**: their numbers (health, speed, damage, size) are in `ENEMY` in
  `js/01-settings.js`, their animations in `ENEMY_SPRITES` in `js/05-sprites.js`,
  and where they stand in `ENEMY_SPAWNS` in `js/03-level.js`.
- **Sounds**: recorded files are listed in the `FILES` table at the top of
  `js/02-audio.js` (file name, volume, start). Every other sound is a small recipe
  made by code in the same file; its volume is in the `LEVEL` table.
  The ultimate (O) has a line ready there: put a file named `ult.mp3` in
  `assets/sounds` and remove the `//` at the start of the `ultStart` line.
- **Ability effects**: the pixel-art rings, cuts and lightning of I and O are drawn
  by `js/06-effects.js` (colours in `PAL`, pixel size in `PX`).
- **Pixel effects (VFX)**: the table `VFX_USE` at the top of `js/06b-vfx.js` says which
  effect plays at which moment (footstep, landing, dash, hit, K, U, I, O, death...).
  Change a name there to use another effect. To play one anywhere in the code:
  `vfx('fire/fire-pillar', x, y);`. Open `vfx-gallery.html` to see every effect and
  click one to copy its line. The fires and the mist that always play on the map
  are in `VFX_AMBIENT` in the same file.
- **Loading screen**: the box in `index.html` (`#loading`), styled in `css/style.css`.
- **Fonts**: declared in `css/style.css`, chosen in `js/01-settings.js`
  (`F_TITLE`, `F_DISPLAY`, `F_BODY`).

## Credits

- Fonts: Jacquard 24 and Pixelify Sans, both under the SIL Open Font License 1.1
  (license texts in `assets/fonts/`).
- VFX from PVFX Foundry by Pixel VFX Studio, version 1.3.0, CC0 1.0
  (https://nerijs.itch.io/pvfx-foundry, license text in `assets/vfx/LICENSE.txt`).
