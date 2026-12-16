/** Engine-generated scripted walkthroughs; no pre-painted quantum outcomes.
 * Usage: createDemo('food') returns positions, captions and independent receipts.
 */
import {createGame,act,decode,hintDecoder,coordinate} from './engine.mjs';
import {verifyState} from './diagnostic.mjs';
import {levelById,LEVELS} from './levels.mjs?rev=1612260149';
import {createWalkDemo} from './walk.mjs?rev=1612260149';
/** Generate one full mission walkthrough, with an explicit recorded outcome branch. */
export function createDemo(id){
  if(id==='walk')return createWalkDemo();
  const level=levelById(id),frames=[];let state=createGame(level.config);
  /** Record a calculated state and its bounded full-map diagnostic. */
  function push(caption){const check=verifyState(state);if(!check.passed)throw new Error(`Demo ${id}: factorization failed ${JSON.stringify(check)}`);frames.push({state:structuredClone(state),caption,check});}
  /** Execute one demonstrated physical action through the same public engine. */
  function move(action,bit){state=act(state,action,bit);push(action.type==='prepare'?`Prepare plus at (${coordinate(action.site,state.level)}). Live occupancy increases.`:action.type==='cz'?`CZ at (${coordinate(action.site,state.level)}) ↔ (${coordinate(action.other,state.level)}). Inspect both logical input frames.`:`${action.basis} measurement at (${coordinate(action.site,state.level)}), public bit ${bit}. The old wire is removed${state.certificates.length?'; PRL witnesses remain in the extraction log':''}.`);}
  push(level.description);
  if(level.demo){let shot=0;for(const item of level.demo.actions){const {chapter,...action}=item;const bit=action.type==='measure'?[1,0,1,1][shot++%4]:undefined;move(action,bit);frames.at(-1).caption=chapter+' · '+frames.at(-1).caption;}}
  else {const routes=id==='joint'?[[0,1,2],[3,4,5]]:id==='food'||id==='turns'?[[0,1,2,3,7]]:[[0,1,4,5,8]];let shot=0;
  for(const route of routes)for(let j=0;j<route.length-1;j++){const a=route[j],b=route[j+1];if(!state.register.active.includes(b))move({type:'prepare',site:b});if(!(id==='resources'&&a===0&&b===1))move({type:'cz',site:a,other:b});const bit=[1,0,1,1][shot%4],basis=id==='turns'&&shot===1?'Y':'X';move({type:'measure',site:a,basis},bit);shot++;}}
  const hint=hintDecoder(state);push('At the exit: use the signed input axes to build a Clifford decoder. A decoder changes the frame, not the recorded public bits.');
  state=decode(state,[]);if(state.status!=='won')push('Identity is a retryable wrong guess for this recorded branch. No physical decoder gates were applied.');
  if(state.status!=='won'){state=decode(state,hint);push('The decoder matches every logical axis. Read the extracted rotations in first-applied-first order.');}
  if(state.status!=='won')throw new Error('Demo failed to decode.');return {id,title:level.title,kind:'scripted calculated game walkthrough',frames};
}
/** Generate a reproducible logical-measurement failure and undo comparison. */
export function failureDemo(){let s=createGame(levelById('relay').config);const initial=structuredClone(s);s=act(s,{type:'measure',site:0,basis:'Z'});return {id:'failure',title:'07 · Reading the cargo',kind:'scripted logical-loss example',frames:[{state:initial,caption:'A bare unknown input is not protected. Try measuring its logical Z.',check:verifyState(initial)},{state:s,caption:'The measurement reads logical information. No state-independent public outcome is fabricated. Undo restores the prior game position.',check:null},{state:initial,caption:'Undo returns to the intact input. Prepare and entangle before measuring the old head.',check:verifyState(initial)}]};}
/** Show a full supplied board, a blocked extra preparation, logical loss and undo. */
export function resourceRecoveryDemo(){const run=createDemo('garden-bridge'),initial=run.frames[0].state;let blocked=false;try{act(initial,{type:'prepare',site:0});}catch(error){blocked=/cap/.test(error.message);}if(!blocked)throw new Error('Expected the full-memory guard.');const lost=act(initial,{type:'measure',site:initial.level.inputs[0],basis:'Z'});return {id:'garden-recovery',title:'14 · Wrong turn, then recovery',kind:'scripted guarded-move and logical-loss control',frames:[run.frames[0],{state:initial,caption:'All eight memory slots are occupied. An extra preparation is blocked without spending a token. Use the supplied patch first.',check:verifyState(initial)},{state:lost,caption:'Measuring the bare input reads logical information. There is no input-independent bit to invent. Undo this move.',check:null},{state:initial,caption:'Undo restores the input, supplied patch, and budgets. Now join the input to the patch before measuring.',check:verifyState(initial)},...run.frames.slice(1)]};}
/** Return every named successful case and both explicit failure/recovery controls. */
export function allDemos(){return [...LEVELS.map(level=>createDemo(level.id)),failureDemo(),resourceRecoveryDemo()];}
