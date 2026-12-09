/** Respect the schema's UTF-16 limit without splitting a supplementary character. */
export function truncateElementLabel(value:string,maximum=80){
 const limit=Number.isFinite(maximum)?Math.max(0,Math.min(80,Math.floor(maximum))):80;
 let result='';for(const character of value){if(character.length===1&&/[\uD800-\uDFFF]/.test(character))continue;if(result.length+character.length>limit)break;result+=character;}return result;
}
