---
date-init: Monday, November 30th 2026, 9:47:59 am
date-modified: Monday, November 30th 2026, 2:58:38 pm
---

# Quantum Virus: two ways to play with stabilizers

This project develops small games for students meeting stabilizers, measurement-based quantum computation (MBQC), and quantum error correction for the first time. The player works with plus preparations, neighbouring CZ gates, single-qubit Pauli measurements, and classical measurement records. The unknown quantum input can be entangled with another system; the game never assumes that its amplitudes are known.

## 1. Carry the unknown state

- An unknown qubit starts at one end of a four-site line and must reach the other end.
- Prepare a neighbouring plus state, apply CZ, and measure the old carrier in the X basis.
- At most two physical qubits may be alive at once, so the player grows ahead and measures behind.
- Each transfer changes the Clifford frame and adds an outcome-dependent Pauli byproduct.
- At the exit, identify both accumulated operators and choose the correction that recovers the entire unknown state.

**Current prototype preview — transport on a small grid.**

![Existing Quantum Snake transport demonstration](media/prototype-transport.gif)

This existing calculated demo shows preparation, entangling, destructive measurements and decoding on a small grid. The dedicated four-site linear animation with a pause before revealing the Clifford and byproduct is still to be generated. This is a scripted demonstration, not a student playtest. [Rules and implementation plan](docs/agent-plan.two-paradigms.md#1-transport-on-a-line) · [Solution and calculation](docs/agent-note.solutions.md#1-linear-transport).

## 2. Find the measurement that kills the quantum information

- A single unknown input is encoded into a growing graph on a 7 × 7 square lattice.
- Each turn prepares one adjacent plus qubit and adds a local CZ edge, so branches grow outward from the centre like a fungus.
- A destructive measurement can remove an ancilla while leaving the unknown logical input recoverable.
- The challenge is to find a one-site Pauli that instead measures a nontrivial logical observable.
- This particular encoding has distance one: its large geometric extent does not protect it from every weight-one measurement.

**Centre-outward growth — one new vertex and one CZ attachment per turn.**

![A seven-by-seven lattice growing from a central unknown input, one neighbouring vertex at a time](media/centre-growth-7x7.gif)

The animation begins with one unknown input at (4,4). Each turn flashes a fresh plus state, then joins it to an existing inner vertex with CZ. The connected breathing region grows through 48 attachments to cover all 49 sites. This figure shows the growth stage; the safe-measurement comparison and logical-readout reveal remain the next part of the hunt. [Inspect the growth record](media/centre-growth-records.json) · [Verification](media/centre-growth-verification.json). [Rules and implementation plan](docs/agent-plan.two-paradigms.md#2-logical-measurement-hunt-on-a-square-lattice) · [Solution and certificate](docs/agent-note.solutions.md#2-large-graph-logical-measurement).

## Work in this repository

The two introductory paradigms are the current scope. [The detailed plan](docs/agent-plan.two-paradigms.md) records rules, budgets, feedback, failure cases, demo timing, acceptance checks, and decisions for later playtests. [The solutions note](docs/agent-note.solutions.md) keeps the answers separate from the student-facing description. [The migration plan](docs/agent-plan.source-migration.md) identifies the existing game modules that can be copied here after these examples are reviewed.

The GIFs are schematic renderings of calculated operation records in the game's arcade visual style. Their generation code belongs in `scripts/`; their inspectable records and verification receipts belong in `media/`. This package is being prepared before migration of the full playable application. Current live-game limits and the separate large-graph demonstration model must remain clearly labelled.

No student account, real-time adversary, or score-based balance claim is needed for this first comparison. Resource limits and the amount of information revealed to a player remain playtest choices. General Pauli-string measurements, T-resource extraction, physical noise, and codes with larger distance are later extensions.

This is a local collaborator package. No remote repository or license has yet been selected. The game source and publication rights should be reviewed before any public release.
