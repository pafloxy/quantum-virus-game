/** Small authored missions. Usage: createGame(LEVELS[0].config). */
import {RESOURCE_MISSIONS} from './resource-missions.mjs';
import {WALK} from './walk.mjs?rev=1612260149';
export const LEVELS=[
 {id:'relay',title:'01 · Unknown cargo',tag:'PART 1',description:'Carry one arbitrary unknown qubit to the exit. Two live qubits force you to measure behind.',config:{rows:3,cols:3,inputs:[0],outputs:[8],cap:2,budget:{plus:5,cz:5,measure:5},mode:'relay'}},
 {id:'resources',title:'02 · Borrowed bridge',tag:'PART 1',description:'A supplied plus qubit and CZ save tokens. They still count toward the live cap.',config:{rows:3,cols:3,inputs:[0],outputs:[8],cap:2,budget:{plus:3,cz:3,measure:4},resources:[{site:1}],edges:[[0,1]],mode:'relay'}},
 {id:'joint',title:'03 · Joint unknown input',tag:'PART 1',description:'Transport both qubits of an arbitrary joint state. Preserve all four logical axes and any input entanglement.',config:{rows:2,cols:3,inputs:[0,3],outputs:[2,5],cap:3,budget:{plus:4,cz:4,measure:4},mode:'relay'}},
 {id:'cargo',title:'04 · T-state parcel',tag:'PART 2',description:'The input carries T|+>. Transport the entire rotation and identify the Clifford decoder.',config:{rows:3,cols:3,inputs:[0],outputs:[8],cap:2,budget:{plus:4,cz:4,measure:4},mode:'cargo'}},
 {id:'food',title:'05 · Eat the T seeds',tag:'PART 2',description:'Two supplied T ancillas are food. Consume them by teleportation, then extract the logical rotation sequence you implemented.',config:{rows:2,cols:4,inputs:[0],outputs:[7],cap:3,budget:{plus:2,cz:4,measure:4},resources:[{site:1,magic:true},{site:2,magic:true}],mode:'food'}},
 {id:'turns',title:'06 · Y-turn extraction',tag:'PART 2',description:'Use a Y measurement on a T-resource route. Exact signs and the full Clifford decoder matter.',config:{rows:2,cols:4,inputs:[0],outputs:[7],cap:3,budget:{plus:2,cz:4,measure:4},resources:[{site:1,magic:true},{site:2,magic:true}],mode:'food'}},
 ...RESOURCE_MISSIONS, WALK
];
/** Return a fresh mission object by stable identity. */
export function levelById(id){const result=LEVELS.find(level=>level.id===id);if(!result)throw new Error('Unknown mission.');return structuredClone(result);}
