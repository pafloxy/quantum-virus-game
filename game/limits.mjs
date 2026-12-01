/** Deliberate browser verification limits; board sites are not dense state axes.
 * Usage: LIMITS.maxInputs bounds the custom form and the engine identically.
 */
export const LIMITS=Object.freeze({maxRows:8,maxCols:10,maxInputs:4,maxLive:8,maxBudget:100});

/** Return every unordered pair of an ordered logical/physical interface. */
export function pairs(sites){return sites.flatMap((site,i)=>sites.slice(i+1).map(other=>[site,other]));}
