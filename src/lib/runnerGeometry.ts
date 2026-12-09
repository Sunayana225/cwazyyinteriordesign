import type {PlanningOptions,DrawerConfig} from '@/types/closet';
/** Product equations refer to the INNER drawer width. No universal side gap is
 * assumed. Longest compatible box wins; stock and assembly totals are checked later. */
export function runnerGeometry(width:number,depth:number,height:number,p:PlanningOptions){
 const h=p.hardware;if(!h)return null;
 const panel=p.fabrication?.panelThickness??.75,side=p.fabrication?.drawerSideThickness??.25,opening=width-2*panel,t=p.tolerances,delta=2*(t?.cutError??0)+4*(t?.materialError??0);
 const products=h.runners.filter(r=>(h.selection==='auto'||r.sku===h.selection)&&r.stock>0&&(t?.cutError??0)<=r.lengthTolerance+1e-7&&r.cabinetDepth+(t?.cutError??0)+(t?.materialError??0)<=depth+1e-7&&opening-(t?.cutError??0)-2*(t?.materialError??0)>=r.openingMin&&opening+(t?.cutError??0)+2*(t?.materialError??0)<=r.openingMax&&side-(t?.materialError??0)>=r.sideMin-1e-7&&side+(t?.materialError??0)<=r.sideMax+1e-7&&height-(t?.cutError??0)>=r.minimumHeight&&r.deductionMax-r.deductionMin+1e-7>=2*delta&&(h.grossDrawerKg===null||h.grossDrawerKg<=r.grossRatedKg)&&r.requires.every(c=>(h.components.find(a=>a.sku===c.sku)?.stock??0)>=c.quantity)).sort((a,b)=>b.drawerLength-a.drawerLength||a.price-b.price||a.sku.localeCompare(b.sku));
 const r=products[0];if(!r)return null;const boxWidth=opening-(r.deductionMin+r.deductionMax)/2+2*side;
 if(boxWidth<=2*side||boxWidth>opening)return null;
 return {width:boxWidth,depth:r.drawerLength,sideThickness:side,runnerSKU:r.sku,extension:r.extension};
}
export function fitRunner(drawer:DrawerConfig,width:number,depth:number,p:PlanningOptions):DrawerConfig|null {if(!p.hardware)return drawer;const geometry=runnerGeometry(width,depth,drawer.height,p);return geometry?{...drawer,...geometry}:null;}
export const siteInset=(p?:PlanningOptions)=>(p?.tolerances?.siteError??0)+(p?.tolerances?.installationGap??0)+(p?.tolerances?.movement??0)+(p?.tolerances?.cutError??0);
