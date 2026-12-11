# assets/vfx

Pixel-art effect animations from **PVFX Foundry 1.3.0** by Pixel VFX Studio
(https://nerijs.itch.io/pvfx-foundry). The licence is CC0 1.0: free to use in any
game, also commercial, also changed, no credit needed (the text is in `LICENSE.txt`).

## What is here

- 353 effects in 22 folders (families): `fire/`, `impacts/`, `melee/`, `movement/`,
  `shadow/`, `smoke/`, and so on.
- One PNG per effect: a sheet of equal-size frames, 8 frames per row, read left to
  right and top to bottom, transparent background. This is the pack's "lit" look in
  its "grid" layout. (The pack also has a "strict" look with hard pixels only and a
  "packed" layout. They are not copied here; they are in the pack's own zip.)
- Colour variants are extra files named `effect_variant.png`, for example
  `impacts/hit-spark_void.png` (the purple hit spark).
- 14 files were recoloured for this game and are not part of the pack:
  `_slate` (dust and broken stone in the grey-purple of this map),
  `_violet` (dark fire) and `_crimson` (the fire of the brazier).

## How the game uses them

- `js/06a-vfx-data.js` lists every effect: frame size, pivot (the point the effect
  grows from), number of frames, milliseconds per frame, loop or not, and the
  moment of the hit.
- `js/06b-vfx.js` plays them. One line plays any effect:
  `vfx('family/effect', x, y);`
- Draw them at whole-number sizes (2 = one effect pixel is 2 screen pixels) so the
  pixels stay sharp.
- Only the effects named in `VFX_USE` and `VFX_AMBIENT` are loaded when the game
  starts. Any other effect loads the first time you call it.

Open `vfx-gallery.html` (next to `index.html`) to see all of them moving.
