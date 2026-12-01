/** Calculate the separate-input/T-resource illustration with exact signed rows.
 * Usage, from repository root: node scripts/export_prl_resource.mjs --out media
 * The first verifier input is specialized to + for the known T resource; the
 * second remains arbitrary. Checking all four columns is a stronger contract.
 * Explicit PRL stages are algebraic equivalences, not extra physical gates.
 */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {createGame,act,decode,hintDecoder,coordinate} from '../game/engine.mjs';
import {anti,multiply,group,siteWord,gateRegister,conjugate,onOutputs,delivered} from '../game/pauli.mjs';
import {verifyState} from '../game/diagnostic.mjs';
import {displayModel} from '../game/display-model.mjs';
import {circuitModel} from '../game/view.mjs';

export const EDGE=[6,13,20,27,34,41,48];
export const CONFIG={rows:7,cols:7,inputs:[24,0],outputs:[27,6],outputRegion:EDGE,cap:8,budget:{plus:14,cz:21,measure:9},mode:'cargo',bases:['X'],seed:9381};
export const HOPS=[[0,1,'input'],[1,2,'input'],[24,25,'resource'],[2,3,'input'],[3,4,'input'],[25,26,'resource'],[4,5,'input'],[5,6,'input'],[26,27,'resource']];

/** List occupied axes without the inactive lattice's identity factors. */
export function occupied(row){return [...row.word].flatMap((axis,site)=>axis==='I'?[]:[{axis,site,coord:coordinate(site,CONFIG)}]);}
/** Commit an admissible PRL representative while retaining the physical map. */
function rewrite(state,witness){const s=structuredClone(state),r=s.rotations[0],before={word:r.word,sign:r.sign};assert.ok(group(s.register).some(t=>t.word===witness.word&&t.sign===witness.sign));assert.ok(!anti(r.word,witness.word));const after=multiply(r,witness),certificate={id:s.certificates.length+1,rotation:r.id,before,after,witness:{...witness},prefix:[],measurement:null,stabilizers:structuredClone(s.register.stabilizers),kind:'illustrative-explicit-prl'};Object.assign(r,after);s.certificates.push(certificate);s.events.push({id:s.events.length+1,type:'prl',rotation:r.id,before:before.word,after:r.word,beforeSign:before.sign,afterSign:r.sign,witness:witness.word,witnessSign:witness.sign,certificate:certificate.id,label:'Explicit PRL; physical map unchanged'});return {state:s,detail:{before,witness,after}};}
/** Apply the output H alignment prefix using the same signed Clifford algebra.
 * This is an actual output-only Clifford in the illustration, not a new UI move.
 */
function alignResource(state){const s=structuredClone(state),g={type:'h',site:27,decoder:true};s.register=gateRegister(s.register,g);s.rotations=s.rotations.map(r=>conjugate(r,g));s.events.push({id:s.events.length+1,...g});return s;}

/** Build the reproducible storyboard; every saved state has an independent map check. */
export function buildIllustration(bits=[1,0,1,1,0,1,0,1,1],record=true){assert.equal(bits.length,9);const frames=[];let state=createGame(CONFIG),checks=0,worstError=0;
  /** Save a verified stage, or just check critical stages in branch sweeps. */
  function save(phase,caption,{prl=null,hold=420,critical=false,magic=true}={}){if(!record&&!critical)return;const check=verifyState(state);assert.ok(check.passed,JSON.stringify({phase,check}));checks++;worstError=Math.max(worstError,check.mapError,check.gramError,check.normalForm.afterError,check.normalForm.beforeError);if(record)frames.push({phase,caption,hold,prl,magic,state:structuredClone(state),check,visual:displayModel(state),circuit:circuitModel(state),rotation:structuredClone(state.rotations[0]),regionRecoverable:delivered(state.register,EDGE)});}
  const prepared=state;state=structuredClone(state);state.rotations=[];state.events=state.events.filter(e=>e.type!=='t');save('start','The unknown input starts at (1,1). A known + resource is supplied at (4,4).',{hold:1100,magic:false});state=prepared;save('t-preparation','Prepare the middle resource as T|+>. Its rotation is separate from the unknown input.',{hold:1300});
  for(let j=0;j<HOPS.length;j++){const [a,b,payload]=HOPS[j];state=act(state,{type:'prepare',site:b});save('prepare',`Prepare + ahead of the ${payload==='input'?'unknown input':'T resource'} at (${coordinate(b,CONFIG)}).`);state=act(state,{type:'cz',site:a,other:b});save('cz',`Apply neighbouring CZ. Clifford conjugation updates the rotation axis and reference stabilizers.`);
    const probe=act(state,{type:'measure',site:a,basis:'X'},bits[j]);for(const cert of probe.certificates.slice(state.certificates.length)){const step=rewrite(state,cert.witness);state=step.state;save('prl','PRL: multiply the generator by this known stabilizer. The rotation has a new support; the physical map is unchanged.',{prl:step.detail,hold:2400,critical:true});}
    state=act(state,{type:'measure',site:a,basis:'X'},bits[j]);save('measure',`Measure X at (${coordinate(a,CONFIG)}): m = ${bits[j]}. This wire ends; its classical bit remains.`);
  }
  state=alignResource(state);save('align','Apply H on the resource output to restore its unsigned Clifford axes. Outcome-dependent Pauli corrections remain for the end.',{hold:900});
  for(const site of EDGE.filter(q=>!state.register.active.includes(q))){state=act(state,{type:'prepare',site});save('edge-prepare','Prepare the remaining output-edge sites in +. All seven edge qubits form the output system.');}
  const edgePairs=EDGE.slice(1).map((q,j)=>[EDGE[j],q]);for(const [site,other] of edgePairs){state=act(state,{type:'cz',site,other});save('edge-encode','Encode across neighbouring output-edge qubits. Both payloads remain recoverable from this region.');}
  assert.ok(state.register.active.every(q=>EDGE.includes(q)));assert.ok(delivered(state.register,EDGE));assert.ok(occupied(state.rotations[0]).every(p=>EDGE.includes(p.site)));save('edge-encoded','Both payloads and the entire pending rotation are now supported on the rightmost edge.',{hold:1500,critical:true});
  const wanted=Array(49).fill('I');wanted[27]='Z';wanted[34]='X';wanted[41]='Z';const witness=group(state.register).find(s=>s.word===wanted.join('')&&s.sign===1);assert.ok(witness);const step=rewrite(state,witness);state=step.state;assert.deepEqual(occupied(state.rotations[0]).map(p=>p.site),[34,41]);save('edge-prl','PRL on the output edge: Z(4,7) becomes X(5,7) Z(6,7). Same rotation on the reference code; different physical support.',{prl:step.detail,hold:3300,critical:true});
  const encoded={active:[...state.register.active],rotation:structuredClone(state.rotations[0]),axes:state.register.logical.map(pair=>({X:onOutputs(state.register,pair.X,EDGE),Z:onOutputs(state.register,pair.Z,EDGE)}))};
  for(const [site,other] of edgePairs.slice().reverse()){state=act(state,{type:'cz',site,other});save('edge-decode','Decode using only the output edge: undo its CZ encoding. No access to the measured bulk is needed.');}
  state=decode(state,hintDecoder(state));assert.equal(state.status,'won');assert.equal(state.extraction.length,1);assert.equal(state.extraction[0].physicalWord,siteWord(49,27,'Z'));assert.equal(state.extraction[0].sign,1);save('recovered','Recovered on the output edge: the original unknown input at (1,7), a separate T state at (4,7), and five + ancillas.',{hold:4500,critical:true});
  return {kind:'Verified illustrative trace, not a newly implemented interactive rewrite mode',config:CONFIG,sourceSpecialization:{input0:'plus for the known T resource',input1:'arbitrary, including external reference entanglement'},outputRegion:EDGE,hops:HOPS,bits,frames,encoded,finalState:state,verification:{passed:true,verifiedStages:checks,worstError,inputColumns:4,rotationConsumed:false,finalActive:[...state.register.active],outputOnly:state.register.active.every(q=>EDGE.includes(q)),separateResource:true}};
}

/** Check every transport outcome branch and selected full seven-output encodings. */
export function verifyBranches(){let worstError=0;for(let mask=0;mask<512;mask++){let s=createGame(CONFIG);for(let j=0;j<HOPS.length;j++){const [a,b]=HOPS[j];s=act(s,{type:'prepare',site:b});s=act(s,{type:'cz',site:a,other:b});s=act(s,{type:'measure',site:a,basis:'X'},mask>>j&1);}s=decode(s,hintDecoder(s));assert.equal(s.status,'won');const check=verifyState(s);assert.ok(check.passed);assert.equal(s.extraction[0].physicalWord,siteWord(49,27,'Z'));assert.equal(s.extraction[0].sign,1);worstError=Math.max(worstError,check.mapError,check.extractionError,check.normalForm.afterError);}
  for(const mask of [0,1,2,3,15,31,63,127,255,256,341,511]){const r=buildIllustration(Array.from({length:9},(_,j)=>mask>>j&1),false);assert.ok(r.verification.outputOnly&&r.verification.separateResource);worstError=Math.max(worstError,r.verification.worstError);}
  return {passed:true,transportBranches:512,fullEdgeBranches:12,inputColumns:4,worstError,scope:'Every9bit transport branch; twelve full output-edge PRL/decoding branches; all logical input columns'};
}

/** Export the exact trace and optional exhaustive transport verification. */
async function main(){const {values}=parseArgs({options:{out:{type:'string',default:'media'},'skip-branches':{type:'boolean',default:false}}}),out=resolve(values.out);await mkdir(out,{recursive:true});const illustration=buildIllustration(),branches=values['skip-branches']?{skipped:true}:verifyBranches();await writeFile(resolve(out,'prl-resource-7x7-records.json'),JSON.stringify(illustration)+'\n');const verification={...illustration.verification,branches,prlStages:illustration.frames.filter(f=>f.prl).map(f=>({phase:f.phase,...f.prl})),phaseConvention:'T = exp(i*pi/8) R_Z(pi/4); one common global phase omitted',runtimeScope:'7x7 lattice, at most7live qubits; original app unchanged'};await writeFile(resolve(out,'prl-resource-7x7-verification.json'),JSON.stringify(verification,null,2)+'\n');console.log(JSON.stringify({frames:illustration.frames.length,...verification}));}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
