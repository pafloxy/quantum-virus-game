/** Finite integration checks. Usage: node test-resources.mjs from this directory. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createGame,act,decode,hintDecoder,adjacent} from './engine.mjs';
import {gateRegister} from './pauli.mjs';
import {verifyState,replay} from './diagnostic.mjs';
import {RESOURCE_MISSIONS} from './resource-missions.mjs';
import {resourceOverlay} from './view.mjs';
let checks=0;
/** Count a meaningful invariant assertion. */
function check(condition,label){assert.ok(condition,label);checks++;}
/** Verify all input columns and off-diagonal branch effects. */
function verify(s){const result=verifyState(s);check(result.passed,JSON.stringify(result));return s;}
/** Exercise complete joint routes, larger logical interfaces and visual provenance. */
async function main(){
  let branches=0;
  for(const level of RESOURCE_MISSIONS.filter(l=>!['garden-empty','garden-plus'].includes(l.id))){
    check(level.provenance.complete_graph_gflow.verified,'global gflow certificate');
    check(level.provenance.native_edges.every(([a,b])=>adjacent(a,b,level.config)),'all edges fit the grid');
    for(let mask=0;mask<64;mask++){
      let s=verify(createGame(level.config)),shot=0;
      for(const item of level.demo.actions){const {chapter,...action}=item;s=act(s,action,action.type==='measure'?((mask>>((shot++)%6))&1):undefined);if(action.type==='measure')verify(s);}
      s=verify(decode(s,hintDecoder(s)));check(s.status==='won','both unknown inputs decoded');if(level.id==='garden-magic')check(s.rotations.length===2&&s.collected.length===2&&s.extraction.length===2,'T garden actually collects and extracts two resources');check(s.peak<=s.level.cap,'live cap respected');check(Object.values(s.remaining).every(n=>n===0),'exact demonstration budget');branches++;
    }
  }
  let random=101;
  /** Draw a reproducible index without mutating global randomness. */
  function pick(n){random=(Math.imul(random,1664525)+1013904223)>>>0;return random%n;}
  let decoderCases=0;
  for(let k=1;k<=4;k++)for(let trial=0;trial<64;trial++){
    const sites=Array.from({length:k},(_,i)=>2*(k-i)-1);let s=createGame({rows:1,cols:2*k,inputs:sites,outputs:sites,cap:8});
    for(let step=0;step<40;step++){const type=['h','s','x','y','z','cz'][pick(k===1?5:6)],site=sites[pick(k)],other=sites[(sites.indexOf(site)+1+pick(Math.max(1,k-1)))%k];const gate={type,site,...(type==='cz'?{other}:{})};s.register=gateRegister(s.register,gate);s.events.push({...gate,id:s.events.length+1});}
    s=verify(decode(s,hintDecoder(s)));check(s.status==='won','multi-input signed frame decoded');
    // Independent native matrix check: identity in ordered input/output coordinates.
    const map=replay(s),phase=map.columns[0][0];
    for(let col=0;col<map.columns.length;col++){let row=0;for(let q=0;q<k;q++)row+=((col>>(k-1-q))&1)*2**(k-1-map.active.indexOf(sites[q]));for(let i=0;i<map.columns[col].length;i++)check(Math.hypot(map.columns[col][i][0]-(i===row?phase[0]:0),map.columns[col][i][1]-(i===row?phase[1]:0))<1e-9,'native decoder is identity up to a common scalar');}
    decoderCases++;
  }
  let long=createGame({rows:1,cols:2,inputs:[0],outputs:[0],cap:2,budget:{plus:100,cz:100,measure:100}});
  for(let step=0;step<100;step++){const a=step%2,b=1-a;long=act(long,{type:'prepare',site:b});long=act(long,{type:'cz',site:a,other:b});long=act(long,{type:'measure',site:a,basis:'X'},step%2);}
  const receipt=verifyState(long);check(receipt.passed&&receipt.branchProbability<1e-20,'relative diagnostics preserve long low-probability branches');
  const level=RESOURCE_MISSIONS.find(l=>l.id==='garden-bridge');let s=createGame(level.config);check(resourceOverlay(s).edges.length===5,'five supplied CZ links drawn');const edge=s.level.edges[0];s=act(s,{type:'cz',site:edge[0],other:edge[1]});check(resourceOverlay(s).edges.length===4,'repeating CZ cancels its drawn parity');
  s=createGame(level.config);s=act(s,{type:'cz',site:7,other:8});s=act(s,{type:'measure',site:7,basis:'X'},0);check(resourceOverlay(s).edges.every(e=>e.site!==7&&e.other!==7),'destruction retires incident history links');
  const out={passed:true,checks,fullGardenBranches:branches,independentNativeDecoderCases:decoderCases,widths:[1,2,3,4],longRouteMeasurements:100,relativeTolerance:1e-9,scope:'Finite branch and matrix checks, not exhaustive gameplay or learning evidence'};
  if(process.env.SNAKE_TEST_REPORT)await writeFile(process.env.SNAKE_TEST_REPORT,JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out));
}
await main();
