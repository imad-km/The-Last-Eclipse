"""
ART PACK - puts every character and animation of the game in one folder, ready to send
to an image AI (or an artist) that will redraw them better and more consistent.

Run:  python tools/make_art_pack.py          (needs: pip install pillow numpy)
It writes  art-pack/Alexander-Art-Pack/  next to the game folder:
  <group>/<character>/
      _contact_sheet.png        every animation of him, one row each, frames side by side
      _reference.png            one clean frame, 3x bigger: "this is how he looks"
      <animation>/strip.png     the strip the game uses now (already repaired)
      <animation>/frame_01.png  every frame alone
      <animation>/preview.gif   the animation at the speed the game plays it
      _original_from_ai/        the untouched AI pictures it was made from
  manifest.json                 every number: frames, frame size, fps, loop, feet line, anchors
The README.md and PROMPT.txt of the pack are written by this script too.
"""
import os, json, shutil, ast
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.normpath(os.path.join(HERE, '..'))
SPR = os.path.join(GAME, 'assets', 'sprites')
OUT_ROOT = os.path.join(GAME, '..', 'art-pack')
OUT = os.path.join(OUT_ROOT, 'Alexander-Art-Pack')
FOOT = 12

FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(size):
    try: return ImageFont.truetype(FONT, size)
    except Exception: return ImageFont.load_default()

# ---- the numbers the game uses (js/05-sprites.js, js/05b-heroes.js, js/07c-boss.js) ----
DATA = json.load(open(os.path.join(HERE, 'sprite_data.json')))

# what every animation shows, so the AI knows what to draw
DESC = {
    'alexander': {
        'idle': 'standing still, breathing, sword ready (loops)',
        'run': 'running (loops)',
        'jump': 'jumping up (W)',
        'fall': 'falling down (loops)',
        'dash': 'L: a fast dash forward that passes through attacks',
        'attack1': 'J: first cut of the sword combo',
        'attack2': 'J: second cut of the sword combo',
        'attack3': 'J: third, strongest cut of the combo',
        'heavy': 'K: heavy two-handed strike',
        'plunge': 'K in the air: falling with the sword pointing down',
        'plungeLand': 'the plunge hits the ground: impact pose',
        'cast1': 'U "Shadow Orb": throws a dark orb from his hand',
        'cast2': 'I "Umbral Burst": calls a burst of shadow around him',
        'ult': 'O "Eclipse": the ultimate, a strong pose while the moon power rises (one picture)',
        'hurt': 'hit by an enemy (one picture)',
        'dead': 'dies and falls to the ground',
        'emote': 'X: a calm pose, shown zoomed in (one big picture)',
        'fallStart': 'the ground of the cave breaks: he loses his balance, sword still in hand',
        'fallSpin': 'he turns over in the air (the sword has left his hand)',
        'fallLoop': 'falling head first through the abyss (loops)',
        'fallImpact': 'he crashes head first into the stone, rolls, and his sword lands beside him',
        'fallLie': 'he lies on the ground, dizzy (the sword lies under him)',
        'fallGetUp': 'he gets up, holding his head, and takes his sword again',
    },
    'alex': {
        'idle': 'standing still, two swords, breathing (loops)',
        'run': 'running (loops)',
        'walk': 'walking (loops)',
        'jump': 'jumping up (W)',
        'fall': 'falling down (loops)',
        'dash': 'L "Shadow Step": vanishes forward, cutting what he passes',
        'attack1': 'J: first quick cut',
        'attack2': 'J: second quick cut',
        'attack3': 'J: third quick cut',
        'attackAir': 'J in the air: a spinning cut',
        'heavy': 'K "Rift Cleave": a big cut that opens a rift in the ground',
        'plunge': 'K in the air: falling with the blades pointing down',
        'plungeLand': 'the plunge hits the ground',
        'cast1': 'U "Phantom Lance": throws a spear of shadow',
        'cast2': 'I "Mirror Guard": raises his blades to catch a blow',
        'parry': 'Mirror Guard: the blow is caught',
        'counter': 'Mirror Guard: he answers with a counter cut',
        'ult': 'O "Night Reaper": cuts through all enemies, very fast',
        'ultStrike': 'Night Reaper: the last, biggest blow (one picture)',
        'hurt': 'hit by an enemy',
        'dead': 'dies and falls to the ground',
        'emote': 'X: a calm pose ("Hmm....")',
        'fallStart': 'the ground of the cave breaks: he loses his balance, both swords still in his hands',
        'fallSpin': 'he turns over in the air (no swords: they fly out of his hands)',
        'fallLoop': 'falling head first through the abyss (loops)',
        'fallImpact': 'he crashes into the stone and bounces',
        'fallLie': 'he lies on the ground',
        'fallGetUp': 'he crawls, kneels, takes his swords from the ground and stands up',
    },
    'enemy': {
        'idle': 'standing on guard (loops)',
        'walk': 'walking on patrol (loops)',
        'run': 'running at the hero (loops)',
        'windup': 'getting ready to strike (the warning before the attack)',
        'attack': 'the attack',
        'hurt': 'hit by the hero',
        'dead': 'dies and falls to the ground',
    },
    'archer': {
        'windup': 'draws the bow and aims',
        'attack': 'lets the arrow go',
    },
    'reaper': {
        'idle': 'stands, his torn cloak moving, the blade in his hand (loops, forward then backward)',
        'dashStart': 'leans in before he runs at you',
        'dash': 'runs at you very fast, cloak streaming behind (loops)',
        'dashEnd': 'stops after the dash',
        'jumpStart': 'crouches before the jump',
        'jumpUp': 'going up (loops)',
        'jumpTop': 'at the top of the jump (loops, forward then backward)',
        'jumpLand': 'lands hard, dust bursts at his feet',
        'laugh': 'throws his head back and laughs, arms open, blood whirls around him (played with the laugh sound)',
        'melee': 'attack: raises the blade and cuts down in front of him (the blow lands on frames 5 to 7)',
        'slash': 'Dark Slash: a wide swing that throws a crescent of blood forward (it leaves on frame 5)',
        'heavy': 'the big blood swing: a slow, huge swing that reaches far in front of him (blow on frames 6 to 8)',
        'spikes': 'punches the ground: spikes of blood run forward along the floor (from frame 4)',
        'ult': 'Blood Harvest, his ultimate: the blood gathers into him, then spikes of blood erupt all around him (frame 10)',
        'death': 'his death: he falls to his knees, then on his face, then his blood rises and takes him away (20 pictures)',
    },
}
LOOKS = {
    'alexander': 'Theron, "Knight of the Blood Moon" (main hero): full dark-steel plate armor, closed helmet with two pointed horns, dark blood-red cloth hanging from the belt and a dark red cape, ONE big greatsword whose blade glows violet.',
    'alex': 'Edrik, "Blade of the Violet Night" (second hero): no helmet, messy black hair over the eyes, dark scarf around the neck and mouth, black feathered shoulder, light dark armor and a dark cape, TWO long swords, one in each hand.',
    'axe-knight': 'Axe Knight (enemy): crowned dark helmet, heavy dark armor, dark red cloth and cape, a chain at the belt, a huge jagged axe.',
    'shield-knight': 'Shield Knight (enemy): silver crowned great helm, silver plate armor, a TALL shield with a face on it, a spiked mace/flail on a chain. The AI often forgot the shield or gave him a sword: keep the shield and the mace in EVERY frame.',
    'archer': 'Archer (enemy): dark hood over the face, leather armor, dark red cloth, a quiver of arrows on the back, a long bow.',
    'reaper': 'THE REAPER (the boss): a tall hooded skeleton in a long torn black cloak with blood-red edges, a skull face in the dark hood, leather belts with small skulls, wrapped arms and legs, a big sword on his back with the hilt over his shoulder, a blade in his hand. Blood is his power: red wisps and blood around him. About 2.4x taller than the heroes.',
}
GROUPS = [('1_heroes', ['alexander', 'alex']), ('2_enemies', ['axe-knight', 'shield-knight', 'archer']), ('3_boss', ['reaper'])]
GAME_FILE = {'alexander': 'js/05-sprites.js (SPRITES)', 'alex': 'js/05b-heroes.js (ALEX_SPRITES)',
             'axe-knight': 'js/05-sprites.js (ENEMY_SPRITES)', 'shield-knight': 'js/05-sprites.js (ENEMY_SPRITES)',
             'archer': 'js/05-sprites.js (ENEMY_SPRITES)', 'reaper': 'js/07c-boss.js (BOSS_SPRITES)'}

def fix_sprites_tables():
    src = open(os.path.join(HERE, 'fix_sprites.py')).read(); out = {}
    for n in ast.parse(src).body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') in ('FRAMES', 'KEEP'):
            out[n.targets[0].id] = eval(compile(ast.Expression(n.value), 'fix', 'eval'))
    return out['FRAMES'], out['KEEP']

def checker(w, h, s=8):
    y, x = np.mgrid[0:h, 0:w]
    c = np.where(((x // s) + (y // s)) % 2 == 0, 46, 58).astype(np.uint8)
    return Image.fromarray(np.dstack([c, c, c + 4, np.full_like(c, 255)]), 'RGBA')

def frames_of(img, n, fw=None):
    fw = fw or img.width // n
    return [img.crop((i * fw, 0, (i + 1) * fw, img.height)) for i in range(n)]

def order(n, a):
    seq = list(range(n))
    if a.get('pingpong') and n > 2: seq = seq + seq[-2:0:-1]
    return seq

def save_gif(frames, a, path, bg=(30, 28, 38)):
    seq = order(len(frames), a)
    ms = int(round(1000 / max(0.5, a.get('fps') or 2)))
    w = max(f.width for f in frames); h = max(f.height for f in frames)
    out = []
    for i in seq:
        b = Image.new('RGBA', (w, h), bg + (255,)); f = frames[i]
        b.alpha_composite(f, ((w - f.width) // 2, h - f.height)); out.append(b.convert('P', palette=Image.ADAPTIVE, colors=255))
    if len(out) == 1: out.append(out[0])
    last = 900 if a.get('loop') is False else ms
    out[0].save(path, save_all=True, append_images=out[1:], duration=[ms] * (len(out) - 1) + [last], loop=0, disposal=2)

def contact(ch, anims, path, foot):
    rows = []
    for name, (frames, a) in anims.items():
        rows.append((name, frames, a))
    pad, lab = 10, 26
    W = max(sum(f.width for f in fr) + pad * (len(fr) + 1) for _, fr, _ in rows)
    W = max(W, 420)
    H = sum(max(f.height for f in fr) + lab + pad for _, fr, _ in rows) + 60
    sheet = Image.new('RGBA', (W, H), (22, 20, 28, 255)); d = ImageDraw.Draw(sheet)
    head = f'{ch.upper()}  -  all animations  (facing right' + (', red line = feet line)' if foot is not None else ', every frame lined up on his face)')
    d.text((pad, 14), head, fill=(235, 225, 200), font=font(20))
    y = 54
    for name, fr, a in rows:
        info = f"{name}   {len(fr)} frame{'s' if len(fr) > 1 else ''}, {fr[0].width}x{fr[0].height}" + (f", {a['fps']} fps" if a.get('fps') and len(fr) > 1 else '') + (', loops' if a.get('loop') is not False and len(fr) > 1 else '')
        d.text((pad, y + 4), info, fill=(200, 190, 255), font=font(15))
        y += lab; x = pad; rh = max(f.height for f in fr)
        for f in fr:
            sheet.alpha_composite(checker(f.width, f.height), (x, y + rh - f.height))
            sheet.alpha_composite(f, (x, y + rh - f.height))
            if foot is not None:
                fy = y + rh - foot - 1; d.line([(x, fy), (x + f.width - 1, fy)], fill=(255, 60, 60, 200))
            x += f.width + pad
        y += rh + pad
    sheet.convert('RGB').save(path, optimize=True)

def build():
    if os.path.isdir(OUT_ROOT): shutil.rmtree(OUT_ROOT)
    os.makedirs(OUT)
    FRAMES, KEEP = fix_sprites_tables()
    manifest = {'game': 'The Last Eclipse (2D, HTML canvas, 1280x720)',
                'rules': {'facing': 'right', 'background': 'transparent PNG', 'layout': 'one horizontal strip per animation, all frames the same size, side by side',
                          'feet_line_px_from_bottom': FOOT, 'body': 'centered in every frame', 'hero_on_screen_scale': 0.9,
                          'boss_anchor': 'THE REAPER: every frame stands on his feet at feet_y; ax = the middle of his body'},
                'characters': {}}
    for group, chars in GROUPS:
        for ch in chars:
            base = os.path.join(OUT, group, ch); os.makedirs(base)
            table = DATA['boss'] if ch == 'reaper' else DATA['heroes'].get(ch) or DATA['enemies'][ch]
            m = {'looks': LOOKS[ch], 'defined_in': GAME_FILE[ch], 'animations': {}}
            anims = {}
            for name, a in table.items():
                src = a.get('src') or (f'reaper/{name}.png' if ch == 'reaper' else f'{ch}/{name}.png')
                img = Image.open(os.path.join(SPR, src)).convert('RGBA')
                n = a.get('frames', 1)
                fr = frames_of(img, n, a.get('w'))
                d = os.path.join(base, name); os.makedirs(d)
                img.save(os.path.join(d, 'strip.png'))
                for i, f in enumerate(fr): f.save(os.path.join(d, f'frame_{i + 1:02d}.png'))
                save_gif(fr, a, os.path.join(d, 'preview.gif'))
                desc = DESC.get(ch, {}).get(name) or DESC.get('archer' if ch == 'archer' else '', {}).get(name) or DESC['enemy'].get(name, '')
                e = {'shows': desc, 'game_file': 'assets/sprites/' + src, 'frames': n, 'frame_w': fr[0].width, 'frame_h': fr[0].height,
                     'fps': a.get('fps'), 'loop': a.get('loop', True) if n > 1 else None}
                if a.get('pingpong'): e['pingpong'] = True
                if a.get('scale'): e['scale_in_game'] = a['scale']
                if ch == 'reaper': e['anchor'] = {'ax': a['ax'], 'ay': a['ay'], 'feet_y': a['ay'] + 200}
                if ch in FRAMES and name in FRAMES[ch]:
                    e['original_frames'] = FRAMES[ch][name]
                    if (ch, name) in KEEP: e['original_frames_kept'] = KEEP[(ch, name)]
                m['animations'][name] = e
                anims[name] = (fr, a)
            contact(ch, anims, os.path.join(base, '_contact_sheet.png'), None if ch == 'reaper' else FOOT)
            f0 = anims['idle'][0][0]
            bb = f0.getbbox() or (0, 0, f0.width, f0.height)
            ref = f0.crop((max(0, bb[0] - 6), max(0, bb[1] - 6), min(f0.width, bb[2] + 6), min(f0.height, bb[3] + 6)))
            ref = ref.resize((ref.width * 3, ref.height * 3), Image.NEAREST)
            bg = checker(ref.width, ref.height, 12); bg.alpha_composite(ref); bg.convert('RGB').save(os.path.join(base, '_reference.png'))
            od = os.path.join(base, '_original_from_ai'); os.makedirs(od)
            orig = os.path.join(SPR, '_original', ch) if ch != 'reaper' else os.path.join(SPR, 'reaper', 'source')
            for f in sorted(os.listdir(orig)): shutil.copy(os.path.join(orig, f), od)
            if ch == 'alex' and os.path.exists(os.path.join(SPR, 'alex', 'source-sheet.webp')) and not os.path.exists(os.path.join(od, 'source-sheet.webp')):
                shutil.copy(os.path.join(SPR, 'alex', 'source-sheet.webp'), od)
            manifest['characters'][ch] = m
            print(f'{group}/{ch}: {len(anims)} animations')

    # effects drawn as sprites (not the PVFX pack)
    fxd = os.path.join(OUT, '4_effects'); os.makedirs(fxd)
    fxm = {}
    for name, a in DATA['fx'].items():
        img = Image.open(os.path.join(SPR, a['src'])).convert('RGBA'); img.save(os.path.join(fxd, f'{name}.png'))
        fxm[name] = {'shows': a['shows'], 'game_file': 'assets/sprites/' + a['src'], 'frames': a['frames'], 'size': list(img.size)}
    manifest['effects'] = fxm

    # the world: maps with their collision lines
    wd = os.path.join(OUT, '5_world'); os.makedirs(wd)
    shutil.copy(os.path.join(GAME, 'assets', 'menu-bg.jpg'), wd)
    shutil.copy(os.path.join(GAME, 'assets', 'map', 'sky.png'), wd)
    shutil.copy(os.path.join(GAME, 'assets', 'map', 'abyss.png'), wd)        # the abyss of the fall: only a picture, nobody stands in it
    wm = {}
    for mid, mp in DATA['maps'].items():
        for pic, ox, oy, pw, ph in mp['pictures']:
            fn = os.path.basename(pic); im = Image.open(os.path.join(GAME, pic)).convert('RGBA')
            im.save(os.path.join(wd, fn))
            sx, sy = im.width / pw, im.height / ph
            ov = im.copy(); d = ImageDraw.Draw(ov)
            for x0, x1, y in mp['floors']:
                a0, a1 = max(x0, ox), min(x1, ox + pw)
                if a1 <= a0 or y <= 0: continue
                Y = (y - oy) * sy; d.line([((a0 - ox) * sx, Y), ((a1 - ox) * sx, Y)], fill=(255, 40, 40, 255), width=5)
            for x0, x1, y in mp['platforms']:
                a0, a1 = max(x0, ox), min(x1, ox + pw)
                if a1 <= a0: continue
                Y = (y - oy) * sy; d.line([((a0 - ox) * sx, Y), ((a1 - ox) * sx, Y)], fill=(60, 220, 255, 255), width=4)
            d.rectangle([0, 0, 760, 40], fill=(0, 0, 0, 190))
            d.text((10, 8), 'red = ground the characters stand on, blue = thin ledges', fill=(255, 255, 255), font=font(22))
            ov.convert('RGB').save(os.path.join(wd, fn.replace('.png', '_COLLISION.png')))
            wm[fn] = {'map': mid, 'size': list(im.size), 'shown_in_game_as': [pw, ph]}
    manifest['world'] = wm

    json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
    for f in ('README.md', 'PROMPT.txt'):                     # the texts of the pack (tools/art_pack_docs)
        shutil.copy(os.path.join(HERE, 'art_pack_docs', f), OUT)
    return manifest

if __name__ == '__main__':
    build()
    print('written:', OUT)
