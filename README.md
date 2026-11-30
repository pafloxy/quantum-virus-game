---
date-init: Monday, November 30th 2026, 9:47:59 am
date-modified: Monday, November 30th 2026, 10:14:20 pm
---

# Gamifying certain quantum protocols

This project develops small games for students meeting stabilizers, measurement-based quantum computation (MBQC), and quantum error correction and gate teleportation based primitives for the first time. 

The aim is to help them develop a better intuition of this primitives from a few first principles which will help them see the broader picture as well better realize the importance of the formalizations exisiting in conventional literature. (The reason for the later is that I feel the existing conventions often facade the underlying---and usually simpler---mechanics at play.) 

Most of the game assumes we are on a recatangular lattice with a qubit at each lattice site. The basic operations include + state preparation, Clifford encoding/decoding, Pauli measurements, Pauli byproduct corrections, etc. 


## 1. Carry the unknown state

### Paradigm 

- A qubit prepared in an unknown state on end of the lattice, and the objective is transport it to another end (extraction point) of the lattice, using the only allowed operations : 
  - + state preparation
  - CZ between neighbouring sites
  - X basis measurements. 
    with the further restriction that they can only keep two qubit alive at once (maybe we can also limit the CZ use to force them to use the shortest path).

- So the player will need to propagate the state from one lattice site to the other, by repitatively using the allowed set of operations, which should be simpler to do. 

- The actual challenge is to figure out the accumulated Clifford and the measurement-dependent Pauli byproduct that one needs to apply on the state once it reaches the extraction point in order to recover the actual state. 
 


**Current prototype preview — transport on a small grid.**

![Existing Quantum Snake transport demonstration](media/prototype-transport.gif)

This existing calculated demo shows preparation, entangling, destructive measurements and decoding on a small grid. The dedicated four-site linear animation with a pause before revealing the Clifford and byproduct is still to be generated. This is a scripted demonstration, not a student playtest. [Rules and implementation plan](docs/agent-plan.two-paradigms.md#1-transport-on-a-line) · [Solution and calculation](docs/agent-note.solutions.md#1-linear-transport).


### Lessons to learn : 

- This propagation is good way to understand that we can move about the unknown quantum state from one physical qubit to another, at the price of only a Clifford and a Pauli byproduct. And both the Clifford and Pauli byproduct can be comptued classically, by virtue of the stabilizer formalism.
- This is exactly the iteration of the gate teleportation primitve, and understanding it better will also help understanding more intricate MBQC primitives by exposing the stabilizer machinery that is at play behind the conventions that are used to compute the byproducts. 



## 2. Find the measurement that kills the quantum virus

### Paradigm 

- A quantum virus, which is an unknown single qubit quantum state is (possibly containing description of malware) is prepared at a lattice site. We assume that killing the virus would correspond to collapsing the unkown state by making a measurement. 
- A virus on a classical computer has the tendency to create copies of itself to make itself more redundant across filesystems and thus robust to security. However quantum mechanics---by virtue of no-cloning principle---prevents creating copies of an unkown state. 
- But the quantum virus can still **spread** by encoding itself across larger number of physical qubits. Which would be a way to prevent the virus from getting killed, since unlike when residing on a single qubit, only certain kind of measurements done on certain qubits will kill it. The challenge is to find which ones. 



**Centre-outward growth — one new vertex and one CZ attachment per turn.**

![A seven-by-seven lattice growing from a central unknown input, one neighbouring vertex at a time](media/centre-growth-7x7.gif)

The animation begins with one unknown input at (4,4). Each turn flashes a fresh plus state, then joins it to an existing inner vertex with CZ. The connected breathing region grows through 48 attachments to cover all 49 sites. This figure shows the growth stage; the safe-measurement comparison and logical-readout reveal remain the next part of the hunt. [Inspect the growth record](media/centre-growth-records.json) · [Verification](media/centre-growth-verification.json). [Rules and implementation plan](docs/agent-plan.two-paradigms.md#2-logical-measurement-hunt-on-a-square-lattice) · [Solution and certificate](docs/agent-note.solutions.md#2-large-graph-logical-measurement).


### Lessons to learn: 

- This can be used to explain the difference between logical and non-logical measurements in a context of stabilizer codes. 
- We can teach them the role of code-distance by restricting the weight of the Pauli-string that could be used in a measurement to attempt killing the virus. Because if the virus manges to encode itself into a code with hihger code-distance than allowed there remains no way to kill it. 
  - So this could be a two person game, say one trying to prtiect the virus, the other trying to kill it. Though I don't still have the exact rules in mind that would make it competetive.  
  - The above version is easy in that the code distance can be showed to be 1 fairly easily, but we can make modifications like allowing player to make local/two-qubit Cliffords to increase the distance, and have creative approaches at doing it. 




## Work in this repository

The two introductory paradigms are the current scope. [The detailed plan](docs/agent-plan.two-paradigms.md) records rules, budgets, feedback, failure cases, demo timing, acceptance checks, and decisions for later playtests. [The solutions note](docs/agent-note.solutions.md) keeps the answers separate from the student-facing description. [The migration plan](docs/agent-plan.source-migration.md) identifies the existing game modules that can be copied here after these examples are reviewed.

The GIFs are schematic renderings of calculated operation records in the game's arcade visual style. Their generation code belongs in `scripts/`; their inspectable records and verification receipts belong in `media/`. This package is being prepared before migration of the full playable application. Current live-game limits and the separate large-graph demonstration model must remain clearly labelled.

No student account, real-time adversary, or score-based balance claim is needed for this first comparison. Resource limits and the amount of information revealed to a player remain playtest choices. General Pauli-string measurements, T-resource extraction, physical noise, and codes with larger distance are later extensions.

This is a local collaborator package. No remote repository or license has yet been selected. The game source and publication rights should be reviewed before any public release.
