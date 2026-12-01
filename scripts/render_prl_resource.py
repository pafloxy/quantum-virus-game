"""Render the checked 7x7 separate-input/T-resource storyboard in arcade style.

Usage from repository root:
    node scripts/export_prl_resource.mjs --out media
    python3 scripts/render_prl_resource.py --source media/prl-resource-7x7-records.json --out media
Uses the already installed Pillow package; no network or new package is needed.
"""
from __future__ import annotations

import argparse
from functools import lru_cache
import hashlib
import json
import math
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter, ImageFont

BG = '#14121f'
PANEL = '#221e32'
LINE = '#665373'
DIM = '#675672'
MUTED = '#ac99bc'
WHITE = '#f1e7ee'
MINT = '#b8f3dc'
GOLD = '#ffce7e'
VIOLET = '#cf9cf3'
SIZE = (1280, 1020)


@lru_cache(maxsize=32)
def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    """Prefer DejaVu Mono, then Pillow's lookup or bundled fallback font."""
    name = 'DejaVuSansMono-Bold.ttf' if bold else 'DejaVuSansMono.ttf'
    for candidate in [str(Path('/usr/share/fonts/truetype/dejavu') / name), name]:
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def shown_rotation(frame: dict[str, Any]) -> dict[str, Any] | None:
    """Show the certified extracted generator after decoding, otherwise the pending one."""
    if frame['phase'] == 'recovered':
        extracted = frame['state']['extraction'][0]
        return {'word': extracted['physicalWord'], 'sign': extracted['sign']}
    return frame.get('rotation')


def coord(site: int) -> str:
    """Format a site's one-based physical row,column index."""
    return f'{site // 7 + 1},{site % 7 + 1}'


def position(site: int) -> tuple[int, int]:
    """Place the seven-by-seven lattice inside the board panel."""
    return 80 + site % 7 * 88, 194 + site // 7 * 62


def wrap(draw: ImageDraw.ImageDraw, text: str, x: float, y: float,
         width: float, size: int = 16, color: str = WHITE) -> float:
    """Draw readable wrapped prose and return the next free line position."""
    line = ''
    for word in text.split():
        candidate = (line + ' ' + word).strip()
        if line and draw.textlength(candidate, font=font(size)) > width:
            draw.text((x, y), line, font=font(size), fill=color)
            y += size + 8
            line = word
        else:
            line = candidate
    if line:
        draw.text((x, y), line, font=font(size), fill=color)
        y += size + 8
    return y


def pauli(draw: ImageDraw.ImageDraw, row: dict[str, Any], x: float,
          y: float, color: str = VIOLET, size: int = 21) -> float:
    """Typeset the signed occupied Pauli letters with lowered coordinate indices."""
    sign = '−' if row.get('sign', 1) < 0 else '+'
    draw.text((x, y), sign, font=font(size), fill=color)
    x += draw.textlength(sign, font=font(size)) + 6
    occupied = False
    for site, axis in enumerate(row['word']):
        if axis == 'I':
            continue
        occupied = True
        draw.text((x, y), axis, font=font(size), fill=color)
        x += draw.textlength(axis, font=font(size))
        label = coord(site)
        draw.text((x, y + size * .55), label, font=font(max(10, size // 2)), fill=color)
        x += draw.textlength(label, font=font(max(10, size // 2))) + 10
    if not occupied:
        draw.text((x, y), 'I', font=font(size), fill=color)
        x += draw.textlength('I', font=font(size))
    return x


def board(image: Image.Image, frame: dict[str, Any], phase: float) -> None:
    """Draw live qubits, destructive traces, connected aura and rotation support."""
    state, model = frame['state'], frame['visual']
    live, plus, pulse = set(model['liveSites']), set(model['plusSites']), set(model['pulseSites'])
    if not frame['magic']:
        plus.add(24)
    rotation = shown_rotation(frame)
    if frame['phase'] == 'recovered':
        plus.update({13, 20, 34, 41, 48})
        pulse = {6, 27}
    support = {q for q, axis in enumerate(rotation['word']) if axis != 'I'} if rotation else set()
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((570, 165, 647, 595), radius=14, fill='#21312f', outline='#456356')
    draw.text((608, 148), 'OUTPUT', font=font(12, True), fill=MINT, anchor='mm')
    for site in range(49):
        x, y = position(site)
        for other in [site + 1 if site % 7 < 6 else -1, site + 7 if site < 42 else -1]:
            if other >= 0:
                ox, oy = position(other)
                draw.line((x, y, ox, oy), fill='#34303e', width=1)
    for edge in model['edges']:
        x, y = position(edge['site'])
        ox, oy = position(edge['other'])
        draw.line((x, y, ox, oy), fill='#ba94d2', width=3)
    glow = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    aura = ImageDraw.Draw(glow)
    amplitude = int(90 + 20 * math.sin(phase))
    for edge in model['edges']:
        if edge['site'] in pulse and edge['other'] in pulse:
            aura.line((*position(edge['site']), *position(edge['other'])), fill=(255, 190, 110, amplitude), width=24)
    for site in pulse:
        x, y = position(site)
        aura.ellipse((x-25, y-25, x+25, y+25), fill=(255, 190, 110, amplitude))
    image.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10)))
    draw = ImageDraw.Draw(image)
    for site in range(49):
        x, y = position(site)
        outcome = model['outcomes'].get(str(site))
        if site % 7 == 6:
            draw.ellipse((x-22, y-22, x+22, y+22), outline='#74a58c', width=1)
        if site in plus:
            draw.text((x, y-1), '+', font=font(31), fill='#dfc4ee', anchor='mm')
        elif site in live:
            draw.ellipse((x-9, y-9, x+9, y+9), fill='#d7b9eb')
        elif outcome:
            draw.ellipse((x-16, y-16, x+16, y+16), outline=DIM, width=1)
            draw.text((x, y-1), '−' if outcome['bit'] else '+', font=font(23), fill='#8e789d', anchor='mm')
        else:
            draw.ellipse((x-3, y-3, x+3, y+3), fill=DIM)
        if site in support:
            draw.ellipse((x-18, y-18, x+18, y+18), outline=VIOLET, width=3)
            draw.text((x+20, y-17), rotation['word'][site], font=font(12, True), fill=VIOLET)
    for j in range(7):
        draw.text((80+j*88, 169), str(j+1), font=font(13), fill=MUTED, anchor='mm')
        draw.text((42, 194+j*62), str(j+1), font=font(13), fill=MUTED, anchor='mm')
    draw.text((42, 169), 'x/y', font=font(9), fill=MUTED, anchor='mm')
    if frame['phase'] in ['start', 't-preparation']:
        draw.text((80, 220), 'UNKNOWN', font=font(11), fill=GOLD, anchor='mm')
        draw.text((344, 405), 'T RESOURCE' if frame['magic'] else 'KNOWN +', font=font(11), fill=VIOLET, anchor='mm')
    if frame['phase'] == 'recovered':
        draw.text((570, 220), 'input', font=font(10), fill=GOLD, anchor='rm')
        draw.text((570, 406), 'T', font=font(12, True), fill=VIOLET, anchor='rm')
    draw.text((45, 620), 'VIOLET RINGS: ROTATION SUPPORT', font=font(13), fill=VIOLET)
    draw.text((45, 643), 'GOLD AURA: LIVE CORRELATION ENVELOPE', font=font(12), fill=GOLD)


def parity_text(draw: ImageDraw.ImageDraw, control: dict[str, Any], state: dict[str, Any], x: float, y: float) -> None:
    """Label a correction with the indexed XOR of its recorded measurement bits."""
    label = control['type'].upper() + '@(' + coord(control['site']) + ') ← '
    draw.text((x, y), label, font=font(12), fill=GOLD)
    x += draw.textlength(label, font=font(12))
    if control.get('constant'):
        draw.text((x, y), '1 ⊕ ', font=font(13), fill=GOLD)
        x += draw.textlength('1 ⊕ ', font=font(13))
    for j, i in enumerate(control['terms']):
        if j:
            draw.text((x, y), ' ⊕ ', font=font(13), fill=GOLD)
            x += draw.textlength(' ⊕ ', font=font(13))
        draw.text((x, y), 'm', font=font(15), fill=GOLD)
        x += draw.textlength('m', font=font(15))
        label = coord(state['tape'][i]['site'])
        draw.text((x, y+7), label, font=font(9), fill=GOLD)
        x += draw.textlength(label, font=font(9))+2
    draw.text((x+6, y), '= 1', font=font(12), fill=MINT)


def circuit(draw: ImageDraw.ImageDraw, frame: dict[str, Any]) -> None:
    """Draw a time-windowed physical circuit and double classical correction pipes."""
    model = frame['circuit']
    columns = model['columns']
    start = max(0, len(columns)-12)
    visible = columns[start:]
    used = [i for i, w in enumerate(model['wires']) if w['birth'] < len(columns) and (w['end'] is None or w['end'] >= start)]
    rows = {wire: row for row, wire in enumerate(used)}
    scale = 88
    step = min(20, 112/max(1, len(used)))
    bus = 862
    draw.text((38, 702), 'LIVE CIRCUIT · DOUBLE PIPES CARRY CLASSICAL CONTROL', font=font(13, True), fill=MINT)
    draw.text((1238, 704), f'LAST {len(visible)} COLUMNS', font=font(11), fill=MUTED, anchor='ra')
    for wire_index in used:
        wire = model['wires'][wire_index]
        y = 736+rows[wire_index]*step
        end = wire['end'] if wire['end'] is not None else len(columns)-1
        draw.text((38, y-5), coord(wire['site']), font=font(9), fill=MUTED)
        draw.line((115+max(0, wire['birth']-start)*scale, y, 115+(end-start)*scale+22, y), fill=LINE)
    draw.text((38, bus), 'c:', font=font(12), fill=MUTED, anchor='lm')
    for dy in [-2, 2]:
        draw.line((85, bus+dy, 1237, bus+dy), fill=MUTED)
    for j, e in enumerate(visible):
        if not e['rows']:
            continue
        x = 115+j*scale
        if e['type'] == 'measure':
            y = 736+rows[e['rows'][0]]*step+7
            for dx in [-2, 2]:
                draw.line((x+dx, y, x+dx, bus-6), fill=MUTED)
            draw.polygon([(x-4, bus-8), (x, bus-1), (x+4, bus-8)], fill=MUTED)
            draw.text((x, bus+8), str(e['bit']), font=font(11), fill=GOLD, anchor='mt')
        if e.get('control'):
            y = 736+rows[e['rows'][0]]*step+6
            for dx in [-2, 2]:
                draw.line((x+dx, bus, x+dx, y+8), fill=GOLD)
            draw.line([(x-5, y+9), (x, y+1), (x+5, y+9)], fill=GOLD, width=2)
            draw.ellipse((x-3, bus-3, x+3, bus+3), outline=GOLD)
        if e['type'] == 'cz':
            draw.line((x, 736+rows[e['rows'][0]]*step, x, 736+rows[e['rows'][1]]*step), fill=MINT, width=2)
        for row in e['rows']:
            y = 736+rows[row]*step
            label = {'input':'IN', 'prepare':'+', 'measure':'MX', 'cz':'CZ'}.get(e['type'], e['type'].upper())
            draw.rectangle((x-19, y-6, x+19, y+6), fill='#352b45', outline=GOLD if e.get('control') else VIOLET if e['type']=='t' else LINE)
            draw.text((x, y), label, font=font(9), fill=WHITE, anchor='mm')
    for j, control in enumerate(model['controls']):
        parity_text(draw, control, frame['state'], 115, 886+j*20)
    x, y = 115, 943
    for entry in model['classical']:
        draw.text((x, y), 'm', font=font(13), fill=MUTED)
        draw.text((x+8, y+7), coord(entry['site']), font=font(8), fill=MUTED)
        draw.text((x+34, y), f'= {entry["bit"]}', font=font(11), fill=MUTED)
        x += 120


def render(frame: dict[str, Any], index: int, total: int, pulse: float) -> Image.Image:
    """Paint a checked stage with its current generator and explicit PRL witness."""
    image = Image.new('RGBA', SIZE, BG)
    draw = ImageDraw.Draw(image)
    draw.text((26, 20), 'Q · UNKNOWN INPUT + T RESOURCE', font=font(25, True), fill=MINT)
    draw.text((1250, 29), f'ILLUSTRATIVE TRACE {index+1:02}/{total}', font=font(13), fill=MUTED, anchor='ra')
    draw.text((27, 64), '7 × 7 · CARRY BOTH TO THE RIGHT EDGE · PRESERVE THE T RESOURCE', font=font(16), fill=WHITE)
    state = frame['state']
    draw.text((27, 101), f'LIVE {len(state["register"]["active"])}/8    CLASSICAL BITS {len(state["tape"])}', font=font(14), fill=GOLD)
    draw.rectangle((24, 136, 696, 677), fill='#191b27', outline=LINE)
    draw.rectangle((716, 136, 1256, 677), fill=PANEL, outline=LINE)
    board(image, frame, pulse)
    draw = ImageDraw.Draw(image)
    title = 'PRL · SAME MAP, NEW SUPPORT' if frame['prl'] else frame['phase'].replace('-', ' ').upper()
    draw.text((738, 155), title, font=font(17, True), fill=VIOLET if frame['prl'] else MINT)
    y = wrap(draw, frame['caption'], 738, 197, 490, 17)
    y = max(318, y+20)
    if frame['prl']:
        detail = frame['prl']
        for label, row, color in [('BEFORE · P', detail['before'], VIOLET), ('KNOWN STABILIZER · S', detail['witness'], MINT), ('AFTER · P S', detail['after'], GOLD)]:
            draw.text((738, y), label, font=font(12), fill=color)
            pauli(draw, row, 744, y+24, color)
            y += 77
        wrap(draw, 'S fixes the reference state and commutes with P. No physical gate is applied by this rewrite.', 738, y+1, 490, 13, MUTED)
    else:
        label = 'EXTRACTED ROTATION' if frame['phase'] == 'recovered' else 'PENDING ROTATION'
        draw.text((738, y), label + ' · R(P, π/4)', font=font(15), fill=VIOLET)
        if shown_rotation(frame):
            pauli(draw, shown_rotation(frame), 744, y+33)
        else:
            draw.text((744, y+33), 'No T rotation yet', font=font(18), fill=MUTED)
        draw.text((738, y+99), 'OUTPUT REGION', font=font(12), fill=MINT)
        wrap(draw, 'Every site in column 7. The two payloads can be encoded jointly across this whole edge.', 738, y+124, 490, 15)
        if frame['regionRecoverable']:
            wrap(draw, 'All original logical X/Z pairs are recoverable from the output edge.', 738, y+203, 490, 14, MINT)
        if frame['phase'] == 'recovered':
            wrap(draw, 'T was carried, not consumed to apply a gate to the unknown input.', 738, y+272, 490, 14, GOLD)
    draw.rectangle((24, 690, 1256, 969), fill=PANEL, outline=LINE)
    circuit(draw, frame)
    draw.text((28, 990), 'Full joint-input map checked · reference stabilizers certify each rewrite · aura is not a probability density', font=font(12), fill=MUTED)
    return image.convert('RGB')


def main() -> None:
    """Render the complete GIF, key stills and a hash-verifiable media receipt."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path('media/prl-resource-7x7-records.json'))
    parser.add_argument('--out', type=Path, default=Path('media'))
    args = parser.parse_args()
    trace = json.loads(args.source.read_text())
    args.out.mkdir(parents=True, exist_ok=True)
    pictures: list[Image.Image] = []
    durations: list[int] = []
    key_stills = []
    for i, frame in enumerate(trace['frames']):
        pulses = 4 if frame['hold'] >= 1800 else 2
        duration = frame['hold'] // (10*pulses) * 10
        for pulse in range(pulses):
            picture = render(frame, i, len(trace['frames']), i*.41+pulse*math.pi/2)
            pictures.append(picture.quantize(colors=112, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE))
            durations.append(duration if pulse < pulses-1 else frame['hold']-duration*(pulses-1))
        if frame['phase'] in ['start', 'prl', 'edge-prl', 'edge-encoded', 'recovered']:
            name = f'prl-resource-{i:02}-{frame["phase"]}.png'
            picture.save(args.out/name)
            key_stills.append(name)
    target = args.out/'prl-resource-7x7.gif'
    pictures[0].save(target, save_all=True, append_images=pictures[1:], duration=durations, loop=0, disposal=2, optimize=False)
    with Image.open(target) as gif:
        total = 0
        for i in range(gif.n_frames):
            gif.seek(i)
            gif.load()
            total += gif.info.get('duration', 0)
        receipt = {'file':target.name, 'frames':gif.n_frames, 'duration_ms':total, 'size':list(gif.size), 'sha256':hashlib.sha256(target.read_bytes()).hexdigest(), 'bytes':target.stat().st_size, 'stills':key_stills, 'rendering':'Schematic of verified events and explicit algebraic PRL stages; not a user gameplay recording'}
    (args.out/'prl-resource-7x7-manifest.json').write_text(json.dumps(receipt, indent=2)+'\n')
    print(json.dumps(receipt))


if __name__ == '__main__':
    main()
