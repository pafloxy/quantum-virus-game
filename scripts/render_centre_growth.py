"""Render a checked plus/CZ graph growing one vertex outward at a time.

Usage from the folder containing this script:
    python3 render_centre_growth.py --out generated
Uses the already installed Pillow package. No external service is called.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
import random
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFilter, ImageFont

BG = '#14121f'
INK = '#f1e7df'
MUTED = '#ae99bd'
LILAC = '#c2a4df'
MINT = '#b0e4c1'
GOLD = '#efb477'
SIZE = (960, 740)


@lru_cache(maxsize=24)
def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    """Load the installed monospace font used by the existing schematic demos."""
    name = 'DejaVuSansMono-Bold.ttf' if bold else 'DejaVuSansMono.ttf'
    return ImageFont.truetype(str(Path('/usr/share/fonts/truetype/dejavu') / name), size)


def neighbours(site: int, side: int) -> list[int]:
    """Return orthogonal grid neighbours without wrapping across row boundaries."""
    r, c = divmod(site, side)
    return [rr * side + cc for rr, cc in [(r-1,c),(r,c+1),(r+1,c),(r,c-1)]
            if 0 <= rr < side and 0 <= cc < side]


def distance(site: int, side: int) -> int:
    """Return Manhattan distance from the unique centre of an odd square lattice."""
    r, c = divmod(site, side)
    return abs(r-side//2) + abs(c-side//2)


def growth(side: int = 7, seed: int = 9381) -> dict:
    """Attach each new plus ancilla through one local CZ from an inner vertex.

    Choosing among several frontier tips produces branching rather than a
    simultaneous shell fill. Every new edge points one Manhattan step outward.
    """
    if side < 3 or side % 2 != 1:
        raise ValueError('Use an odd grid side of at least three.')
    rng = random.Random(seed)
    centre = (side*side)//2
    live, edges, turns = [centre], [], []
    while len(live) < side*side:
        occupied = set(live)
        candidates = [(p,q) for p in live for q in neighbours(p,side)
                      if q not in occupied and distance(q,side) == distance(p,side)+1]
        if not candidates:
            raise RuntimeError('The outward frontier stalled.')
        # Encourage independent tips and occasional long filaments. A small
        # first-step cost ensures the four root branches appear early.
        costs = [rng.random()*3.5 + distance(q,side)*.12
                 + (0 if p == centre else .45) for p,q in candidates]
        p,q = candidates[min(range(len(costs)), key=costs.__getitem__)]
        live.append(q)
        edges.append([p,q])
        turns.append({'turn':len(turns)+1,'parent':p,'site':q,
                      'operations':[{'type':'prepare-plus','site':q},
                                    {'type':'cz','site':p,'other':q}],
                      'live':live.copy(),'edges':[e.copy() for e in edges]})
    return {'side':side,'seed':seed,'input':centre,'turns':turns,
            'scope':'Exact plus/CZ graph construction; symbolic code certificate, no amplitudes or measurement simulation.'}


def binary_rank(rows: list[int]) -> int:
    """Compute GF(2) row rank using arbitrary-width integer masks."""
    pivots: dict[int,int] = {}
    for row in rows:
        while row:
            p = row.bit_length()-1
            if p not in pivots:
                pivots[p] = row
                break
            row ^= pivots[p]
    return len(pivots)


def check_model(model: dict) -> dict:
    """Check every growth turn and the graph-code logical pair independently.

    A prepared graph vertex j supplies X_j Z_N(j); the arbitrary input has no
    such preparation stabilizer. Logical X is X_r Z_N(r), logical Z is Z_r.
    """
    side, root = model['side'], model['input']
    n = side*side
    old = {root}
    checks = 0
    for turn in model['turns']:
        parent, site = turn['parent'], turn['site']
        assert parent in old and site not in old
        assert site in neighbours(parent,side)
        assert distance(site,side) == distance(parent,side)+1
        old.add(site)
        assert set(turn['live']) == old and len(turn['edges']) == len(old)-1
        adjacency = {q:0 for q in old}
        for a,b in turn['edges']:
            adjacency[a] |= 1 << b
            adjacency[b] |= 1 << a
        rows = [(1 << q) | (adjacency[q] << n) for q in old if q != root]
        assert binary_rank(rows) == len(old)-1
        lx = (1 << root, adjacency[root])
        lz = (0, 1 << root)
        for q in old:
            if q == root:
                continue
            sx, sz = 1 << q, adjacency[q]
            assert ((sx & lx[1]).bit_count()+(sz & lx[0]).bit_count()) % 2 == 0
            assert ((sx & lz[1]).bit_count()+(sz & lz[0]).bit_count()) % 2 == 0
        assert ((lx[0]&lz[1]).bit_count()+(lx[1]&lz[0]).bit_count()) % 2 == 1
        checks += 6+2*(len(old)-1)
    assert len(old) == n and model['turns'][-1]['turn'] == n-1
    return {'passed':True,'checks':checks,'turns':n-1,'live':n,'cz_edges':n-1,
            'independent_stabilizers':n-1,'logical_qubits':1,'distance':1,
            'logical_Z':{'axis':'Z','site':root,'weight':1},
            'reason':'Logical Z commutes with every stabilizer and anticommutes with logical X; it is not a stabilizer.',
            'limits':'No destructive measurement executed in this growth-only animation.'}


def coordinate(site: int, side: int) -> str:
    """Format the one-based row,column convention from the live game."""
    r,c = divmod(site,side)
    return f'({r+1},{c+1})'


def render(model: dict, turn: int, stage: str, phase: float) -> Image.Image:
    """Paint a centre-rooted graph with a glowing tip and a breathing envelope."""
    side, root = model['side'], model['input']
    current = model['turns'][turn-1] if turn else None
    previous = model['turns'][turn-2] if turn > 1 else None
    live = current['live'] if current else [root]
    edges = current['edges'] if current else []
    attached = set(live if stage != 'prepare' else (previous['live'] if previous else [root]))
    visible_edges = edges if stage != 'prepare' else (previous['edges'] if previous else [])
    tip = current['site'] if current else root
    step = 468/(side-1)
    points = {q:(126+(q%side)*step,155+(q//side)*step) for q in range(side*side)}
    image = Image.new('RGBA',SIZE,BG)
    d = ImageDraw.Draw(image)
    d.text((30,23),'Q · QUANTUM VIRUS',font=font(24,True),fill=MINT)
    d.text((930,31),f'{side} × {side}  /  GROW FROM THE CENTRE',font=font(13),fill=MUTED,anchor='ra')
    d.rounded_rectangle((26,86,700,670),radius=4,fill='#191923',outline='#51405f')
    d.rounded_rectangle((718,86,934,670),radius=4,fill='#241d30',outline='#51405f')
    for q,(x,y) in points.items():
        for v in neighbours(q,side):
            if v > q:
                d.line((x,y,*points[v]),fill='#302738',width=1)
        d.ellipse((x-3,y-3,x+3,y+3),fill='#5a4869')
    for j in range(side):
        d.text((126+j*step,117),str(j+1),font=font(12),fill=MUTED,anchor='mm')
        d.text((69,155+j*step),str(j+1),font=font(12),fill=MUTED,anchor='mm')
    halo = Image.new('RGBA',SIZE)
    glow = ImageDraw.Draw(halo)
    alpha = round(65+22*math.sin(phase))
    radius = 23+3*math.sin(phase)
    for a,b in visible_edges:
        glow.line((*points[a],*points[b]),fill=(239,180,119,alpha),width=round(radius*1.6))
    for q in attached:
        x,y=points[q]
        glow.ellipse((x-radius,y-radius,x+radius,y+radius),fill=(239,180,119,alpha))
    image.alpha_composite(halo.filter(ImageFilter.GaussianBlur(9)))
    d=ImageDraw.Draw(image)
    for a,b in visible_edges:
        color = '#e4c7fa' if current and [a,b] == current['edges'][-1] and stage == 'join' else LILAC
        d.line((*points[a],*points[b]),fill=color,width=3)
    for q in live:
        x,y=points[q]
        if stage == 'prepare' and q == tip:
            d.text((x,y),'+',font=font(31,True),fill='#edd9fc',anchor='mm')
        else:
            d.ellipse((x-7,y-7,x+7,y+7),fill=LILAC)
    if stage in ['prepare','join']:
        x,y=points[tip]
        d.ellipse((x-16,y-16,x+16,y+16),outline=MINT,width=2)
    x,y=points[root]
    d.ellipse((x-13,y-13,x+13,y+13),outline=GOLD,width=2)
    if turn == 0:
        d.text((x,y-27),'UNKNOWN INPUT',font=font(13,True),fill=GOLD,anchor='mm')
    d.text((739,112),f'TURN {turn:02} / {side*side-1}',font=font(15,True),fill=MINT)
    d.text((739,163),'LIVING QUBITS',font=font(12),fill=MUTED)
    d.text((739,184),str(len(live)),font=font(34),fill=INK)
    d.text((739,253),'LOGICAL INPUT',font=font(12),fill=MUTED)
    d.text((739,275),'1 UNKNOWN',font=font(19),fill=GOLD)
    if current and stage in ['prepare','join']:
        d.text((739,351),'PREPARE +' if stage == 'prepare' else 'APPLY CZ',font=font(16,True),fill=MINT)
        d.text((739,383),coordinate(tip,side),font=font(17),fill=INK)
        if stage == 'join':
            d.text((739,413),'FROM '+coordinate(current['parent'],side),font=font(13),fill=MUTED)
        d.text((739,489),'ONE NEW SITE',font=font(13),fill=LILAC)
        d.text((739,516),'ONE LOCAL EDGE',font=font(13),fill=LILAC)
    else:
        for j,line in enumerate(['Grow outward.','Branch locally.','Keep the input.']):
            d.text((739,362+j*30),line,font=font(13),fill=LILAC)
    caption = ('Start with an unknown state at the centre.' if not turn else
               'Prepare one neighbouring plus qubit.' if stage == 'prepare' else
               'Entangle the new vertex with the growing graph.' if stage == 'join' else
               'A larger living region. Still one unknown logical input.')
    d.text((32,696),caption,font=font(17),fill=INK)
    d.text((32,724),'Calculated plus/CZ growth · breathing overlay shows the connected encoding region',font=font(11),fill=MUTED)
    return image.convert('RGB')


def main() -> None:
    """Write a reproducible GIF, inspectable turns, stills, and exact certificates."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--side',type=int,default=7)
    parser.add_argument('--seed',type=int,default=9381)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    model=growth(args.side,args.seed)
    checked=check_model(model)
    frames, durations = [],[]
    for turn in range(args.side*args.side):
        for stage in (['seed','seed'] if turn == 0 else ['prepare','join']):
            frame=render(model,turn,stage,turn*.67+(1.8 if stage == 'join' else 0))
            frames.append(frame.quantize(colors=112,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE))
            durations.append(800 if turn == 0 else 150 if stage == 'prepare' else 270)
        if turn in [0,8,24,args.side*args.side-1]:
            frame.save(args.out/f'growth-turn-{turn:02}.png')
    for i in range(10):
        frames.append(render(model,args.side*args.side-1,'hold',i*.6).quantize(colors=112,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE))
        durations.append(260)
    target=args.out/f'centre-growth-{args.side}x{args.side}.gif'
    frames[0].save(target,save_all=True,append_images=frames[1:],duration=durations,loop=0,disposal=2,optimize=False)
    with Image.open(target) as gif:
        duration=0
        for i in range(gif.n_frames):
            gif.seek(i)
            gif.load()
            duration+=gif.info.get('duration',0)
        metadata={'file':target.name,'frames':gif.n_frames,'duration_ms':duration,'size':gif.size,
                  'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'bytes':target.stat().st_size}
    (args.out/'centre-growth-records.json').write_text(json.dumps(model,indent=2)+'\n')
    (args.out/'centre-growth-verification.json').write_text(json.dumps({'model':checked,'gif':metadata},indent=2)+'\n')
    print(json.dumps({'model':checked,'gif':metadata},indent=2))


if __name__ == '__main__':
    main()
