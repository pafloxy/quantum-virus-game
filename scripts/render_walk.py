"""Draw the checked paired walk. From the repository root run python3 scripts/render_walk.py.

Only the normal game engine chooses outcomes and decides recovery. The GIF
uses the same joint support as the game and slows down the first A/B pair.
"""
from __future__ import annotations

import json
import math
import subprocess
from functools import lru_cache
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ROWS, COLS = 8, 9
W, H = 900, 310 + (ROWS - 1) * 82
BG = '#13111f'
FIELD = '#1c1a2b'
INK = '#fff6eb'
GOLD = '#ffbc74'
MINT = '#77f6cf'
MUTED = '#bdb1d1'
LANES = (MINT, GOLD)
FADED = ('#437a78', '#926454')
DATA = """
import {createWalkDemo} from './walk.mjs';
import {decoderControls} from './feedforward.mjs';
import {displayModel,jointBridges} from './display-model.mjs';
const {frames}=createWalkDemo();
console.log(JSON.stringify(frames.map(({walk,state:s})=>({
  ...walk, rows:s.level.rows, cols:s.level.cols, bits:s.tape, outputs:s.level.outputs, decoder:s.decoder,
  sites:displayModel(s).pulseSites, bridges:jointBridges(s),
  controls:s.decoder.length?decoderControls(s):[], live:s.register.active.length
}))));
"""


@lru_cache(None)
def font(size: int) -> ImageFont.FreeTypeFont:
    """Use the same monospace typeface as the arcade board."""
    return ImageFont.truetype('DejaVuSansMono-Bold.ttf', size)


def xy(site: int) -> tuple[int, int]:
    """Place row-major game sites on the walk illustration."""
    return 106 + 86 * (site % COLS), 150 + 82 * (site // COLS)


def disc(draw: ImageDraw.ImageDraw, site: int, r: int, fill: str | None,
         outline: str | None = None, width: int = 2) -> None:
    """Draw a site marker or a ring at a physical lattice point."""
    x, y = xy(site)
    draw.ellipse((x-r, y-r, x+r, y+r), fill=fill, outline=outline, width=width)


def text(draw: ImageDraw.ImageDraw, x: int, y: int, label: str, size: int,
         color: str = INK, anchor: str = 'mm') -> None:
    """Keep the arcade labels consistently aligned."""
    draw.text((x, y), label, fill=color, font=font(size), anchor=anchor)


def base() -> Image.Image:
    """Lay out the static header, indexed rails and lattice."""
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    for j, color in enumerate(LANES):
        y = 22 + 25*j
        for i in range(3):
            d.rectangle((30+i*18, y, 42+i*18, y+13), fill=color if i == 2 else FADED[j])
    text(d, 104, 26, 'QUANTUM SNAKE', 17, MINT, 'lm')
    text(d, 103, 57, 'TWO-QUBIT WALK', 32, INK, 'lm')
    d.rounded_rectangle((25, 92, 875, H-113), radius=12, fill=FIELD, outline='#534667', width=2)
    for q in range(ROWS * COLS):
        x, y = xy(q)
        if q % COLS == 0:
            text(d, 54, y, str(q//COLS+1), 17, '#9081a6')
            d.line((x, y, xy(q+COLS-1)[0], y), fill='#39344b', width=2)
        if q < COLS:
            text(d, x, 114, str(q+1), 17, '#9081a6')
            d.line((x, y, x, xy(q+(ROWS-1)*COLS)[1]), fill='#39344b', width=2)
    for q in range(ROWS * COLS):
        disc(d, q, 6, '#6b5d82')
    return im


def joint_aura(im: Image.Image, frame: dict[str, Any], pulse: int) -> None:
    """Blend one continuous halo over both carriers and only CZ-attached ancillas."""
    mask = Image.new('L', (W//2, H//2))
    pen = ImageDraw.Draw(mask)
    for link in frame['bridges']:
        path = []
        for k in range(25):
            t = k/24
            x, y = [(1-t)**2*a + 2*t*(1-t)*b + t*t*c for a,b,c in
                    zip(link['from'],link['control'],link['to'])]
            path.append((round(53+43*x),round(75+41*y)))
        pen.line(path, fill=255, width=28+pulse, joint='curve')
    for q in frame['sites']:
        x,y = (v//2 for v in xy(q))
        r = 16 + pulse//2
        pen.ellipse((x-r,y-r,x+r,y+r),fill=255)
    for radius,alpha in ((9,.43),(3,.45)):
        blurred = mask.filter(ImageFilter.GaussianBlur(radius))
        veil = blurred.point(lambda v: int(v*alpha)).resize((W,H), Image.Resampling.BILINEAR)
        im.paste('#b385fb', (0,0,W,H), veil)


def footer(d: ImageDraw.ImageDraw, frame: dict[str, Any]) -> None:
    """Highlight the actual phase or show the branch-specific output decoder."""
    phase = frame['phase']
    if phase == 'won':
        text(d, 42, H-74, 'JOINT STATE', 22, MINT, 'lm')
        text(d, 42, H-40, 'RECOVERED', 24, INK, 'lm')
        for lane, site in enumerate(frame['outputs']):
            x = 328+lane*292
            text(d, x-45, H-73, 'AB'[lane], 24, LANES[lane])
            gates = [g['type'] for g in frame['decoder'] if g['site'] == site]
            d.line((x-24,H-73,x+len(gates)*58-23,H-73), fill=MUTED, width=2)
            for i, gate in enumerate(gates):
                gx = x+i*58
                d.rectangle((gx-20,H-94,gx+20,H-53), fill=FIELD, outline=LANES[lane], width=2)
                text(d, gx, H-73, gate.upper(), 23)
                if any(c['site']==site and c['type']==gate for c in frame['controls']):
                    for dx in (-2,2):
                        d.line((gx+dx,H-24,gx+dx,H-46), fill=MINT, width=2)
                    d.polygon([(gx-6,H-43),(gx+6,H-43),(gx,H-52)], fill=MINT)
                    d.ellipse((gx-4,H-29,gx+4,H-21),fill=MINT)
        text(d,285,H-26,'bits',17,MINT,'rm')
        for y in (H-27,H-23):
            d.line((300,y,790,y),fill=MINT,width=2)
        return
    if phase in ('start', 'decode'):
        label = 'One entangled pair. A, then B. Use each site once.' if phase == 'start' else 'Both at the exit. Which corrections undo the walk?'
        text(d, 450, H-60, label, 25)
        return
    for i,(key,label) in enumerate([('prepare','PREPARE +'),('cz','APPLY CZ'),('measure','MEASURE X')]):
        x = 170 + i*280
        on = key == phase
        d.rounded_rectangle((x-122,H-93,x+122,H-47),radius=5,fill=MINT if on else '#2c273d')
        text(d,x,H-70,label,23,BG if on else MUTED)
        if i<2:
            text(d,x+140,H-70,'›',27,MUTED)
    lane = frame['move']['lane']
    active = 'AB'[lane]
    if phase == 'measure':
        b = frame['bits'][-1]
        status = f"{active} moved     m({b['site']//COLS+1},{b['site']%COLS+1}) = {b['bit']}"
    else:
        status = active + ('   /   fresh plus' if phase == 'prepare' else '   /   three sites share the glow')
    text(d,450,H-24,status,19,LANES[lane])


def render(bg: Image.Image, frame: dict[str, Any], pulse: int, total: int) -> Image.Image:
    """Draw history as dotted paths, active CZs as solid lines, and actual readouts as signs."""
    im = bg.copy()
    d = ImageDraw.Draw(im, 'RGBA')
    phase, step = frame['phase'], frame['step']
    text(d, 867, 30, f"STEP  {step:02} / {total}", 24, INK, 'rm')
    text(d, 867, 60, f"LIVE  {frame['live']} / 3", 18, MUTED, 'rm')
    for i in range(total):
        d.rectangle((29+i*31,79,55+i*31,82), fill=MINT if i<step else '#403651')
    move = frame['move'] or {}
    measured = {b['site']:b['bit'] for b in frame['bits']}
    visited = {}
    for lane, site in enumerate(frame['outputs']):
        disc(d,site,26,None,LANES[lane])
        text(d,838,xy(site)[1],'OUT',16,LANES[lane])
    for lane, path in enumerate(frame['paths']):
        color = LANES[lane]
        for a,b in zip(path,path[1:]):
            x,y = xy(a)
            u,v = xy(b)
            for k in range(3,8):
                cx,cy = round(x+(u-x)*k/10),round(y+(v-y)*k/10)
                d.rectangle((cx-1,cy-1,cx+1,cy+1),fill=FADED[lane])
            visited[a] = lane
    for site,lane in visited.items():
        if site in frame['sites'] or (phase=='prepare' and site==move['to']):
            continue
        x,y = xy(site)
        ink = LANES[lane] if phase=='measure' and site==move['from'] else FADED[lane]
        disc(d,site,15,FIELD,ink)
        text(d,x,y-1,'−' if measured[site] else '+',22,ink)
    joint_aura(im,frame,pulse)
    if phase == 'prepare':
        new = move['to']
        for r in range(31,17,-2):
            disc(d,new,r,'#cdadff15')
        disc(d,new,18,FIELD,'#e2c5ff')
        text(d,*xy(new),'+',30,'#f2dfff')
    if phase == 'cz':
        d.line([xy(move['from']),xy(move['to'])],fill=INK,width=5)
        disc(d,move['to'],11,INK)
    for lane,path in enumerate(frame['paths']):
        old = path[-1]
        color = LANES[lane]
        if move.get('lane')==lane:
            disc(d,old,23,None,color)
        disc(d,old,18,color,INK)
        text(d,*xy(old),'AB'[lane],24,BG)
    footer(d,frame)
    return im


def main() -> None:
    """Render the calculated positions and verify the loop is readable."""
    frames = json.loads(subprocess.check_output(['node','--input-type=module','-e',DATA],cwd=ROOT/'game'))
    assert (frames[0]['rows'],frames[0]['cols']) == (ROWS,COLS)
    bg = base()
    pics, times = [], []
    # Use one palette throughout, so idle dots and text never flash between operations.
    samples = [0, 1, 2, 3, 6, len(frames)//2, len(frames)-1]
    palette_board = Image.new('RGB', (W, H*len(samples)))
    for row,i in enumerate(samples):
        palette_board.paste(render(bg,frames[i],3,frames[-1]['step']), (0,H*row))
    palette = palette_board.quantize(colors=256)
    for f in frames:
        hold = {'start':1300,'decode':1500,'won':2700}.get(f['phase'], 690 if f['step']==1 else 150)
        count = 6 if hold>1000 else 3 if hold>300 else 1
        for j in range(count):
            pulse = round(4*math.sin(sum(times)*math.pi/850))
            image = render(bg,f,pulse,frames[-1]['step'])
            pics.append(image.quantize(palette=palette, dither=Image.Dither.NONE))
            times.append(10*((j+1)*hold//(10*count)-j*hold//(10*count)))
    target = ROOT/'game/media/walk.gif'
    pics[0].save(target, save_all=True, append_images=pics[1:], loop=0, duration=times, disposal=1, optimize=True)
    with Image.open(target) as gif:
        assert gif.info['loop']==0 and gif.size==(W,H)
        duration = 0
        for i in range(gif.n_frames):
            gif.seek(i)
            gif.load()
            duration += gif.info['duration']
        assert duration == sum(times)
        print(f'{gif.n_frames} frames, {duration} ms, {target.stat().st_size} bytes')


if __name__ == '__main__':
    main()
