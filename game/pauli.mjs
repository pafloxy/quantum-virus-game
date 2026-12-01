/** Signed Hermitian Pauli algebra for the bounded snake ledger.
 * Usage: multiply({word:'XZ',sign:1},{word:'ZX',sign:1}) gives +YY.
 * The exact phase and CZ conventions follow the existing grid duel module.
 */
const B={I:[0,0],X:[1,0],Y:[1,1],Z:[0,1]};
const T={II:['I',0],IX:['X',0],IY:['Y',0],IZ:['Z',0],XI:['X',0],XX:['I',0],XY:['Z',1],XZ:['Y',3],YI:['Y',0],YX:['Z',3],YY:['I',0],YZ:['X',1],ZI:['Z',0],ZX:['Y',1],ZY:['X',3],ZZ:['I',0]};
/** Create a one-site word without packing board indices into machine bits. */
export function siteWord(size,site,axis){return 'I'.repeat(site)+axis+'I'.repeat(size-site-1);}
/** Return the symplectic anticommutation parity. */
export function anti(a,b){let p=0;for(let i=0;i<a.length;i++){const [x,z]=B[a[i]],[u,v]=B[b[i]];p^=(x&v)^(z&u);}return Boolean(p);}
/** Multiply commuting signed rows, rejecting an imaginary result. */
export function multiply(a,b){let p=a.sign*b.sign<0?2:0,w='';for(let i=0;i<a.word.length;i++){const [c,q]=T[a.word[i]+b.word[i]];w+=c;p+=q;}p%=4;if(p%2)throw new Error('Non-Hermitian Pauli product.');return {word:w,sign:p===0?1:-1};}
/** Enumerate the small signed stabilizer group, including the identity. */
export function group(reg){let rows=[{word:'I'.repeat(reg.size),sign:1,mask:0}];for(let j=0;j<reg.stabilizers.length;j++){const old=[...rows];for(const s of old)rows.push({...multiply(s,reg.stabilizers[j]),mask:s.mask+2**j});}return rows;}
/** Test membership with exact signs in the current reference stabilizer group. */
export function member(reg,row){return group(reg).find(s=>s.word===row.word&&s.sign===row.sign)||null;}
/** Classify a reference-code projector without assuming the input state. */
export function analyze(reg,word){const pivot=reg.stabilizers.findIndex(s=>anti(s.word,word));if(pivot>=0)return {safe:true,kind:'random',pivot,probabilities:[.5,.5]};const s=group(reg).find(s=>s.word===word);return s?{safe:true,kind:'fixed',pivot:-1,probabilities:s.sign===1?[1,0]:[0,1]}:{safe:false,kind:'logical'};}
/** Conjugate a signed row by one Clifford, preserving every Y/CZ sign. */
export function conjugate(row,gate){const a=[...row.word];let sign=row.sign;const i=gate.site;
  if(gate.type==='cz'){const j=gate.other,[x,z]=B[a[i]],[u,v]=B[a[j]];if(x&&u&&(z^v))sign*=-1;a[i]=['I','Z','X','Y'][2*x+(z^u)];a[j]=['I','Z','X','Y'][2*u+(v^x)];}
  else if(gate.type==='h'){if(a[i]==='Y')sign*=-1;a[i]=({I:'I',X:'Z',Y:'Y',Z:'X'})[a[i]];}
  else if(gate.type==='s'){if(a[i]==='Y')sign*=-1;a[i]=({I:'I',X:'Y',Y:'X',Z:'Z'})[a[i]];}
  else if('xyz'.includes(gate.type)){if(anti(siteWord(regSize(row),i,gate.type.toUpperCase()),row.word))sign*=-1;}
  else throw new Error('Unknown Clifford gate.');return {...row,word:a.join(''),sign};
}
/** Return a row's physical board size. */
function regSize(row){return row.word.length;}
/** Conjugate the complete reference code and input coordinates. */
export function gateRegister(reg,gate){const next=structuredClone(reg);next.stabilizers=reg.stabilizers.map(s=>conjugate(s,gate));next.logical=reg.logical.map(pair=>({X:conjugate(pair.X,gate),Z:conjugate(pair.Z,gate)}));return next;}
/** Contract one certified Pauli measurement and remove its physical wire. */
export function consume(reg,site,basis,bit){const word=siteWord(reg.size,site,basis),check=analyze(reg,word);if(!check.safe||!check.probabilities[bit])throw new Error('Invalid reference branch.');const pivot=check.kind==='random'?reg.stabilizers[check.pivot]:null;
  /** Update a surviving row with the anticommuting reference pivot if needed. */
  function update(row){return pivot&&anti(row.word,word)?multiply(row,pivot):{...row};}
  /** Replace the measured factor by its actual scalar eigenvalue. */
  function erase(row){const axes=[...row.word];let sign=row.sign;if(axes[site]===basis)sign*=bit?-1:1;else if(axes[site]!=='I')throw new Error('Uncontracted measured Pauli factor.');axes[site]='I';return {...row,word:axes.join(''),sign};}
  const next=structuredClone(reg);next.active=reg.active.filter(i=>i!==site);next.logical=reg.logical.map(pair=>({X:erase(update(pair.X)),Z:erase(update(pair.Z))}));
  next.stabilizers=reg.stabilizers.map((s,j)=>erase(j===check.pivot&&pivot?{word,sign:bit?-1:1}:update(s))).filter(s=>/[^I]/.test(s.word));return next;
}
/** Find an equivalent representative contained in the designated output region. */
export function onOutputs(reg,row,outputs){const allowed=new Set(outputs);for(const s of group(reg)){if(anti(row.word,s.word))continue;const p=multiply(row,s);if([...p.word].every((c,i)=>c==='I'||allowed.has(i)))return {...p,witness:s};}return null;}
/** Return whether every original logical axis is recoverable on the outputs. */
export function delivered(reg,outputs){return reg.logical.every(pair=>['X','Z'].every(axis=>onOutputs(reg,pair[axis],outputs)));}
