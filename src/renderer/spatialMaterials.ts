/** Shared tones keep the accelerated interaction and finished vector views coordinated. */
export const SPATIAL_PALETTES={light:['#a88967','#bea17f','#dac3a4','#b39979','#ead9c0'],medium:['#826344','#a27d56','#c2a17a','#92714e','#d5ba96'],dark:['#38271e','#4d3526','#705039','#483020','#89654a'],white:['#bbbdbb','#d8d9d4','#eaece5','#caced0','#fafbf6']};

const litFinishes=new Map<string,string[]>();
const GLASS_FINISHES={daylight:'#e2eff2',warm:'#e4eeee',gallery:'#e3f0f3'};
/** Neutral clear-glass tint with the same illustrative lighting mix as timber. */
export function spatialGlassFinish(lighting:'daylight'|'warm'|'gallery'='daylight'){
 return GLASS_FINISHES[lighting];
}
/** Illustrative display lighting; preserves the neutral daylight material palette. */
export function spatialFinish(finish:keyof typeof SPATIAL_PALETTES='light',lighting:'daylight'|'warm'|'gallery'='daylight'):string[]{
 const base=SPATIAL_PALETTES[finish];if(lighting==='daylight')return base;
 const key=`${finish}:${lighting}`,cached=litFinishes.get(key);if(cached)return cached;
 const target=lighting==='warm'?'#ffe4ba':'#ffffff',amount=lighting==='warm'?.08:.05;
 const result=base.map(hex=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-amount)+parseInt(target.slice(i,i+2),16)*amount).toString(16).padStart(2,'0')).join(''));
 litFinishes.set(key,result);return result;
}
