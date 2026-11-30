---
title: Two introductory Quantum Virus games
timestamp: '3011260942'
status: specification and collaborator review
project: Quantum Virus
date-init: Monday, November 30th 2026, 9:47:59 am
date-modified: Monday, November 30th 2026, 2:58:39 pm
---

# Two introductory paradigms

The first game asks the player to preserve and transport an arbitrary unknown quantum input. The second asks the player to find a measurement that reads that input after it has been encoded into a large graph. Both use stabilizer information to distinguish a physical operation from its logical effect. The first game develops measurement-based transport and correction; the second motivates code distance.

```mermaid
flowchart TD
    A[Unknown input and known ancillas] --> B[Prepare plus and apply local CZ]
    B --> C{Which question is being asked?}
    C --> D[Transport: measure behind and preserve the input]
    C --> E[Hunt: identify a logical measurement]
    D --> F[Track Clifford and Pauli byproduct]
    F --> G[Decode at the exit]
    E --> H[Compare safe removal with logical readout]
    H --> I[Relate minimum Pauli weight to code distance]
```

## 1. Transport on a line

1. **Set the exercise.** Use four sites in a line, one unknown input at site 1, and an extraction point at site 4. Initially only the input is alive. The unknown state can be entangled with a reference. A successful solution preserves the induced map on the whole input space, rather than one chosen test state.
2. **Give the physical controls.** The player can prepare plus on an empty site, apply CZ to neighbouring live sites, or destructively measure a live site in X, Y, or Z. The introductory GIF uses X measurements. Consumed sites become available for later preparation; their classical records persist as lowercase coordinate-indexed outcomes.
3. **Use a tight first budget.** Set the live cap to two, with three plus preparations, three CZ operations, and three measurements. These are sufficient for the demonstrated three-hop route. They are an introductory puzzle setting, not a measured difficulty optimum. A later level may add spare tokens, alternative paths, or prepared resources.
4. **Make the objective explicit.** Reach site 4 while retaining both logical X and Z. At each completed hop, the resulting one-qubit map has an accumulated Clifford and a Pauli byproduct. During an unfinished entangling step, show the current encoding on all living wires rather than force it into a one-wire description.
5. **Give useful feedback.** Show the live cap, remaining tokens, latest operation, classical bits, and current logical representatives. Let a teaching setting hide the accumulated Clifford and byproduct until the player submits a guess. Show a reveal only after an explicit choice or at the end of a scripted demonstration.
6. **Handle failures precisely.** An over-budget or non-neighbouring operation is rejected without spending a token. A measurement of a logical observable ends the preservation attempt; its probability cannot be sampled independently of the input. A wrong decoder remains an editable guess. Undo restores the quantum record, budgets, and classical history together.
7. **End with decoding.** Ask for the accumulated Clifford and Pauli frame, then allow output-only Clifford corrections. Check all signed logical axes. The current game already provides the necessary engine and independent full-input branch check; the small example should use those functions directly.
8. **Acceptance.** Every demonstrated preparation, CZ, and measurement is an engine operation; every accepted state passes the full-input-map diagnostic. All eight three-measurement branches must admit a correct decoder. The video must pause on the challenge before revealing the chosen branch's answer. The unknown input is never replaced by a known product-state example.

### GIF storyboard: approximately 25 seconds

| Stage | What the viewer sees | Timing target |
| --- | --- | --- |
| Start | Four dots, one unknown input, live limit 2 | 2 s |
| First transfer | Plus preparation, CZ, old-site X measurement | 5 s |
| Two more transfers | The bright region moves; outcomes accumulate | 8 s |
| Challenge | State at exit; ask for Clifford and byproduct | 4 s |
| Reveal and decode | Show the accumulated answer and accepted correction | 6 s |

The schematic GIF should make the actual operation sequence legible at a glance. The expanded circuit and full algebra remain optional teaching views. Exact delivered timing is recorded in the media manifest; the values above are design targets.

## 2. Logical measurement hunt on a square lattice

1. **Choose a verifiable encoding.** Place one arbitrary input at the centre of a 7 × 7 lattice. At each turn, prepare one new plus vertex and apply one CZ to an already living neighbour one step closer to the centre. Grow several branching tips outward in sequence, rather than filling a whole shell at once. The demonstration uses a connected tree of selected lattice edges; unused neighbouring edges remain faint. The introductory instance contains no non-Clifford rotation or additional logical input.
2. **Show a growing region.** Inactive vertices are dim dots. Fresh plus states glow as plus symbols, become bright dots after entangling, and acquire glowing CZ edges. The breathing overlay follows the input-connected region as an illustration of the encoding. It is not a map of amplitudes or a quantitative measure of entanglement.
3. **State the task.** After the graph grows, let the player choose one living site and X, Y, or Z. The challenge is to identify a nontrivial logical measurement. A future interface may hide the origin marker and shuffle the input location between puzzles; the mathematical answer must still be calculated from the current code.
4. **Classify the choice.** A stabilizer measurement has a fixed outcome. A Pauli that anticommutes with a known stabilizer is a fair, input-preserving measurement with a witness supplying its branch correction. A Pauli commuting with all stabilizers but not belonging to their group is a nontrivial logical observable. Display the corresponding certificate after a reveal.
5. **Contrast two destructive measurements.** First measure Z on a corner ancilla, using an actual safe branch and recorded bit. Remove that physical site and update the logical representatives. Then identify a weight-one logical Z on the input vertex. Show that its result is input-dependent; do not invent an outcome or imply that all remaining physical qubits are destroyed.
6. **Connect to code distance.** For this plus/CZ encoding, logical Z on the input vertex has weight one. The code therefore has distance one despite occupying many sites. This statement concerns the specified construction. It does not imply that every Clifford encoding or large graph code has distance one.
7. **Use an appropriate simulator.** The current full game has an eight-live-qubit cap. The large GIF needs a separate exact stabilizer model with linear-algebra membership tests, not enumeration of all stabilizer products or a 49-qubit statevector. Label the distinction in the README and records. Do not lift the playable cap merely for the video.
8. **Acceptance.** The full graph has 49 live vertices, 48 independent stabilizer generators, and one anticommuting logical X/Z pair. Verify every edge is local, the full code rank, the one-site logical witness, and the safe measurement update. Cross-check the scalable model on small graphs against the existing signed engine. The large example is complete only when those checks and its visual review pass.

The embedded growth-only GIF is implemented: 106 frames, 24.36 seconds, 48 local attachments, and one central input. The following storyboard adds the later measurement challenge to that setup. The current GIF does not execute destructive readouts.

### Planned full-hunt storyboard

| Stage | What the viewer sees | Timing target |
| --- | --- | --- |
| Seed | One arbitrary quantum input | 2 s |
| Growth | One plus preparation and one local CZ per turn; branching tips reach outward | about 20 s |
| Challenge | Large living region; find one dangerous Pauli | 4 s |
| Safe removal | One corner is measured; the logical qubit survives | 4 s |
| Logical reveal | Highlight the logical measurement and explain distance 1 | 5 s |

## Shared scope and later decisions

| Topic | Initial scope | Later decision |
| --- | --- | --- |
| Unknown input | One logical qubit in each small explanation; arbitrary joint inputs retained by the general framework | Two-input puzzles and correlations between separate regions |
| Measurement | Destructive single-qubit Pauli readout, one classical bit | Joint Pauli-string projectors and how their weight is budgeted |
| Preparation | Plus; previously prepared graph resources may appear in later levels | Explicit additional controls for Bell/singlet preparation |
| Clifford information | Logical X/Z representatives and accumulated correction | Student guess format and permitted hints |
| Non-Clifford resources | Existing T/PRS game remains a separate extension | How collection, extraction and angle adaptation are taught |
| Errors and QEC | Logical measurement and code-distance motivation | Physical errors, syndrome extraction, and actual correction levels |
| Players | Solo exploration or cooperative explanation | Adversarial measurements, turn order and budgets |
| Balance | Small reproducible starting budgets | Trial routes, student feedback, and later quantitative balance analysis |

CZ applied to two plus states makes a graph-state pair. It should not be called a singlet without the additional preparation or local-Clifford convention needed to establish that state. General projective Pauli-string measurements also need a separate control and validation design; local destructive readout does not silently implement them.

## Suggested development sequence

1. Finish the two checked records and schematic GIFs; put both GIFs into the root README using relative links.
2. Review the descriptions, reveal timing, and visual clarity with collaborators. Keep answer keys separate from student-facing material.
3. Copy the minimum transport engine and board controls into the independent project, retaining the small example as its first acceptance test.
4. Add a playable large-graph hunt after its scalable signed model passes the small-graph comparisons. Keep it a distinct mode with its own resource limits.
5. Introduce prepared-resource puzzles, two inputs, Pauli-string measurements, and QEC examples one at a time. Give each extension a checked command semantics and an independent demo.

The completion criterion for this planning round is a readable package with two real media files, inspectable calculation records, separate solutions, a migration checklist, and an explicit account of what is implemented versus proposed. Teaching effectiveness and game balance remain questions for playtesting.
