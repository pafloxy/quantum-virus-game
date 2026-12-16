/** Two lanes of the same unknown input. Usage: createWalkDemo().frames. */
import {createGame, act, decode, hintDecoder} from './engine.mjs?rev=1612260149';
import {verifyState} from './diagnostic.mjs';

const cols = 9;
const inputs = [1, 10];
// Each lane takes its own inside detour to keep A and B in step through the bends.
const routes = [
  'RRRRRRRDDDDLLLLLLDDRURDRRRR',
  'RRRRDRURDDLLLLLLDDDDRRRRRRR'
];
const offset = {R:1, D:cols, L:-1, U:-cols};
const steps = routes[0].length;
const cost = 2 * steps;
export const WALK = {
  id:'walk', title:'16 · Two-qubit walk', tag:'PART 1',
  description:'Start with an entangled pair. Move A first, then B. Use each site only once. The shared glow follows the joint state. Only a solid link marks a CZ.',
  config:{rows:8, cols, inputs, outputs:[62,71], singleUse:true, jointAura:true, cap:3, bases:['X'], seed:41,
    budget:{plus:cost, cz:cost, measure:cost}, mode:'relay'}
};

/** Run a full transfer on A before preparing B’s neighbour. Each frame is one operation.
 * Pass an optional bit generator to exercise alternative physical outcomes in tests.
 */
export function createWalkDemo(outcome) {
  let state = createGame(WALK.config);
  const frames = [], positions = [...inputs], paths = inputs.map(site => [site]);
  /** Keep the two input identities visible at every stage of a transfer. */
  function show(step, phase, move, caption) {
    const check = verifyState(state);
    if (!check.passed || check.inputColumns !== 4) throw new Error('Walk failed joint-input replay');
    frames.push({state, check, caption, walk:{step, phase, move, paths:structuredClone(paths)}});
  }
  show(0, 'start', null, 'A and B share one unknown entangled state. Follow the glow as they take turns.');
  for (let index = 0; index < steps; index++) {
    const step = index + 1;
    for (const lane of [0, 1]) {
      const from = positions[lane], to = from + offset[routes[lane][index]];
      const move = {lane, from, to};
      const title = 'Step ' + step + ' · ' + 'AB'[lane] + ' · ';
      state = act(state, {type:'prepare', site:to});
      show(step, 'prepare', move, title + 'Prepare plus at an unused site. It is still separate from the pair.');
      state = act(state, {type:'cz', site:from, other:to});
      show(step, 'cz', move, title + 'Apply CZ. All three sites now share the glow.');
      state = act(state, {type:'measure', site:from, basis:'X'}, outcome?.(state.tape.length));
      positions[lane] = to;
      paths[lane].push(to);
      const bit = state.tape.at(-1).bit;
      show(step, 'measure', move, title + 'Measure the old site in X. Bit ' + bit + '. ' +
        (lane === 0 ? 'Now B follows.' : 'Both qubits have moved one site.'));
    }
  }
  show(steps, 'decode', null, 'Both lanes have arrived. Which corrections recover the joint input?');
  state = decode(state, hintDecoder(state));
  if (state.status !== 'won') throw new Error('Walk decoder did not recover both inputs');
  show(steps, 'won', null, 'Both output frames are corrected. The full two-qubit state is recovered.');
  return {id:WALK.id, title:WALK.title, kind:'scripted two-qubit walk', frames};
}
