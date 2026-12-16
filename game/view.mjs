/** Shared pure SVG/HTML views driven only by committed events and signed rows. */
import {inspect,coordinate,adjacent} from './engine.mjs';
import {decoderControls} from './feedforward.mjs';
/** Escape text inserted into markup. */
export function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
/** Identify a stored measurement by location and, on reused sites, occurrence. */
export function measurementLabel(s,index){const b=s.tape[index],same=s.tape.filter(x=>x.site===b.site),occurrence=s.tape.slice(0,index+1).filter(x=>x.site===b.site).length,coord=coordinate(b.site,s.level);return {coord,occurrence,repeated:same.length>1,tex:`m_{${coord}}${same.length>1?'^{('+occurrence+')}':''}`,text:`m_(${coord})${same.length>1?'^('+occurrence+')':''}`};}
/** Native mathematical outcome index, reusable in the record and tracking panel. */
export function measurementMath(s,index){const l=measurementLabel(s,index),[x,y]=l.coord.split(','),sub=`<msub><mi>m</mi><mrow><mn>${x}</mn><mo>,</mo><mn>${y}</mn></mrow></msub>`;return l.repeated?`<msup>${sub}<mrow><mo>(</mo><mn>${l.occurrence}</mn><mo>)</mo></mrow></msup>`:sub;}
/** SVG index typography with a real lowered coordinate and optional superscript. */
function measurementSvg(s,index,x,y){const l=measurementLabel(s,index);return `<text class="measurement-index" x="${x}" y="${y}">m<tspan baseline-shift="sub" font-size="8">${l.coord}</tspan>${l.repeated?`<tspan baseline-shift="super" font-size="7">(${l.occurrence})</tspan>`:''}</text>`;}
/** Typeset an affine control using physical measurement names, not hidden bits. */
export function controlMath(s,control){return [...(control.constant?['<mn>1</mn>']:[]),...control.terms.map(i=>measurementMath(s,i))].join('<mo>⊕</mo>')||'<mn>0</mn>';}
/** Draw a paired classical bus pickup with an arrow into a quantum gate. */
export function controlPipeSvg(control,x,gateBottom,busY){return `<g class="classical-control${control.value?'':' control-idle'}" data-control-terms="${control.terms.join(',')}" data-control-value="${control.value}" data-control-constant="${control.constant??0}"><path class="control-pipe" d="M${x-2},${busY}V${gateBottom+9}M${x+2},${busY}V${gateBottom+9}"/><path class="control-head" d="M${x-6},${gateBottom+10}L${x},${gateBottom+1}L${x+6},${gateBottom+10}"/><circle class="control-tap" cx="${x}" cy="${busY}" r="4"/></g>`;}
/** Render the explicit parity and branch value beneath a classical control bus. */
export function controlLegendSvg(s,control,x,y,width){return `<foreignObject class="control-expression" x="${x}" y="${y}" width="${width}" height="29"><div xmlns="http://www.w3.org/1999/xhtml"><math xmlns="http://www.w3.org/1998/Math/MathML"><msub><mi>${control.type.toUpperCase()}</mi><mtext>${coordinate(control.site,s.level)}</mtext></msub><mo>⇐</mo><mrow>${controlMath(s,control)}</mrow><mo>=</mo><mn>${control.value}</mn></math><span>${control.value?'apply':'skip'}</span></div></foreignObject>`;}
/** Render a Pauli rotation with native mathematical typography and LaTeX source. */
export function rotationMath(r){const p=r.word,sign=r.sign<0?'-':'',identity=!/[^I]/.test(p);return `<span class="rotation" data-latex-source="\\rot{${esc(p)}}{${sign}\\pi/4}"><small>${esc(r.id)}${identity?' · GLOBAL PHASE':''}</small><math xmlns="http://www.w3.org/1998/Math/MathML"><msub><mi>R</mi><mtext>${esc(p)}</mtext></msub><mo>(</mo>${sign?'<mo>−</mo>':''}<mfrac><mi>π</mi><mn>4</mn></mfrac><mo>)</mo></math></span>`;}
export {resourceOverlay,displayModel} from './display-model.mjs?rev=1612260149';
import {displayModel,jointBridges} from './display-model.mjs?rev=1612260149';
/** Paint faint dots, live lights, consumed outcomes and a whole-region aura.
 * Usage: boardSvg(game, selectedSites, {coordinates:false, resources:false}).
 * An explicit options.model is a display fixture for large visual previews;
 * it supplies no quantum-state validation or change to the engine live limit.
 */
export function boardSvg(s,selected=[],options={}){
  const {rows,cols}=s.level,w=cols*112+32,h=rows*112+20,model=options.model??displayModel(s),support=new Set(model.pulseSites),live=new Set(model.liveSites),chosen=new Set(selected),foods=new Set(s.rotations.filter(r=>r.kind==='food'&&!r.collected&&live.has(r.origin)).map(r=>r.origin));
  const plus=new Set(model.plusSites);const links=new Map(model.edges.map(e=>[[e.site,e.other].sort((a,b)=>a-b).join(':'),e]));let edges='',tiles='',labels='',cloud='',steady='';
  for(let site=0;site<rows*cols;site++){
    const x=72+site%cols*112,y=62+Math.floor(site/cols)*112;
    for(const other of [site%cols<cols-1?site+1:-1,site<(rows-1)*cols?site+cols:-1])if(other>=0){
      const ox=72+other%cols*112,oy=62+Math.floor(other/cols)*112,link=links.get([site,other].sort((a,b)=>a-b).join(':'));
      edges+=`<g data-edge="${site}" data-other="${other}" role="button" tabindex="0" aria-label="Select CZ pair (${coordinate(site,s.level)}) and (${coordinate(other,s.level)})"><title>${link?'Applied CZ on these surviving wires':'Select neighbouring sites for CZ'}</title><path class="rail ${link?(link.given?'given-link':'built-link'):''}" d="M${x},${y}L${ox},${oy}"/><rect class="edge-hit" x="${Math.min(x,ox)+(x===ox?-16:27)}" y="${Math.min(y,oy)+(y===oy?-16:27)}" width="${x===ox?32:58}" height="${y===oy?32:58}"/></g>`;
      if(!s.level.jointAura&&link&&support.has(site)&&support.has(other))cloud+=`<path d="M${x},${y}L${ox},${oy}"/>`;
    }
    const blocked=s.level.walls.includes(site),out=s.level.outputs.indexOf(site),input=s.level.inputs.indexOf(site),outcome=model.outcomes[site],trace=!live.has(site)&&outcome;
    tiles+=`<g data-site="${site}" data-live="${live.has(site)}" data-pulsing="${support.has(site)}" role="button" tabindex="0" aria-pressed="${chosen.has(site)}" aria-label="Site (${coordinate(site,s.level)}): ${blocked?'blocked':live.has(site)?'live':trace&&s.level.singleUse?'measured, retired':'empty'}"><title>${coordinate(site,s.level)}${trace?` · measured ${outcome.basis}, bit ${outcome.bit}`:''}</title><circle class="site-hit" cx="${x}" cy="${y}" r="25"/>${out>=0?`<circle class="exit-ring" cx="${x}" cy="${y}" r="22"/>`:''}${blocked?`<path class="blocked-site" d="M${x-5},${y-5}l10,10m0,-10l-10,10"/>`:trace||plus.has(site)?'':`<circle class="site-dot ${live.has(site)?'is-live':'is-idle'}" cx="${x}" cy="${y}" r="${live.has(site)?11:5}"/>`}</g>`;
    if(live.has(site))steady+=`<circle class="live-glow" cx="${x}" cy="${y}" r="17"/>`;
    labels+=`<g class="labels"><text class="coordinate" x="${x}" y="${y-32}"${options.coordinates===false?' hidden':''}>(${coordinate(site,s.level)})</text>${input>=0||out>=0?`<text class="port-label ${out>=0?'output-port':''}" x="${x}" y="${y+40}">${out>=0?'OUT '+(out+1):'IN '+(input+1)}</text>`:''}${plus.has(site)?`<text class="prepared-plus" data-plus-site="${site}" x="${x}" y="${y+9}">+</text>`:''}${foods.has(site)?`<text class="food-marker" x="${x}" y="${y+7}">T</text>`:''}${trace?`<circle class="measurement-ring" cx="${x}" cy="${y}" r="19"/><text class="measurement-trace" data-outcome="${outcome.bit}" x="${x}" y="${y+7}">${outcome.bit?'−':'+'}</text>`:''}${chosen.has(site)?`<circle class="selected" cx="${x}" cy="${y}" r="27"/>`:''}</g>`;
    if(support.has(site))cloud+=`<circle class="aura-cell" data-aura-site="${site}" cx="${x}" cy="${y}" r="37"/>`;
  }
  // Soft shared field only. It does not contribute a CZ to the device history.
  const point = ([x,y]) => [72+x*112,62+y*112].join(',');
  for(const {from,control,to} of jointBridges(s,model)){
    cloud+=`<path data-joint-aura="true" d="M${point(from)}Q${point(control)} ${point(to)}"/>`;
  }
  // Follow each input through the turns. These dashed trails are history, never CZ edges.
  const trails=[],heads=[];
  for(const [lane,path] of (options.walk?.paths??[]).entries()){
    const color=['#79f3cd','#ffb26c'][lane];
    const points=path.map(q=>[72+q%cols*112,62+Math.floor(q/cols)*112]);
    const [x,y]=points.at(-1);
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1], [c,d]=points[i];
      trails.push(`<path d="M${a+(c-a)*.22} ${b+(d-b)*.22}L${a+(c-a)*.78} ${b+(d-b)*.78}" stroke="${color}" stroke-width="4" opacity=".45" stroke-dasharray="7 8" pointer-events="none"/>`);
    }
    heads.push(`<g pointer-events="none" data-lane="${lane}"><circle cx="${x}" cy="${y}" r="18" fill="${color}"/><text x="${x}" y="${y+7}" fill="#151225" font-size="21" font-weight="bold" text-anchor="middle">${'AB'[lane]}</text></g>`);
  }
  const indices=`<g class="grid-indices" aria-label="Grid index: x is row, y is column"><text class="grid-axis-key" x="25" y="21">x/y</text>${Array.from({length:cols},(_,j)=>`<text x="${72+j*112}" y="21">${j+1}</text>`).join('')}${Array.from({length:rows},(_,j)=>`<text x="25" y="${67+j*112}">${j+1}</text>`).join('')}</g>`;
  const fragment=s.level.fragment,frame=fragment?`<rect class="fragment-boundary" x="${72+Math.min(...fragment.sites.map(i=>i%cols))*112-48}" y="${62+Math.min(...fragment.sites.map(i=>Math.floor(i/cols)))*112-51}" width="${(Math.max(...fragment.sites.map(i=>i%cols))-Math.min(...fragment.sites.map(i=>i%cols)))*112+96}" height="${(Math.max(...fragment.sites.map(i=>Math.floor(i/cols)))-Math.min(...fragment.sites.map(i=>Math.floor(i/cols))))*112+103}"${options.resources===false?' hidden':''}/>`:'';
  return `<svg class="board-svg" data-joint="${Boolean(s.level.jointAura)}" viewBox="0 0 ${w} ${h}" style="--ratio:${w/h};--min-width:${cols*68+20}px" role="group" aria-label="${rows} by ${cols} transport lattice"><defs><filter id="goo" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="7"/><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 20 -7"/></filter><filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="11"/></filter></defs>${indices}${frame}${edges}${trails.join('')}<g class="steady-glows" aria-hidden="true" filter="url(#soft)">${steady}</g><g id="tiles">${tiles}</g><g class="aura-overlay" aria-hidden="true"><g class="halo" filter="url(#soft)">${cloud}</g><g class="aura" filter="url(#goo)">${cloud}</g></g>${labels}${heads.join('')}</svg>`;
}
/** Build physical wire lifetimes and assign one immutable classical bit per measurement. */
export function circuitModel(s){const wires=[],live=new Map(),columns=[],classical=[],controls=decoderControls(s),byEvent=new Map(controls.map(c=>[c.event,c]));
  for(const e of s.events){if(['input','prepare'].includes(e.type)){const row=wires.length;wires.push({site:e.site,birth:columns.length,end:null});live.set(e.site,row);columns.push({...e,rows:[row]});}
    else if(['cz','t','measure','h','s','x','y','z','logical-loss'].includes(e.type)){const rows=[live.get(e.site)];if(e.type==='cz')rows.push(live.get(e.other));const column={...e,rows,...(byEvent.has(e.id)?{control:byEvent.get(e.id)}:{})};if(e.type==='measure'){column.classicalIndex=classical.length;classical.push({index:classical.length,site:e.site,bit:e.bit,basis:e.basis,column:columns.length,row:rows[0],event:e.id});wires[rows[0]].end=columns.length;live.delete(e.site);}columns.push(column);}
    else if(e.type==='decode-rejected')columns.push({...e,rows:[]});
  }return {wires,columns,classical,controls};
}
/** Render quantum lifetimes plus Qiskit-style bundled classical bus and store arrows.
 * Bus indices are zero based; physical grid coordinates remain one based.
 * Classical values annotate this recorded branch, rather than simulated counts.
 */
export function circuitSvg(s){const m=circuitModel(s),width=Math.max(420,m.columns.length*63+85),busY=66+m.wires.length*48,height=Math.max(150,busY+80);let wires='',stores='',gates='',feedback='';
  for(let row=0;row<m.wires.length;row++){const wire=m.wires[row],y=54+row*48,start=85+wire.birth*63,end=wire.end===null?width-12:85+wire.end*63;wires+=`<text x="6" y="${y+4}" class="wire-label">(${coordinate(wire.site,s.level)})</text><path class="wire" d="M${start},${y}H${end}"/>`;}
  let bus=`<g class="classical-bus" aria-label="Classical register c contains ${m.classical.length} stored bits"><text x="6" y="${busY+4}">c:</text><path d="M65,${busY-2}H${width-12}M65,${busY+2}H${width-12}"/><path d="M68,${busY+8}l12,-16"/><text x="73" y="${busY-14}" class="bus-count">${m.classical.length}</text></g>`;
  for(let col=0;col<m.columns.length;col++){const e=m.columns[col],x=85+col*63;gates+=`<text x="${x}" y="15" class="time-label">${e.free?'GIVEN':e.decoder?'DECODE':col+1}</text>`;
    if(e.type==='decode-rejected'){gates+=`<text x="${x}" y="34" class="rejected">TRY</text>`;continue;}
    if(e.control){const c=e.control;feedback+=controlPipeSvg(c,x,54+e.rows[0]*48+17,busY);feedback+=`<text class="control-value" x="${x+9}" y="${busY-11}">= ${c.value}</text>`;for(const i of c.terms)feedback+=`<circle class="control-source" data-source-index="${i}" cx="${85+m.classical[i].column*63}" cy="${busY}" r="4"/>`;}
    if(e.type==='cz')gates+=`<path class="cz-link" d="M${x},${54+e.rows[0]*48}V${54+e.rows[1]*48}"/>`;
    for(const row of e.rows){const y=54+row*48,label=({input:'?',prepare:'+',cz:'CZ',t:'T',measure:'M'+(e.basis??''),'logical-loss':'M!'})[e.type]??e.type.toUpperCase();gates+=`<g class="gate ${e.type==='measure'?'measurement':e.type==='t'?'magic':e.decoder?'decoder':''}"><title>${esc(e.type)} (${coordinate(e.site,s.level)})${e.bit!==undefined?', stored in c['+e.classicalIndex+'] = '+e.bit:''}</title><rect x="${x-20}" y="${y-17}" width="40" height="34" rx="2"/><text x="${x}" y="${y+4}">${esc(label)}</text></g>`;
      if(e.type==='measure')stores+=`<g class="classical-store" data-classical-index="${e.classicalIndex}" data-classical-bit="${e.bit}" data-record-site="${e.site}" aria-label="${measurementLabel(s,e.classicalIndex).text} = ${e.bit}, c[${e.classicalIndex}]"><path class="store-arrow" d="M${x-2},${y+17}V${busY-10}M${x+2},${y+17}V${busY-10}"/><path class="store-head" d="M${x-6},${busY-12}l6,10l6,-10Z"/><text class="bus-index" x="${x+10}" y="${busY-11}">${e.classicalIndex}</text><rect class="stored-value-box" x="${x-12}" y="${busY+9}" width="24" height="22"/><text class="stored-value" x="${x}" y="${busY+24}">${e.bit}</text>${measurementSvg(s,e.classicalIndex,x,busY+51)}</g>`;
    }
  }return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Committed circuit with ${m.wires.length} physical wire lifetimes, ${m.classical.length} classical bits and ${m.controls.length} classical correction controls">${wires}${bus}${stores}${feedback}${gates}</svg>`;
}
/** Keep a compact classical bus visible below the scrollable circuit viewport. */
export function circuitRegisterSvg(s){const m=circuitModel(s),width=Math.max(320,105+88*m.classical.length);let cells='';for(const b of m.classical){const x=124+b.index*88;cells+=`<g class="classical-store" data-classical-index="${b.index}" data-classical-bit="${b.bit}" data-record-site="${b.site}"><title>c[${b.index}] = ${measurementLabel(s,b.index).text} = ${b.bit}</title>${measurementSvg(s,b.index,x,16)}<rect class="stored-value-box" x="${x-13}" y="26" width="26" height="25"/><text class="stored-value" x="${x}" y="44">${b.bit}</text><text class="bus-index" x="${x}" y="70">c[${b.index}]</text></g>`;}return `<svg class="circuit-register-svg" width="${width}" height="84" role="img" aria-label="Stored classical register indexed by measurement coordinates, ${m.classical.length} bits"><g class="classical-bus"><text x="10" y="42">c:</text><path d="M52,36H${width-8}M52,40H${width-8}M60,47l12,-18"/><text class="bus-count" x="61" y="24">${m.classical.length}</text></g>${cells}${m.classical.length?'':'<text class="wire-label" x="100" y="42">No stored bits yet</text>'}</svg>${m.controls.length?`<div class="control-key" aria-label="Applied classical correction parities">${m.controls.map(c=>`<div><math xmlns="http://www.w3.org/1998/Math/MathML"><msub><mi>${c.type.toUpperCase()}</mi><mtext>${coordinate(c.site,s.level)}</mtext></msub><mo>⇐</mo><mrow>${controlMath(s,c)}</mrow><mo>=</mo><mn>${c.value}</mn></math><span>APPLIED</span></div>`).join('')}</div>`:''}`;}
/** Format a signed row over the physical live-site order for the ledger. */
export function rowText(row,active){return (row.sign<0?'-':'+')+active.map(i=>row.word[i]).join('');}

/** Render the persistent classical outcome record with physical coordinate indices.
 * Repeated measurements at one location gain occurrence superscripts; preparation
 * never erases previously recorded classical information. Usage: classicalRegister(s).
 */
export function classicalRegister(s){
  if(!s.tape.length)return '<span class="register-empty">No outcomes yet.</span>';
  return s.tape.map((b,j)=>{const l=measurementLabel(s,j);return `<span class="classical-cell" data-measurement="${j+1}" data-record-site="${b.site}" data-record-bit="${b.bit}" title="${b.basis} measurement at (${l.coord}), occurrence ${l.occurrence}" aria-label="${l.text} equals ${b.bit}"><math xmlns="http://www.w3.org/1998/Math/MathML" data-latex-source="${l.tex}=${b.bit}">${measurementMath(s,j)}<mo>=</mo><mn>${b.bit}</mn></math></span>`;}).join('');
}
