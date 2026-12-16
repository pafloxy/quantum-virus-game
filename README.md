---
date-init: Monday, November 30th 2026, 9:47:59 am
date-modified: Wednesday, December 16th 2026, 1:50:18 am
---

# Gamifying certain quantum protocols

This project develops small games for students meeting stabilizers, measurement-based quantum computation (MBQC), and quantum error correction and gate teleportation based primitives for the first time.

The aim is to help them develop a better intuition of this primitives from a few first principles which will help them see the broader picture as well better realize the importance of the formalizations exisiting in conventional literature. (The reason for the later is that I feel the existing conventions often facade the underlying---and usually simpler---mechanics at play.)

Most of the game assumes we are on a recatangular lattice with a qubit at each lattice site. The basic operations include + state preparation, Clifford encoding/decoding, Pauli measurements, Pauli byproduct corrections, etc.


## 1. Carry the unknown state

**Guided problem note:** [One gate-teleportation round, repeated transfers, and accumulated corrections](docs/agent-note.carry-unknown-state.md).

### Paradigm

- A qubit prepared in an unknown state on end of the lattice, and the objective is transport it to another end (extraction point) of the lattice, using the only allowed operations :
  - + state preparation
  - CZ between neighbouring sites
  - X basis measurements, with the further restriction that they can only keep two qubit alive at once (maybe we can also limit the CZ use to force them to use the shortest path).

- So the player will need to propagate the state from one lattice site to the other, by repitatively using the allowed set of operations, which should be simpler to do.

- The actual challenge is to figure out the accumulated Clifford and the measurement-dependent Pauli byproduct that one needs to apply on the state once it reaches the extraction point in order to recover the actual state.



**Current prototype preview — transport on a small grid.**

![Existing Quantum Snake transport demonstration](media/prototype-transport.gif)

This existing calculated demo shows preparation, entangling, destructive measurements and decoding on a small grid. The dedicated four-site linear animation with a pause before revealing the Clifford and byproduct is still to be generated. This is a scripted demonstration, not a student playtest. [Rules and implementation plan](docs/agent-plan.two-paradigms.md#1-transport-on-a-line) · [Solution and calculation](docs/agent-note.solutions.md#1-linear-transport).

We can as well make the quantum state walk around on the lattice. Here we start with two entangled qubits. We move the upper one first and then the lower one. The glow spreads over the third qubit once we apply CZ, and shrinks back to two when we measure the old one in X. Once we measure a qubit, neither A nor B can use that site again.

![Two entangled qubits take turns walking around the lattice and recover their joint state at the exit](game/media/walk.gif)

### Lessons to learn :

- This propagation is good way to understand that we can move about the unknown quantum state from one physical qubit to another, at the price of only a Clifford and a Pauli byproduct. And both the Clifford and Pauli byproduct can be comptued classically, by virtue of the stabilizer formalism.
- This is exactly the iteration of the gate teleportation primitve, and understanding it better will also help understanding more intricate MBQC primitives by exposing the stabilizer machinery that is at play behind the conventions that are used to compute the byproducts.



## 2. Find the measurement that kills the quantum virus

**Guided problem note:** [Encoding, safe readouts, logical measurements, and code distance](docs/agent-note.logical-measurement-hunt.md).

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




## 3. Carry the T state as well

**Guided problem note:** [Rotation tracking, stabilizer rewrites, and output-edge recovery](docs/agent-note.carry-t-resource.md).

### Paradigm

- An unknown input is prepared at one corner of a 7 × 7 lattice. Somewhere in the middle we also have a qubit prepared in a T state. The objective is to transport both to the other side, where all the qubits along the rightmost edge count as the output system.
- So the player will again need to prepare + states, apply CZ between neighbouring sites, and make single-qubit measurements to propagate things across the lattice. The unknown input and the T resource are carried separately; we want to recover both at the end.
- The actual challenge is to figure out how to describe both the transported state and the non-Clifford rotation using only the output qubits. Along with the accumulated Clifford and Pauli byproduct, this will need the **product rotation lemma**: using known stabilizers, we can rewrite the Pauli string generating a rotation gate, so that the same rotation on the encoded reference state can be interpreted to act on a different set of qubits.
- This gives a trick to move the T gate to the desired set of qubits. We need to choose an allowed stabilizer rewrite and keep track of the signs; the final decoding should recover the original unknown input and the separate T state using only the right edge.

**Carrying both to the right edge — with pauses showing the PRL rewrites.**

![An unknown corner input and a separate middle T resource transported to the right edge of a seven-by-seven lattice, with explicit stabilizer witnesses changing the rotation support](media/prl-resource-7x7.gif)

This calculated illustration pauses on the generator, the known stabilizer used to rewrite it, and the resulting generator on its new support. All seven output-edge qubits are used for the final encoding, followed by decoding within that edge. The T resource is preserved. Choosing these rewrites will be a student move in a later version; this GIF illustrates the idea. [Inspect the operation record](media/prl-resource-7x7-records.json) · [Verification](media/prl-resource-7x7-verification.json).

### Lessons to learn:

- Stabilizer information can be used to rewrite rotation gates on an encoded reference state. The physical support of a particular Pauli generator is therefore not the only set of qubits on which we can describe its action.
- This can be used to move a T rotation to the output system. We still need to track Clifford changes of axes, measurement-dependent signs, and the byproduct needed to recover the input.
- Getting the rotation onto the right edge and recovering the unknown state are both part of the objective. The final example checks both, while keeping the T resource as a separate state.

## Run the game locally

From this repository's root, run:

```sh
python3 -m http.server 8896 --bind 127.0.0.1
```

Open [http://127.0.0.1:8896/](http://127.0.0.1:8896/). This opens the existing game with its missions, demos, and circuit panels already included. Playing needs Python 3 and a browser; there is no build or installation step. Stop the server with Ctrl+C in the terminal where you started it.

Open the [two-qubit walk](http://127.0.0.1:8896/game/?mission=walk&demo=play) or choose **16 · Two-qubit walk** in the game and press **WATCH DEMO**, then **PLAY**. Use **TAKE OVER** to try a different route.

Start with **10 · Borrow the whole bridge**, then press **WATCH DEMO**. Use **NEXT**, **BACK**, or **PLAY** to follow it, and **TAKE OVER** to play from a shown position. Compare missions 08, 09, and 10 to see the effect of receiving plus states or an already entangled resource. Select qubits on the board for preparation and measurement, or neighbouring sites for CZ. The circuit updates as you play. At the exit, build and check the Clifford decoder. The audience/explorer controls and optional normal-form panel let you choose how much information to show. **DEMO LIBRARY / GIFS / RULES** contains the existing walkthroughs; the [GIF gallery](game/media/) also includes this new illustration.

## Work in this repository

The three paradigms above are the teaching proposals. The playable app is in `game/`, with fifteen scripted demonstrations and their GIFs. The first two descriptions remain as edited by the author. The 49-qubit centre-growth figure and the seven-qubit output-edge PRL figure are separate calculated illustrations; their full interactions are still to be designed.

Point your coding agent to [agent_handoff.md](agent_handoff.md) for setup, the module map, mathematical conventions, verification commands, explored ideas, limitations, and planned work. [The detailed two-paradigm plan](docs/agent-plan.two-paradigms.md) and [the instructor solutions](docs/agent-note.solutions.md) retain the earlier exercises. [The migration record](docs/agent-plan.source-migration.md) describes the app import. [scripts/README.md](scripts/README.md) explains how to regenerate the figures.

Resource limits and the amount of information revealed to a player remain playtest choices. Teaching effectiveness, competitive balance, and later adversarial or error-correction modes remain to be explored. Review publication rights and choose a license with the authors before a public release.
