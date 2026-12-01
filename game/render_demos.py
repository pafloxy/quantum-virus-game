"""Render checked Quantum Snake positions into arcade GIF walkthroughs.

Usage from this directory: python3 render_demos.py
First run ``node export-demos.mjs``. This is a schematic rendering of actual
engine positions, not a browser recording or evidence of human playtesting.
Uses Pillow already installed in the workspace; no package installation.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from functools import lru_cache
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter, ImageFont

BG = '#14121f'
PANEL = '#221e32'
LINE = '#776184'
MINT = '#b8f3dc'
GOLD = '#ffce7e'
VIOLET = '#bd97f3'
WHITE = '#eee7f4'
MUTED = '#b0a8bd'
RED = '#ff9f9c'
FONT_ROOT = Path('/usr/share/fonts/truetype/dejavu')


@lru_cache(maxsize=32)
def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    """Load an installed monospace font without downloading any assets."""
    return ImageFont.truetype(str(FONT_ROOT / ('DejaVuSansMono-Bold.ttf' if bold else 'DejaVuSansMono.ttf')), size)


def wrapped(draw: ImageDraw.ImageDraw, text: str, xy: tuple[int, int], width: int,
            size: int = 16, color: str = WHITE, max_lines: int = 4) -> int:
    """Draw word-wrapped interface text and return the first unused baseline."""
    face = font(size)
    lines: list[str] = []
    current = ''
    for word in text.split():
        candidate = (current + ' ' + word).strip()
        if draw.textlength(candidate, font=face) > width and current:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = lines[-1][:-3] + '...'
    for j, line in enumerate(lines):
        draw.text((xy[0], xy[1] + j * (size + 7)), line, fill=color, font=face)
    return xy[1] + len(lines) * (size + 7)


def coordinate(site: int, cols: int) -> str:
    """Return the same one-based physical coordinates shown by the browser."""
    return f'{site // cols + 1},{site % cols + 1}'


def rotation(draw: ImageDraw.ImageDraw, value: dict[str, Any], x: int, y: int,
             logical: bool = False) -> None:
    """Typeset a signed Pauli rotation with a real subscript and fraction."""
    word = value['word']
    draw.text((x, y), value['id'], fill=VIOLET, font=font(15, True))
    draw.text((x + 48, y - 5), 'R', fill=WHITE, font=font(28))
    draw.text((x + 66, y + 11), word, fill=WHITE, font=font(15))
    sx = x + 71 + len(word) * 9
    draw.text((sx, y - 4), '(', fill=WHITE, font=font(28))
    sx += 20
    if value['sign'] < 0:
        draw.text((sx, y), '−', fill=GOLD, font=font(25))
        sx += 22
    draw.text((sx + 2, y - 8), 'π', fill=WHITE, font=font(18))
    draw.line((sx, y + 12, sx + 20, y + 12), fill=WHITE, width=1)
    draw.text((sx + 5, y + 14), '4', fill=WHITE, font=font(15))
    draw.text((sx + 23, y - 4), ')', fill=WHITE, font=font(28))
    if not logical:
        draw.text((x + 280, y + 8), 'FOOD' if value['kind'] == 'food' else 'CARGO', fill=MUTED, font=font(13))


def board(image: Image.Image, state: dict[str, Any], phase: float, visual: dict[str, Any]) -> None:
    """Render the audience board from the same pure display model as the live SVG."""
    draw = ImageDraw.Draw(image)
    level = state['level']
    rows, cols = level['rows'], level['cols']
    step = min(104, 480/max(1,cols-1), 250/max(1,rows-1))
    x0, y0 = 327-(cols-1)*step/2, 332-(rows-1)*step/2
    points = {site:(x0+site%cols*step, y0+site//cols*step) for site in range(rows*cols)}
    live, support = set(visual['liveSites']), set(visual['pulseSites'])
    plus = set(visual.get('plusSites',[]))
    food = {r['origin'] for r in state['rotations'] if r['kind']=='food' and not r['collected'] and r['origin'] in live}
    links = {tuple(sorted((e['site'],e['other']))) for e in visual['edges']}
    steady, aura = Image.new('RGBA',image.size), Image.new('RGBA',image.size)
    sd, ad = ImageDraw.Draw(steady), ImageDraw.Draw(aura)
    radius, alpha = 28+3*math.sin(phase), round(90+35*math.sin(phase))
    for site,(x,y) in points.items():
        for other in [site+1 if site%cols<cols-1 else -1, site+cols if site//cols<rows-1 else -1]:
            if other>=0:
                link=tuple(sorted((site,other))) in links
                draw.line(((x,y),points[other]),fill='#c2a4df' if link else '#302c3c',width=4 if link else 1)
                if link and site in support and other in support:
                    ad.line(((x,y),points[other]),fill=(239,180,119,alpha),width=round(radius*1.5))
        if site in level['outputs']:
            draw.ellipse((x-19,y-19,x+19,y+19),outline='#698a7a',width=1)
        if site in live:
            sd.ellipse((x-15,y-15,x+15,y+15),fill=(194,164,223,90))
        if site in support:
            ad.ellipse((x-radius,y-radius,x+radius,y+radius),fill=(239,180,119,alpha))
    image.alpha_composite(steady.filter(ImageFilter.GaussianBlur(7)))
    image.alpha_composite(aura.filter(ImageFilter.GaussianBlur(6)))
    draw=ImageDraw.Draw(image)
    for col in range(cols):
        draw.text((x0+col*step,193),str(col+1),font=font(13),fill=MUTED,anchor='mm')
    for row in range(rows):
        draw.text((43,y0+row*step),str(row+1),font=font(13),fill=MUTED,anchor='mm')
    draw.text((43,193),'x/y',font=font(10),fill=MUTED,anchor='mm')
    for site,(x,y) in points.items():
        outcome=visual['outcomes'].get(str(site))
        if site in level['walls']:
            draw.text((x,y),'×',font=font(20),fill='#6b587b',anchor='mm')
        elif site in food:
            draw.text((x,y),'T',font=font(20,True),fill='#e1c0f5',anchor='mm')
        elif site in plus:
            draw.text((x,y),'+',font=font(29),fill='#d4b7ee',anchor='mm')
        elif site not in live and outcome:
            draw.ellipse((x-17,y-17,x+17,y+17),outline='#746185',width=1)
            draw.text((x,y),'−' if outcome['bit'] else '+',font=font(25),fill='#9480a8',anchor='mm')
        else:
            rad=8 if site in live else 3.5
            draw.ellipse((x-rad,y-rad,x+rad,y+rad),fill='#d4b7ee' if site in live else '#655473')
        label='OUT '+str(level['outputs'].index(site)+1) if site in level['outputs'] else 'IN '+str(level['inputs'].index(site)+1) if site in level['inputs'] else ''
        if label:
            draw.text((x,y+28),label,font=font(12),fill=MINT if site in level['outputs'] else MUTED,anchor='mm')


def control_expression(draw: ImageDraw.ImageDraw, control: dict[str, Any], state: dict[str, Any], y: float) -> None:
    """Draw a gate's affine feed-forward parity with actual lowered grid indices."""
    x = 102.0
    label = control['type'].upper() + '@(' + coordinate(control['site'], state['level']['cols']) + ')  ←  '
    draw.text((x, y), label, font=font(13), fill=GOLD)
    x += draw.textlength(label, font=font(13))
    if control.get('constant'):
        draw.text((x, y), '1 ⊕ ', font=font(14), fill=GOLD)
        x += draw.textlength('1 ⊕ ', font=font(14))
    for j, index in enumerate(control['terms']):
        if j:
            draw.text((x, y), ' ⊕ ', font=font(14), fill=GOLD)
            x += draw.textlength(' ⊕ ', font=font(14))
        site = state['tape'][index]['site']
        draw.text((x, y), 'm', font=font(16), fill=GOLD)
        x += draw.textlength('m', font=font(16))
        subscript = coordinate(site, state['level']['cols'])
        draw.text((x, y+8), subscript, font=font(10), fill=GOLD)
        x += draw.textlength(subscript, font=font(10)) + 2
        if sum(bit['site'] == site for bit in state['tape']) > 1:
            occurrence = sum(bit['site'] == site for bit in state['tape'][:index+1])
            superscript = f'({occurrence})'
            draw.text((x, y-3), superscript, font=font(9), fill=GOLD)
            x += draw.textlength(superscript, font=font(9))
    draw.text((x+7, y), f'= {control["value"]}   APPLY', font=font(13), fill=MINT)


def circuit(draw: ImageDraw.ImageDraw, frame: dict[str, Any]) -> None:
    """Draw the actual event circuit with physical wire births and destructive ends."""
    model = frame['circuit']
    draw.text((38, 551), 'LIVE CIRCUIT  ·  TIME →  ·  DOUBLE PIPES: CLASSICAL CONTROL', font=font(13, True), fill=MINT)
    columns = model['columns']
    start = max(0, len(columns)-12)
    visible = columns[start:]
    used = [i for i, w in enumerate(model['wires']) if w['birth'] < len(columns) and (w['end'] is None or w['end'] >= start)]
    rows = {wire: row for row, wire in enumerate(used)}
    scale = min(72, 960/max(1, len(visible)))
    row_step = min(25, 82/max(1, len(used)))
    draw.text((1080, 552), f'OPERATIONS {start+1}–{len(columns)} · FULL HISTORY IN GAME', font=font(11), fill=MUTED, anchor='ra')
    for wire_index in used:
        wire = model['wires'][wire_index]
        y = 594 + rows[wire_index]*row_step
        end = wire['end'] if wire['end'] is not None else len(columns)-1
        draw.text((35, y-6), coordinate(wire['site'], frame['state']['level']['cols']), font=font(10), fill=MUTED)
        draw.line((102+max(0,wire['birth']-start)*scale, y, 102+(end-start)*scale, y), fill=LINE, width=1)
    bus_y=701
    draw.text((35,bus_y),'c:',font=font(12),fill=MUTED,anchor='lm')
    draw.line((70,bus_y-2,1078,bus_y-2),fill=MUTED,width=1)
    draw.line((70,bus_y+2,1078,bus_y+2),fill=MUTED,width=1)
    draw.line((75,bus_y+7,85,bus_y-7),fill=MUTED,width=1)
    draw.text((80,bus_y-14),str(len(model['classical'])),font=font(10),fill=MUTED,anchor='mm')
    for j, control in enumerate(model['controls']):
        control_expression(draw, control, frame['state'], 736+j*21)
    for col, event in enumerate(visible):
        x = 102+col*scale
        if event['type'] == 'decode-rejected':
            draw.text((x, 573), 'TRY', font=font(9), fill=RED, anchor='mm')
            continue
        if event.get('control'):
            control = event['control']
            gate_bottom = 594+rows[event['rows'][0]]*row_step+6
            draw.line((x-2, bus_y, x-2, gate_bottom+8), fill=GOLD, width=1)
            draw.line((x+2, bus_y, x+2, gate_bottom+8), fill=GOLD, width=1)
            draw.line([(x-5,gate_bottom+9),(x,gate_bottom+1),(x+5,gate_bottom+9)], fill=GOLD, width=2)
            draw.ellipse((x-4,bus_y-4,x+4,bus_y+4),fill=PANEL,outline=GOLD,width=2)
            draw.text((x+9,bus_y-15),'= '+str(control['value']),font=font(10),fill=GOLD)
            for bit_index in control['terms']:
                source_col = model['classical'][bit_index]['column']
                source_x = 102+(source_col-start)*scale if source_col >= start else 80
                draw.ellipse((source_x-3,bus_y-3,source_x+3,bus_y+3),fill=GOLD)
        if event['type']=='measure':
            y=594+rows[event['rows'][0]]*row_step+7
            draw.line((x-1,y,x-1,bus_y-6),fill=MUTED,width=1)
            draw.line((x+1,y,x+1,bus_y-6),fill=MUTED,width=1)
            draw.polygon([(x-4,bus_y-8),(x,bus_y-1),(x+4,bus_y-8)],fill=MUTED)
            draw.text((x+7,bus_y-9),str(event['classicalIndex']),font=font(9),fill=MUTED,anchor='mm')
            draw.text((x,bus_y+14),str(event['bit']),font=font(12),fill=GOLD,anchor='mm')
        if event['type'] == 'cz':
            draw.line((x, 594+rows[event['rows'][0]]*row_step, x, 594+rows[event['rows'][1]]*row_step), fill=MINT, width=2)
        for row in event['rows']:
            if row is None:
                continue
            y = 594+rows[row]*row_step
            label = {'input': '?', 'prepare': '+', 'measure': event.get('basis','')+'='+str(event.get('bit','')), 'logical-loss': 'M!', 'cz': 'CZ'}.get(event['type'],event['type'].upper())
            half = min(22,scale*.42)
            draw.rectangle((x-half,y-6,x+half,y+6),fill='#3a2c4c',outline=VIOLET if event['type']=='t' else GOLD if event['type']=='measure' else MINT if event.get('decoder') else LINE)
            draw.text((x,y),label,font=font(9),fill=WHITE,anchor='mm')


def render(frame: dict[str, Any], demo: dict[str, Any], index: int, phase: float) -> Image.Image:
    """Render one captioned state; every number comes from the exported engine state."""
    state = frame['state']
    image = Image.new('RGBA', (1120, 920), BG)
    draw = ImageDraw.Draw(image)
    draw.text((25, 20), 'Q · QUANTUM SNAKE', font=font(24, True), fill=MINT)
    draw.text((1090, 28), f'SCRIPTED DEMO  {index + 1:02}/{len(demo["frames"]):02}', font=font(14), fill=MUTED, anchor='ra')
    draw.text((26, 61), demo['title'], font=font(20), fill=WHITE)
    draw.rectangle((24, 99, 1096, 137), fill='#33283f', outline=LINE)
    remaining = state['remaining']
    draw.text((40, 110), f'LIVE {len(state["register"]["active"])}/{state["level"]["cap"]}  PEAK {state["peak"]}     + {remaining["plus"]}   CZ {remaining["cz"]}   M {remaining["measure"]}', font=font(16), fill=MINT)
    draw.text((1078, 110), state['status'].upper(), font=font(16, True), fill=RED if 'lost' in state['status'] else GOLD, anchor='ra')
    draw.rectangle((24, 148, 635, 532), fill='#191b27', outline=LINE)
    draw.rectangle((649, 148, 1096, 532), fill=PANEL, outline=LINE)
    board(image, state, phase, frame['visual'])
    draw = ImageDraw.Draw(image)
    draw.text((42, 156), f'{state["level"]["rows"]} × {state["level"]["cols"]} · GROW AHEAD / MEASURE BEHIND', font=font(13), fill=MINT)
    draw.text((42, 505), 'GLOW: LIVE · AURA: INPUT-LINKED · + / −: MEASURED', font=font(12), fill=GOLD)
    draw.text((668, 166), 'CLASSICAL REGISTER · LAST OUTCOME', font=font(15, True), fill=MINT)
    if state['tape']:
        result=state['tape'][-1]
        draw.text((671,198),'m',font=font(24),fill=GOLD)
        draw.text((689,214),coordinate(result['site'],state['level']['cols']),font=font(14),fill=GOLD)
        draw.text((730,198),'= '+str(result['bit']),font=font(24),fill=GOLD)
    else:
        draw.text((671,199),'No outcomes yet.',font=font(15),fill=MUTED)
    draw.text((668, 259), 'EXTRACTION / ROTATION RECORD', font=font(15, True), fill=MINT)
    extracted = state.get('extraction')
    rotations = extracted if extracted is not None else [{**r, 'word': ''.join(r['word'][i] for i in state['register']['active']) or 'I'} for r in state['rotations']]
    if rotations:
        for j, value in enumerate(rotations[:3]):
            rotation(draw, value, 671, 305 + j * 49, extracted is not None)
        draw.text((669, 454), 'FIRST APPLIED → LAST APPLIED', font=font(12), fill=MUTED)
    else:
        wrapped(draw, 'Identity transport' if state['status'] == 'won' else 'Carry every unknown input to its exit, then decode the Clifford frame.', (668, 300), 401, 16, WHITE, 3)
    if state['status'] == 'won':
        gates = ' → '.join(g['type'].upper() + '@' + str(state['level']['outputs'].index(g['site']) + 1) for g in state['decoder']) or 'IDENTITY'
        draw.text((668, 475), 'DECODER ' + gates, font=font(13), fill=WHITE)
    check = frame['check']
    text = f'FULL INPUT MAP: PASS ({check["inputColumns"]} columns)' if check else 'LOGICAL LOSS: NO FABRICATED BIT'
    # Full branch diagnostics remain available in Explorer view of the game.
    draw.rectangle((24, 543, 1096, 824), fill=PANEL, outline=LINE)
    circuit(draw, frame)
    wrapped(draw, frame['caption'], (28, 840), 1060, 17, WHITE, 2)
    draw.text((28, 900), 'Calculated game positions · independent branch replay · no adversary · teaching and balance still to be playtested', font=font(11), fill=MUTED)
    return image.convert('RGB')


def main() -> None:
    """Render all named GIFs, stills and an inspectable media manifest."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path(__file__).parent / 'media/demo-states.json')
    parser.add_argument('--only', help='Render one demo ID while preserving other manifest entries.')
    parser.add_argument('--out', type=Path, default=Path(__file__).parent / 'media')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    payload = json.loads(args.source.read_text())
    manifest: dict[str, Any] = {'kind': payload['kind'], 'rendering': 'Pillow schematic arcade rendering of engine-generated states, not a browser recording; paired classical control wires use shared circuit metadata', 'size': [1120, 920], 'demos': []}
    if args.only and (args.out / 'manifest.json').exists():
        manifest = json.loads((args.out / 'manifest.json').read_text())
        manifest['demos'] = [d for d in manifest['demos'] if d['id'] != args.only]
    for demo in payload['demos']:
        if args.only and demo['id'] != args.only:
            continue
        pictures: list[Image.Image] = []
        durations: list[int] = []
        for index, frame in enumerate(demo['frames']):
            for pulse in range(2):
                picture = render(frame, demo, index, pulse * 2 * math.pi / 3 + index * .43)
                pictures.append(picture.quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE))
                durations.append(550)
            if index in [0, len(demo['frames']) - 1]:
                picture.save(args.out / f'{demo["id"]}-{"start" if index == 0 else "end"}.png')
        durations[-1] += 1800
        target = args.out / f'{demo["id"]}.gif'
        pictures[0].save(target, save_all=True, append_images=pictures[1:], duration=durations, loop=0, disposal=2, optimize=False)
        with Image.open(target) as gif:
            total = sum(gif.seek(i) is None and gif.info.get('duration', 0) for i in range(gif.n_frames))
            receipt = {'id': demo['id'], 'states': len(demo['frames']), 'frames': gif.n_frames, 'duration_ms': total, 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'file': target.name, 'bytes': target.stat().st_size}
        manifest['demos'].append(receipt)
        print(json.dumps(receipt), flush=True)
    (args.out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')


if __name__ == '__main__':
    main()
