/** Whole-input and signed-PRS regressions. Usage: node test-engine.mjs. */
import assert from 'node:assert/strict';
import {createGame,act,decode,hintDecoder,anti,multiply,group} from './engine.mjs';
import {verifyState} from './diagnostic.mjs';
import {allDemos} from './demos.mjs';
let checks=0;
/** Count a meaningful assertion with a descriptive failure. */
function check(value,message){assert.ok(value,message);checks++;}
/** Check the complete physical branch, symbolic branch and scalar input effect. */
function verify(s){const v=verifyState(s);check(v.passed,JSON.stringify(v));return s;}
/** Verify every stored signed PRL certificate from original source rows. */
function certificates(s){for(const c of s.certificates){check(!anti(c.before.word,c.witness.word),'P and witness commute');check(anti(c.measurement,c.witness.word),'witness toggles measured support');check(c.prefix.every(p=>!anti(p.word,c.witness.word)),'witness stabilizes the earlier-rotation prefix');assert.deepEqual(multiply(c.before,c.witness),c.after);checks++;let witness={word:'I'.repeat(c.before.word.length),sign:1};for(let j=0;j<c.stabilizers.length;j++)if(c.witness.mask&2**j)witness=multiply(witness,c.stabilizers[j]);assert.deepEqual(witness,{word:c.witness.word,sign:c.witness.sign});checks++;}}
/** Run the bounded suite and emit a machine-readable receipt. */
function main(){let branches=0;
  for(const mode of ['relay','cargo','food'])for(let bases=0;bases<16;bases++)for(let outcomes=0;outcomes<16;outcomes++){
    let s=createGame({rows:1,cols:5,inputs:[0],outputs:[4],cap:mode==='food'?3:2,budget:{plus:4,cz:4,measure:4},mode,resources:mode==='food'?[{site:1,magic:true},{site:2,magic:true}]:[]});verify(s);
    for(let hop=0;hop<4;hop++){if(!s.register.active.includes(hop+1))s=verify(act(s,{type:'prepare',site:hop+1}));s=verify(act(s,{type:'cz',site:hop,other:hop+1}));s=verify(act(s,{type:'measure',site:hop,basis:(bases>>hop)&1?'Y':'X'},(outcomes>>hop)&1));}
    check(s.status==='ready','arrives with every logical axis');s=verify(decode(s,hintDecoder(s)));check(s.status==='won','complete decoder accepted');certificates(s);branches++;
    if(mode==='cargo')check(s.extraction[0].word==='Z'&&s.extraction[0].sign===1,'T cargo retained in original logical frame');
    if(mode==='food')check(s.collected.length===2&&s.extraction.length===2,'food occurrences retained, including their order and signs');
  }
  for(let bits=0;bits<8;bits++){
    let s=createGame({rows:1,cols:4,inputs:[3],outputs:[0],cap:3,budget:{plus:1,cz:3,measure:3},mode:'food',resources:[{site:1,magic:true},{site:2,magic:true}]});
    for(let hop=3;hop>0;hop--){if(!s.register.active.includes(hop-1))s=act(s,{type:'prepare',site:hop-1});s=act(s,{type:'cz',site:hop,other:hop-1});s=verify(act(s,{type:'measure',site:hop,basis:'X'},(bits>>hop-1)&1));}check(s.events.some(e=>e.type==='commute'),'reverse food order explicitly records commuting occurrences');verify(decode(s,hintDecoder(s)));certificates(s);
  }
  for(let bits=0;bits<16;bits++){
    let s=createGame({rows:2,cols:3,inputs:[0,3],outputs:[2,5],cap:3,budget:{plus:4,cz:5,measure:4}});s=verify(act(s,{type:'cz',site:0,other:3}));let shot=0;
    for(const route of [[0,1,2],[3,4,5]])for(let hop=0;hop<2;hop++){s=act(s,{type:'prepare',site:route[hop+1]});s=act(s,{type:'cz',site:route[hop],other:route[hop+1]});s=verify(act(s,{type:'measure',site:route[hop],basis:'X'},(bits>>shot++)&1));}
    const gates=hintDecoder(s);check(gates.some(g=>g.type==='cz'),'joint decoder can undo entangling Clifford');s=verify(decode(s,gates));check(s.status==='won','arbitrary entangled two-input map recovered');
  }
  let s=createGame({rows:1,cols:3,inputs:[0],outputs:[2],cap:2,budget:{plus:1,cz:1,measure:1}});const original=JSON.stringify(s);
  assert.throws(()=>act(s,{type:'cz',site:0,other:1}),/neighbouring live/);checks++;check(JSON.stringify(s)===original,'invalid CZ immutable');s=act(s,{type:'prepare',site:1});const full=JSON.stringify(s);assert.throws(()=>act(s,{type:'prepare',site:2}),/tokens|cap/);checks++;check(JSON.stringify(s)===full,'invalid prep immutable');
  assert.throws(()=>act(s,{type:'measure',site:1,basis:'X'},1),/zero probability/);checks++;verify(act(s,{type:'measure',site:1,basis:'X'},0));
  const supplied=createGame({rows:1,cols:3,inputs:[0],outputs:[2],cap:3,budget:{plus:0,cz:0,measure:2},mode:'food',resources:[{site:1,magic:true}]});const before=JSON.stringify(supplied);assert.throws(()=>act(supplied,{type:'measure',site:1,basis:'X'}),/PRL witness/);checks++;check(JSON.stringify(supplied)===before,'uncertified magic discard does not change state');
  const discarded=act(supplied,{type:'measure',site:1,basis:'Z'},0);check(discarded.status==='resource-lost','discarded food distinguished from logical loss');verify(discarded);
  let prefix=createGame({rows:2,cols:2,inputs:[0],outputs:[3],cap:3,mode:'food',resources:[{site:1,magic:true},{site:3,magic:true}]});prefix=act(prefix,{type:'cz',site:1,other:3});prefix=verify(act(prefix,{type:'measure',site:1,basis:'X'},1));check(prefix.status==='playing','a reference stabilizer is not scalar after a noncommuting earlier rotation');check(prefix.collected.length===0,'an isolated food pair has not acted on the unknown input');
  let candidate=createGame({rows:1,cols:3,inputs:[0],outputs:[2],cap:3,mode:'food',resources:[{site:1,magic:true},{site:2,magic:true}],edges:[[0,1],[1,2]]});candidate=verify(act(candidate,{type:'measure',site:1,basis:'X'},0));check(candidate.collected.length===0,'a scaffold-logical candidate waits until its incoming prefix preserves the reference code');candidate=verify(act(candidate,{type:'measure',site:0,basis:'X'},0));check(candidate.collected.length===2,'both seeds collect when their prefix becomes logical');verify(decode(candidate,hintDecoder(candidate)));
  assert.throws(()=>createGame({walls:[0]}),/non-wall/);checks++;assert.throws(()=>createGame({bases:['Q']}),/Pauli/);checks++;
  assert.throws(()=>createGame({cap:2,resources:[{site:1},{site:2}]}),/exceed/);checks++;
  const lost=act(createGame(),{type:'measure',site:0,basis:'Z'});check(lost.status==='lost'&&lost.tape.length===0,'logical loss has no fabricated bit');
  for(const d of allDemos())for(const f of d.frames)if(f.check)check(f.check.passed,'scripted demo state independently replayed');
  console.log(JSON.stringify({passed:true,checks,oneInputFourHopBranches:branches,twoInputEntanglingBranches:16,reverseFoodBranches:8,tolerance:1e-9,scope:'Complete input-map replay, signed PRL witnesses, extraction, arbitrary two-qubit input and guards.'},null,2));
}
main();
