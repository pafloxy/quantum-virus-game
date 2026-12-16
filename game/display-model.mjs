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

/** Connect the walk's joint support with a soft envelope, independent of device CZ edges.
 * Coordinates are in lattice units. A curved link leaves the vacant site between
 * separated carriers clear for a fresh, still independent plus preparation.
 * Usage: jointBridges(state) for the scripted branch or a user's takeover.
 */
export function jointBridges(s, model=displayModel(s)) {
  if (!s.level.jointAura) return [];
  const cols = s.level.cols;
  const points = model.pulseSites.map(site => [site % cols, Math.floor(site / cols)]);
  const links = [];
  if (!points.length) return links;
  const connected = [points.shift()];
  while (points.length) {
    let best = Infinity, from, next;
    for (const a of connected) for (const [i,b] of points.entries()) {
      const dist = Math.hypot(a[0]-b[0], a[1]-b[1]);
      if (dist < best) { best = dist; from = a; next = i; }
    }
    const to = points.splice(next,1)[0];
    const control = [(from[0]+to[0])/2, (from[1]+to[1])/2];
    if (best >= 2 && from[0] === to[0]) control[0] += from[0] < cols/2 ? 1.1 : -1.1;
    if (best >= 2 && from[1] === to[1]) control[1] += from[1] < s.level.rows/2 ? 1.1 : -1.1;
    // A two-by-two diagonal through a bend also straddles a lattice site.
    if (Math.abs(from[0]-to[0]) === 2 && Math.abs(from[1]-to[1]) === 2) {
      control[0] += .55 * Math.sign(to[1]-from[1]);
      control[1] -= .55 * Math.sign(to[0]-from[0]);
    }
    links.push({from,control,to});
    connected.push(to);
  }
  return links;
}
