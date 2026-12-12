# ALEXANDER – ART PACK

Every character and animation of the game, ready to send to an image AI
(or an artist) to redraw them better and more consistently.
**How to ask the AI: open `PROMPT.txt`.**

## What is in the folders

```
1_heroes/   alexander, alex
2_enemies/  axe-knight, shield-knight, archer
3_boss/     reaper (THE REAPER)
4_effects/  orb, vortex, eruption, arrow   (small sprite effects)
5_world/    the map pictures, the menu picture, and *_COLLISION.png
manifest.json   every number (frames, sizes, fps, loops, anchors)
```

Each character folder contains:

| file | what it is |
|---|---|
| `_contact_sheet.png` | all his animations on one page: one row per animation, with the frame count, frame size and speed |
| `_reference.png` | one clean idle frame at 3x size: **always send this to the AI** so he keeps the same look |
| `<animation>/strip.png` | the strip the game uses now (already repaired by the game's tools) |
| `<animation>/frame_01.png …` | every frame alone |
| `<animation>/preview.gif` | the animation at the speed the game plays it |
| `_original_from_ai/` | the untouched AI pictures the game strips were made from |

## The rules every new picture must follow

1. **Facing right**, pure side view.
2. **Transparent background** (PNG).
3. **One horizontal strip** per animation: all frames the same size, side by side.
4. **Heroes and enemies:** the feet are **12 px above the bottom** of every frame
   (the red line on the contact sheets), and the body is in the middle of the frame.
5. **THE REAPER:** every frame stands on his feet (`anchor` in manifest.json: `feet_y`, and `ax`
   for the middle of his body), like the heroes.
6. Same size as now. Exactly 2x bigger is fine too (the game can scale it).
   Another size works as well, but then the numbers in the game must change, and Claude does that.
7. The **same number of frames** is the easiest. More or fewer frames also work:
   write the new number down.

## The animations

| character | animations (frames) |
|---|---|
| **Theron** (folder alexander) | idle 4, run 4, jump 2, fall 2, dash 5, attack1 3, attack2 4, attack3 3, heavy 6, plunge 1, plungeLand 2, cast1 2, cast2 4, ult 1, hurt 1, dead 5, emote 1, fallStart 3, fallSpin 6, fallLoop 4, fallImpact 7, fallLie 5, fallGetUp 12 |
| **Edrik** (folder alex) | idle 4, run 4, walk 5, jump 2, fall 3, dash 5, attack1 2, attack2 2, attack3 3, attackAir 5, heavy 6, plunge 1, plungeLand 2, cast1 3, cast2 1, parry 2, counter 2, ult 4, ultStrike 1, hurt 3, dead 4, emote 2, fallStart 1, fallSpin 2, fallLoop 2, fallImpact 3, fallLie 2, fallGetUp 10 |
| **Axe Knight** | idle 4, walk 5, run 4, windup 2, attack 4, hurt 3, dead 6 |
| **Shield Knight** | idle 4, walk 5, run 3, windup 2, attack 4, hurt 3, dead 11 |
| **Archer** | idle 4, walk 5, run 4, windup 4, attack 2, hurt 3, dead 6 |
| **THE REAPER** | idle 9, dashStart 2, dash 9, dashEnd 2, jumpStart 3, jumpUp 2, jumpTop 2, jumpLand 2, laugh 18 |

What each animation shows (the key that plays it, the name of the move)
is written in `manifest.json` under `"shows"`.

Some animations had more frames in the AI original and bad frames were
thrown away (for example run frames where the sword vanished). manifest.json
shows them as `original_frames` and `original_frames_kept`. A new, clean
strip can use all its frames.

Good to know: `idle` should be calm. Right now `tools/fix_sprites.py` builds
each idle from ONE good frame that "breathes", because the AI frames
flickered. With a clean new idle, all its frames can be used. Single-picture moves (`plunge`, `ult`, `hurt` for Alexander,
`ultStrike`, `dashStart`) can become real animations of 2–4 frames.

## The world (optional)

`5_world/` has the map pictures (and `abyss.png`, the picture of the fall, where nobody stands). If you have them redrawn:
**the same size, and the ground at the same height**. The `_COLLISION.png`
files show where the characters stand (red = ground, blue = thin
ledges). If the ground moves, the characters will float or sink.

## Putting the new art into the game

**Easiest:** send the new strips to Claude. He puts them in the game,
repairs what the AI got wrong, sets the numbers and tests everything.

**By hand:**

- **Heroes and enemies:** save the new strip as
  `assets/sprites/_original/<character>/<animation>.png`, write the
  frame count in `FRAMES` in `tools/fix_sprites.py` (and remove the
  `KEEP` line of that animation if the new strip has no bad frames), then run
  `python tools/fix_sprites.py`. It writes the strip the game uses and
  prints the frame numbers; write them in `js/05-sprites.js`
  (Theron and the enemies) or `js/05b-heroes.js` (Edrik).
  A strip that is already perfect can go straight into
  `assets/sprites/<character>/` (same name, same frame count).
- **The fall animations** (`fallStart` … `fallGetUp`): new sheets go to
  `assets/sprites/_original/<hero>/fall-sheet.png` and are cut by `tools/fall_cut.py`
  (which frames go into which animation is written at its top). These strips are drawn a
  little smaller than the others (`scale` in `js/05-sprites.js`, `size` in `js/05b-heroes.js`).
  The swords that lie on the ground before he takes them are drawn by the game (`FALL_SWORDS`
  in `js/07d-fall.js`): if the new art keeps the sword in his hands, tell Claude.
- **THE REAPER:** strips that follow rule 5 go straight into
  `assets/sprites/reaper/<animation>.png`; write `frames`, `w`, `h`, `ax`, `ay`
  in `BOSS_SPRITES` (`js/07c-boss.js`). New full sheets go to
  `assets/sprites/reaper/source/` and are cut by `tools/reaper_cut.py`
  (the rows and frame places are written at its top).

Keep a copy of the old files. If a picture is missing, the game draws a
simple figure instead, so nothing breaks.

To make this pack again after a change: `python tools/make_art_pack.py`.
