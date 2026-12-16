/** Playable bounded quantum snake with a symbolic PRS and exact signed ledger.
 * Usage: s=createGame(); s=act(s,{type:'prepare',site:1});
 * s=act(s,{type:'cz',site:0,other:1}); s=act(s,{type:'measure',site:0,basis:'X'},1).
 * Rotations are chronological (first applied first); the operator product is
 * R_last ... R_first V. No dense state or pending rotation is executed here.
 */
import {siteWord,anti,multiply,group,analyze,conjugate,gateRegister,consume,onOutputs,delivered} from './pauli.mjs';
import {LIMITS} from './limits.mjs';
export {siteWord,anti,multiply,group,delivered} from './pauli.mjs';
/** Return a row/column label for a physical site. */
export function coordinate(site,level){return `${Math.floor(site/level.cols)+1},${site%level.cols+1}`;}
/** Test orthogonal adjacency without row wrapping. */
export function adjacent(a,b,level){return Math.abs(Math.floor(a/level.cols)-Math.floor(b/level.cols))+Math.abs(a%level.cols-b%level.cols)===1;}
/** Append a stable event; PRL events describe equivalences, not device gates. */
function event(s,e){s.events.push({id:s.events.length+1,...e});}
/** Validate a board site before any state update. */
function validSite(s,site){if(!Number.isInteger(site)||site<0||site>=s.register.size)throw new Error('Choose a site inside the board.');}
/** Test whether a rotation acts as a nontrivial logical Pauli on the scaffold. */
function isLogical(s,r){return s.register.stabilizers.every(t=>!anti(t.word,r.word))&&!group(s.register).some(t=>t.word===r.word);}
/** Move commuting resource rotations after logical rotations, retaining IDs. */
function normalizeOrder(s){for(let pass=0;pass<s.rotations.length;pass++)for(let j=0;j<s.rotations.length-1;j++){const a=s.rotations[j],b=s.rotations[j+1];if(!isLogical(s,a)&&isLogical(s,b)&&!anti(a.word,b.word)){[s.rotations[j],s.rotations[j+1]]=[b,a];event(s,{type:'commute',left:a.id,right:b.id,label:'Swap commuting rotation occurrences'});}}}
/** Certify PRL rewrites making every pending rotation commute with a projector. */
function cleanMeasurement(s,word){normalizeOrder(s);const bank=group(s.register);
  for(let j=0;j<s.rotations.length;j++){
    const r=s.rotations[j];if(!anti(r.word,word))continue;
    const witness=bank.find(t=>anti(t.word,word)&&!anti(t.word,r.word)&&s.rotations.slice(0,j).every(p=>!anti(t.word,p.word)));
    if(!witness)throw new Error('No prefix-safe PRL witness for this measurement. Try a different measurement or route; no operation was applied.');
    const before={...r},after=multiply(r,witness),certificate={id:s.certificates.length+1,rotation:r.id,before:{word:r.word,sign:r.sign},after,witness:{word:witness.word,sign:witness.sign,mask:witness.mask},prefix:s.rotations.slice(0,j).map(p=>({id:p.id,word:p.word,sign:p.sign})),measurement:word,stabilizers:structuredClone(s.register.stabilizers)};
    s.certificates.push(certificate);Object.assign(r,after);event(s,{type:'prl',rotation:r.id,before:before.word,after:r.word,beforeSign:before.sign,afterSign:r.sign,witness:witness.word,witnessSign:witness.sign,certificate:certificate.id,label:'PRL: move rotation off measured support'});
  }
}
/** Mark consumed T resources by their certified logical action, not location alone. */
function updateGoals(s){for(let j=0;j<s.rotations.length;j++){const r=s.rotations[j];if(r.kind!=='food'||r.collected)continue;const prefix=s.rotations.slice(0,j);if(isLogical(s,r)&&prefix.every(p=>s.register.stabilizers.every(t=>!anti(p.word,t.word)))){r.collected=true;s.collected.push(r.id);event(s,{type:'collect',rotation:r.id,site:r.origin,prefix:prefix.map(p=>p.id),label:'T resource now contributes a logical rotation'});}else if(group(s.register).some(t=>t.word===r.word)&&prefix.every(p=>!anti(p.word,r.word))){s.status='resource-lost';s.message='The input survives, but a required T resource was discarded. Undo to recover it.';}}
  if(s.status==='resource-lost')return;const all=s.rotations.filter(r=>r.kind==='food').every(r=>r.collected);s.status=all&&delivered(s.register,s.level.outputs)?'ready':'playing';
}
/** Add a fresh plus wire and, optionally, one symbolic T-resource occurrence. */
function prepare(s,site,magic=false,free=false){s.register.active.push(site);s.register.active.sort((a,b)=>a-b);s.register.stabilizers.push({word:siteWord(s.register.size,site,'X'),sign:1});event(s,{type:'prepare',site,free});
  if(magic){const id=`T${s.rotations.length+1}`;s.rotations.push({id,word:siteWord(s.register.size,site,'Z'),sign:1,turns:1,origin:site,kind:'food',collected:false});event(s,{type:'t',site,rotation:id,free:true});}
  s.peak=Math.max(s.peak,s.register.active.length);
}
/** Apply a reference Clifford and covariantly transport all signed generators. */
function clifford(s,gate,free=false){s.register=gateRegister(s.register,gate);s.rotations=s.rotations.map(r=>conjugate(r,gate));event(s,{...gate,free});}
/** Create a bounded multi-input board, charging every supplied physical resource to memory. */
export function createGame(config={}){
  const level={rows:3,cols:4,inputs:[0],outputs:[11],cap:2,budget:{plus:8,cz:8,measure:8},resources:[],edges:[],walls:[],mode:'relay',bases:['X','Y','Z'],...structuredClone(config)};
  const size=level.rows*level.cols,k=level.inputs.length;
  if(!Number.isInteger(level.rows)||!Number.isInteger(level.cols)||level.rows<1||level.rows>LIMITS.maxRows||level.cols<1||level.cols>LIMITS.maxCols)throw new Error(`Use a grid from 1x1 through ${LIMITS.maxRows}x${LIMITS.maxCols}.`);
  if(k<1||k>LIMITS.maxInputs||level.outputs.length!==k||new Set(level.inputs).size!==k||new Set(level.outputs).size!==k)throw new Error(`Use one through ${LIMITS.maxInputs} distinct inputs and the same number of outputs.`);
  for(const site of [...level.inputs,...level.outputs,...level.walls,...level.resources.map(r=>r.site)])if(!Number.isInteger(site)||site<0||site>=size)throw new Error('Level site outside the board.');
  if([...level.inputs,...level.outputs].some(site=>level.walls.includes(site)))throw new Error('Inputs and outputs must use non-wall sites.');
  if(!['relay','cargo','food'].includes(level.mode)||!Array.isArray(level.bases)||!level.bases.length||level.bases.some(b=>!['X','Y','Z'].includes(b)))throw new Error('Use a relay, cargo or food mode and single-qubit Pauli bases.');
  if(!Number.isInteger(level.cap)||level.cap<k||level.cap>LIMITS.maxLive)throw new Error('The physical live cap must fit the input and be at most eight.');
  for(const key of ['plus','cz','measure'])if(!Number.isInteger(level.budget[key])||level.budget[key]<0||level.budget[key]>100)throw new Error('Budgets must be integers from zero through 100.');
  const active=[...level.inputs].sort((a,b)=>a-b),logical=level.inputs.map(site=>({X:{word:siteWord(size,site,'X'),sign:1},Z:{word:siteWord(size,site,'Z'),sign:1}}));
  const s={level,register:{size,active,stabilizers:[],logical},remaining:{...level.budget},rotations:[],certificates:[],events:[],tape:[],collected:[],peak:k,seed:config.seed??7919,status:'playing',message:'Prepare ahead, entangle, and measure behind. Carry the input to the exit.',decoder:[],extraction:null};
  for(let j=0;j<k;j++)event(s,{type:'input',site:level.inputs[j],logical:j});
  if(level.mode==='cargo'){s.rotations.push({id:'T1',word:siteWord(size,level.inputs[0],'Z'),sign:1,turns:1,origin:level.inputs[0],kind:'cargo',collected:true});event(s,{type:'t',site:level.inputs[0],rotation:'T1',cargo:true,free:true});}
  for(const resource of level.resources){if(s.register.active.includes(resource.site)||level.walls.includes(resource.site))throw new Error('Supplied resources must occupy distinct non-wall sites.');prepare(s,resource.site,Boolean(resource.magic),true);}
  if(s.peak>level.cap)throw new Error('The input AND supplied resources exceed the live-qubit cap.');
  for(const [site,other] of level.edges){if(!adjacent(site,other,level)||!s.register.active.includes(site)||!s.register.active.includes(other))throw new Error('A supplied CZ needs neighbouring live sites.');clifford(s,{type:'cz',site,other},true);}
  updateGoals(s);return s;
}
/** A destructive measurement retires the site for the rest of a single-use mission. */
export function retiredSite(state,site){
  return Boolean(state.level.singleUse && state.tape.some(bit => bit.site === site));
}
/** Execute one guarded device operation without mutating the supplied state. */
export function act(state,action,forcedOutcome){
  if(!['playing','ready'].includes(state.status))throw new Error('Undo or restart before another move.');validSite(state,action.site);
  const {type,site}=action,key=type==='prepare'?'plus':type==='cz'?'cz':type==='measure'?'measure':null;
  if(!key)throw new Error('Use plus preparation, neighbouring CZ or a single-qubit Pauli measurement.');
  if(type==='prepare'&&retiredSite(state,site))throw new Error('This measured site is retired. Choose an unused site.');
  if(state.remaining[key]<1)throw new Error(`No ${key} tokens remain.`);
  if(state.level.walls.includes(site))throw new Error('This lattice site is blocked.');
  const live=state.register.active.includes(site);if(type==='prepare'&&live)throw new Error('This site already has a qubit.');if(type!=='prepare'&&!live)throw new Error('Choose a live qubit.');
  if(type==='prepare'&&state.register.active.length>=state.level.cap)throw new Error('Live-qubit cap reached. Measure a qubit before preparing another.');
  if(type==='cz'&&(!state.register.active.includes(action.other)||!adjacent(site,action.other,state.level)))throw new Error('CZ needs two neighbouring live qubits.');
  if(type==='measure'&&!state.level.bases.includes(action.basis))throw new Error('Choose a measurement basis allowed by this level.');
  const s=structuredClone(state);s.remaining[key]--;s.decoder=[];s.extraction=null;
  if(type==='prepare'){prepare(s,site);s.message=`Prepared plus at (${coordinate(site,s.level)}).`;}
  if(type==='cz'){clifford(s,action);s.message='CZ applied. The signed logical coordinates and pending rotations update together.';}
  if(type==='measure'){
    const word=siteWord(s.register.size,site,action.basis),check=analyze(s.register,word);
    if(!check.safe){if(s.rotations.every(r=>!anti(r.word,word))||s.rotations.every(r=>isLogical(s,r))){s.status='lost';s.message='This measurement reads logical information. No input-independent outcome is invented; undo to try a different move.';event(s,{type:'logical-loss',site,basis:action.basis});return s;}throw new Error('The scaffold cannot certify this non-Clifford measurement. No move applied; try another route.');}
    cleanMeasurement(s,word);s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;const bit=forcedOutcome??(s.seed/2**32<check.probabilities[0]?0:1);
    if(![0,1].includes(bit)||check.probabilities[bit]===0)throw new Error('That measurement branch has zero probability.');
    for(const r of s.rotations){const axes=[...r.word];if(axes[site]===action.basis)r.sign*=bit?-1:1;else if(axes[site]!=='I')throw new Error('Internal PRL contraction error.');axes[site]='I';r.word=axes.join('');}
    s.register=consume(s.register,site,action.basis,bit);s.tape.push({site,basis:action.basis,bit});event(s,{type:'measure',site,basis:action.basis,bit,probability:check.probabilities[bit]});s.message=`${action.basis} measurement: bit ${bit}. The physical qubit is removed; the quantum input survives.`;
  }
  updateGoals(s);if(s.status==='ready')s.message='At the extraction station. Build the Clifford decoder, then check it.';return s;
}
/** Check whether a register now has identity logical coordinates on ordered outputs. */
function identityFrame(reg,outputs){return reg.logical.every((pair,j)=>['X','Z'].every(axis=>{const p=onOutputs(reg,pair[axis],outputs);return p&&p.sign===1&&p.word===siteWord(reg.size,outputs[j],axis);}));}
/** Validate and apply a candidate station-only Clifford to a temporary state. */
function decoderState(state,gates){const s=structuredClone(state);for(const gate of gates){if(!['h','s','x','y','z','cz'].includes(gate.type)||!state.level.outputs.includes(gate.site)||gate.type==='cz'&&(!state.level.outputs.includes(gate.other)||gate.site===gate.other))throw new Error('Decoder gates act only on designated output qubits.');s.register=gateRegister(s.register,gate);s.rotations=s.rotations.map(r=>conjugate(r,gate));}return s;}
/** Clean every pending rotation to output support with an explicit PRL witness. */
function extractRotations(s){const result=[];for(let j=0;j<s.rotations.length;j++){const r=s.rotations[j],bank=group(s.register);let chosen=null;
    for(const witness of bank){if(anti(r.word,witness.word)||s.rotations.slice(0,j).some(p=>anti(p.word,witness.word)))continue;const row=multiply(r,witness);if([...row.word].every((a,i)=>a==='I'||s.level.outputs.includes(i))){chosen={...row,witness};break;}}
    if(!chosen)throw new Error('A rotation still needs non-output support; continue transporting its resource.');
    result.push({id:r.id,origin:r.origin,kind:r.kind,word:s.level.outputs.map(i=>chosen.word[i]).join(''),sign:chosen.sign,turns:r.turns,physicalWord:chosen.word,witness:chosen.witness});
  }return result;
}
/** Commit an accepted station Clifford and expose chronological logical rotations. */
export function decode(state,gates){if(state.status!=='ready')throw new Error('Deliver the input and required T resources before decoding.');const s=decoderState(state,gates);const accepted=identityFrame(s.register,s.level.outputs);
  if(!accepted){const next=structuredClone(state);event(next,{type:'decode-rejected',gates});next.message='This decoder does not restore every original logical X/Z coordinate. Try another Clifford.';return next;}
  s.extraction=extractRotations(s);s.decoder=structuredClone(gates);for(const gate of gates)event(s,{...gate,decoder:true});event(s,{type:'decoded',rotations:structuredClone(s.extraction)});s.status='won';s.message=s.level.mode==='food'?'Collected and extracted. The ordered Pauli rotations describe the computation your T resources performed.':'Delivered and decoded. The complete input (including its T cargo, when present) is recovered.';return s;
}
/** Synthesize a signed decoder by eliminating one logical X/Z pair at a time.
 * This scales polynomially in input width; it does not search the Clifford group.
 * Usage: decode(state, hintDecoder(state)); the result need not be shortest.
 */
export function hintDecoder(state){
  if(state.status!=='ready')throw new Error('Reach the extraction station first.');
  const outputs=state.level.outputs,path=[];
  let reg={...structuredClone(state.register),logical:state.register.logical.map(pair=>({X:onOutputs(state.register,pair.X,outputs),Z:onOutputs(state.register,pair.Z,outputs)}))};
  /** Append an elementary gate and update the working signed frame. */
  function apply(type,site,other){const g={type,site,...(other===undefined?{}:{other})};path.push(g);reg=gateRegister(reg,g);}
  /** Realize a directed CNOT using only the station's H and CZ controls. */
  function cx(control,target){apply('h',target);apply('cz',control,target);apply('h',target);}
  for(let j=0;j<outputs.length;j++){
    const site=outputs[j],pivot=outputs.slice(j).find(q=>reg.logical[j].X.word[q]!=='I');
    if(pivot===undefined)throw new Error('The output logical frame is singular.');
    if(pivot!==site){cx(site,pivot);cx(pivot,site);cx(site,pivot);}
    for(const q of outputs.slice(j)){const axis=reg.logical[j].X.word[q];if(axis==='Z')apply('h',q);else if(axis==='Y')apply('s',q);}
    for(const q of outputs.slice(j+1))if(reg.logical[j].X.word[q]==='X')cx(site,q);
    if(reg.logical[j].Z.word[site]==='Y'){apply('h',site);apply('s',site);apply('h',site);}
    for(const q of outputs.slice(j+1)){const axis=reg.logical[j].Z.word[q];if(axis==='X')apply('h',q);else if(axis==='Y'){apply('s',q);apply('h',q);}}
    for(const q of outputs.slice(j+1))if(reg.logical[j].Z.word[q]==='Z')cx(q,site);
    if(reg.logical[j].X.sign<0)apply('z',site);
    if(reg.logical[j].Z.sign<0)apply('x',site);
  }
  if(!identityFrame(reg,outputs))throw new Error('Decoder elimination did not restore the complete signed frame.');
  // Adjacent involutions and four S gates cancel without changing the circuit.
  const compact=[];
  for(const gate of path){const last=compact.at(-1);if(last&&gate.type!=='s'&&JSON.stringify(last)===JSON.stringify(gate))compact.pop();else{compact.push(gate);if(gate.type==='s'&&compact.slice(-4).length===4&&compact.slice(-4).every(g=>g.type==='s'&&g.site===gate.site))compact.splice(-4);}}
  return compact;
}
/** Expose readable signed rows, supports and reference-bank status for the view. */
export function inspect(state){const support=new Set();for(const pair of state.register.logical)for(const axis of ['X','Z'])for(const site of state.register.active)if(pair[axis].word[site]!=='I')support.add(site);return {support:[...support],ready:state.status==='ready',collected:state.collected.length,required:state.rotations.filter(r=>r.kind==='food').length,rotations:state.rotations.map(r=>({...r,logical:isLogical(state,r)})),logical:state.register.logical,stabilizers:state.register.stabilizers};}
