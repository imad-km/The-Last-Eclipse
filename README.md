# The Last Eclipse

A 2D dark fantasy action game for the browser. No game engine and no libraries:
only HTML, CSS and plain JavaScript (Canvas for the picture, Web Audio for the sound).

The first frame of every character (Theron, Edrik, the enemies, THE REAPER, the Angel) was drawn by
RedZed in **Adobe Illustrator**; the other frames of their animations were made from those first frames.

## How to run

Open `index.html` in a browser (double click). The main menu appears: choose
Singleplayer: the opening story plays (Esc skips it), then the game starts with Theron: a black loading
screen, the map fades in, and a beam of light brings him down (`js/08e-intro.js`, times in `INTRO`).
In multiplayer each player chooses Theron or Edrik in the lobby.
After the loading the studio intro plays by itself on a black screen (no key to press, it cannot be skipped). It
follows your dark cinematic sound (`assets/intro/boom.mp3`), which plays under the whole intro: the InfoBrains logo
appears with the logo reveal sound, its name is written letter by letter (8-bit blips), 1 s later they glide to the
left (whoosh), a short line grows in the middle and "DeadBorn Team" comes out of the line to the right just before the
big hit of the dark sound ("Presented by", then "A collaboration"). When the dark sound has ended: 2 s of black, then
the camp fades in with the menu music ("Hide", `assets/sounds/hide.mp3`) and the words of the menu. Times and
volumes: `STUDIO` in `js/08b-menu.js`; the sounds are in `assets/intro/` (your original files in `assets/intro/source/`).
(A browser may refuse any sound before the first click or key on a page: then the screen stays black with a small
"click to start", and the intro starts with its sounds at your click or key.) The hero screen (Training) opens over the same camp, and the heroes on it only breathe
(their idle animation; `SELECT_IDLE_ONLY` in `js/08c-select.js`). **Training** (main menu): choose Theron or Edrik, then the training ground under the blood moon
(`assets/map/training.png`). Esc > **Training**: endless energy and no cooldowns, endless health, the enemy level (Easy /
Medium / Hard), how many (1-8), which kind (mixed, axe knights, shield knights, archers), waves (a new wave when all fall);
"Apply" brings new enemies now. The settings are kept for next time.
After he arrives, the tutorial shows the moves one at a time (A D, W, J, K, L, U, I, O): each waits until you
do it, the enemies wait, Enter skips it. The HUD shows the slots K L U I O. The main menu is the camp in the
ruins: the knight sits still by the fire (the fire moves, sparks and embers rise, his sword glows).
Settings has the music switch and the difficulty (Easy, Medium, Hard). The first time, the game asks your
name and gives you a player ID (Change in the menu). Multiplayer opens Host and Join (see "Multiplayer").

## The two heroes

| Key | Theron, Knight of the Blood Moon | Edrik, Blade of the Violet Night |
| --- | --- | --- |
| J | sword combo (3 hits) | three quick cuts; in the air a spinning cut |
| K | heavy slam, plunge in the air | Rift Cleave: a rift runs along the ground and throws enemies up; plunge in the air |
| L | dash, no damage while dashing | Shadow Step: a longer dash that cuts every enemy it passes |
| U | Shadow Orb (25) | Phantom Lance (20): pierces everybody and MARKS them; his next blade hit bursts the mark |
| I | Umbral Burst (40) | Mirror Guard (35): catch a blow or an arrow, take no damage, get energy back and answer with a wide cut |
| O | Eclipse | Night Reaper: appears behind every enemy near him, one cut each, then one blow on all of them |

Edrik has 90 health (Theron 100) and runs faster. All his numbers are in `js/05b-heroes.js`.
(In the code and the folders they keep their first names: `alexander` = Theron, `alex` = Edrik.)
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
| Esc | the pause menu in the middle: Resume, Restart (alone), Settings (music on / off), Exit (back to the main menu). P does nothing |
| M / R / H | mute, restart, show or hide the controls |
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
js/07-actors.js       Theron and the enemies (the game rules)
js/07c-boss.js        THE REAPER, the boss at the bottom of the abyss: his arrival, his moves, his effects, his health bar
js/07d-fall.js        the fall: the ground of the cave breaks and the hero falls into THE REAPER's hall
js/07e-reaper.js      THE REAPER's attacks: sword, blood swing, Dark Slash, blood spikes, Blood Harvest; his death
js/07b-alex.js        the moves of Edrik (Shadow Step, Rift Cleave, Phantom Lance, Mirror Guard, Night Reaper)
js/08-draw.js         draws the world and the characters
js/08d-hud.js         the HUD: portrait, health, energy, the four ability slots (pixel art)
js/08b-menu.js        the main menu and its settings
js/08c-select.js      the hero screen (not opened any more: Singleplayer is Theron, the lobby chooses in multiplayer)
js/08f-net.js         multiplayer: your name and ID, Host / Join, the lobby, and playing together
js/08g-story.js       the opening story (Singleplayer)
js/08h-finale.js      the last cinematic: THE REAPER'S CURSE (alone)
js/08i-pause.js       the pause menu: Resume, Restart, Settings (music), Exit
js/08j-tutorial.js    the tutorial after Theron arrives (Singleplayer): one move at a time, Enter skips it
js/08k-menu-scene.js  the main menu scene: the camp in the ruins, the knight by the moving fire
js/08l-training.js    Training: choose a hero, the training ground, Esc > Training (endless energy / health, enemies)
js/08m-points.js      multiplayer Points mode: the arena, levels 1 to forever, the points and the board
js/09-main.js         keyboard events and the main loop
server/               the multiplayer server for your VPS (see server/README.md)
assets/map/sky.png              the far background: sky, moon, cathedral (fixed on the screen)
assets/map/map1.png, map2.png   the near parts of the two map pictures (they scroll)
assets/map/cave.png             the second map: the cave (one picture, as big as the screen)
assets/map/arena.png            the arena of the Points mode (your picture, 1280 x 720; the original and the one with
                                your red floor lines are in assets/map/source/arena-original.png, arena-floors-red.png)
assets/map/abyss.png            the abyss he falls through (not a map: only seen during the fall)
assets/map/lair.png             the third map: the hall of THE REAPER, at the bottom of the abyss
assets/map/source/              the map pictures as you made them
assets/menu-bg.jpg              the picture behind the main menu
assets/sprites/alexander/       one PNG strip per animation of Theron
assets/sprites/alex/            one PNG strip per animation of Edrik, cut from his sheet (source-sheet.webp)
assets/sprites/axe-knight/      the normal enemy (red knight with the axe)
assets/sprites/shield-knight/   the big armored enemy (blue knight with the shield)
assets/sprites/archer/          Eilf, the enemy archer
assets/sprites/fx/              effect pictures (orb, vortex, eruption, arrow)
assets/sprites/_original/       the character strips as they were before tools/fix_sprites.py repaired them
tools/fix_sprites.py            repairs AI-made animation frames (see "AI frames" below)
assets/vfx/                     353 pixel-art effects (PVFX Foundry, CC0), one folder per family
assets/sounds/                  recorded sounds (dash, sword, U, I, K, X, damage, enemy death, background, menu music)
assets/sounds/alex/             the recorded sounds of Edrik: README.txt says which Pixabay sound goes in which file
assets/sounds/orios/            the recorded sounds of ORIOS (optional, see its README.txt)
assets/sounds/fall/             the recorded sounds of the fall (optional, see its README.txt)
assets/sprites/reaper/          THE REAPER's animations; source/ = your six AI sheets they are cut from
tools/reaper_cut.py             cuts and repairs THE REAPER's sheets
tools/reaper_data.json          what tools/reaper_cut.py measured (BOSS_SPRITES)
assets/sprites/orios/           the old boss ORIOS (not used now); tools/orios_cut.py cut him
tools/theron_attacks_cut.py     cuts Theron's new sheets (assets/sprites/alexander/source/new/: attack1-3, idle, heavy)
                                into the game strips; `python3 tools/theron_attacks_cut.py idle heavy` cuts only those
                                (idle: 6 frames, played forward and back; heavy K: 7 frames, the blow on frame 4;
                                the old strips are source/idle-old.png, heavy-old.png)
tools/fall_cut.py               cuts and repairs the two fall sheets (see "The fall")
tools/fall_data.json            what tools/fall_cut.py measured (frame sizes, where the swords lie)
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
  Theron). `MAP` in `js/03-level.js` says where the pictures sit, where the solid
  stone is (`floors`) and where the thin ledges are (`platforms`). Between the floors
  there are pits: falling costs `pitDamage` health (`js/01-settings.js`) and puts
  Theron back on the last safe stone. Press G in the game to see all of it over
  the picture. Only Theron can stand on a thin ledge; enemies stay on the floors.
- **The second map (the cave)**: walk to the right end of the terrace with the brazier
  (small arrows show the way) and the screen goes dark, then Theron is in the cave.
  The cave has no enemies and no exit, so there is no way back, and the background
  music stops there (pause, mute or the settings cannot start it again). R or the
  main menu start a new game in the ruins, with music. All of it is in
  `js/03-level.js` under MORE MAPS: `exits` (where the way out is and to which map),
  `CAVE` (its floor, wall, spawn, `enemies: []`, `music: false`, `rain: false`).
  The third map, `LAIR` (THE REAPER's hall), is reached only by falling (see "The fall").
  To add another map: write it like `CAVE`, add it to `MAPS`, and give a map an
  exit `{ x, feet, to: 'name' }`. `TRAVEL` in `js/01-settings.js` is how long the
  dark moment lasts. Press G to see the exit as a green line.
- **Heroes**: `HEROES` in `js/05b-heroes.js`. `cfg` replaces numbers of `CFG` for that hero
  (health, speed, costs, damage), `light` / `heavy` / `plunge` are his J and K, `kit` holds the
  numbers of Edrik's own moves, `moves` the names shown on the hero screen, the HUD and the H panel,
  `stats` the bars on the hero screen. What Edrik's moves do is in `js/07b-alex.js`.
- **Edrik's animations**: `ALEX_SPRITES` in `js/05b-heroes.js` (frames, speed). `ALEX_SCALE` is his size.
- **Edrik's effects**: the `alex...` lines of `VFX_USE` in `js/06b-vfx.js`.
- **Edrik's sounds**: put the files in `assets/sounds/alex/` with the names of its `README.txt`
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
- **The fall** (`js/07d-fall.js`, numbers in `FALL`): in the cave, walk to the middle (`FALL.x`).
  The cave shakes, glowing cracks run along the stone, the hero looks around ("?!"), and the floor
  breaks open under him. He cries "Aaaaaa" and his sword (Edrik: both swords) flies out of his hands.
  The view follows him down the abyss (`assets/map/abyss.png`): wind lines, stones and sparks rush
  past, his sword tumbles beside him. He crashes into THE REAPER's hall (`assets/map/lair.png`, the map
  `LAIR` in `js/03-level.js`): the earth shakes, dust, a shockwave, a crater with cracks. His sword
  lands next to him; he lies there dizzy, gets up and takes it again. The keys and the HUD come back,
  and two seconds later THE REAPER comes. His fall animations were cut from your two sheets by
  `tools/fall_cut.py`, which also repairs what the AI got wrong: Theron's dark background is
  taken away; the frames are lined up (in the air on the middle of his body, on the ground on his
  feet, and on the sword lying on the ground, so it does not move while he gets up); the same light
  in every frame; and the bad frames are left out (Edrik: the sword that comes back for one frame
  in the air, the green face, the frame where he lies the other way round, the swords on the ground
  that jump from place to place, the frame where both swords are gone). Where the AI let the
  swords appear from nowhere, the game draws them falling and lying on the stone until his hand
  takes them (`FALL_SWORDS`). The hero's cry "Aaaaa" when the ground breaks is your recording
  (`assets/sounds/scream_fall.mp3`; Edrik has the same cry a little higher,
  `assets/sounds/alex/voice_fall.mp3`), and the crash into the hall is your impact sound
  (`assets/sounds/fall/impact.mp3`, cut so the hit lands when he does). The other fall sounds are
  made by code until you put files in `assets/sounds/fall/` (see its README.txt). Your original
  files are kept in `assets/sounds/source/`.
- **THE REAPER, the boss at the bottom of the abyss** (`js/07c-boss.js`; it replaced the ghost ORIOS,
  whose pictures are still in `assets/sprites/orios/`): two seconds after the hero gets up from
  his fall, the hall shakes and starts to bleed. Blood seeps from the stone, a geyser of blood
  bursts out, a pool opens, and THE REAPER rises out of it, screams in a storm of blood, and the
  view closes in on him while he laughs and his name appears, written in blood that runs down
  from the letters. Then his blood-red health bar comes in. He walks at you, runs through you,
  leaps over you, laughs at random moments, and **fights** (`js/07e-reaper.js`, numbers in `REAPER`):
  - **Sword** (`melee`): a red glint, then the blade comes down in front of him. Step back or dash through.
  - **Blood swing** (`heavy`): a wider, slower swing that reaches far and shakes the hall. Jump or dash through.
  - **Dark Slash** (`slash`): a crescent of blood flies at you along the floor. Jump over it or dash through.
  - **Blood spikes** (`spikes`): his fist hits the floor, red cracks run toward you, then spikes of blood
    burst out one after the other. Move away or jump.
  - **Blood Harvest** (`ult`, his ultimate; on Medium the first one after 12 s of fight, then every 24 s): a red
    circle fills on the floor while the blood flows into him, then everything inside it erupts.
    Get out of the circle, or be in the air when it erupts.
  Dashing through any blow is a perfect dodge (energy), and Edrik's Mirror Guard catches them. Damage
  follows the difficulty (see **Difficulty** below: on Hard he chains attacks, throws two crescents,
  his spikes run both ways, and his servants rise with him). In multiplayer he goes for the nearest player, and every player sees the
  same attacks; the leader's game decides who is hit.
  **His death** (`BOSS.canDie`, `ENDING` in `js/07e-reaper.js`): he falls to his knees, then on his
  face, and his blood rises and takes him away (your 20-picture sheet, `assets/sprites/reaper/death.png`,
  cut from `source/death-sheet.png`). The earth shakes for 3 seconds, his music fades, his servants
  fall with him. Then the screen goes white, and the white gives way to the last screen:
  **THE END !** written in blood, "THE REAPER HAS FALLEN". Enter, Space or a click goes back to the
  main menu (in multiplayer you leave the room). Every player sees it.
  His numbers (health, size, speed, how often he laughs, how much he bleeds: `BOSS.blood`) are in `BOSS`.
  **His blood** (`BLOOD` in the same file): it always drips from his blade and his rags and
  makes pools on the floor that spread and dry away; red embers rise from him, veins of blood
  run through his cloak, a red glow breathes inside him, and a ring of blood turns under his
  feet. When he runs, blood sprays behind him and smears the floor; when he jumps and lands it
  splashes everywhere; when he laughs the blood whirls around him, it rains blood on the hall
  and the screen pulses red; when you hit him, blood spurts out (a heavy blow leaves a pool).
  His effects are the `boss...` lines of `VFX_USE` (`js/06b-vfx.js`), his blood sounds
  `bossHit` and `bloodSplash` in `js/02-audio.js`.
  His pictures were cut from your three AI sheets in `assets/sprites/reaper/source/` by
  `tools/reaper_cut.py`, which also repairs them: the labels written on the sheets are taken out,
  the dark background of the jump sheet and the checkerboard the AI painted behind the laugh
  are taken away (the blood around him stays soft and see-through), the three sheets drawn at
  three sizes get one size, every frame stands on his feet at the same place, and every frame
  has the same light. His sounds are made by code until you put recordings in
  `assets/sounds/orios/` (see its README.txt).
  His music (`assets/sounds/orios/music.mp3`, "Vordt of the Boreal Valley", trimmed so it loops
  without a silent gap) starts when he appears and follows Settings > Music, M, pause and restart
  (`BOSS_MUSIC` in `js/02-audio.js`). His pictures are never still: the frames blend into each other,
  his rags ripple (his feet stay on the floor), he crouches, stretches, squashes when he lands and
  leans into his dash (`bossPose` in `js/07c-boss.js`).
- **The boss's laugh**: `laugh.mp3` and `laugh2.mp3` in `assets/sounds/orios/` are the two halves of
  your long laugh recording, cut at the pause in the middle (2.56 s and 2.01 s, no
  silence before them). He uses them one after the other. The laugh animation is stretched so it
  lasts exactly as long as the sound that plays with it: `BOSS.laughs` in `js/07c-boss.js` (sound name
  and length).
- **"Ohhh...." after his entrance**: when his name fades, the view goes to your hero by itself (a short
  scene): the box says "Ohhh...." and the voice plays, then the fight begins and the keys work
  again. The words and the sound are `BOSS.react`. Theron's voice is `sound_X.mp3`; Edrik has
  `assets/sounds/alex/voice_ohh.mp3` (the same voice made higher, so it is his own). Replace them with your own recording whenever you want.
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
- **The "Ohhh...." scene** (after THE REAPER's entrance; the X key that played it for testing is gone): `EMOTE` in `js/01-settings.js` (how long, how close the view goes,
  the words). The pose is `assets/sprites/alexander/emote.png`, the voice is
  `sound_X.mp3` (the `emote` line in `FILES`, `js/02-audio.js`). While it plays the
  enemies wait and nothing can hurt Theron.
- **Menu music**: `MENU_MUSIC` in `js/02-audio.js`. If that file is missing, the menu
  plays the game's background sound. Browsers only start sound after the first
  click or key on the page.
- **Difficulty**: the `DIFFICULTY` table in `js/01-settings.js`. Alone you choose it in Settings;
  in multiplayer the leader chooses it in the lobby (everybody sees it there).
  - **Easy**: enemies have 70% health, do 55% damage, are slower, wait longer between attacks and
    see less far. THE REAPER has 70% health, does 60% damage, thinks slower, attacks less often,
    never chains attacks, does not know the blood swing, his warnings last longer, his first Blood
    Harvest comes after 22 s (then every 34 s) and is smaller.
  - **Medium**: the game as it is meant to be.
  - **Hard**: enemies have 140% health, do 145% damage, are faster, attack again sooner and see
    farther; archers shoot two arrows at once. THE REAPER has 145% health, does 130% damage,
    walks faster, attacks almost every time, often chains a second attack at once, throws a second
    crescent (high: do not jump into it), sends his spikes both ways, his Blood Harvest is bigger and
    comes after 7 s (then every 16 s). When the fight begins, 3 of his servants rise out of the blood
    (2 axe knights and an archer; in multiplayer a shield knight too: 4). They always see you and
    do not come back once dead.
- **The last cinematic: THE REAPER'S CURSE** (`js/08h-finale.js`): after the last blow THE REAPER falls, the hall
  shakes hard, then black, then: he lies dead a little away from Theron, his blood smoking, pushes himself up on his arms
  and laughs ("You think... I will die alone?"), his arm of black smoke reaches Theron's chest and the curse goes into him
  (violet veins, black smoke over the armour), "Take my curse... and suffer my fate!", he falls back, the earth shakes
  and his death of the fight plays (his blood rises and takes him, ash). Theron fights it, goes down on one knee, his sword leaves his
  hand, he falls; the view goes slowly to his face. A white light opens above him (rays, falling gold, feathers), Angel
  comes down from it in her true form (wings, crown, golden-white light, a choir), he lifts his head: "You... It's
  you..." "You're... an angel?" "Yes." She comes near, her hand of light to him, the view goes close, everything white:
  THE END, the curse creeps in from the edges. Enter / Space / J = next line, Esc = straight to
  THE END, then Enter or a click = the main menu. Alone only: in multiplayer the old ending plays (the earth shakes,
  white, THE END !), without Angel. Your sheets: `assets/finale/source/`,
  cut by `tools/finale_cut.py`. Positions, sizes, light, words: `FINALE`; `FINALE.on = false` brings back the old ending.
- **The opening story** (main menu > **Singleplayer**, before the game, `js/08g-story.js`): the dark forest, only Theron's lantern lights
  it. He comes from behind the rocks (your blue line), hears a groan, kneels by a dying soldier ("The... Reaper..."),
  walks on; Angel is not there yet: she comes in front of him by a teleportation (a pillar of light, a flash, she
  is white for a moment; her sound: `appear.mp3`, put your own there), then ("Close your eyes."): a purple circle, runes, a pillar of light, and he
  is gone; she looks at the empty place. Black, "BEYOND THE FOREST...", then the game begins with Theron in the
  ruins. Dialogue box with faces, names and words typed letter by letter. Rain falls (silver where the lantern
  lights it, splashes on the floor), thunder and a flash of lightning at the start. Your sounds in
  `assets/story/sounds/`: the rain, the thunder, Theron's steps, a wolf howling far away (at the start and when
  the soldier dies), and the teleportations (your magic teleport whoosh: `appear.mp3` when Angel comes, `teleport.mp3` 0.6 s later for Theron's; the old code-made ones are in `sounds/source/`; put your own
  `teleport.mp3` there to use another one). Angel's hand rises when she speaks and stays up until she is done.
  The soldier sits against a big tree (`tree.png`; where and how big: `STORY.tree`), head down, breathing; he
  lifts his head when he speaks, it moves while he talks, and falls again; when he dies it falls for good. Enter / Space / J = next line, Esc = skip. It does not touch the game,
  its maps or multiplayer. Positions, speed, darkness and the words: `STORY` and `storyScript()`. The pictures:
  `assets/story/` (your sheets in `source/`, cut by `tools/story_cut.py`).
- **Potions** (`js/07f-potions.js`): the red one gives 30 health back, the blue one 40 energy (`POTION`).
  Walk over one to drink it; a red one waits while your health is full, a blue one while your energy is full.
  Each one comes out of the floor with a pillar of light in its colour, floats, glows and sparkles; a dropped
  one jumps out of the dead enemy and blinks before it vanishes (24 s). How many, by the difficulty
  (`potions` in `DIFFICULTY`):
  - **Easy**: 3 in all: 1 in the ruins, 1 in the cave, 1 in THE REAPER's hall when his health is under 40%.
  - **Medium**: 3 in the ruins, 1 in the cave; a killed enemy leaves one 14% of the time (2 per map at most);
    in his hall one every 26 s (3 at most) and a red one when his health is under half.
  - **Hard**: 3 in the ruins, 2 in the cave; 20% from enemies (3 per map); in his hall one every 12 s (8 at most)
    and a red one at 75%, 50% and 25% of his health. In his hall they come where he is not, and they are red
    when somebody's health is low.
  Where they wait: `POTION_SPOTS`. The pictures: `assets/sprites/items/` (your sheet in `source/`, cut by
  `tools/potion_cut.py`, which also makes the orange one red). In multiplayer the leader decides when they
  come, and only one player can drink each one.
- **The archer's arrows**: when Eilf lets go, a cone of air bursts in front of the bow and a spark
  flashes on the string (`arrowLaunch`, `arrowSpark` in `VFX_USE`); the arrow itself is the arrow of the
  effects library, with the streaks of its speed (`arrowFly`).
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

## Multiplayer

Up to 4 players play the game together (co-op). The server is in `server/`
(how to put it on your VPS: `server/README.md`). It also serves the game, so
everybody just opens `http://185.218.126.87:9898/`.

- **Your profile**: the first time, the game asks your name and gives you a random player
  ID (`AX-` and 5 letters). Both are remembered in the browser; "Change" in the menu.
- **Host**: makes a room. The lobby shows the room ID (Copy button), every player with
  his hero, name, ID and status, your hero (◀ ▶ to change it) and the **difficulty**: the leader
  changes it with ◀ ▶ (Easy, Medium, Hard), the others see it change. Only the leader starts,
  when everybody else is ready (he can also start alone).
- **Mode** (the leader chooses with ◀ ▶, the others see it):
  - **Story**: the maps of the story and THE REAPER together, without the cutscenes.
  - **Points**: the arena under the blood tree (`assets/map/arena.png`). Level 1, 2, 3... it never ends. Each level
    brings a wave of enemies; when the last one falls the level is cleared, every player alive gets 100 x the level,
    and the next level comes after 3.4 s. Levels 1-3 are Easy, 4-6 Medium, 7 and after Hard, and from level 10 each
    level makes them stronger again (health +15%, damage +5%, a little faster). Level 1 has 3 enemies, one more
    each level (12 at most); archers come from level 2, shield knights from level 3. Points: 1 per point of damage,
    and a bonus per kill (axe 50, archer 60, shield 80, x1.5 on Medium, x2 on Hard). The board at the top right shows
    the level, how many enemies are left, and every player's points and kills (everybody sees it). Potions come on
    the three stones and the walkway at the start of each level: Easy 2 red + 1 blue, Medium 1 red + 1 blue, Hard
    1 red (+ 1 blue every second level), at most 6 waiting. The floors follow your red lines: the walkway and three
    stones you can jump up through (S drops down); in the arena heroes jump higher to reach them (`jumpMul`).
    Everything is in `POINTS` at the top of `js/08m-points.js` and `ARENA_MAP` in `js/03-level.js`.
    The difficulty of the lobby is hidden in Points (the arena makes its own).
- The Join, Connecting and Lobby screens show the camp of the main menu behind them.
- Mode and Chat need the new server (`server/server.js` version 3; `/health` shows it). With an old server the lobby
  says so in red.
- **Chat** (lobby): press **T** to write, **Enter** sends it to everybody in the room, **Esc** closes it. The
  messages show with the time and the name (120 letters at most, one message every 0.6 s).
- **Join**: type the room ID of your friend. A progress bar shows Connecting and Joining,
  then the lobby, or why not (no such room, room full, game already started). You can
  only press Ready; the leader starts.
- **In the game**: each player moves his own hero and sends where he is 20 times a second.
  The leader's game moves the enemies and THE REAPER and sends them 15 times a second; the
  others draw them, with the same sounds and effects. A blow of a player who is not the
  leader is sent to the leader, who deals the damage (the kill gives energy and health to
  the one who struck). Enemies go for the nearest player; their blows and arrows hurt the
  player they hit. Players cannot hurt each other. Every name is shown over its hero, with
  the health of your friends.
- **Together**: the exit of the ruins takes everybody to the cave at once (the leader decides;
  the way stays sealed until every enemy is dead). In the cave the ground breaks for
  everybody: you stand side by side about 1 m apart (`NET_FALL_OFF`), fall together through
  the abyss and land next to each other in THE REAPER's hall.
- **P** opens a menu over the game (the game goes on for the others); **Q** in it leaves
  the game. R (restart) does nothing in multiplayer. If the leader leaves, the game ends
  for everybody ("Disconnected"), and the others go back to the menu.
- The address of the server is `NET_SERVER` at the top of `js/08f-net.js`. When the game
  is opened from the server itself, it uses that server.

## Credits

- Characters: the first frame of every character drawn by RedZed in Adobe Illustrator.
- Fonts: Jacquard 24 and Pixelify Sans, both under the SIL Open Font License 1.1
  (license texts in `assets/fonts/`).
- VFX from PVFX Foundry by Pixel VFX Studio, version 1.3.0, CC0 1.0
  (https://nerijs.itch.io/pvfx-foundry, license text in `assets/vfx/LICENSE.txt`).
