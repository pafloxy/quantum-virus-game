/** Pure presentation model. Usage: displayModel(game) never edits quantum state.
 * The aura is a conservative correlation envelope of the signed scaffold and
 * pending rotations, not a unique localization or an entanglement monotone.
 */
import {inspect,adjacent} from './engine.mjs';

/** Track surviving device-CZ parity and the last result for each wire lifetime. */
export function resourceOverlay(s){const edges=new Map(),supplied=new Set(),outcomes=new Map(),plus=new Set();
  for(const e of s.events){
    if(e.type==='input'||e.type==='prepare'){outcomes.delete(e.site);if(e.type==='prepare')plus.add(e.site);else plus.delete(e.site);if(e.free)supplied.add(e.site);else supplied.delete(e.site);}
    if(e.type==='t')plus.delete(e.site);
    if(e.type==='cz'){plus.delete(e.site);plus.delete(e.other);}
    if(e.type==='measure'){plus.delete(e.site);outcomes.set(e.site,{bit:e.bit,basis:e.basis,event:e.id});supplied.delete(e.site);for(const [key,edge] of edges)if(edge.site===e.site||edge.other===e.site)edges.delete(key);}
    if(e.type==='cz'&&!e.decoder&&adjacent(e.site,e.other,s.level)){const key=[e.site,e.other].sort((a,b)=>a-b).join(':');if(edges.has(key))edges.delete(key);else edges.set(key,{site:e.site,other:e.other,given:Boolean(e.free)});}
  }
  return {edges:[...edges.values()],supplied:[...supplied],outcomes:Object.fromEntries(outcomes),plusSites:[...plus]};
}

/** Expand input representatives through live reference correlations and PRS support.
 * A graph-state chain's stabilizers link its complete supplied component as soon
 * as an input enters it. Measured sites never enter the result. An unrelated
 * prepared component stays steady. The envelope can overestimate minimal input
 * support because stabilizer generators/rotation representations are not unique.
 */
export function displayModel(s){
  const live=new Set(s.register.active),overlay=resourceOverlay(s),seeds=inspect(s).support;
  const support=new Set(s.status==='lost'?[]:seeds.filter(i=>live.has(i)));
  const hyperedges=[...s.register.stabilizers,...s.rotations].map(row=>s.register.active.filter(site=>row.word[site]!=='I'));
  let changed=true;while(changed){changed=false;for(const sites of hyperedges)if(sites.some(site=>support.has(site)))for(const site of sites)if(!support.has(site)){support.add(site);changed=true;}}
  return {...overlay,pulseSites:[...support].sort((a,b)=>a-b),representativeSites:seeds.filter(i=>live.has(i)),liveSites:[...live]};
}
