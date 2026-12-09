import type {CupboardDesign,CupboardElement,CupboardKind} from './freeform';
import {snapCanvas} from './cupboardCanvas';
export const COMPOSITIONS=[['mixed','Drawers left · hanging middle · shelves right'],['drawer-wall','Drawer wall'],['shoe-wall','Shoe wall'],['double-hang','Double hanging'],['long-hang','Long hanging'],['split','Split wardrobe'],['overhead','Overhead storage with hanging below'],['asymmetric','Asymmetric open storage']] as const;
export type CompositionId=typeof COMPOSITIONS[number][0];
/** Measured starting arrangements, never a claim that a hardware mechanism is fitted. */
export function cupboardComposition(id:CompositionId,width:number,height:number,floor=3):CupboardDesign {
 if(!COMPOSITIONS.some(c=>c[0]===id)||![width,height,floor].every(Number.isFinite)||width<12||height-floor<8||floor<0||width>1200||height>1200)throw new Error('Choose a valid composition and measured frame.');
 const elements:CupboardElement[]=[],h=height-floor;
 const add=(kind:CupboardKind,x:number,y:number,w:number,tall:number,label:string,count?:number)=>elements.push({id:`element-${elements.length+1}`,kind,x:snapCanvas(x),y:snapCanvas(y),width:snapCanvas(w),height:snapCanvas(tall),label,...(count?{count}:{})});
 const drawers=(x:number,w:number,y:number,tall:number)=>{const n=Math.max(1,Math.min(12,Math.floor(tall/8)));const step=snapCanvas(tall/n);for(let i=0;i<n;i++)add('drawer',x,y+i*step,w,i===n-1?tall-i*step:step,`Drawer ${i+1}`);};
 const a=snapCanvas(width/3),b=snapCanvas(width/2);
 if(id==='mixed'){drawers(0,a,floor,Math.min(32,h));add('shelves',0,floor+Math.min(32,h),a,h-Math.min(32,h),'Folded storage',3);add('long-hang',a,floor,a,h,'Hanging in the middle');add('shelves',2*a,floor,width-2*a,h,'Bags and folded clothes',Math.max(1,Math.min(24,Math.floor(h/14))));}
 if(id==='drawer-wall'){drawers(0,b,floor,h);drawers(b,width-b,floor,h);}
 if(id==='shoe-wall'){for(let i=0;i<3;i++)add('shoe-shelves',i*a,floor,i===2?width-2*a:a,h,`Shoe bay ${i+1}`,Math.max(1,Math.min(24,Math.floor(h/9))));}
 if(id==='double-hang'||id==='long-hang')add(id,0,floor,width,h,id==='double-hang'?'Double hanging':'Long garments');
 if(id==='split'){const dh=Math.min(24,h/3);for(let i=0;i<2;i++){const x=i*b,w=i?width-b:b;drawers(x,w,floor,dh);add('short-hang',x,floor+dh,w,h-dh,`Hanging ${i+1}`);}}
 if(id==='overhead'){const top=Math.min(18,h/4);add('shelves',0,height-top,width,top,'Seasonal overhead storage',1);add('long-hang',0,floor,b,h-top,'Long garments');add('double-hang',b,floor,width-b,h-top,'Double hanging');}
 if(id==='asymmetric'){add('long-hang',0,floor,b,h,'Long hanging');drawers(b,width-b,floor,Math.min(24,h/3));add('shelves',b,floor+Math.min(24,h/3),width-b,h-Math.min(24,h/3),'Open display',4);}
 return {version:1,width,height,elements:elements.filter(e=>e.height>=1)};
}
