---
title: Find the measurement that kills the quantum virus — a guided logical-measurement problem
status: "AI generated doc // review pending"
created: '0112262019'
modified: '0112262019'
date-init: Tuesday, December 1st 2026, 8:36:16 pm
date-modified: Tuesday, December 1st 2026, 8:44:34 pm
---

# Find the measurement that kills the quantum virus

An unknown qubit starts at the centre of a lattice. We prepare plus ancillas and attach them with CZ until a large living region has grown. Some measurements remove a physical qubit while leaving the unknown information recoverable. Others read the logical information and prevent its recovery. How can we tell the difference before measuring?

The game calls the unknown information a quantum virus. Here, killing it means losing the ability to recover every possible original quantum input. It does not mean that all physical qubits disappear. We will build a small encoding, learn how to classify a measurement, and then apply those ideas to the [7 × 7 challenge](../README.md#2-find-the-measurement-that-kills-the-quantum-virus).

## 1. What does spreading mean without copying?

Let r be the input site and let $|\psi\rangle=\alpha|0\rangle+\beta|1\rangle$. Prepare a neighbour b in plus and apply CZ. The result is

$$
\alpha|0\rangle_{r}|+\rangle_{b}
+\beta|1\rangle_{r}|-\rangle_{b}.
$$

The two terms retain the relative amplitude and phase of the original input, but the input is now encoded in a joint state. There are not two independently usable copies of $|\psi\rangle$. For example, the reduced state at r has lost its off-diagonal terms because plus and minus on b are orthogonal; those coherences are present in the joint encoding instead. A reduced state is what remains when the other system is ignored, so this loss in a local description need not be loss from the complete system.

**Question 1.** In this two-site example, which known Pauli stabilizes every allowed encoded state? Which physical operators act like the original input X and Z? Can those facts be derived without choosing the input amplitudes?

We assume ideal, noiseless operations. The unknown input may be entangled with an external reference. Every fresh ancilla is independently prepared in plus; no preparation promise is made about the unknown input.

## 2. Build the encoding and its known constraints

A graph specifies which pairs receive CZ. Let V be its sites, E its selected edges, and N(j) the neighbours joined to j by an activated CZ edge. Define

$$
U_{G}=\prod_{\{u,v\}\in E}\operatorname{CZ}_{u,v},
\qquad
|\Psi(\psi)\rangle=U_{G}\left(|\psi\rangle_{r}\bigotimes_{j\ne r}|+\rangle_{j}\right).
$$

The CZ factors commute, so their ordering does not change this preparation. Activating only selected edges is different from connecting every pair of neighbouring lattice sites. Applying the same CZ twice cancels it, because $\operatorname{CZ}^{2}=I$.

Conjugating the initial ancilla stabilizer $X_{j}$ through CZ gives

$$
S_{j}=X_{j}\prod_{v\in N(j)}Z_{v},\qquad j\ne r.
$$

There is no corresponding preparation stabilizer $S_{r}$: it would assert a plus input that was never promised. Conjugating the input Paulis instead gives logical representatives

$$
\overline{X}=X_{r}\prod_{v\in N(r)}Z_{v},
\qquad
\overline{Z}=Z_{r}.
$$

A logical representative is a physical operator whose action on the encoded state reproduces an input operation. For example, $\overline{Z}|\Psi(\psi)\rangle=|\Psi(Z\psi)\rangle$. The known stabilizers fix every allowed input, while logical representatives describe operations on the still-unknown input.

A **stabilizer code space** is the common plus-one eigenspace of a commuting Pauli group $\mathcal{S}$ that does not contain $-I$. If n physical qubits have k independent stabilizer generators, its dimension is $2^{n-k}$. To see the count, its projector is

$$
\Pi_{\mathcal{S}}=\prod_{j=1}^{k}\frac{I+S_{j}}{2}
=2^{-k}\sum_{S\in\mathcal{S}}S.
$$

Only I in this sum has nonzero trace; its trace is $2^{n}$. The trace of a projector is its rank, so the code dimension is $2^{n-k}$. In this construction the n−1 generators are independent: each has an X on a different prepared site, and no other generator can cancel that site's X component. Thus one logical qubit remains.

**Question 2.** On a two- or three-site graph, explicitly verify the stabilizers, the anticommutation of logical X and Z, and their commutation with every stabilizer. Which calculation continues to work unchanged when the graph becomes large?

## 3. A measurement-classification primitive

For a Hermitian Pauli A, the projector for outcome bit m is

$$
\Pi_{m}^{A}=\frac{I+(-1)^{m}A}{2},
\qquad
p_{m}=\|\Pi_{m}^{A}|\Psi\rangle\|^{2}.
$$

Hermitian means $A^{\dagger}=A$; a Hermitian Pauli squares to I and has eigenvalues plus or minus one. This formula describes a projective Pauli readout. A single-qubit destructive readout additionally removes the measured eigenstate factor from the quantum register.

**Measurement-classification rule.** For a state promised to lie in the code of $\mathcal{S}$, exactly one of the following cases applies to A.

| Test before measuring | Outcome and logical effect |
| --- | --- |
| $A\in\mathcal{S}$ or $-A\in\mathcal{S}$ | The outcome is fixed: m=0 or m=1 respectively. The projector leaves the allowed state unchanged. |
| A anticommutes with at least one $S_{\star}\in\mathcal{S}$ | Both outcomes have probability 1/2 for every allowed input. Each conditional map preserves the encoded information, with a known change of encoding and branch dependence to track. |
| A commutes with every stabilizer, but neither A nor −A belongs to the group | A is a nontrivial logical Pauli. Its probabilities are not fixed by the code promise; the measurement reads logical information. |

The second case needs more explanation than saying that its outcome is random. Since $S_{\star}|\Psi\rangle=|\Psi\rangle$ and $S_{\star}AS_{\star}=-A$, the expectation of A vanishes. Moreover,

$$
\Pi_{1}^{A}|\Psi\rangle=S_{\star}\Pi_{0}^{A}|\Psi\rangle.
$$

On the entire code, the same anticommuting witness gives $\Pi_{\mathcal{S}}A\Pi_{\mathcal{S}}=0$, and therefore

$$
\Pi_{\mathcal{S}}\Pi_{m}^{A}\Pi_{\mathcal{S}}=\frac{1}{2}\Pi_{\mathcal{S}}.
$$

Consequently, each map $\sqrt{2}\Pi_{m}^{A}$ restricted to the code preserves inner products: its adjoint composed with itself is the identity on that code. Such a map is an **isometry**, an encoding that preserves the full quantum state. Thus the branch does not remove an unknown logical degree of freedom. A decoder or updated frame must still account for the new encoding. For a destructive single-site readout, the measured factor is a known eigenstate, so discarding that factor does not discard additional logical information. The relation involving $S_{\star}$ is a mathematical relation before discarding; it is not an instruction to operate on a qubit that has already been removed.

For the third case, A preserves the code but is not a fixed scalar on it. In fact its plus and minus eigenspaces within the code have equal dimensions: $\operatorname{tr}(A\Pi_{\mathcal{S}})=0$ because no term in its Pauli expansion is proportional to I. Inputs from those two eigenspaces give different deterministic outcomes. A logical measurement therefore cannot preserve every arbitrary superposition between them. Fair probabilities on one chosen input would not make it safe for all inputs.

**Question 3.** Choose a site and X, Y or Z. Is the proposed observable a signed stabilizer, does it anticommute with a stabilizer, or is it a nontrivial logical Pauli? Write a witness for the classification before requesting a readout.

## 4. First try a measurement that removes an ancilla safely

Take a prepared site c other than the unknown seed. Destructively measure its Z observable. The observable $Z_{c}$ anticommutes with $S_{c}$ because that stabilizer contains $X_{c}$. The classification rule already predicts fair, input-preserving branches.

There is also an explicit surviving-state calculation. Let $G-c$ denote the graph with c and its incident edges removed. For either m,

$$
\begin{aligned}
\langle m|_{c}|\Psi(\psi)\rangle
=\frac{1}{\sqrt{2}}
\left(\prod_{v\in N(c)}Z_{v}^{m}\right)
U_{G-c}\left(|\psi\rangle_{r}\bigotimes_{j\ne r,c}|+\rangle_{j}\right).
\end{aligned}
$$

Fixing the measured computational-basis value to m turns each incident CZ into $Z^{m}$ on its surviving neighbour. The fresh plus contributes $1/\sqrt{2}$. What remains is a smaller encoding of the same unknown input, together with a known Pauli byproduct on the neighbours. Those corrections act only on surviving qubits. Tracking them instead of applying them immediately changes the frame, not the preservation guarantee.

**Question 4.** Which neighbour corrections are required for m=0 and m=1? How do the stabilizers and logical representatives change when this vertex is removed? If a corrected representation is used, why should there be one fewer physical qubit and one fewer independent constraint?

Record the bit as $m_{x,y}$, where x is the one-based row and y the column of the measured site. The circuit's c[i] records that measurement occurrence. A fresh preparation at the same site begins another lifetime and needs another occurrence label.

## 5. Now try a measurement of the logical input

**Question 5.** Which weight-one observable already appears among the logical representatives above? Does it anticommute with any known stabilizer?

For this encoding, $\overline{Z}=Z_{r}$. It commutes with every $S_{j}$ but is not a stabilizer: it anticommutes with $\overline{X}$, while every stabilizer commutes with both logical representatives. Thus Z measurement of the original seed is a logical readout.

Writing $a_{0}=\alpha$ and $a_{1}=\beta$, the surviving branch is

$$
\langle m|_{r}|\Psi(\psi)\rangle
=a_{m}\left(\prod_{v\in N(r)}Z_{v}^{m}\right)
U_{G-r}\bigotimes_{j\ne r}|+\rangle_{j}.
$$

Its probability is $|\alpha|^{2}$ or $|\beta|^{2}$. After normalization, the surviving quantum state depends on m but no longer carries the arbitrary superposition of the two input components. The record supplies a classical outcome, not the missing relative phase. For example, the two inputs plus and minus lead to the same outcome probabilities and the same conditional surviving states, so no decoder can recover both original inputs from that output and record.

An input already in a Z eigenstate is a special case. A measurement that happens not to change that particular input is still not a valid preservation protocol for every unknown input. The objective must be evaluated on the full allowed input space, including correlations with an external reference.

## 6. Grow the example, then ask about distance

The current figure starts at (4,4) on a 7 × 7 lattice. Each turn prepares one new plus site and attaches it by one CZ to a living neighbour closer to the centre. The selected edges form a branching tree. After 48 attachments, there are 49 living physical qubits and 48 independent known stabilizers, still encoding one unknown qubit.

![Centre-outward encoding growth](../media/centre-growth-7x7.gif)

The breathing region illustrates the encoding's extent. It is not a probability density or a certificate of how many errors can be corrected. The current GIF shows the growth stage only; it does not yet animate the safe readout or the logical-readout reveal described here.

The **weight** of a Pauli string is the number of sites on which it is not I. For a stabilizer code encoding at least one qubit, its **distance** is the smallest weight of a nontrivial logical Pauli:

$$
d=\min\{\operatorname{wt}(A):[A,S]=0\ \text{for every }S\in\mathcal{S},\ A\notin\pm\mathcal{S}\}.
$$

Here $\pm\mathcal{S}$ means the group and its negatives. Excluding both signs removes observables that are already fixed scalars on the code. Since $Z_{r}$ is a nontrivial logical Pauli of weight one, this particular plus/CZ construction has d=1. No nonidentity Pauli can have smaller weight.

**Question 6.** If another displayed logical representative has large weight, does that establish a large distance? What additional search or lower-bound argument would be necessary? Why do the number of living sites and the brightness of the region fail to answer that question?

The distance-one conclusion is specific to this encoding. More general Clifford encodings can have higher distance. Also distinguish one permitted Pauli-string measurement from a sequence of local measurements: a sequence can collectively reveal a higher-weight logical observable. A per-move weight bound is not automatically a bound on everything a player can learn over many turns.

## 7. A route to solving the hunt

1. Reconstruct the actual preparation graph and identify which states were promised known. Do not add a preparation stabilizer for an unknown input.
2. Compute the known stabilizers and at least one logical X/Z pair.
3. Classify a candidate measurement using group membership and commutation, keeping its sign.
4. If it is safe, update the surviving code, record the outcome and track the byproduct; if it is logical, explain which input observable it reads.
5. To establish distance one, exhibit one weight-one nontrivial logical operator. To claim a larger distance, rule out all smaller weights rather than inspecting just one representative.

Try these before writing a final answer: classify Z on a prepared leaf, classify Z on the seed, and classify X on a prepared leaf attached directly to the seed. In the two-site example the last observable commutes with the sole stabilizer $Z_{r}X_{b}$ but is not a stabilizer, so it is another logical readout. Compare the cases rather than assuming a prepared vertex is always harmless to measure.

The deliberately simple construction teaches how to find the vulnerability. Hiding the seed or allowing stronger encodings can create later puzzles; neither competitive balance nor student-learning effectiveness has been established by the current illustration.

## Background and related problems

The only external background reference is Michael A. Nielsen and Isaac L. Chuang, *Quantum Computation and Quantum Information*, 10th Anniversary Edition: Sections 2.2.3–2.2.5 and 10.5, especially stabilizer measurements and encoding/decoding. The graph-specific calculations and classification argument are given above. [Publisher information](https://www.cambridge.org/highereducation/books/quantum-computation-and-quantum-information/01E10196D0A682A6AEFFEA52D53BE9AE).

[Transport problem](agent-note.carry-unknown-state.md) · [T-resource problem](agent-note.carry-t-resource.md) · [Back to the README](../README.md).
