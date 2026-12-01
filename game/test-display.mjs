/** Check visual semantics without modifying quantum state. Usage: node test-display.mjs. */
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createGame,act} from './engine.mjs';
import {levelById} from './levels.mjs';
import {allDemos} from './demos.mjs';
import {boardSvg,displayModel,resourceOverlay,classicalRegister,circuitModel,circuitSvg,circuitRegisterSvg} from './view.mjs';
let checks=0;
/** Assert and count one observable display contract. */
function check(value,label){assert.ok(value,label);checks++;}
/** Verify connected resources, measured traces, re-preparation, and pure rendering. */
async function main(){
  let s=createGame(levelById('garden-bridge').config);const untouched=JSON.stringify(s);
  assert.deepEqual(displayModel(s).pulseSites,[7,14]);checks++;
  assert.deepEqual(displayModel(s).edges,resourceOverlay(s).edges);checks++;
  check(displayModel(s).outcomes[7]===undefined,'unknown input has no invented outcome');
  let model=displayModel(s);check(model.liveSites.length===8,'all supplied live sites remain visible');
  // Rendering consumes the computed pulseSites list returned by the model.
  const beforeSvg=boardSvg(s,[],{coordinates:false,resources:false});
  check((beforeSvg.match(/data-pulsing="true"/g)||[]).length===2,'unattached graph remains steadily lit');
  s=act(s,{type:'cz',site:7,other:8});model=displayModel(s);
  check((boardSvg(s).match(/data-pulsing="true"/g)||[]).length===8,'whole prepared graph pulses after attachment');
  s=act(s,{type:'measure',site:7,basis:'X'},1);
  check(!s.register.active.includes(7),'measurement destroys the physical qubit');
  check(resourceOverlay(s).outcomes[7].bit===1,'measurement retains its real bit');
  check(boardSvg(s).includes('data-outcome="1"')&&boardSvg(s).includes('>−</text>'),'bit one becomes a faded minus');
  check(!boardSvg(s).includes('data-aura-site="7"'),'destroyed site has no aura');
  check(resourceOverlay(s).edges.every(e=>e.site!==7&&e.other!==7),'destroyed links retire');
  s=act(s,{type:'prepare',site:7});check(!resourceOverlay(s).outcomes[7],'fresh preparation clears the old trace');check(classicalRegister(s).includes('m_{2,1}=1'),'classical register persists after preparation');s=act(s,{type:'measure',site:7,basis:'X'},0);const register=classicalRegister(s);check(register.includes('m_{2,1}^{(1)}=1')&&register.includes('m_{2,1}^{(2)}=0'),'repeated locations retain both bits with occurrence indices');const stores=circuitModel(s).classical;check(stores.length===2&&stores[0].index===0&&stores[0].bit===1&&stores[1].index===1&&stores[1].bit===0,'repeated measurements use distinct classical slots');check((circuitSvg(s).match(/class="store-head"/g)||[]).length===2,'measurement arrows store both real bits');check(circuitRegisterSvg(s).includes('data-classical-index="1"'),'compact circuit register contains the second slot');check(register.includes('<math')&&register.includes('<msub>'),'classical location is typeset with real subscripts');
  let plus=createGame({rows:1,cols:3,inputs:[0],outputs:[2],cap:2,budget:{plus:2,cz:1,measure:1}});plus=act(plus,{type:'prepare',site:1});check(boardSvg(plus).includes('data-plus-site="1"'),'fresh plus preparation glows as plus');let joined=act(plus,{type:'cz',site:0,other:1});check(!boardSvg(joined).includes('data-plus-site="1"'),'CZ changes fresh plus marker to dot');plus=act(plus,{type:'measure',site:1,basis:'X'},0);check(boardSvg(plus).includes('data-outcome="0"')&&boardSvg(plus).includes('>+</text>'),'bit zero becomes a faded plus');
  let parallel=createGame(levelById('garden-parallel').config);parallel=act(parallel,{type:'cz',site:7,other:8});check((boardSvg(parallel).match(/data-pulsing="true"/g)||[]).length===5,'unconnected second lane remains steady');
  check(JSON.stringify(createGame(levelById('garden-bridge').config))===untouched,'rendering does not mutate initial state');
  let states=0;
  for(const demo of allDemos())for(const f of demo.frames){const state=JSON.stringify(f.state);const small=boardSvg(f.state,[],{coordinates:false,resources:false}),full=boardSvg(f.state,[],{coordinates:true,resources:true});check(!small.includes('EMPTY</text>')&&!small.includes('GIVEN</text>')&&!small.includes('SUPPLIED</text>'),'no redundant site-status labels');check(small.includes('class="site-hit"'),'faded dots still have large hit targets');check(full.includes('role="button"'),'explorer preserves commands');check(JSON.stringify(f.state)===state,'both display presets preserve state');states++;}
  const axes=boardSvg(createGame(levelById('garden-bridge').config));check(axes.includes('class="grid-indices"'),'grid has margin indices without per-site labels');
  const receipt={passed:true,checks,states,scope:'whole-region aura, unrelated-resource control, actual outcome traces, destructive lifetimes, re-preparation, immutable rendering'};
  if(process.env.SNAKE_TEST_REPORT)await writeFile(process.env.SNAKE_TEST_REPORT,JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt));
}
await main();
