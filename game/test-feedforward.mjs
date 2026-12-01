/** Verify causal control expressions and full-map preservation.
 * Usage: node test-feedforward.mjs from the game directory. Writes no files.
 */
import assert from 'node:assert/strict';
import {createGame,act,decode,hintDecoder} from './engine.mjs';
import {gateRegister,onOutputs} from './pauli.mjs';
import {normalForm} from './normal-form.mjs';
import {controlValue,decoderControls,frameControls,xorTerms} from './feedforward.mjs';
import {circuitModel,circuitSvg} from './view.mjs';
import {equivalentCircuit} from './tracking-view.mjs';
import {verifyState} from './diagnostic.mjs';
import {allDemos} from './demos.mjs';

/** Test every two-hop branch, signed Y transfers, reuse, rejection and all demos. */
function main(){let checks=0,states=0,controls=0;
  assert.deepEqual(xorTerms([0,1],[1,2],[2,3]),[0,3]);checks++;
  for(const bases of [['X','X'],['Y','X'],['X','Y'],['Y','Y']])for(const first of [0,1])for(const second of [0,1]){
    let s=createGame({rows:1,cols:3,inputs:[0],outputs:[2],cap:2});for(const [a,b,bit,basis] of [[0,1,first,bases[0]],[1,2,second,bases[1]]]){s=act(s,{type:'prepare',site:b});s=act(s,{type:'cz',site:a,other:b});s=act(s,{type:'measure',site:a,basis},bit);}
    const previous=JSON.stringify(s),r=normalForm(s).current,frame=frameControls(r),markup=equivalentCircuit(s,r);assert.ok(frame.every(c=>c.value===controlValue(c,s.tape)));assert.equal((markup.match(/class="control-pipe"/g)||[]).length,frame.length);assert.equal(JSON.stringify(s),previous);checks+=3;
    if(!first&&!second&&bases[0]==='X'&&bases[1]==='X'){assert.equal(frame.length,2);assert.ok(frame.every(c=>!c.value));assert.ok(markup.includes('skip'));checks+=3;}
    const rejected=decode(s,[...hintDecoder(s),{type:'x',site:2}]);assert.equal(rejected.status,'ready');assert.equal(decoderControls(rejected).length,0);checks+=2;
    const won=decode(s,hintDecoder(s));assert.ok(verifyState(won).passed);assert.ok(decoderControls(won).every(c=>c.value===1&&c.terms.every(i=>i<s.tape.length)));checks+=2;
  }
  // Outcome dependencies survive reuse; the new physical wire has no old frame.
  let reuse=createGame({rows:1,cols:2,inputs:[0],outputs:[1],cap:2});reuse=act(reuse,{type:'prepare',site:1});reuse=act(reuse,{type:'cz',site:0,other:1});reuse=act(reuse,{type:'measure',site:0,basis:'X'},1);reuse=act(reuse,{type:'prepare',site:0});reuse=act(reuse,{type:'measure',site:0,basis:'X'},0);reuse=decode(reuse,hintDecoder(reuse));assert.ok(circuitSvg(reuse).includes('data-source-index="0"'));assert.ok(circuitSvg(reuse).includes('baseline-shift="super"'));checks+=2;
  for(const demo of allDemos())for(const f of demo.frames){const s=f.state,before=JSON.stringify(s),model=circuitModel(s),markup=circuitSvg(s),steps=normalForm(s).steps;
    assert.equal(model.columns.filter(e=>e.control).length,model.controls.length);assert.equal((markup.match(/class="control-pipe"/g)||[]).length,model.controls.length);checks+=2;
    for(const c of model.controls){const index=steps.findIndex(r=>r.event===c.event),r=steps[index-1],row=onOutputs(r.reference,r.reference.logical[c.logical][c.axes[0]],s.level.outputs),col=model.columns.find(e=>e.id===c.event),after=gateRegister(r.reference,col);assert.equal(controlValue(c,s.tape),1);assert.equal(c.constant,Number(row.sign<0));assert.ok(c.terms.every(i=>model.classical[i].event<c.event));assert.ok(col.decoder&&['x','y','z'].includes(col.type));assert.equal(onOutputs(after,after.logical[c.logical][c.axes[0]],s.level.outputs).sign,-row.sign);checks+=5;controls++;}
    assert.equal(JSON.stringify(s),before);checks++;states++;
  }
  console.log(JSON.stringify({passed:true,checks,states,controls,scope:'16 full-input branch replays, signed Y transfers, zero-control skip, rejected decoder, site reuse, and causal SVG control metadata over all14demos'}));
}
main();
