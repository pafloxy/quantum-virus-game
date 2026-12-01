---
title: Carry the T state as well — a guided rotation-rewriting and extraction problem
status: "AI generated doc // review pending"
created: '0112262019'
modified: '0112262019'
date-init: Tuesday, December 1st 2026, 8:38:46 pm
date-modified: Tuesday, December 1st 2026, 8:44:34 pm
---

# Carry the T state as well

An unknown input starts at the corner (1,1) of a 7 × 7 lattice. A separate known T resource starts at (4,4). The whole rightmost column is the output system. You must recover both payloads using that edge: the original unknown input and the separate T resource. How can we track the non-Clifford part while preparing ancillas, entangling neighbours and measuring behind us?

The [transport note](agent-note.carry-unknown-state.md) explained how one plus/CZ/X round moves an arbitrary state up to H and a byproduct. Here we add a second tool: a known stabilizer can sometimes rewrite the generator of a rotation so that its action is described on different physical qubits. We will derive that rule and ask which hypotheses make each proposed rewrite legitimate.

## 1. What are we carrying?

The unknown input may have arbitrary amplitudes and may be entangled with an external reference. We do not prepare or inspect those amplitudes. The middle resource, by contrast, is freshly prepared in the known state

$$
|T\rangle=T|+\rangle,
\qquad
T=\begin{pmatrix}1&0\\0&e^{i\pi/4}\end{pmatrix}.
$$

It starts independently of the unknown input. Throughout this example the T resource is carried as a separate payload. We are not consuming it to implement T on the unknown input; that would be a different gate-injection problem.

For a Hermitian Pauli string P, use the rotation convention

$$
R_{P}(\theta)=\exp\left(-\frac{i\theta P}{2}\right)
=\cos\left(\frac{\theta}{2}\right)I-i\sin\left(\frac{\theta}{2}\right)P.
$$

The second equality follows from $P^{2}=I$ by separating even and odd powers of the exponential series. With this convention,

$$
T=e^{i\pi/8}R_{Z}(\pi/4).
$$

The prefactor is a common global phase and has no effect on the state or its measurement probabilities. Thus the T resource can be described as plus followed by a Z rotation through $\pi/4$. The sign remains meaningful: $R_{-P}(\theta)=R_{P}(-\theta)$, so a minus on the generator cannot be dropped as a global phase.

**Question 1.** If the T resource undergoes one ordinary transport hop, is its surviving state still literally $|T\rangle$? What H and outcome-dependent Pauli must be included before deciding whether the resource was preserved?

## 2. First keep the Clifford and rotation descriptions separate

The one-hop identity applies to every input, so transporting the resource gives $X^{m}H|T\rangle$. A changed appearance is not resource loss if a known decoder recovers the original state.

To track the resource, temporarily describe its preparation as a plus **reference** together with a pending rotation. A reference state is the state obtained by omitting the explicitly tracked non-Clifford rotations while retaining the same unknown input and Clifford encoding. Its stabilizers are known constraints of that reference, not automatically constraints of the complete rotated state. For example, X fixes plus but does not fix $R_{Z}(\pi/4)|+\rangle$.

A **Clifford unitary** is a unitary whose conjugation maps every Pauli operator to a Pauli operator. H and CZ are examples. This property lets us keep a rotation generator as a single signed Pauli string while moving it through the Clifford part of the description.

**Clifford transport of a rotation.** If C is a Clifford unitary, then

$$
C R_{P}(\theta)=R_{CPC^{\dagger}}(\theta)C,
\qquad
R_{P}(\theta)C=C R_{C^{\dagger}PC}(\theta).
$$

Conjugation can be applied to each power in the exponential series, proving both identities. Because C is Clifford, the new generator is again a signed Pauli string. The direction of transport matters: the first identity uses C and the second uses its inverse around P.

For H, a Z rotation becomes an X rotation when moved across the gate because $HZH=X$. A Y generator changes sign because $HYH=-Y$. These are changes of axis arising from Clifford conjugation. We next need a distinct operation that can change support using a state promise.

**Question 2.** After CZ, which stabilizers belong to the reference encoding? Which of them commute with the rotation generator? Why would using an arbitrary stabilizer of an earlier state be unsafe?

## 3. The product rotation lemma, with its hypotheses visible

Suppose $|\phi\rangle$ is the state immediately before a chosen rotation. A **stabilizer witness** for the rewrite is a known Hermitian Pauli S with

$$
S|\phi\rangle=|\phi\rangle,
\qquad [P,S]=0.
$$

The bracket means $[P,S]=PS-SP$, so the second condition says that P and S commute. Commutation ensures that PS is Hermitian: $(PS)^{\dagger}=SP=PS$. It also ensures $(PS)^{2}=I$. Hence PS is another valid signed Pauli generator.

**Product rotation lemma.** Under those hypotheses, for every real angle,

$$
R_{P}(\theta)|\phi\rangle=R_{PS}(\theta)|\phi\rangle.
$$

Indeed, $PS|\phi\rangle=P|\phi\rangle$. Applying the cosine/sine formula from Section 1 to P and PS gives the claimed equality directly. If S fixes every vector in a promised code space, the equality holds on that entire space, including inputs entangled with an external reference.

This is an equality of actions on the stated input promise. It need not be an equality of unitaries on the whole physical Hilbert space. No extra physical gate is applied by choosing the new representative. What changes is the Pauli generator used to describe the already specified rotation on the allowed state.

**Question 3.** Which sites disappear from the support of PS, and which appear? Can you supply the actual signed S and check its two hypotheses, rather than judging the rewrite from its appearance on the board?

The **support** of a Pauli string is the set of sites where its factor is not I. Multiplication may cancel equal factors, but its phase must also be calculated. If $S|\phi\rangle=-|\phi\rangle$, the usable witness is −S, not S. If P and S anticommute, their product is not a Hermitian Pauli generator, so this version of the lemma does not apply.

## 4. A two-site example: move the generator before measuring

Let a carry a reference input $|\varphi\rangle$ and prepare b in plus. Define

$$
|\Phi\rangle=\operatorname{CZ}_{a,b}(|\varphi\rangle_{a}|+\rangle_{b}).
$$

The state $|\varphi\rangle$ can be arbitrary. Since b was plus, the reference satisfies $S|\Phi\rangle=|\Phi\rangle$ for $S=Z_{a}X_{b}$. Suppose a Z rotation on a is pending. Choose $P=Z_{a}$. Then P commutes with S and $PS=X_{b}$, giving

$$
R_{Z_{a}}(\theta)|\Phi\rangle=R_{X_{b}}(\theta)|\Phi\rangle.
$$

The first description overlaps the qubit about to be measured in X. The second acts only on b and therefore commutes with the readout on a. Projecting a onto its X outcome gives

$$
\langle x_{m}|_{a}R_{Z_{a}}(\theta)|\Phi\rangle
=\frac{1}{\sqrt{2}}R_{X_{b}}(\theta)X_{b}^{m}H_{b}|\varphi\rangle_{b}
=\frac{1}{\sqrt{2}}X_{b}^{m}H_{b}R_{Z_{b}}(\theta)|\varphi\rangle_{b}.
$$

Here $|x_{m}\rangle=(|0\rangle+(-1)^{m}|1\rangle)/\sqrt{2}$. The first equality uses the support rewrite and then the ordinary teleportation identity. The second uses commutation of $R_{X}$ with X and Clifford conjugation by H. Applying X when m=1 and then H recovers $R_{Z}(\theta)|\varphi\rangle$ on b. Setting the reference input to plus and the angle to $\pi/4$ recovers the T resource.

**Question 4.** Which part of this calculation was a physical CZ, which part was a PRL change of representative, and which part was Clifford conjugation? Why does the overlap of the first generator with the measured site not, by itself, prove that the rotation is lost?

## 5. What must be checked when rotations accumulate?

A **Pauli rotation sequence**, abbreviated PRS, is an ordered product of Pauli rotations. In a product $R_{P_{\ell}}\cdots R_{P_{1}}$, the rightmost factor acts first. Reordering noncommuting factors generally changes the transformation.

For the jth rotation, a witness must stabilize the state after all earlier rotations, immediately before that occurrence. Belonging to the original reference stabilizer group alone is insufficient. One sufficient check is that S fixes the reference and commutes with every earlier pending generator: S can then be moved through the whole earlier product and still fixes its result. This is a sufficient test, not a claim that every valid witness must pass that particular test.

For example, using X as a plus-state witness after an earlier Z rotation would be wrong in general: $R_{Z}(\pi/4)|+\rangle$ is no longer fixed by X. The reference and the state immediately before the chosen occurrence must not be confused.

**Question 5.** For each proposed rewrite, can you list the reference promise, the earlier rotations, the witness, the signed product and the measurement it is meant to avoid? Does the rewritten generator commute with that measurement? Does the witness remain valid at that point?

For a selected measurement branch, the optional transformation panel organizes the map as

$$
K_{\boldsymbol{m}}\ \propto\ B_{\boldsymbol{m}}\,U_{\mathrm{PRS}}\,V.
$$

The vector $\boldsymbol{m}$ is the chronological outcome record. V is the current Clifford encoding from the input together with known ancillas; $U_{\mathrm{PRS}}$ is the ordered rotation product; B is the outcome-dependent Pauli frame. The proportionality allows branch normalization and one common global phase, not a different phase for each input basis state. This panel is bookkeeping for the physical history. It does not authorize moving an arbitrary rotation through a measurement without a valid argument.

## 6. What does success on the right edge mean?

Let $\mathcal{O}=\{(1,7),\ldots,(7,7)\}$ be the output system. Getting the rotation's support into $\mathcal{O}$ is one requirement. Preserving and decoding both payloads using only $\mathcal{O}$ is another.

For this problem, a successful selected branch has an output-only decoder $D_{\boldsymbol{m}}$ such that, for every unknown input,

$$
D_{\boldsymbol{m}}K_{\boldsymbol{m}}|\psi\rangle
=c_{\boldsymbol{m}}|\psi\rangle_{(1,7)}|T\rangle_{(4,7)}
\bigotimes_{x\in\{1,\ldots,7\}\setminus\{1,4\}}|+\rangle_{(x,7)}.
$$

K includes the known resource preparation and all selected measurement contractions. The nonzero scalar $c_{\boldsymbol{m}}$ is independent of the unknown input; its squared magnitude is the branch probability. The same equality tensored with identity must hold on any external reference. This states recovery of the whole unknown state, rather than success for one chosen test input.

Seven physical outputs do not mean seven unknown logical inputs. In the required final arrangement, one site carries the unknown input, another carries the known T resource, and the other five are plus ancillas. A more spread-out representation before decoding can still describe those same payloads.

**Question 6.** If you have found an edge-supported rotation but cannot recover the unknown input using the edge alone, have you solved the problem? Which signed logical X/Z representatives and which complete branch map should you check in addition to the rotation support?

## 7. Read the seven-by-seven illustration as a worked example

![Separate unknown input and T-resource extraction](../media/prl-resource-7x7.gif)

The existing record transports the unknown input six hops along the top row and the T resource three hops along row four. Each hop uses the primitive above. The illustrated chronological outcome sequence is (1,0,1,1,0,1,0,1,1); it is a chosen demonstrated branch, not a rule that all outcomes take those values. The resource then receives an H alignment, five additional edge sites are prepared, and six edge CZs encode across the right column.

The three pauses expose the generator P, a witness S and the new signed generator PS. At the final pause,

$$
P=-Z_{(4,7)},\qquad
S=Z_{(4,7)}X_{(5,7)}Z_{(6,7)},\qquad
PS=-X_{(5,7)}Z_{(6,7)}.
$$

S is a known reference stabilizer at that stage and commutes with P. The minus sign survives the multiplication. The rewrite removes row four from that generator's support and replaces it with rows five and six, entirely within the output region. It is a change of representation, not an additional CZ or a physical jump of a particle.

The worked decoder undoes the edge CZs, then applies the accumulated, outcome-dependent carrier corrections. The final rotation is positive $R_{Z}(\pi/4)$ on the T-resource carrier. Measurement outcomes are written as $m_{x,y}$, where x is the one-based row and y the column; the classical c[i] bus stores each occurrence. The paired control wires connect outcome parities to the correction gates that actually use them.

The [operation record](../media/prl-resource-7x7-records.json) and [verification receipt](../media/prl-resource-7x7-verification.json) make this illustration inspectable. The stored checks cover all 512 transport branches and twelve selected complete edge-encoding branches; they do not claim an exhaustive full-edge check on all 512 branches. The GIF is not footage of an implemented student-controlled rewrite mode. That interaction and a general interactive output-region decoder remain design work.

## 8. A route to solving the challenge

1. Transport each payload using the one-hop identity, retaining its Pauli frame and Clifford rather than guessing from its drawn location.
2. Track the pending rotation's signed generator under each Clifford. State the reference promise separately from the complete rotated state.
3. Before a troublesome measurement, look for a known, valid witness that produces a measurement-commuting generator. Show the signed multiplication and its validity at that occurrence.
4. Continue until both payloads and the rotation admit descriptions supported on the output edge.
5. Construct the edge-only decoder and check the full recovery equation above. A support rewrite alone is not the acceptance test.

For practice, solve the two-site rewrite without reading its witness, repeat it with a negative generator, and explain why an anticommuting witness is invalid. Then inspect one of the GIF's pauses and justify it from the recorded constraints. Finally, describe how you would detect a decoder that restores the T resource but accidentally changes the unknown input.

## Background and related problems

The only external background reference is Michael A. Nielsen and Isaac L. Chuang, *Quantum Computation and Quantum Information*, 10th Anniversary Edition: Chapter 4 for gates and rotations and Section 10.5 for stabilizer operations and encoding. The PRL identity needed here is derived explicitly rather than assumed as textbook background. [Publisher information](https://www.cambridge.org/highereducation/books/quantum-computation-and-quantum-information/01E10196D0A682A6AEFFEA52D53BE9AE).

[Transport problem](agent-note.carry-unknown-state.md) · [Logical-measurement hunt](agent-note.logical-measurement-hunt.md) · [Back to the README](../README.md).
