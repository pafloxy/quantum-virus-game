/** Causal classical controls for views; never appends a device operation.
 * Usage: decoderControls(game), frameControls(normalForm(game).current).
 * Decoder annotations describe sign corrections on the recorded branch.
 */
import {normalForm} from './normal-form.mjs';
import {onOutputs,siteWord} from './pauli.mjs';

/** XOR sorted bit-index sets, cancelling repeated occurrences. */
export function xorTerms(...sets){const terms=new Set();for(const set of sets)for(const i of set){if(terms.has(i))terms.delete(i);else terms.add(i);}return [...terms].sort((a,b)=>a-b);}
/** Evaluate an affine parity against the immutable classical outcome record. */
export function controlValue(control,outcomes){return control.terms.reduce((value,i)=>value^outcomes[i].bit,control.constant??0);}
/** Derive anticommutation of a symbolic Pauli frame with a physical Pauli. */
export function signTerms(frame,word){return xorTerms(...[...word].flatMap((axis,q)=>[...(axis==='Z'||axis==='Y'?[frame.dependencies[q].x]:[]),...(axis==='X'||axis==='Y'?[frame.dependencies[q].z]:[])]));}
/** Expand B as chronological Z then X controls, equal up to global phase.
 * Zero-valued controls are retained so identity branches remain intelligible.
 */
export function frameControls(record){return record.reference.active.flatMap(site=>['z','x'].filter(type=>record.frame.dependencies[site][type].length).map(type=>{const control={site,type,terms:[...record.frame.dependencies[site][type]],constant:0};return {...control,value:controlValue(control,record.outcomes)};}));}

const cache=new WeakMap();
/** Identify actual decoder Paulis that cancel a canonical logical-axis sign.
 * A fixed Clifford or an arbitrary extra Pauli is never labelled conditional.
 * The affine constant includes the signed reference and preceding fixed gates;
 * dependencies are not inferred from temporal proximity to a measurement.
 * For a Y gate both affected canonical signs must have the same expression.
 */
export function decoderControls(state){if(cache.has(state))return cache.get(state);const {steps}=normalForm(state),controls=[];
  for(let i=1;i<steps.length;i++){const record=steps[i],gate=record.gate;if(!gate?.decoder||!['x','y','z'].includes(gate.type))continue;const previous=steps[i-1],j=state.level.outputs.indexOf(gate.site),pair=previous.reference.logical[j];if(!pair)continue;
    const axes=gate.type==='y'?['X','Z']:[gate.type==='x'?'Z':'X'],signs=axes.map(axis=>{const row=onOutputs(previous.reference,pair[axis],state.level.outputs);if(!row||row.word!==siteWord(previous.reference.size,gate.site,axis))return null;return {terms:signTerms(previous.frame,row.word),constant:Number(row.sign<0)};});
    if(signs.some(s=>!s)||signs.some(s=>JSON.stringify(s)!==JSON.stringify(signs[0])))continue;const expression=signs[0],value=controlValue(expression,previous.outcomes);if(value!==1||!expression.terms.length)continue;
    controls.push({...expression,value,event:gate.id,site:gate.site,type:gate.type,logical:j,axes,scope:'recorded canonical logical-sign correction'});
  }
  cache.set(state,controls);return controls;
}
