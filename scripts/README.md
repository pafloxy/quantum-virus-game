---
date-init: Monday, November 30th 2026, 2:57:19 pm
date-modified: Wednesday, December 16th 2026, 1:50:18 am
---

# Centre-growth animation

From the repository root, run `python3 scripts/render_centre_growth.py --out media` to regenerate the 7 × 7 growth animation, its turn-by-turn plus/CZ record, four stills, and the symbolic verification receipt. The script uses Python and the already available Pillow package. No installation was performed.

The initial unknown input is at (4,4). Each growth turn adds exactly one plus vertex and one adjacent CZ edge from a living inner vertex. The GIF shows a graph-code construction and its conservative connected-region glow; it does not simulate amplitudes, implement a 49-qubit free-play mode, or execute the later destructive logical measurement. The first seven attachments are independently checked against the original bounded game engine in `media/small-engine-comparison.json`.

## Separate input and T-resource illustration

From the repository root, run:

```sh
node scripts/export_prl_resource.mjs --out media
python3 scripts/render_prl_resource.py --out media
```

The first command checks and saves the 52-stage trace, all 512 transport branches, and twelve complete seven-edge-qubit branches. It writes `media/prl-resource-7x7-records.json` and `media/prl-resource-7x7-verification.json`. The renderer writes `media/prl-resource-7x7.gif`, six key stills, and `media/prl-resource-7x7-manifest.json` containing the GIF hash, frame count, and duration. For a quick trace-only export, `--skip-branches` skips the sweep and labels that omission in the receipt; use the full command for a verification result.

The unknown input starts at (1,1), the separate known T resource at (4,4), and column seven is the output region. Three explicit PRL pauses show a signed generator, its known stabilizer witness, and the changed support. Edge-only decoding recovers the original input and the separate resource. The animation is an illustrative rendering of calculated states; student-selected rewrites and a general interactive output-region decoder are deferred.

The calculation needs Node.js with ES modules and `node:util`'s `parseArgs`. The rendering needs Python 3.10 or later and Pillow. DejaVu Sans Mono gives the intended monospace appearance; the new PRL renderer falls back to Pillow's font lookup/default if unavailable. The older growth and original-library renderers use the Linux DejaVu font path directly. Playing the app requires none of these regeneration dependencies beyond the static server's Python 3. No dependency was installed during this import.

## Original game walkthroughs

From `game/`, run `node export-demos.mjs`, then `python3 render_demos.py`. To render a single example, use e.g. `python3 render_demos.py --only garden-bridge`. The exporter writes the local `game/media/demo-states.json`; the renderer updates the corresponding GIFs, stills, gallery and manifest. The gallery's additional PRL illustration card is maintained separately and must be retained if the original gallery is regenerated. Original game runtime files are hashed in [the import manifest](../docs/import-manifest.json).

## Two-qubit walk

From the repository root, run `node game/test-walk.mjs` to check the alternating transfers and `python3 -B scripts/render_walk.py` to recreate [the walk GIF](../game/media/walk.gif). The renderer reads the same game positions and joint aura as the playable walk. The original batch exporter covers the other fourteen demos.

Each step moves A and then B. On the 8 × 9 board the two tracks visit 56 distinct sites, including the two inputs. Each of the 54 X measurements leaves a permanent marker and a classical bit. The same rule applies when you take over the walk. The purple glow marks the region carrying the joint input, and the solid line marks a device CZ.
