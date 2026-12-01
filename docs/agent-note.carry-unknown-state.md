---
title: Carry the unknown state — a guided gate-teleportation problem
status: "AI generated doc // review pending"
created: '0112262019'
modified: '0112262019'
date-init: Tuesday, December 1st 2026, 8:34:43 pm
date-modified: Tuesday, December 1st 2026, 8:44:34 pm
---

# Carry the unknown state

You have an unknown state at one end of a lattice and want to recover it at the other end. You may prepare a neighbouring qubit in the plus state, apply CZ between neighbours, and destructively measure a qubit in X. During transport, at most two physical qubits may be alive. At the exit you may apply a Clifford decoder, including Pauli corrections. How can a protocol that repeatedly measures its carriers preserve an unknown quantum state?

We will first calculate one transfer completely. Then we will ask what changes when transfers are repeated, when the path turns, and when corrections are recorded rather than applied immediately. The [README](../README.md#1-carry-the-unknown-state) states the game; this note develops the steps needed to solve it.

## 1. What exactly is unknown, and what is available?

Write a single-qubit input as

$$
|\psi\rangle=\alpha|0\rangle+\beta|1\rangle,
\qquad |\alpha|^{2}+|\beta|^{2}=1.
$$

The protocol must work for every allowed pair of complex amplitudes, without learning them or choosing gates from their values. The input may also be entangled with another system that we do not control. A fresh prepared ancilla is independent of that input. All operations here are ideal and noiseless.

The plus and minus states are the X eigenstates

$$
|+\rangle=\frac{|0\rangle+|1\rangle}{\sqrt{2}},
\qquad
|-\rangle=\frac{|0\rangle-|1\rangle}{\sqrt{2}}.
$$

An X measurement returns a bit m: m=0 means the plus outcome, and m=1 means the minus outcome. Thus the measured eigenvalue is $(-1)^{m}$. Destructive measurement removes the measured qubit from the living quantum register; it leaves its classical bit available. Preparing that location again creates a new qubit lifetime, not the old state.

CZ acts on computational-basis states by

$$
\operatorname{CZ}|j\rangle|k\rangle=(-1)^{jk}|j\rangle|k\rangle,
\qquad j,k\in\{0,1\}.
$$

It is symmetric between the two qubits. All sites use the same definitions of X, Z and H; a direction on the drawn board is not a choice of quantum basis.

**Question 1.** If a is the input carrier and b is a fresh plus ancilla, what are the two possible states on b after CZ and an X measurement of a? Calculate both before reading the result below.

## 2. One round is a gate-teleportation primitive

Before measurement, the joint state is

$$
\operatorname{CZ}_{a,b}\bigl(|\psi\rangle_{a}|+\rangle_{b}\bigr)
=\alpha|0\rangle_{a}|+\rangle_{b}
+\beta|1\rangle_{a}|-\rangle_{b}.
$$

Define $|x_{m}\rangle=(|0\rangle+(-1)^{m}|1\rangle)/\sqrt{2}$. Taking the inner product with the measured eigenstate gives the unnormalized surviving state

$$
\begin{aligned}
(\langle x_{m}|_{a}\otimes I_{b})\operatorname{CZ}_{a,b}
\bigl(|\psi\rangle_{a}|+\rangle_{b}\bigr)
&=\frac{\alpha|+\rangle_{b}+(-1)^{m}\beta|-\rangle_{b}}{\sqrt{2}}\\
&=\frac{1}{\sqrt{2}}X_{b}^{m}H_{b}|\psi\rangle_{b}.
\end{aligned}
$$

The second equality uses $H|0\rangle=|+\rangle$, $H|1\rangle=|-\rangle$, $X|+\rangle=|+\rangle$ and $X|-\rangle=-|-\rangle$. The squared norm is 1/2 for either outcome, independently of the input. After normalization, the output is therefore $X^{m}H|\psi\rangle$.

**Gate-teleportation primitive.** A preparation of plus on b, CZ between a and b, and destructive X measurement of a transfer an arbitrary input from a to b while applying H and an outcome-dependent X. We call this one round of gate teleportation: a known gate accompanies the transfer, and its branch dependence is a known Pauli byproduct.

The old physical qubit has been measured, but its arbitrary quantum information survives on b. The outcome is a fair bit that does not reveal the amplitudes. The Hadamard is present in both branches; the X byproduct depends on the recorded outcome.

This equation is an identity of linear maps on the entire input space. Consequently, tensoring both sides with the identity on an external reference proves the same transfer for an entangled input. Checking only one convenient input, such as plus, would not establish that guarantee.

## 3. Where does the stabilizer description see the same fact?

A stabilizer is a known Pauli constraint satisfied with eigenvalue plus one. The fresh ancilla has stabilizer $X_{b}$. The unknown input has no promised preparation stabilizer: for example, we cannot assume that $X_{a}|\psi\rangle=|\psi\rangle$.

After CZ, the known stabilizer is $S=Z_{a}X_{b}$. The operators representing the input's logical X and Z become

$$
\overline{X}=X_{a}Z_{b},
\qquad
\overline{Z}=Z_{a}.
$$

Here a logical representative means a physical operator with the same action on the encoded input as the corresponding input Pauli. These two representatives describe where the unknown degrees of freedom act; they do not supply the unknown amplitudes.

The measured $X_{a}$ anticommutes with S. Since S fixes the incoming state, the expectation of $X_{a}$ equals its own negative and is zero. This gives the same fair outcomes as the amplitude calculation. On the surviving qubit, representatives can be chosen as

$$
\overline{X}_{\mathrm{out}}=(-1)^{m}Z_{b},
\qquad
\overline{Z}_{\mathrm{out}}=X_{b}.
$$

These are precisely the conjugates of input X and Z by $X^{m}H$. The stabilizer calculation therefore tracks the same coherent transfer without knowing the input amplitudes.

**Question 2.** After two rounds, do the two Hadamards cancel? Does the first round's X byproduct remain an X when it passes through the second Hadamard?

## 4. What happens when we repeat it without correcting?

A Clifford operation maps Pauli operators to Pauli operators under conjugation. The relevant identities here are

$$
HXH=Z,\qquad HZH=X,\qquad H^{2}=I.
$$

After t transfers, describe the actual carrier state, up to a common global phase, as

$$
W_{t}|\psi\rangle,
\qquad
W_{t}=X^{x_{t}}Z^{z_{t}}C_{t},
\qquad C_{t}=H^{t}.
$$

The bits $x_{t},z_{t}$ specify the **Pauli frame**, namely the correction being tracked classically instead of immediately applied. $C_{t}$ is the accumulated Clifford. Products act from right to left: $C_{t}$ acts before the displayed Pauli frame. Initially $x_{0}=z_{0}=0$ and $C_{0}=I$.

The next round acts on the state actually present, so

$$
W_{t+1}=X^{m_{t+1}}H W_{t}.
$$

**Iterated-transport rule.** Under the fresh-ancilla assumptions of the primitive, moving the old frame through H exchanges its X and Z roles. Using $XZ=-ZX$ and ignoring only the resulting common global phase gives

$$
x_{t+1}=m_{t+1}\oplus z_{t},
\qquad
z_{t+1}=x_{t},
\qquad
C_{t+1}=HC_{t}.
$$

The symbol $\oplus$ means addition modulo two: two equal Pauli factors cancel because $X^{2}=Z^{2}=I$. This recurrence is the mechanism for propagating an uncorrected byproduct. It keeps a record of what happened instead of physically correcting after every hop.

**Question 3.** Fill the frame bits after one, two and three transfers. Which earlier outcome bits contribute to the final X correction, and which contribute to Z? Derive the two-hop answer directly and compare it with the recurrence.

## 5. Does a turn in the lattice change the primitive?

**Question 4.** Compare three fresh-ancilla hops along a straight line with three hops following a path that turns a corner. Which gate or measurement in the derivation depends on the compass direction?

Under the rules above, none does. A turn changes which pair of sites receives CZ, but the input-output map of each hop remains $X^{m}H$. Equal-length paths therefore have the same accumulated H parity, with byproducts determined by their own outcome records. An additional hop changes that parity; a turn by itself does not add another gate.

This conclusion assumes that each next qubit is a fresh plus ancilla with no extra CZ attachments. If the game supplies an already entangled fragment, it is a different incoming resource and its effect must be derived. A qubit's drawn location does not by itself determine its logical role.

## 6. How do we decode at the exit?

**Question 5.** If the actual state is $BC|\psi\rangle$, where B is the Pauli frame and C is the accumulated Clifford, in what order must we undo them?

A decoder is an output operation D that recovers the arbitrary input. A correct choice is

$$
D=C^{\dagger}B^{\dagger},
\qquad DBC=I.
$$

Thus undo the Pauli frame first, then the accumulated Clifford. With $B=X^{x}Z^{z}$, one concrete gate order is X when x=1, then Z when z=1, then $C^{\dagger}$. Other gate sequences can implement the same decoder up to global phase; the acceptance condition is recovery of the input map, not agreement with one preferred gate list.

Record an outcome from row x and column y as $m_{x,y}$, using one-based coordinates. In the circuit, c[i] is a classical storage slot for that measurement occurrence, not a quantum wire. The final gate control carries an XOR of the appropriate recorded bits. A reused site needs a new occurrence label even if its coordinate is unchanged. The paired classical wires show which measured bits control which correction gates.

**Question 6.** Draw those classical controls for the three-hop route before looking at its answer. Why does a fair outcome still need to be remembered? If the record is ignored, the known branch correction cannot be chosen, and averaging over branches can destroy recoverability.

## 7. Worked four-site answer and a route to solving the game

<details>
<summary>Reveal the frame table and decoder</summary>

Let $m_{1},m_{2},m_{3}$ denote the X outcomes in chronological order at the three measured sites.

| Transfers | X-frame bit | Z-frame bit | Accumulated Clifford |
| --- | --- | --- | --- |
| 0 | 0 | 0 | I |
| 1 | $m_{1}$ | 0 | H |
| 2 | $m_{2}$ | $m_{1}$ | I |
| 3 | $m_{1}\oplus m_{3}$ | $m_{2}$ | H |

The output is, up to global phase,

$$
X^{m_{1}\oplus m_{3}}Z^{m_{2}}H|\psi\rangle.
$$

Apply X controlled by $m_{1}\oplus m_{3}$, Z controlled by $m_{2}$, and then H. Each of the eight outcome strings has probability 1/8 for this three-hop construction. For the branch (1,0,0), the output is $XH|\psi\rangle$; applying X followed by H recovers it. H followed by Z is an equivalent decoder because $HX=ZH$.

The route uses exactly three plus preparations, three CZs and three destructive measurements. Prepare ahead, entangle, and measure behind before preparing the next ancilla. That scheduling keeps at most two qubits alive.

</details>

To solve a new route, ask these questions in order:

1. Which site currently carries the input, and is the next site really a fresh plus ancilla?
2. Can I apply the one-hop primitive without extra resource edges changing its assumptions?
3. What is the new outcome bit, and how does the recurrence update my Pauli frame and Clifford?
4. Does my path obey adjacency, the live-qubit cap and the remaining operation budgets?
5. At the exit, can I build D and verify recovery for every input, including an entangled one?

![Existing transport demonstration](../media/prototype-transport.gif)

The linked GIF is the existing small-grid transport demonstration. It is not yet the dedicated four-site, pause-before-reveal animation described by this exercise. Its board, measurement tape and circuit illustrate the same preparation, CZ, destructive measurement and decoding vocabulary.

## Background and next question

The only external background reference is Michael A. Nielsen and Isaac L. Chuang, *Quantum Computation and Quantum Information*, 10th Anniversary Edition: Sections 1.3.7, 2.2.3–2.2.5, Chapter 4 and Sections 10.5.1–10.5.3. The one-hop and iteration identities used here have been derived above. [Publisher information](https://www.cambridge.org/highereducation/books/quantum-computation-and-quantum-information/01E10196D0A682A6AEFFEA52D53BE9AE).

The [next problem](agent-note.logical-measurement-hunt.md) asks how to distinguish the measurements used safely here from a measurement that reads the logical input itself.
