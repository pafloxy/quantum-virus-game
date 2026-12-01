/** Validate the symbolic factorization independently of its rendered appearance.
 * Usage: node test-normal-form.mjs from the game directory. No files are written.
 */
import assert from 'node:assert/strict';
import {createGame,act,decode,hintDecoder} from './engine.mjs';
import {anti} from './pauli.mjs';
import {normalForm,circuitNormalForm,moveRotations} from './normal-form.mjs';
import {verifyNormalForm} from './diagnostic.mjs';
import {allDemos} from './demos.mjs';
import {trackingPanel,equivalentCircuit,rotationTransport} from './tracking-view.mjs';
import {classicalRegister,circuitRegisterSvg} from './view.mjs';

/** Exercise gate direction/signs, causal frame parities, lifetimes, and all demos. */
function main(){let checks=0,states=0,worstError=0;
  // Analytic identities catch reversing C P C† versus C† P C and lost Y signs.
  const y={id:'r1',word:'Y',sign:1,turns:1};assert.deepEqual(moveRotations([y],[{type:'h',site:0}]),[{...y,sign:-1}]);checks++;
  const x={id:'r2',word:'X',sign:1,turns:1};assert.equal(moveRotations([x],[{type:'s',site:0}],true)[0].word,'Y');checks++;
  assert.deepEqual(moveRotations([x],[{type:'s',site:0}],false),[{...x,word:'Y',sign:-1}]);checks++;
  assert.equal(moveRotations([{...x,word:'XI'}],[{type:'cz',site:0,other:1}])[0].word,'XZ');checks++;
  const rotations=[x,y],gates=[{type:'s',site:0},{type:'h',site:0}];assert.deepEqual(moveRotations(moveRotations(rotations,gates),gates,false),rotations);checks++;
  for(const first of [0,1])for(const second of [0,1]){let s=createGame({rows:1,cols:3,inputs:[0],outputs:[2],cap:2});for(const [a,b,bit] of [[0,1,first],[1,2,second]]){s=act(s,{type:'prepare',site:b});s=act(s,{type:'cz',site:a,other:b});s=act(s,{type:'measure',site:a,basis:'X'},bit);}const record=normalForm(s).current;
    assert.deepEqual(record.frame.dependencies[2],{x:[1],z:[0]});checks++;
    assert.equal(record.frame.word,'II'+'IXZY'[second+2*first]);checks++;
    assert.ok(verifyNormalForm(s).passed);checks++;
    const before=JSON.stringify(s);s=decode(s,hintDecoder(s));assert.ok(verifyNormalForm(s).passed);checks++;assert.notEqual(before,JSON.stringify(s));
  }
  // Site reuse retains both classical names and erases the old physical frame.
  let reuse=createGame({rows:1,cols:2,inputs:[0],outputs:[1],cap:2});reuse=act(reuse,{type:'prepare',site:1});reuse=act(reuse,{type:'cz',site:0,other:1});reuse=act(reuse,{type:'measure',site:0,basis:'X'},1);reuse=act(reuse,{type:'prepare',site:0});reuse=act(reuse,{type:'measure',site:0,basis:'X'},0);
  assert.ok(classicalRegister(reuse).includes('m_{1,1}^{(2)}=0'));checks++;
  assert.ok(circuitRegisterSvg(reuse).includes('m_(1,1)^(2)'));checks++;
  assert.deepEqual(normalForm(reuse).current.frame.dependencies[0],{x:[],z:[]});checks++;
  assert.ok(verifyNormalForm(reuse).passed);checks++;
  for(const demo of allDemos())for(const f of demo.frames){const s=f.state,original=JSON.stringify(s),timeline=normalForm(s),r=timeline.current;if(s.status!=='lost'){
      const checked=verifyNormalForm(s);assert.ok(checked.passed,`${demo.id}: ${JSON.stringify(checked)}`);worstError=Math.max(worstError,checked.afterError,checked.beforeError);checks++;
      for(let j=0;j<r.reference.logical.length;j++)for(const axis of ['X','Z']){const expected=r.reference.logical[j][axis],actual=s.register.logical[j][axis];assert.equal(expected.word,actual.word);assert.equal(expected.sign*(anti(r.frame.word,expected.word)?-1:1),actual.sign);checks+=2;}
      const lifted=circuitNormalForm(r);assert.deepEqual(moveRotations(lifted.before,lifted.lift.gates),r.rotations);checks++;
      for(const p of [...r.rotations,...r.reference.stabilizers,...r.reference.logical.flatMap(x=>[x.X,x.Z]),r.frame])assert.ok([...p.word].every((c,q)=>c==='I'||r.reference.active.includes(q)));checks++;
    }
    assert.ok(trackingPanel(s,timeline).includes('FOLLOW LIVE'));assert.ok(equivalentCircuit(s,r).length>0);assert.equal(typeof rotationTransport(s,r),'string');checks+=3;assert.equal(JSON.stringify(s),original);checks++;states++;
  }
  console.log(JSON.stringify({passed:true,checks,states,worstError,scope:'all 14 scripted demonstrations; full joint-input maps up to one common global phase; inverse Clifford transport, signed Y, frame parities, destructive support and repeated-site records'}));
}
main();
