/** Check the walk with full input maps. Usage from game/: node test-walk.mjs */
import assert from 'node:assert/strict';
import {replay} from './diagnostic.mjs';
import {createWalkDemo, WALK} from './walk.mjs';
import {act, adjacent} from './engine.mjs';
import {displayModel, jointBridges} from './display-model.mjs';
import {boardSvg, circuitModel} from './view.mjs';

/** Check strict alternation, the shared aura, the resource cap, and the decoded linear map. */
function checkWalk(outcome) {
  const {frames} = createWalkDemo(outcome);
  const used = new Set(WALK.config.inputs);
  let previous = 0;
  for (const {state, walk, check} of frames) {
    assert.ok(check.passed && check.inputColumns === 4);
    assert.ok(state.register.active.length <= 3);
    const {move, paths, phase} = walk;
    const model = displayModel(state), bridges = jointBridges(state, model);
    const sites = paths.map(path => path.at(-1));
    if (phase === 'cz') sites.push(move.to);
    assert.deepEqual(model.pulseSites, sites.sort((a,b) => a-b));
    assert.equal(bridges.length, sites.length-1);
    const svg = boardSvg(state, [], {walk});
    assert.ok(svg.includes('data-joint-aura'));
    assert.equal((svg.match(/data-lane=/g) ?? []).length, 2);
    assert.equal(model.edges.length, Number(phase === 'cz'));
    if (move) {
      const {lane,from,to} = move;
      assert.ok(adjacent(from,to,WALK.config));
      assert.equal(lane, Math.floor((previous-2)/3)%2);
      assert.equal(phase, ['prepare','cz','measure'][(previous-2)%3]);
      assert.equal(previous + 1, state.events.length);
      const e = state.events.at(-1);
      assert.equal(e.type, phase);
      assert.equal(e.site, phase === 'prepare' ? to : from);
      if (phase === 'prepare') {
        assert.ok(!used.has(to), 'Walk revisits site ' + to);
        used.add(to);
        assert.ok(!model.pulseSites.includes(to));
      }
      if (phase === 'cz') assert.equal(e.other, to);
      if (phase === 'measure') {
        assert.equal(e.basis, 'X');
        assert.throws(() => act(state,{type:'prepare',site:from}), /retired/);
        assert.equal(Object.keys(model.outcomes).length, state.tape.length);
        assert.equal(model.outcomes[from].bit, state.tape.at(-1).bit);
      }
    }
    previous = state.events.length;
    const expected = paths.map(path => path.at(-1));
    if (phase === 'prepare' || phase === 'cz') expected.push(move.to);
    assert.deepEqual(state.register.active, expected.sort((a,b) => a-b));
    assert.ok(Math.abs(check.branchProbability * 2 ** state.tape.length - 1) < 1e-10);
  }
  const {state, walk} = frames.at(-1);
  assert.equal(state.status, 'won');
  assert.deepEqual(walk.paths.map(p => p.at(-1)), WALK.config.outputs);
  assert.equal(used.size, 56);
  assert.equal(new Set(walk.paths.flat()).size, walk.paths.flat().length);
  assert.equal(new Set(state.tape.map(b => b.site)).size, state.tape.length);
  assert.deepEqual(state.remaining, {plus:0, cz:0, measure:0});
  assert.equal(state.peak, 3);
  assert.equal(state.tape.length, 54);
  assert.equal(circuitModel(state).classical.length, 54);
  const {columns} = replay(state);
  const scale = 2 ** (state.tape.length / 2);
  const sign = Math.sign(columns[0][0][0]);
  assert.ok(sign);
  let error = 0;
  for (const [i, col] of columns.entries()) for (const [j, [r, im]] of col.entries()) {
    error = Math.max(error, Math.hypot(scale*r - (i === j ? sign : 0), scale*im));
  }
  assert.ok(error < 1e-10);
  return {frames:frames.length, error, decoder:state.decoder};
}
const runs = [undefined, () => 0, () => 1, i => i % 2, i => 1 - i % 2].map(checkWalk);
console.log(JSON.stringify({branches:runs.length, frames:runs[0].frames, decoder:runs[0].decoder,
  maxRelativeError:Math.max(...runs.map(r => r.error))}));
