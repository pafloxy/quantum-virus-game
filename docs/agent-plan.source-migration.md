---
title: Minimum source migration into the shareable game project
timestamp: '3011260942'
status: planned after example review
project: Quantum Virus
date-init: Monday, November 30th 2026, 9:47:59 am
date-modified: Monday, November 30th 2026, 2:58:38 pm
---

# Source migration plan

This package is intended to become an independent collaborator repository. The first stage contains its README, descriptions, solutions, reproducible demonstration code and GIFs. Copying the full playable game is a separate step, after the two introductory examples are reviewed.

1. **Freeze an import snapshot.** Record hashes of the selected current game files and retain the existing source. Copy only required game code, authored levels and assets. Exclude private notes, chats, agent logs, provider receipts, historical experiments and the research desk.
2. **Import the smallest playable mode.** Copy `pauli.mjs`, `engine.mjs`, `limits.mjs` and the minimal level configuration into an application directory. Preserve the signed Pauli conventions, immutable command interface, live cap, and actual logical-loss handling. Use the four-site line as the initial default mission.
3. **Import the visual controls.** Copy the board's HTML/CSS, `view.mjs`, `display-model.mjs` and the relevant controller code. Retain on-board preparation/measurement menus, neighbouring CZ selection, lowercase indexed outcome records, and the existing audience/explorer switches. Remove prototype-only links when their target is not migrated.
4. **Keep the normal-form panel optional.** Bring `normal-form.mjs` and `tracking-view.mjs` with their before/after Clifford transport tests. Label `K ∝ B U_PRS V` as equality up to one global phase; expose current signed logical axes and ordered rotations. The first transport exercise can hide the answers until a guess or reveal.
5. **Preserve independent verification.** Copy `diagnostic.mjs` and the relevant engine, display, view and normal-form checks. Compare complete logical maps, rather than one chosen product state. Run all retained scripted cases after every imported interface change.
6. **Integrate the large graph mode deliberately.** The existing operational engine enumerates a small stabilizer group and retains its bounded live cap. The dedicated large-graph demo model uses binary elimination. Reconcile their APIs and exact phase conventions before offering large boards as normal free play. A visual fixture alone cannot certify the large quantum example.
7. **Add the remaining learning sequence.** Prepared graph fragments, two unknown inputs, T-resource/Pauli-rotation extraction, collective Pauli-string measurements, physical error models, and QEC levels each need their own authored examples and checks. Keep every additional rule visible in its mode description.
8. **Prepare an independent handoff.** Replace source-tree-dependent generation paths with the migrated app directory, regenerate both GIFs, verify README links from a fresh checkout, choose a license with the authors, and only then select a remote and share or publish under separate authorization.

Acceptance for migration is a fresh independent checkout that serves the game locally, reproduces both example records and GIFs, passes the retained tests, and contains none of the private source project's research history. No remote creation, push, collaborator message, or public deployment is part of the current local preparation.
