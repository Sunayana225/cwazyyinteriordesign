/** Word-aware SVG label wrapping; oversized words split only between Unicode code points. */
export function wrapDrawingText(text:string,limit=18):string[]{
 const width=Number.isFinite(limit)?Math.max(1,Math.floor(limit)):18,lines:string[]=[];let line='';
 for(const word of text.trim().split(/\s+/).filter(Boolean)){
  const points=Array.from(word);
  if(line&&Array.from(line).length+1+points.length<=width){line+=' '+word;continue;}
  if(line){lines.push(line);line='';}
  while(points.length>width){lines.push(points.splice(0,width).join(''));}
  line=points.join('');
 }
 if(line)lines.push(line);return lines.length?lines:[''];
}
