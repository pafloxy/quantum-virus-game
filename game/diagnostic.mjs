/** Independent small dense-map diagnostic, never the operational PRS ledger.
 * Usage: verifyState(game) compares the actual device history with R_last...R_1 V.
 * All input basis columns are propagated, covering an arbitrary entangled input.
 */
import {normalForm,circuitNormalForm} from './normal-form.mjs';
/** Multiply two complex numbers stored as real/imaginary pairs. */
function mul(a,b){return [a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];}
/** Add two complex numbers. */
function add(a,b){return [a[0]+b[0],a[1]+b[1]];}
/** Insert one binary digit into a basis index at a physical active position. */
function insert(index,n,position,bit){const low=n-position,tail=index%2**low;return Math.floor(index/2**low)*2**(low+1)+bit*2**low+tail;}
/** Build the complete identity input embedding in sorted physical wire order. */
function initial(inputs){const active=[...inputs].sort((a,b)=>a-b),columns=[];for(let col=0;col<2**inputs.length;col++){const v=Array.from({length:2**inputs.length},()=>[0,0]);let row=0;for(let j=0;j<inputs.length;j++){const bit=(col>>(inputs.length-1-j))&1;row+=bit*2**(active.length-1-active.indexOf(inputs[j]));}v[row]=[1,0];columns.push(v);}return {active,columns};}
/** Attach a fresh physical plus state, including insertion between existing wires. */
function plus(map,site){const active=[...map.active,site].sort((a,b)=>a-b),pos=active.indexOf(site),n=map.active.length,columns=[];for(const v of map.columns){const out=Array.from({length:2**(n+1)},()=>[0,0]);for(let row=0;row<v.length;row++)for(const bit of [0,1])out[insert(row,n,pos,bit)]=[v[row][0]*Math.SQRT1_2,v[row][1]*Math.SQRT1_2];columns.push(out);}return {active,columns};}
/** Apply one single-qubit matrix to every input column. */
function local(map,site,matrix){const stride=2**(map.active.length-1-map.active.indexOf(site)),columns=[];for(const v of map.columns){const out=v.map(z=>[...z]);for(let row=0;row<v.length;row++)if(!(row&stride)){out[row]=add(mul(matrix[0][0],v[row]),mul(matrix[0][1],v[row+stride]));out[row+stride]=add(mul(matrix[1][0],v[row]),mul(matrix[1][1],v[row+stride]));}columns.push(out);}return {...map,columns};}
/** Execute a physical Clifford by independent elementary matrices. */
function gate(map,e){if(e.type==='cz'){const a=2**(map.active.length-1-map.active.indexOf(e.site)),b=2**(map.active.length-1-map.active.indexOf(e.other));return {...map,columns:map.columns.map(v=>v.map((z,i)=>(i&a)&&(i&b)?[-z[0],-z[1]]:[...z]))};}
  const q=Math.SQRT1_2,Z=[0,0],O=[1,0],N=[-1,0],matrices={h:[[[q,0],[q,0]],[[q,0],[-q,0]]],s:[[O,Z],[Z,[0,1]]],x:[[Z,O],[O,Z]],y:[[Z,[0,-1]],[[0,1],Z]],z:[[O,Z],[Z,N]]};return local(map,e.site,matrices[e.type]);}
/** Contract an actual one-qubit measurement bra and retain its scalar probability. */
function project(map,e){const pos=map.active.indexOf(e.site),n=map.active.length,columns=[];
  for(const v of map.columns){const out=[];for(let row=0;row<2**(n-1);row++){const a=v[insert(row,n-1,pos,0)],b=v[insert(row,n-1,pos,1)];if(e.basis==='Z')out.push([...(e.bit?b:a)]);else{const factor=e.basis==='X'?[e.bit?-1:1,0]:[0,e.bit?1:-1],sum=add(a,mul(factor,b));out.push([sum[0]*Math.SQRT1_2,sum[1]*Math.SQRT1_2]);}}columns.push(out);}return {active:map.active.filter(i=>i!==e.site),columns};}
/** Apply a signed Pauli with an independent bit-index and complex-phase routine. */
function pauli(map,row){const columns=[];for(const v of map.columns){const out=Array.from({length:v.length},()=>[0,0]);for(let i=0;i<v.length;i++){let j=i,z=[row.sign*v[i][0],row.sign*v[i][1]];for(let p=0;p<map.active.length;p++){const axis=row.word[map.active[p]],mask=2**(map.active.length-1-p),bit=Boolean(i&mask);if(axis==='X'||axis==='Y')j^=mask;if(axis==='Z'&&bit)z=[-z[0],-z[1]];if(axis==='Y')z=mul(z,[0,bit?-1:1]);}out[j]=z;}columns.push(out);}return {...map,columns};}
/** Execute a rotation only in this bounded verification lane. */
function rotate(map,r){const p=pauli(map,r),c=Math.cos(r.turns*Math.PI/8),s=Math.sin(r.turns*Math.PI/8);return {...map,columns:map.columns.map((v,j)=>v.map((z,i)=>[c*z[0]+s*p.columns[j][i][1],c*z[1]-s*p.columns[j][i][0]]))};}
/** Replay physical history; scaffold mode omits only explicit T preparations. */
export function replay(state,scaffold=false){let map=initial(state.level.inputs);for(const e of state.events){if(e.type==='prepare')map=plus(map,e.site);else if(e.type==='t'&&!scaffold){const c=Math.cos(Math.PI/8),s=Math.sin(Math.PI/8);map=local(map,e.site,[[[c,-s],[0,0]],[[0,0],[c,s]]]);}else if(['cz','h','s','x','y','z'].includes(e.type))map=gate(map,e);else if(e.type==='measure')map=project(map,e);}return map;}
/** Compute the full input-space Gram matrix, not just a chosen state's norm. */
export function gram(map){const out=[];for(const a of map.columns){const row=[];for(const b of map.columns){let r=0,i=0;for(let j=0;j<a.length;j++){r+=a[j][0]*b[j][0]+a[j][1]*b[j][1];i+=a[j][0]*b[j][1]-a[j][1]*b[j][0];}row.push([r,i]);}out.push(row);}return out;}
/** Compare the new symbolic normal form to every input column of device replay.
 * Both sides of the Clifford are checked. A single global phase is fitted for
 * the entire map, never a separate phase for each logical input column.
 */
export function verifyNormalForm(state){if(state.status==='lost')return {passed:true,skipped:'logical-loss has no sampled branch'};const record=circuitNormalForm(normalForm(state).current),actual=replay(state),sites=record.lift.sites,k=record.lift.inputs;
  /** Construct the square-lift representation with its explicit plus ancillas. */
  function expected(before){let map=initial(sites.slice(0,k));for(const site of sites.slice(k))map=plus(map,site);if(before)for(const r of record.before)map=rotate(map,r);for(const g of record.lift.gates)map=gate(map,g);if(!before)for(const r of record.after)map=rotate(map,r);map=pauli(map,{word:record.frame.word,sign:1});return {...map,columns:map.columns.map(v=>v.map(z=>z.map(a=>a*record.amplitude)))};}
  /** Fit one common phase and report error relative to the branch amplitude. */
  function error(map){let overlap=[0,0];for(let c=0;c<actual.columns.length;c++)for(let i=0;i<actual.columns[c].length;i++)overlap=add(overlap,mul([map.columns[c][i][0],-map.columns[c][i][1]],actual.columns[c][i]));const norm=Math.hypot(...overlap),phase=overlap.map(x=>x/norm);let maximum=0;for(let c=0;c<actual.columns.length;c++)for(let i=0;i<actual.columns[c].length;i++){const z=mul(phase,map.columns[c][i]),a=actual.columns[c][i];maximum=Math.max(maximum,Math.hypot(z[0]-a[0],z[1]-a[1])/record.amplitude);}return maximum;}
  const afterError=error(expected(false)),beforeError=error(expected(true));return {passed:Number.isFinite(afterError)&&Number.isFinite(beforeError)&&Math.max(afterError,beforeError)<1e-9,afterError,beforeError,inputColumns:actual.columns.length,phaseConvention:'one global phase shared by every input column'};
}
/** Compare device replay, symbolic PRS replay and the complete branch effect. */
export function verifyState(state){const actual=replay(state),base=replay(state,true);let expected=base;for(const r of state.rotations)expected=rotate(expected,r);let error=0;for(let j=0;j<actual.columns.length;j++)for(let i=0;i<actual.columns[j].length;i++)for(let c=0;c<2;c++)error=Math.max(error,Math.abs(actual.columns[j][i][c]-expected.columns[j][i][c]));
  const effect=gram(actual),p=effect[0][0][0];let gramError=0;for(let i=0;i<effect.length;i++)for(let j=0;j<effect.length;j++)gramError=Math.max(gramError,Math.hypot(effect[i][j][0]-(i===j?p:0),effect[i][j][1]));
  let extractionError=0;if(state.extraction){let extracted=base;for(const r of state.extraction)extracted=rotate(extracted,{...r,word:r.physicalWord});for(let j=0;j<actual.columns.length;j++)for(let i=0;i<actual.columns[j].length;i++)for(let c=0;c<2;c++)extractionError=Math.max(extractionError,Math.abs(actual.columns[j][i][c]-extracted.columns[j][i][c]));}
  const scale=Math.sqrt(p);error/=scale;gramError/=p;extractionError/=scale;
  const normal=verifyNormalForm(state);
  return {passed:Number.isFinite(error)&&error<1e-9&&gramError<1e-9&&extractionError<1e-9&&p>0&&normal.passed,mapError:error,gramError,extractionError,normalForm:normal,branchProbability:p,inputColumns:actual.columns.length,errorConvention:'relative to branch amplitude / probability'};
}
