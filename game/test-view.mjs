/** Check event/view contracts. Usage: node test-view.mjs from this directory. */
import assert from 'node:assert/strict';
import {createGame,act,decode,hintDecoder} from './engine.mjs';
import {createDemo} from './demos.mjs';
import {circuitModel,boardSvg,rotationMath} from './view.mjs';
/** Verify destructive lifetimes, failed decoder drafts and signed extraction markup. */
function main(){let checks=0;let s=createGame({rows:1,cols:2,inputs:[0],outputs:[1],cap:2});s=act(s,{type:'prepare',site:1});s=act(s,{type:'cz',site:0,other:1});s=act(s,{type:'measure',site:0,basis:'X'},0);let m=circuitModel(s);assert.equal(m.wires[0].end,3);checks++;s=act(s,{type:'prepare',site:0});m=circuitModel(s);assert.equal(m.wires.length,3);checks++;assert.equal(m.wires[2].birth,4);checks++;let rejected=decode(s,[]);assert.equal(circuitModel(rejected).columns.filter(e=>e.decoder).length,0);checks++;s=decode(rejected,hintDecoder(rejected));assert.equal(circuitModel(s).columns.filter(e=>e.decoder).length,1);checks++;
  const d=createDemo('food').frames.at(-1).state;assert.ok(d.certificates.length>0);checks++;assert.ok(!circuitModel(d).columns.some(e=>['prl','commute'].includes(e.type)));checks++;const math=rotationMath(d.extraction[0]);assert.ok(math.includes('<mo>−</mo>')&&math.includes('<msub>')&&math.includes('data-latex-source'));checks++;const svg=boardSvg(d);assert.ok(svg.indexOf('id="tiles"')<svg.indexOf('class="aura-overlay"'));checks++;assert.ok(svg.indexOf('class="aura-overlay"')<svg.lastIndexOf('class="labels"'));checks++;assert.ok(!/width="0"|height="0"/.test(svg));checks++;console.log(JSON.stringify({passed:true,checks,scope:'wire lifetime, decoder, PRL/device separation, signed MathML, aura layering, edge hit areas'}));}
main();
