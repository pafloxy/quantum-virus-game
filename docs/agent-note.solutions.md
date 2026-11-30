---
title: Instructor solutions for the first two Quantum Virus examples
timestamp: '3011260942'
status: calculation and verification targets
project: Quantum Virus
date-init: Monday, November 30th 2026, 9:47:59 am
date-modified: Monday, November 30th 2026, 2:58:39 pm
---

# Instructor solutions

This file contains spoilers. The formulas describe the specified examples up to a common global phase. The input is arbitrary, including possible entanglement with an external reference.

## 1. Linear transport

Prepare a neighbouring plus state, apply CZ, and X-measure the old carrier. If the recorded outcome is m, the normalized one-qubit output is `X^m H |ψ⟩`. Three successive transfers therefore give

\[
|\psi_{\mathrm{out}}\rangle
\propto
X^{m_{1,1}\oplus m_{1,3}}Z^{m_{1,2}}H^{3}|\psi\rangle.
\]

Thus the reference Clifford is H and the Pauli frame is `X^(m_(1,1) XOR m_(1,3)) Z^m_(1,2)`. This factor order matters: the frame is applied after the Clifford. The accumulated Clifford swaps the original logical X and Z representatives.

The scripted branch uses outcomes `(1,0,0)`. Its output is `X H |ψ⟩`; the pending byproduct is X and its probability is 1/8. The current decoder proposes H followed by Z on the output. In operator order, this is `Z H`, and `Z H X H = I`. Equivalently, applying X followed by H also recovers the input. Both should be accepted by a logical-map check rather than comparison with one preferred gate list.

At most two physical qubits are live, and the route consumes exactly three plus preparations, three CZs, and three measurements. The operational engine's full-input-map diagnostic checks the two basis columns together and verifies a scalar branch effect, preserving input-reference correlations. The three independent outcome bits have eight possible branches; the demonstrated branch is only one of them.

One-bit teleportation is the standard MBQC primitive described in [Nielsen's cluster-state review](https://arxiv.org/abs/quant-ph/0504097). The chosen route and branch are local game examples, to be checked against the actual engine records.

## 2. Large graph logical measurement

Let r be the input vertex, and prepare plus on every other vertex j. After applying the graph CZ gates, the known stabilizer generator at a prepared vertex is `K_j = X_j ∏_(v in N(j)) Z_v`. There is no preparation stabilizer K_r for the arbitrary input. The logical representatives are

\[
\overline{X}=X_{r}\prod_{v\in N(r)}Z_{v},
\qquad
\overline{Z}=Z_{r}.
\]

Every generator commutes with Z_r, whereas the logical X above anticommutes with it. Z_r therefore cannot be a stabilizer: every stabilizer commutes with both logical representatives. It is a nontrivial logical Pauli of weight one, establishing distance one for this encoding. The minimum weight of a nontrivial logical Pauli is the stabilizer-code distance; see [Gottesman's thesis](https://arxiv.org/abs/quant-ph/9705052). The displayed graph calculation is specific to this plus/CZ construction.

Measuring Z on a prepared corner c is different. It anticommutes with K_c, so its two outcomes have probability 1/2 independently of the unknown input. The signed pivot update and subsequent contraction remove c while retaining an anticommuting logical X/Z pair on the survivors. The demo chooses one supported branch and retains its actual classical bit. It should verify the complete code rank before and after the update.

On the full 7 × 7 graph, the living register has 49 physical qubits and 48 independent stabilizer generators. After the safe corner measurement, it has 48 physical qubits and 47 independent generators; it still encodes one unknown qubit. Measuring Z_r subsequently reads the unknown logical Z. Its branch probabilities depend on the input, and its projective readout destroys the ability to recover an arbitrary quantum state even though many physical qubits remain.

The graphical breathing region illustrates the encoding's extent. Its area is not a protection level. This example deliberately contrasts a large connected resource with a weight-one logical vulnerability, providing motivation for later codes with higher distance.

## Verification status

The four-site branch and decoder were checked directly using the existing game engine before media generation. The centre-growth GIF now has an inspectable plus/CZ construction record and a verified symbolic certificate: 48 local outward attachments produce 49 live qubits, 48 independent stabilizers, and the stated logical X/Z pair. All 106 GIF frames decode. This growth renderer does not execute the later safe or logical measurement; those remain implementation work. The initial seven attachments are also compared against the existing bounded engine. All eight linear branches remain a separate media-generation acceptance check. No proof of a generic compiler or claim of student learning follows from these examples.
