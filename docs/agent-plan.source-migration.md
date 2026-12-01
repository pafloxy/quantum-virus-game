---
title: Source migration into the shareable game project
timestamp: '0112260108'
status: portable app imported; larger interactive modes deferred
project: Quantum Virus
date-init: Tuesday, December 1st 2026, 1:27:45 am
date-modified: Tuesday, December 1st 2026, 1:28:57 am
---

# Source migration record

The existing Quantum Snake application and its fourteen scripted demonstrations have been copied into `game/`. The repository root opens that application. This completes the local runtime import proposed in the earlier migration plan; the default remains the existing prepared-resource garden, as requested, rather than replacing it with a new linear exercise. See [agent_handoff.md](../agent_handoff.md) for launch, navigation, mathematical contracts, tests and remaining implementation work.

1. **Imported snapshot.** The fifteen runtime files are recorded by SHA-256 in [import-manifest.json](import-manifest.json). The snapshot includes the signed Pauli engine, controller, board/circuit views, normal-form panel, prepared-resource missions and feed-forward controls. Original runtime files were retained unchanged. The local gallery adds a link to the new PRL illustration.
2. **Independent runtime.** All app modules and referenced demo assets live below `game/`. A Python 3 static HTTP server at the repository root is sufficient. No source-tree paths, private notes, chat transcripts, provider receipts, credentials or parent-project research desk were imported.
3. **Retained verification.** The six test suites and the original demo export/render scripts accompany the app. The full-input-map checks preserve arbitrary joint inputs. The historical media receipts remain labelled as such; newly run checks establish the imported package's current evidence.
4. **Third illustration.** The seven-by-seven separate-input/T-resource trace imports only the local `game/` modules. Its script records explicit signed PRL witnesses, full-map checks, an output-region check and output-only decoding. Its renderer produces the README GIF and stills. Choosing PRL witnesses is still a future student interaction.
5. **Larger output interfaces.** The ordinary decoder keeps an ordered output site per logical input. The seven-site right edge is verified by the new illustration's separate region check and explicit decoding sequence. General output-region free play needs a new interface and its own tests.
6. **Large graphs.** The 49-live-qubit growth figure retains its separate symbolic graph model. It is not migrated into the bounded free-play engine. Scalable signed linear algebra must replace group enumeration before that engine's live cap is raised substantially.
7. **Learning sequence.** The playable app already includes prepared graph fragments, multiple joint inputs, T cargo, T food and non-Clifford rotation extraction. Collective Pauli-string projectors, physical noise, higher-distance QEC examples, an adversary and manual PRL play remain later work. Budget selection and information reveal are playtest decisions.
8. **Sharing.** The repository already has a Git remote. This update prepares local reviewable files and does not automatically publish them. A license and publication rights still need an author decision before a public release.

The local acceptance boundary is a package that serves independently, has no missing runtime/demo assets, passes the retained checks, reproduces the new PRL figure, and documents which examples are illustrative rather than interactive. Import, validation, student testing and publication remain separate states.
