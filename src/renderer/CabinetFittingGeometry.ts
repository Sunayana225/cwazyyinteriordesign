import type {ClosetZone} from '@/types/closet';
import type {Point} from './SpatialRenderer';
export interface FittingPart {kind:string;corners:Point[];indices?:number[][];}
/** Cabinet-local polygon meshes. Motion is explicit; no random/decorative geometry. */
export function cabinetFittingParts(e:Pick<ClosetZone,'x'|'y'|'width'|'height'|'front'|'fitting'|'fittingDepth'>,depth:number):FittingPart[]{
 if(e.fitting&&e.fittingDepth!==undefined&&Number.isFinite(e.fittingDepth)&&e.fittingDepth>0&&e.fittingDepth<depth-.001){const inset=depth-e.fittingDepth;
  return [...cabinetFittingParts({...e,front:undefined,fittingDepth:undefined},e.fittingDepth).map(part=>({...part,corners:part.corners.map(([x,y,z]):Point=>[x,y+inset,z])})),...(e.front?cabinetFittingParts({...e,fitting:undefined,fittingDepth:undefined},depth):[])];
 }
 const parts:FittingPart[]=[],{x,y,width:w,height:h}=e;
 const box=(kind:string,u:number,v:number,z:number,a:number,b:number,c:number,rotate=0,pivot:Point=[u,v,z])=>{
  if(Math.min(a,b,c)<=0)return;
  const corners:Point[]=[[u,v,z],[u+a,v,z],[u+a,v+b,z],[u,v+b,z],[u,v,z+c],[u+a,v,z+c],[u+a,v+b,z+c],[u,v+b,z+c]];
  parts.push({kind,corners:corners.map(p=>{const dx=p[0]-pivot[0],dy=p[1]-pivot[1];return [pivot[0]+dx*Math.cos(rotate)-dy*Math.sin(rotate),pivot[1]+dx*Math.sin(rotate)+dy*Math.cos(rotate),p[2]];})});
 };
 const f=e.fitting;
 if(f){
  const t=f.position/100;
  if(f.kind==='corner-carousel'){
   const r=Math.max(.5,(Math.min(w,depth)-3)/2),cx=x+w/2,cy=depth/2,rotation=t*Math.PI*2;
   box('carousel-spindle',cx-.35,cy-.35,y+1,.7,.7,Math.max(1,h-2));
   for(let level=0;level<f.levels;level++){
    const z=y+1+level*(h-3)/f.levels,n=16,corners:Point[]=[];
    for(const dz of [0,.5])for(let i=0;i<n;i++){const a=rotation+i*2*Math.PI/n;corners.push([cx+r*Math.cos(a),cy+r*Math.sin(a),z+dz]);}
    parts.push({kind:'carousel-tier',corners,indices:[Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i),...Array.from({length:n},(_,i)=>[i,(i+1)%n,(i+1)%n+n,i+n])]});
    // Visible radial dividers make the rotation of each tier legible.
    for(let i=0;i<4;i++)box('carousel-divider',cx,cy-.12,z+.5,r,.24,2,rotation+i*Math.PI/2,[cx,cy,z]);
   }
  }else if(f.kind==='pull-out-mirror'){
   const extension=Math.min(1,t*2)*f.travel,angle=-Math.max(0,t*2-1)*Math.PI/2,v=Math.max(1,depth-Math.min(12,depth-3)-1)+extension,z=y+2;
   box('mirror-runner',x+1,1,y+1,.6,Math.max(1,depth-2),.6);
   box('mirror-panel',x+2,v,z,.5,Math.min(12,depth-3),Math.min(48,h-3),angle,[x+2,v,z]);
   box('mirror-turning-post',x+1.5,v-.3,z,.6,.6,Math.min(48,h-3));
  }else if(f.kind==='pull-down-rail'){
   const angle=t*Math.PI/2,arm=f.travel,rz=y+h-3-arm*(1-Math.cos(angle)),rv=depth-3+arm*Math.sin(angle),pz=y+h-3-arm;
   for(const u of [x+1,x+w-1.6]){
    box('lift-housing',u,depth-5,pz-2,.6,4,5);
    // Rectangular arm oriented in the depth/height plane.
    const a:Point=[u,depth-3,pz],b:Point=[u,rv,rz],dv=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dv,dz),ny=-dz/length*.25,nz=dv/length*.25;
    parts.push({kind:'lift-arm',corners:[[u-.25,a[1]+ny,a[2]+nz],[u+.25,a[1]+ny,a[2]+nz],[u+.25,b[1]+ny,b[2]+nz],[u-.25,b[1]+ny,b[2]+nz],[u-.25,a[1]-ny,a[2]-nz],[u+.25,a[1]-ny,a[2]-nz],[u+.25,b[1]-ny,b[2]-nz],[u-.25,b[1]-ny,b[2]-nz]]});
   }
   box('lift-rail',x+1,rv-.35,rz,w-2,.7,.7);box('lift-pull-handle',x+w/2-.2,rv,rz-18,.4,.5,18);
  }else{
   const travel=t*f.travel,innerW=w-3,innerD=Math.max(1,depth-2),z=f.kind==='trouser-rack'?y+h-3:y+Math.min(2,h/4);
   for(const u of [x+.75,x+w-1.5]){box('runner',u,1,z-.5,.75,innerD,.5);box('runner-middle',u+.125,1+travel/2,z-.45,.5,innerD,.4);box('runner-inner',u+.25,1+travel,z-.4,.25,innerD,.35);}
   if(f.kind==='trouser-rack'){
    box('trouser-frame',x+1.5,1+travel,z,innerW,.5,.5);
    for(let i=0;i<8;i++)box('trouser-rail',x+2+i*Math.max(0,innerW-1)/8,1+travel,z,.3,innerD,.3);
   }else if(f.kind==='ironing-board'){
    box('ironing-board',x+2,1,z,Math.max(1,w-4),innerD,.6);
    box('ironing-board-fold',x+2,depth-1,z,Math.max(1,w-4),travel,.6);
   }else{
    const railH=f.kind==='basket'?Math.min(14,h-4):2;
    box(f.kind==='basket'?'basket-base':'pull-out-tray',x+1.5,1+travel,z,innerW,innerD,.5);
    box('pull-out-rim',x+1.5,1+travel,z,.4,innerD,railH);box('pull-out-rim',x+w-1.9,1+travel,z,.4,innerD,railH);
    box('pull-out-rim',x+1.5,depth-1+travel,z,innerW,.4,railH);
    if(f.kind==='basket')for(let i=1;i<6;i++)box('basket-wire',x+1.5,1+travel,z+i*railH/6,innerW,.25,.2);
   }
  }
 }
 const front=e.front;
 if(front){
  const kind=front.finish==='mirror'?'mirror-panel':front.finish==='glass'?'glass-panel':'cabinet-door',gap=.125,leaf=(front.kind==='double'||front.kind==='sliding')?w/2:w;
  if(front.kind==='bifold'){
   const first=parts.length,l=w/2,t=front.opening/100,angle=t*Math.PI/2,pivot:Point=[x+gap,depth+.1,y],mx=x+gap+l*Math.cos(angle),mv=depth+.1+l*Math.sin(angle),offset=.55*t;
   box(kind,x+gap,depth+.1,y+gap,l-2*gap,.5,h-2*gap,angle,pivot);
   box(kind,mx,mv+offset,y+gap,l-2*gap,.5,h-2*gap,-angle,[mx,mv+offset,y]);
   box('door-handle',mx+(l-2)*Math.cos(angle),mv+offset-(l-2)*Math.sin(angle),y+h/2,.4,.6,4,-angle);
   if(front.hinge==='right')for(const part of parts.slice(first))part.corners=part.corners.map(p=>[2*x+w-p[0],p[1],p[2]]);
   return parts;
  }
  const addLeaf=(u:number,hinge:'left'|'right',index:number)=>{
   let v=depth+.1,shift=0,angle=0;
   if(front.kind==='sliding'){v+=index*.7;shift=front.hinge==='right'&&index===0?front.opening/100*(leaf-gap):front.hinge==='left'&&index===1?-front.opening/100*(leaf-gap):0;}
   else if(front.kind!=='fixed')angle=front.opening/100*Math.PI/2*(hinge==='left'?1:-1);
   const start=u+gap+shift,pivot:Point=[hinge==='left'?start:u+leaf-gap,v,y];
   box(kind,start,v,y+gap,leaf-2*gap,.5,h-2*gap,angle,pivot);
   if(front.kind!=='fixed')box('door-handle',hinge==='left'?start+leaf-2:start+1,v+.6,y+h/2,.4,.6,4,angle,pivot);
  };
  addLeaf(x,front.kind==='double'?'left':front.hinge,0);if(front.kind==='double'||front.kind==='sliding')addLeaf(x+leaf,'right',1);
 }
 return parts;
}

/** Shared elevation symbol in inch coordinates, y down. No user text is interpolated. */
export function cabinetFittingElevation(e:Pick<ClosetZone,'x'|'y'|'width'|'height'|'front'|'fitting'|'fittingDepth'>,frameHeight:number,depth=e.fittingDepth??24):string {
 const {x,width:w,height:h}=e,y=frameHeight-e.y-h,f=e.fitting;let svg='';
 if(f){
  if(f.kind==='corner-carousel'){const levels=Math.max(1,Math.min(8,Math.trunc(f.levels)||1));svg+=`<path d="M ${x+w/2} ${y+1} v ${h-2}"/>`;for(let i=0;i<levels;i++)svg+=`<ellipse cx="${x+w/2}" cy="${y+h-1-i*(h-3)/levels}" rx="${Math.max(1,(Math.min(w,depth)-3)/2)}" ry="1.2"/>`;}
  else if(f.kind==='pull-out-mirror'){const reveal=Math.max(.6,Math.sin(Math.max(0,f.position/50-1)*Math.PI/2)*Math.min(12,w-3)),mh=Math.min(48,h-3),my=y+h-2-mh;svg+=`<rect x="${x+2}" y="${my}" width="${reveal}" height="${mh}" fill="#c5d7df"/><path d="M ${x+2} ${my+1} l ${reveal} ${Math.min(40,mh-2)}"/>`;}
  else if(f.kind==='pull-down-rail'){const drop=f.travel*(1-Math.cos(f.position/100*Math.PI/2));svg+=`<path d="M ${x+1} ${y+f.travel+3} L ${x+1} ${y+3+drop} H ${x+w-1} L ${x+w-1} ${y+f.travel+3} M ${x+w/2} ${y+3+drop} v 18"/>`;}
  else if(f.kind==='trouser-rack'){for(let i=1;i<9;i++)svg+=`<path d="M ${x+i*w/9} ${y+3} v ${Math.max(1,Math.min(h-6,34))}"/>`;}
  else svg+=`<rect x="${x+1}" y="${y+h-Math.min(h-2,f.kind==='basket'?16:4)}" width="${Math.max(1,w-2)}" height="${Math.min(h-2,f.kind==='basket'?14:2)}"/>`;
 }
 if(e.front){const front=e.front,fill=front.finish==='mirror'?'#c5d7df':front.finish==='glass'?'#d7e8ee':'#d9c5a8',opacity=front.finish==='glass'?.24:.88,leaves=['double','bifold','sliding'].includes(front.kind)?2:1;
  for(let i=0;i<leaves;i++){const leaf=w/leaves,projected=['hinged','double','bifold'].includes(front.kind)?Math.max(.4,leaf*Math.cos(front.opening/100*Math.PI/2)):leaf,shift=front.kind==='sliding'?(front.hinge==='right'&&i===0?front.opening/100*leaf:front.hinge==='left'&&i===1?-front.opening/100*leaf:0):0,rightHinge=front.kind==='double'?i===1:front.hinge==='right',px=front.kind==='bifold'?(front.hinge==='left'?x+i*projected:x+w-(i+1)*projected):x+i*leaf+shift+(rightHinge&&front.kind!=='sliding'?leaf-projected:0);svg+=`<rect data-cabinet-front="${front.kind}" x="${px}" y="${y}" width="${projected}" height="${h}" fill="${fill}" fill-opacity="${opacity}"/>`;if(front.finish!=='solid')svg+=`<path d="M ${px+projected*.25} ${y+h*.7} l ${projected*.4} -${h*.35}"/>`;}
 }
 return `<g data-cabinet-fitting="${f?.kind??'front'}" fill="none" stroke="#6a6b69" stroke-width=".25" pointer-events="none">${svg}</g>`;
}
