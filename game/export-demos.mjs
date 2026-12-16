/** Export reproducible engine states and shared SVG views. Usage: node export-demos.mjs. */
import {mkdir,writeFile} from 'node:fs/promises';
import {allDemos} from './demos.mjs';
import {boardSvg,circuitSvg,circuitModel,resourceOverlay,displayModel} from './view.mjs';
/** Save all calculated walkthroughs for deterministic, offline media rendering. */
async function main(){const demos=allDemos().filter(d=>d.id!=='walk'); // The paired walk has a separate compact renderer.
await mkdir(new URL('./media/',import.meta.url),{recursive:true});for(const demo of demos)for(const frame of demo.frames){frame.overlay=resourceOverlay(frame.state);frame.visual=displayModel(frame.state);frame.boardSvg=boardSvg(frame.state,[],{coordinates:false,resources:false});frame.circuitSvg=circuitSvg(frame.state);frame.circuit=circuitModel(frame.state);}await writeFile(new URL('./media/demo-states.json',import.meta.url),JSON.stringify({kind:'scripted engine-generated positions, not human gameplay capture',demos})+'\n');console.log(JSON.stringify(demos.map(d=>({id:d.id,frames:d.frames.length,last:d.frames.at(-1).state.status}))));}
await main();
