---
date-init: Monday, November 30th 2026, 2:57:19 pm
date-modified: Monday, November 30th 2026, 2:58:39 pm
---

# Centre-growth animation

From the repository root, run `python3 scripts/render_centre_growth.py --out media` to regenerate the 7 × 7 growth animation, its turn-by-turn plus/CZ record, four stills, and the symbolic verification receipt. The script uses Python and the already available Pillow package. No installation was performed.

The initial unknown input is at (4,4). Each growth turn adds exactly one plus vertex and one adjacent CZ edge from a living inner vertex. The GIF shows a graph-code construction and its conservative connected-region glow; it does not simulate amplitudes, implement a 49-qubit free-play mode, or execute the later destructive logical measurement. The first seven attachments are independently checked against the original bounded game engine in `media/small-engine-comparison.json`.
