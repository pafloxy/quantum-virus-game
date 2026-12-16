/** Board-first playable controller. Usage: serve this directory and open index.html.
 * A single committed symbolic state feeds the board, circuit, public record and
 * extraction desk. Dense calculations are independent verification only.
 */
import {createGame,act,decode,hintDecoder,inspect,coordinate,adjacent,retiredSite} from './engine.mjs?rev=1612260149';
import {verifyState} from './diagnostic.mjs';
import {LEVELS,levelById} from './levels.mjs?rev=1612260149';
import {createDemo,failureDemo,resourceRecoveryDemo} from './demos.mjs?rev=1612260149';
import {boardSvg,circuitSvg,circuitRegisterSvg,circuitModel,rowText,rotationMath,esc,classicalRegister} from './view.mjs?rev=1612260149';
import {normalForm} from './normal-form.mjs';
import {trackingPanel,equivalentCircuit,rotationTransport} from './tracking-view.mjs?rev=1612260149';
import {LIMITS,pairs} from './limits.mjs';
const requestedMission=new URLSearchParams(location.search).get('mission');
let level=levelById(LEVELS.some(l=>l.id===requestedMission)?requestedMission:'garden-bridge'),state=createGame(level.config),selected=[],basis='X',groupMode=false,history=[],notice='',draft=[],guide=null,match=null,timer=null,revision=0,audit=verifyState(state),motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const display={coordinates:false,circuit:true,bits:true,logical:false,resources:false,diagnostics:false,tracking:true};
let circuitMode='physical',rotationPosition='after',expandedClifford=false,trackingStep=null,trackingState=null;
let circuitState=null;
/** Synchronize the optional normal-form panel and equivalent circuit. */
function renderTracking(){if(trackingState!==state){trackingStep=null;trackingState=state;}const timeline=normalForm(state),record=trackingStep===null?timeline.current:timeline.steps[Math.min(trackingStep,timeline.steps.length-1)];$('tracking-content').innerHTML=trackingPanel(state,timeline,trackingStep);const trail=$('tracking-content').querySelector('.tracking-timeline'),chosen=trail.querySelector('[aria-pressed="true"]');trail.scrollLeft=Math.max(0,chosen.offsetLeft-trail.offsetLeft-trail.clientWidth+chosen.offsetWidth+10);$('normal-circuit').innerHTML=equivalentCircuit(state,record,rotationPosition,expandedClifford);$('rotation-transport').innerHTML=rotationTransport(state,record);$('circuit').hidden=circuitMode!=='physical';$('normal-circuit-wrap').hidden=circuitMode==='physical';document.querySelectorAll('[data-circuit-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.circuitMode===circuitMode)));document.querySelectorAll('[data-rotation-position]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rotationPosition===rotationPosition)));$('expand-clifford').checked=expandedClifford;$('normal-record-caption').textContent=trackingStep===null?'CURRENT LIVE MAP':`INSPECTING STEP ${trackingStep} · BOARD STAYS LIVE`;$('tracking-panel').dataset.revision=revision;$('normal-circuit').dataset.revision=revision;}
/** Change a representation or inspect history without committing any operation. */
function trackingClick(e){const mode=e.target.closest('[data-circuit-mode]'),position=e.target.closest('[data-rotation-position]'),step=e.target.closest('[data-track-step]');if(mode)circuitMode=mode.dataset.circuitMode;else if(position)rotationPosition=position.dataset.rotationPosition;else if(step)trackingStep=Number(step.dataset.trackStep);else if(e.target.closest('[data-track-live]'))trackingStep=null;else if(e.target.closest('[data-hide-tracking]')){display.tracking=false;applyDisplay();return;}else return;renderTracking();}
/** Expand the Clifford block into elementary gates in the equivalent circuit. */
function expandClifford(e){expandedClifford=e.target.checked;renderTracking();}
/** Apply display preferences without changing the game, its history or drafts. */
function applyDisplay(){for(const [key,value] of Object.entries(display)){document.body.dataset['show'+key[0].toUpperCase()+key.slice(1)]=String(value);document.querySelector(`[data-display="${key}"]`).checked=value;}const audience=Object.entries(display).every(([key,value])=>value===(key==='circuit'||key==='bits'));const explorer=Object.values(display).every(Boolean);$('view-label').textContent=audience?'AUDIENCE VIEW':explorer?'EXPLORER VIEW':'CUSTOM VIEW';$('audience-view').setAttribute('aria-pressed',String(audience));$('explorer-view').setAttribute('aria-pressed',String(explorer));}
/** Change one optional layer while retaining the current game position. */
function displayChange(e){const key=e.target.dataset.display;if(!Object.hasOwn(display,key))return;display[key]=e.target.checked;render();}
/** Restore the small teaching display with the circuit still available. */
function audienceView(){for(const key of Object.keys(display))display[key]=key==='circuit'||key==='bits';render();}
/** Reveal inspection layers for development or a detailed explanation. */
function explorerView(){for(const key of Object.keys(display))display[key]=true;render();}
/** Retrieve a fixed interface element. */
const $=id=>document.getElementById(id);
/** Save the in-memory match, without recursive undo-history snapshots. */
function snapshot(){return {state:structuredClone(state),selected:[...selected],basis,groupMode,draft:structuredClone(draft),notice,audit};}
/** Restore a previous physical position and all unfinished UI drafts. */
function restore(saved){({state,selected,basis,groupMode,draft,notice,audit}=structuredClone(saved));}
/** Verify a candidate in the separate diagnostic before committing it to the view. */
function commit(operation){if(guide)return;try{const next=operation(state);const checked=next.status==='lost'?null:verifyState(next);if(checked&&!checked.passed)throw new Error('Independent branch replay failed; the proposed move was not committed.');history.push(snapshot());state=next;audit=checked;selected=[];draft=[];notice='';revision++;render();}catch(error){notice=error.message;renderCard();$('message').textContent=notice;}}
/** Render the selected-site command card without changing quantum state. */
function renderCard(){let body='',actions='';$('card-mode').textContent=guide?'SCRIPTED DEMO':state.status==='ready'?'EXTRACTION READY':'DEVICE COMMAND';
  if(guide){const last=[...state.events].reverse().find(e=>['cz','measure','prepare','decoded','logical-loss'].includes(e.type));const title=state.status==='won'?'Delivered and decoded':state.status==='lost'?'Logical information read':last?.type==='measure'?`${last.basis} measurement: ${last.bit?'−':'+'}`:last?.type==='cz'?'CZ applied':'Prepared to begin';body=`<h1>${title}</h1><p>${state.status==='lost'?esc(state.message):last?.type==='measure'?'The physical qubit is removed. Its bit remains in the classical register.':state.status==='won'?'The complete input has reached the extraction station.':'Watch the live region change as the recorded moves are applied.'}</p>`;}
  else if(state.status==='won'){body='<h1>Extracted.</h1><p>The accepted decoder is applied. The exit desk shows the resulting logical rotation sequence.</p>';}
  else if(['lost','resource-lost'].includes(state.status)){body='<h1>Try another route.</h1><p>'+esc(state.message)+'</p>';actions='<button data-command="undo">UNDO LAST MOVE</button>';}
  else if(!selected.length){body='<h1>Choose a site or an edge</h1><p>Click an empty site for plus preparation, a live qubit for measurement, or a pair of neighbours for CZ.</p><p>Grow ahead. Measure behind. Every physical live qubit uses a memory slot.</p>';}
  else if(selected.length===2){const [a,b]=selected,valid=state.register.active.includes(a)&&state.register.active.includes(b)&&adjacent(a,b,state.level)&&state.remaining.cz>0;body=`<h1>Join these neighbours</h1><p>(${coordinate(a,state.level)}) + (${coordinate(b,state.level)})</p><p>One CZ token. Both qubits remain live.</p>${!valid?'<p class="warning">Prepare both sites and check adjacency / remaining CZ tokens.</p>':''}`;actions=`<button class="primary" data-command="cz" ${valid?'':'disabled'}>APPLY CZ</button>`;}
  else if(selected.length===1&&retiredSite(state,selected[0])){body='<h1>Site retired</h1><p>This qubit was measured. Choose an unused neighbour for the next preparation.</p>';}
  else if(selected.length===1){const site=selected[0],live=state.register.active.includes(site);if(live){body=`<h1>Measure this qubit</h1><p>(${coordinate(site,state.level)}) · one projector, one public bit. The measured physical qubit is removed.</p><div class="basis">${state.level.bases.map(a=>`<button data-basis="${a}" aria-pressed="${basis===a}">${a}</button>`).join('')}</div><p class="cost">1 MEASUREMENT TOKEN · BASIS ${basis}</p>`;actions=`<button class="primary" data-command="measure" ${state.remaining.measure>0?'':'disabled'}>MEASURE ${basis}</button>`;}else{const valid=state.remaining.plus>0&&state.register.active.length<state.level.cap&&!state.level.walls.includes(site);body=`<h1>Prepare ahead</h1><p>(${coordinate(site,state.level)}) · create a plus-state qubit.</p><p class="cost">1 PLUS TOKEN · LIVE ${state.register.active.length+1}/${state.level.cap}</p>${!valid?'<p class="warning">Check the live cap, walls and remaining preparation tokens.</p>':''}`;actions=`<button class="primary" data-command="prepare" ${valid?'':'disabled'}>PREPARE +</button>`;}}
  else body='<h1>Select one site or one adjacent pair</h1><p>Single-site preparation / measurement, or two-site CZ.</p>';
  $('card-body').innerHTML=body;$('card-actions').innerHTML=actions;$('card').inert=Boolean(guide);
}
/** Show the station decoder, actual extracted PRS and bounded diagnostic status. */
function renderExtraction(){const ready=state.status==='ready';$('decoder-editor').hidden=!ready||Boolean(guide);
  $('extract-intro').textContent=state.status==='won'?state.level.mode==='food'?'The Clifford frame is decoded. These rotations are the computation contributed by your food, listed in application order.':'The reference frame is decoded. T cargo retains its original logical rotation.':ready?'Every input is at its output. Append station-only Clifford gates in application order, then check all logical axes.':'The desk opens when every input reaches its output and every required T seed has been collected.';
  $('decoder-buttons').innerHTML=state.level.outputs.map((site,j)=>`<div class="decoder-row"><span>OUT ${j+1} (${coordinate(site,state.level)})</span>${['h','s','x','y','z'].map(type=>`<button data-decode-gate="${type}" data-site="${site}">${type.toUpperCase()}</button>`).join('')}</div>`).join('')+pairs(state.level.outputs).map(([a,b])=>`<button data-decode-gate="cz" data-site="${a}" data-other="${b}">CZ · OUT ${state.level.outputs.indexOf(a)+1} + OUT ${state.level.outputs.indexOf(b)+1}</button>`).join('');
  $('decoder-draft').textContent=draft.length?draft.map(g=>g.type.toUpperCase()+'@'+(state.level.outputs.indexOf(g.site)+1)+(g.other!==undefined?'↔'+(state.level.outputs.indexOf(g.other)+1):'')).join(' → '):'IDENTITY (no gates)';
  $('extracted').innerHTML=state.extraction?state.extraction.length?'<div class="rotation-list"><p>FIRST APPLIED → LAST APPLIED</p>'+state.extraction.map(rotationMath).join('<span> → </span>')+'</div>':'<p>Identity transport: no non-Clifford rotations were collected.</p>':'';
  $('audit').textContent=audit?`Independent full-input map check: ${audit.passed?'PASS':'FAIL'} · ${audit.inputColumns} basis columns · max error ${Math.max(audit.mapError,audit.gramError,audit.extractionError).toExponential(1)}. This is a bounded numerical check.`:'Logical-loss example: no input-independent measurement bit was sampled.';
}
/** Repaint every consumer from the same committed revision. */
function render(){applyDisplay();document.body.dataset.motion=motion?'on':'off';document.body.dataset.lost=String(['lost','resource-lost'].includes(state.status));document.body.dataset.status=state.status;document.body.dataset.walk=String(guide?.id==='walk');document.body.dataset.revision=revision;if(level.id==='custom'&&!$('mission').querySelector('option[value="custom"]'))$('mission').add(new Option('Custom board','custom'));$('mission').value=level.id;
  $('mission-text').textContent=level.description.replace('mint patch','prepared patch');$('resource-summary').textContent=state.level.fragment?`${state.level.fragment.name} · ${state.level.fragment.sites.length} patch sites · supplied + ${state.level.resources.length} / CZ ${state.level.edges.length} · saved ${state.level.comparison.saved.plus} preparations and ${state.level.comparison.saved.cz} CZ tokens. All supplied qubits occupy memory.`:'Supply your own route. Every live qubit occupies one memory slot.';$('status').textContent=({playing:'CARRY THE INPUT',ready:'DECODE AT EXIT',won:'EXTRACTED',lost:'LOGICAL INPUT READ','resource-lost':'T RESOURCE DISCARDED'})[state.status];$('live').textContent=`${state.register.active.length}/${state.level.cap}`;$('peak').textContent=state.peak;$('budget').textContent=`+ ${state.remaining.plus} · CZ ${state.remaining.cz} · M ${state.remaining.measure}`;const view=inspect(state);$('food-count').textContent=view.required?`T SEEDS ${view.collected}/${view.required}`:state.level.mode==='cargo'?'T CARGO':'';
  $('board-title').textContent=`${state.level.rows} × ${state.level.cols} · ${state.level.inputs.length} LOGICAL INPUT${state.level.inputs.length>1?'S':''}`;$('board').innerHTML=boardSvg(state,selected,{...display,walk:guide?.frames[guide.index].walk});$('group').textContent=`GROUP: ${groupMode?'ON':'OFF'}`;$('motion').textContent=motion?'FX ON':'FX STILL';renderCard();$('message').textContent=notice||state.message;
  if(guide?.id==='walk'){
    const aura=$('board').querySelector('.aura-overlay');
    aura.style.setProperty('--pulse-offset',-(performance.now()%2800)+'ms');
  }
  $('bits').innerHTML=classicalRegister(state);
  $('logical').innerHTML=view.logical.map((pair,j)=>`<span>IN${j+1} X <code>${rowText(pair.X,state.register.active)}</code> · Z <code>${rowText(pair.Z,state.register.active)}</code></span>`).join('')+'<small>WORDS USE SORTED LIVE-SITE ORDER · REPRESENTATIVES NOT UNIQUE</small>';
  const model=circuitModel(state);$('circuit').innerHTML=circuitSvg(state);$('circuit-register').innerHTML=circuitRegisterSvg(state);$('circuit-count').textContent=`${model.columns.length} columns · ${model.wires.length} wire lifetimes`;const followCorrection=circuitState!==state&&model.controls.length;circuitState=state;
  $('rotations').innerHTML=view.rotations.length?view.rotations.map(r=>`<div>${rotationMath({...r,word:state.register.active.map(i=>r.word[i]).join('')||'I'})}<span class="micro">${r.kind.toUpperCase()} · ${r.logical?'LOGICAL':'RESOURCE / PHASE'} · from (${coordinate(r.origin,state.level)})</span></div>`).join(''):'<p>No non-Clifford rotation occurrences.</p>';
  $('certificates').innerHTML=state.certificates.length?state.certificates.map(c=>`<div class="certificate">PRL #${c.id} · ${esc(c.rotation)}<br><code>${c.before.sign<0?'-':'+'}${c.before.word}</code> × witness <code>${c.witness.sign<0?'-':'+'}${c.witness.word}</code> = <code>${c.after.sign<0?'-':'+'}${c.after.word}</code><br>Witness commutes with the generator and every earlier rotation in this prefix. Exact signed stabilizer product mask: ${c.witness.mask}.</div>`).join(''):'<p>No PRL rewrite needed yet.</p>';
  const rows=[...view.stabilizers.map((r,j)=>({name:'S'+(j+1),...r})),...view.logical.flatMap((p,j)=>[{name:'IN'+(j+1)+' X',...p.X},{name:'IN'+(j+1)+' Z',...p.Z}])];$('ledger').innerHTML=`<p class="micro">Reference Clifford scaffold only · live site order: ${state.register.active.map(i=>'('+coordinate(i,state.level)+')').join(' ')}</p><div class="ledger-table"><table>${rows.map(r=>`<tr><td>${r.name}</td><td><code>${rowText(r,state.register.active)}</code></td></tr>`).join('')}</table></div>`;renderExtraction();
  renderTracking();for(const id of ['board','card','bits','logical','circuit','circuit-register','extraction','certificates','tracking-panel','normal-circuit']){$(id).dataset.revision=revision;$(id).dataset.events=state.events.length;}
  $('undo').disabled=Boolean(guide)||!history.length;$('restart').disabled=Boolean(guide);$('board').inert=Boolean(guide);$('mission').disabled=$('watch').disabled=$('group').disabled=$('clear').disabled=Boolean(guide);$('settings').inert=Boolean(guide);$('guide').hidden=!guide;
  if(guide){$('guide-count').textContent=`SCRIPTED ENGINE DEMO · ${guide.index+1}/${guide.frames.length}`;$('guide-title').textContent=guide.title;$('guide-caption').textContent=guide.frames[guide.index].caption;$('demo-back').disabled=guide.index===0;$('demo-next').disabled=guide.index===guide.frames.length-1;$('demo-play').textContent=timer?'PAUSE':guide.id==='walk'&&guide.index===guide.frames.length-1?'REPLAY':'PLAY';}
  if(followCorrection){const rendered=state;requestAnimationFrame(()=>{if(state===rendered&&circuitMode==='physical'){$('circuit').scrollLeft=$('circuit').scrollWidth;$('circuit').scrollTop=$('circuit').scrollHeight;}});}
}
/** Select a site, with optional pair/group extension. */
function selectSite(site,extend=false){if(guide)return;if(groupMode||extend){selected=selected.includes(site)?selected.filter(i=>i!==site):[...selected,site];}else selected=[site];notice='';render();}
/** Route board clicks, including nonzero rectangular CZ hit targets. */
function boardClick(e){const edge=e.target.closest('[data-edge]'),site=e.target.closest('[data-site]');if(guide)return;if(edge){selected=[Number(edge.dataset.edge),Number(edge.dataset.other)];notice='';render();}else if(site)selectSite(Number(site.dataset.site),e.shiftKey);}
/** Support keyboard site/edge activation without adding a physical command. */
function boardKey(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();boardClick(e);}if(e.key==='Escape'){selected=[];render();}}
/** Handle role-free nearby commands and basis choices. */
function cardClick(e){const b=e.target.closest('[data-basis]'),command=e.target.closest('[data-command]');if(b){basis=b.dataset.basis;renderCard();return;}if(!command)return;const type=command.dataset.command;if(type==='undo'){undo();return;}commit(s=>act(s,{type,site:selected[0],...(type==='cz'?{other:selected[1]}:{}),...(type==='measure'?{basis}:{} )}));}
/** Rewind the complete match and its unfinished decoder draft. */
function undo(){if(guide||!history.length)return;restore(history.pop());revision++;render();}
/** Reset the chosen level without changing authored level definitions. */
function restart(){stopTimer();state=createGame(level.config);history=[];selected=[];draft=[];notice='';audit=verifyState(state);revision++;render();}
/** Select an authored mission from the header. */
function changeMission(){if($('mission').value==='custom'&&level.id==='custom'){restart();return;}if($('mission').value==='custom'){$('mission').value=level.id;notice='Use GRID / BUDGETS to start a new custom board.';$('message').textContent=notice;return;}level=levelById($('mission').value);restart();}
/** Validate custom board settings and start a distinct bounded mission. */
function custom(e){e.preventDefault();const data=Object.fromEntries(new FormData(e.target));try{const rows=Number(data.rows),cols=Number(data.cols),k=Number(data.k);if(rows<k)throw new Error('Use at least as many rows as inputs.');const inputs=Array.from({length:k},(_,i)=>i*cols),outputs=inputs.map(i=>i+cols-1),config={rows,cols,inputs,outputs,cap:Number(data.cap),budget:{plus:Number(data.plus),cz:Number(data.cz),measure:Number(data.measure)},mode:data.mode};if(data.mode==='food'){config.resources=[];for(let i=0;i<rows*cols&&config.resources.length<2;i++)if(!inputs.includes(i))config.resources.push({site:i,magic:true});if(config.resources.length!==2)throw new Error('A food board needs room for two supplied resources.');}const created=createGame(config);level={id:'custom',title:'Custom board',description:`${k} unknown inputs, with your live/operation budgets. Output ordering follows input rows.`,config};state=created;history=[];selected=[];draft=[];notice='';audit=verifyState(state);$('settings').open=false;revision++;render();}catch(error){notice=error.message;$('message').textContent=notice;}}
/** Append a station-only decoder gate as a draft, without applying it. */
function decoderGate(e){const b=e.target.closest('[data-decode-gate]');if(!b)return;draft.push({type:b.dataset.decodeGate,site:Number(b.dataset.site),...(b.dataset.other!==undefined?{other:Number(b.dataset.other)}:{})});renderExtraction();}
/** Fill a bounded searched decoder without committing its gates. */
function fillHint(){try{draft=hintDecoder(state);notice='Decoder filled as a draft. Check it to apply its gates.';render();}catch(error){$('message').textContent=error.message;}}
/** Check and commit the current station decoder through the game engine. */
function checkDecoder(){commit(s=>decode(s,draft));}
/** Stop automatic scripted inspection, retaining the current recorded position. */
function stopTimer(){if(timer){clearInterval(timer);timer=null;}}
/** Load a calculated demo while preserving the user's unfinished match. */
function startDemo(id){stopTimer();if(!guide)match={saved:snapshot(),history:structuredClone(history),level:structuredClone(level)};const demo=id==='failure'?failureDemo():id==='garden-recovery'?resourceRecoveryDemo():createDemo(id);guide={...demo,index:0};state=structuredClone(guide.frames[0].state);level=id==='failure'?levelById('relay'):levelById(id==='garden-recovery'?'garden-bridge':id);selected=[];draft=[];notice='';audit=guide.frames[0].check;revision++;render();}
/** Inspect a recorded demo frame; this never synthesizes a user move. */
function stepDemo(delta){if(!guide)return;guide.index=Math.max(0,Math.min(guide.frames.length-1,guide.index+delta));state=structuredClone(guide.frames[guide.index].state);audit=guide.frames[guide.index].check;revision++;if(guide.index===guide.frames.length-1)stopTimer();render();}
/** Advance one timed inspection step. */
function tick(){stepDemo(1);}
/** Start/pause the scripted walkthrough animation. */
function playDemo(){
  if(timer)stopTimer();
  else if(guide){
    if(guide.id==='walk' && guide.index===guide.frames.length-1)stepDemo(-guide.index);
    if(guide.index<guide.frames.length-1)timer=setInterval(tick,guide.id==='walk'?320:1500);
  }
  render();
}
/** Resume free play from a selected calculated position. */
function takeover(){if(!guide)return;stopTimer();history=[];for(let i=0;i<guide.index;i++)history.push({...snapshot(),state:structuredClone(guide.frames[i].state),audit:guide.frames[i].check});guide=null;match=null;selected=[];draft=[];notice='Taken over from the recorded branch.';revision++;render();}
/** Restore the match saved before starting the demonstration. */
function returnMatch(){stopTimer();if(!match)return;restore(match.saved);history=match.history;level=match.level;guide=null;match=null;revision++;render();}
/** Route demo library buttons. */
function libraryClick(e){const b=e.target.closest('[data-demo]');if(b)startDemo(b.dataset.demo);}
/** Clear selection only. */
function clearSelection(){selected=[];notice='';render();}
/** Toggle group selection without a quantum event. */
function toggleGroup(){groupMode=!groupMode;render();}
/** Toggle decoration without changing the quantum state. */
function toggleMotion(){motion=!motion;render();}
/** Remove the last uncommitted decoder gate. */
function undoDecoder(){draft.pop();renderExtraction();}
/** Clear the uncommitted decoder circuit. */
function clearDecoder(){draft=[];renderExtraction();}
/** Start the currently selected mission's scripted walkthrough. */
function watch(){startDemo(level.id==='custom'?'relay':level.id);}
/** Inspect the preceding scripted position. */
function previousDemo(){stopTimer();stepDemo(-1);}
/** Inspect the next scripted position. */
function nextDemo(){stopTimer();stepDemo(1);}
$('circuit-controls').addEventListener('click',trackingClick);$('normal-circuit-wrap').addEventListener('click',trackingClick);$('tracking-panel').addEventListener('click',trackingClick);$('expand-clifford').addEventListener('change',expandClifford);
for(const [name,max] of Object.entries({rows:LIMITS.maxRows,cols:LIMITS.maxCols,k:LIMITS.maxInputs,cap:LIMITS.maxLive}))document.querySelector(`[name="${name}"]`).max=max;
$('mission').innerHTML=LEVELS.map(l=>`<option value="${l.id}">${l.title}</option>`).join('');$('demo-library').innerHTML=[...LEVELS,{id:'failure',title:'07 · Logical-loss control'},{id:'garden-recovery',title:'14 · Wrong turn, then recovery'}].map(l=>`<div class="demo-link"><button data-demo="${l.id}">WATCH ${esc(l.title)}</button><a href="media/${l.id}.gif?rev=1612260149" target="_blank">GIF ↗</a></div>`).join('');
$('display-settings').addEventListener('change',displayChange);$('audience-view').addEventListener('click',audienceView);$('explorer-view').addEventListener('click',explorerView);$('board').addEventListener('click',boardClick);$('board').addEventListener('keydown',boardKey);$('card').addEventListener('click',cardClick);$('close').addEventListener('click',clearSelection);$('clear').addEventListener('click',clearSelection);$('group').addEventListener('click',toggleGroup);$('motion').addEventListener('click',toggleMotion);$('undo').addEventListener('click',undo);$('restart').addEventListener('click',restart);$('mission').addEventListener('change',changeMission);$('custom').addEventListener('submit',custom);$('decoder-buttons').addEventListener('click',decoderGate);$('hint').addEventListener('click',fillHint);$('check-decoder').addEventListener('click',checkDecoder);$('decoder-undo').addEventListener('click',undoDecoder);$('decoder-clear').addEventListener('click',clearDecoder);$('watch').addEventListener('click',watch);$('demo-back').addEventListener('click',previousDemo);$('demo-next').addEventListener('click',nextDemo);$('demo-play').addEventListener('click',playDemo);$('demo-takeover').addEventListener('click',takeover);$('demo-return').addEventListener('click',returnMatch);$('demo-library').addEventListener('click',libraryClick);render();
// A shared walk link goes straight to the paired demonstration. Respect reduced motion.
if(requestedMission==='walk' && new URLSearchParams(location.search).get('demo')==='play'){
  startDemo('walk');
  if(motion)playDemo();
}
