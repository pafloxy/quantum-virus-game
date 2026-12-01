/** Symbolic branch record derived from committed game events; no amplitudes.
 * Usage: normalForm(game) returns a timeline and the current B, PRS, V record.
 * K is proportional to B U V. The scalar magnitude is retained; a global
 * phase is deliberately unspecified. V is a signed Clifford isometry.
 */
import {siteWord,anti,conjugate,gateRegister,consume,analyze} from './pauli.mjs';

/** XOR two ordered lists of classical bit indices. */
function xor(a,b){return [...new Set([...a,...b])].filter(i=>a.includes(i)!==b.includes(i)).sort((i,j)=>i-j);}
/** Test the binary X and Z coordinates of one Hermitian Pauli letter. */
function bits(axis){return [axis==='X'||axis==='Y',axis==='Z'||axis==='Y'];}
/** Evaluate one affine-free parity expression on the recorded outcomes. */
function parity(terms,outcomes){return terms.reduce((p,i)=>p^outcomes[i].bit,0);}
/** Materialize the frame word; its overall phase belongs to the omitted scalar. */
function frameWord(frame,outcomes){return frame.map(f=>'IXZY'[parity(f.x,outcomes)+2*parity(f.z,outcomes)]).join('');}
/** Return the outcome-expression for anticommutation of B with a one-site Pauli. */
function localParity(frame,site,axis){const [x,z]=bits(axis);return xor(z?frame[site].x:[],x?frame[site].z:[]);}
/** Transport all frame dependencies through a Clifford, retaining binary axes. */
function frameGate(frame,gate){const a=frame[gate.site];if(gate.type==='cz'){const b=frame[gate.other];a.z=xor(a.z,b.x);b.z=xor(b.z,a.x);}else if(gate.type==='h')[a.x,a.z]=[a.z,a.x];else if(gate.type==='s')a.z=xor(a.z,a.x);}
/** Solve symplectic equations for one physical Pauli, choosing free bits zero.
 * rows specify [Pauli, required anticommutation]. No 32-bit board masks are used.
 */
function solvePauli(size,active,rows){const n=active.length,w=2*n,mat=rows.map(([p,rhs])=>[...active.map(q=>Number(bits(p.word[q])[1])),...active.map(q=>Number(bits(p.word[q])[0])),rhs]),pivots=[];let rank=0;
  for(let c=0;c<w;c++){const found=mat.findIndex((r,i)=>i>=rank&&r[c]);if(found<0)continue;[mat[rank],mat[found]]=[mat[found],mat[rank]];for(let j=0;j<mat.length;j++)if(j!==rank&&mat[j][c])for(let t=c;t<=w;t++)mat[j][t]^=mat[rank][t];pivots.push(c);rank++;}
  if(mat.some(r=>!r.slice(0,w).some(Boolean)&&r[w]))throw new Error('Inconsistent Clifford frame equations.');
  const answer=Array(w).fill(0);pivots.forEach((c,i)=>answer[c]=mat[i][w]);const word=Array(size).fill('I');active.forEach((q,i)=>word[q]='IXZY'[answer[i]+2*answer[n+i]]);return {word:word.join(''),sign:1};
}
/** Complete the reference isometry to a square Clifford on inputs and + ancillas.
 * Its chronological inverse gates map every signed X/Z row to a standard pair.
 * This is a display decomposition, not a sequence of extra device commands.
 */
export function cliffordLift(reference){const reg=structuredClone(reference),sites=reg.active,k=reg.logical.length,pairs=structuredClone(reg.logical);
  for(const stabilizer of reg.stabilizers){const constraints=[];for(const pair of pairs)constraints.push([pair.X,0],[pair.Z,0]);for(const s of reg.stabilizers)constraints.push([s,Number(s===stabilizer)]);pairs.push({X:{...stabilizer},Z:solvePauli(reg.size,sites,constraints)});}
  if(pairs.length!==sites.length)throw new Error('Incomplete reference code for Clifford lift.');
  let work={...reg,logical:pairs},inverse=[];
  /** Append an elimination gate and conjugate the entire current frame. */
  function apply(type,site,other){const g={type,site,...(other===undefined?{}:{other})};inverse.push(g);work=gateRegister(work,g);}
  /** Decompose CNOT into the existing H/CZ alphabet. */
  function cx(a,b){apply('h',b);apply('cz',a,b);apply('h',b);}
  for(let j=0;j<sites.length;j++){const q=sites[j],pivot=sites.slice(j).find(i=>work.logical[j].X.word[i]!=='I');if(pivot===undefined)throw new Error('Singular Clifford frame.');if(pivot!==q){cx(q,pivot);cx(pivot,q);cx(q,pivot);}
    for(const i of sites.slice(j)){const a=work.logical[j].X.word[i];if(a==='Z')apply('h',i);else if(a==='Y')apply('s',i);}
    for(const i of sites.slice(j+1))if(work.logical[j].X.word[i]==='X')cx(q,i);
    if(work.logical[j].Z.word[q]==='Y'){apply('h',q);apply('s',q);apply('h',q);}
    for(const i of sites.slice(j+1)){const a=work.logical[j].Z.word[i];if(a==='X')apply('h',i);else if(a==='Y'){apply('s',i);apply('h',i);}}
    for(const i of sites.slice(j+1))if(work.logical[j].Z.word[i]==='Z')cx(i,q);
    if(work.logical[j].X.sign<0)apply('z',q);if(work.logical[j].Z.sign<0)apply('x',q);
  }
  for(let j=0;j<sites.length;j++)for(const axis of ['X','Z'])if(work.logical[j][axis].word!==siteWord(reg.size,sites[j],axis)||work.logical[j][axis].sign!==1)throw new Error('Clifford elimination failed.');
  // Cancel adjacent involutions; retain the order of all noncommuting gates.
  const compact=[];for(const gate of inverse){const last=compact.at(-1);if(last&&gate.type!=='s'&&JSON.stringify(last)===JSON.stringify(gate))compact.pop();else compact.push(gate);}inverse=compact;
  const gates=inverse.slice().reverse().flatMap(g=>g.type==='s'?[g,g,g]:[g]);
  return {gates,inverse,sites:[...sites],inputs:k,ancillas:sites.length-k,completeFrame:pairs};
}
/** Move an ordered PRS across a Clifford using signed conjugation, never sorting.
 * For chronological gates C: after=true maps C R(P) to R(C P C†) C.
 * after=false maps R(P) C to C R(C† P C). Occurrence IDs and angles survive.
 */
export function moveRotations(rotations,gates,after=true){const transport=after?gates:gates.slice().reverse().flatMap(g=>g.type==='s'?[g,g,g]:[g]);return rotations.map(r=>transport.reduce((p,g)=>conjugate(p,g),{...r}));}

const cache=new WeakMap();
/** Replay the accepted N/C/R/M history into a causal frame and zero-branch code.
 * Destructive measurement removes the site from every quantum field, retaining
 * all classical dependencies. The supplied game object is never modified.
 */
export function normalForm(state){if(cache.has(state))return cache.get(state);const size=state.register.size,inputs=state.level.inputs;let reference={size,active:[...inputs].sort((a,b)=>a-b),stabilizers:[],logical:inputs.map(q=>({X:{word:siteWord(size,q,'X'),sign:1},Z:{word:siteWord(size,q,'Z'),sign:1}}))},rotations=[],frame=Array.from({length:size},()=>({x:[],z:[]})),outcomes=[],probability=1,steps=[],rewrites=[];
  /** Save a complete immutable record at one committed physical command. */
  function save(event,kind,label,extra={}){const word=frameWord(frame,outcomes),prs=rotations.map(r=>({...r,sign:r.sign*(anti(word,r.word)?-1:1)}));steps.push({event:event?.id??0,kind,label,reference:structuredClone(reference),frame:{word,dependencies:structuredClone(frame)},rotations:prs,outcomes:structuredClone(outcomes),probability,amplitude:Math.sqrt(probability),rewrites:structuredClone(rewrites),...extra});rewrites=[];}
  save(null,'INPUT','Unknown joint input');
  for(const e of state.events){if(e.type==='prepare'){reference.active.push(e.site);reference.active.sort((a,b)=>a-b);reference.stabilizers.push({word:siteWord(size,e.site,'X'),sign:1});frame[e.site]={x:[],z:[]};save(e,'N','Prepare +');}
    else if(e.type==='t'){rotations.push({id:e.rotation,word:siteWord(size,e.site,'Z'),sign:1,turns:1,origin:e.site});save(e,'R','Introduce T rotation');}
    else if(['cz','h','s','x','y','z'].includes(e.type)){const before=structuredClone(rotations);reference=gateRegister(reference,e);rotations=rotations.map(r=>conjugate(r,e));frameGate(frame,e);save(e,'C',e.decoder?'Decoder '+e.type.toUpperCase():e.type.toUpperCase(),{gate:e,transport:before.map((r,i)=>({before:r,after:rotations[i]}))});}
    else if(e.type==='commute'){const i=rotations.findIndex(r=>r.id===e.left),j=rotations.findIndex(r=>r.id===e.right);[rotations[i],rotations[j]]=[rotations[j],rotations[i]];rewrites.push(e);}
    else if(e.type==='prl'){const r=rotations.find(r=>r.id===e.rotation);r.word=e.after;r.sign=e.afterSign;rewrites.push(e);}
    else if(e.type==='measure'){const word=siteWord(size,e.site,e.basis),check=analyze(reference,word),pivot=check.kind==='random'?reference.stabilizers[check.pivot]:null;const outcomeIndex=outcomes.length,shift=localParity(frame,e.site,e.basis),referenceBit=check.kind==='fixed'?(check.probabilities[1]?1:0):0;
      outcomes.push({site:e.site,basis:e.basis,bit:e.bit,index:outcomeIndex});const correction=xor([outcomeIndex],shift);
      if(pivot)for(const q of reference.active)if(q!==e.site){const [x,z]=bits(pivot.word[q]);if(x)frame[q].x=xor(frame[q].x,correction);if(z)frame[q].z=xor(frame[q].z,correction);}
      frame[e.site]={x:[],z:[]};reference=consume(reference,e.site,e.basis,referenceBit);
      rotations=rotations.map(r=>{const axes=[...r.word];const sign=r.sign*(axes[e.site]===e.basis&&e.bit?-1:1);if(!['I',e.basis].includes(axes[e.site]))throw new Error('Uncertified rotation in committed measurement history.');axes[e.site]='I';return {...r,word:axes.join(''),sign};});probability*=e.probability;
      save(e,'M',e.basis+' measurement',{measurement:{...e,index:outcomeIndex,shift,correction,referenceBit,pivot}});
    }else if(e.type==='decoded'){
      // The accepted physical decoder has restored all signed logical axes.
      // Absorb the now-applied correction into this terminal reference gauge;
      // use the engine's certified output-only PRS representatives.
      reference=structuredClone(state.register);frame=Array.from({length:size},()=>({x:[],z:[]}));rotations=e.rotations.map(r=>({...r,word:r.physicalWord}));save(e,'C','Decoder accepted',{decoded:true});
    }else if(e.type==='logical-loss')save(e,'STOP','Logical information measured',{lost:true});
  }
  const current=steps.at(-1),result={steps,current,phaseConvention:'Equality up to one global phase; |a| is retained.'};cache.set(state,result);return result;
}

/** Attach a concrete Clifford lift and both PRS positions to a selected record. */
export function circuitNormalForm(record){const lift=cliffordLift(record.reference),before=moveRotations(record.rotations,lift.gates,false);return {...record,lift,before,after:record.rotations};}
