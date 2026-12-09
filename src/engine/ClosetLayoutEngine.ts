import {fitRunner,siteInset,runnerGeometry} from '@/lib/runnerGeometry';
import {freeformIssue,cupboardFitIssues,cupboardZones,type CupboardDesign} from '@/lib/freeform';
import {outlineExclusions,rectInOutline} from '@/lib/roomOutline';
import {segmentPlacement,segmentExclusions,localPoint,corners,placedBox,worldPoint} from '@/lib/wallSegments';
import { wallReservations } from '@/lib/wallReservations';
import {elevationBands} from '@/lib/elevationEnvelope';
import {customColumn,customColumnWidth,sampledColumnWidth,customStorageRows,type StorageItem} from '@/lib/customStorage';
import {withShelfSupports} from '@/lib/shelfSupports';
import {decisionObjective,betterObjective,OBJECTIVE_POLICY} from '@/lib/capacityScore';
import {constraintReport} from '@/lib/constraintReport';
import {collectionOrders} from '@/lib/collectionOrders';
import {alternativeIssues,circulation} from '@/lib/roomGeometry';
import { drawingRecordIssue, type DrawingRecord } from '@/lib/drawingRecord';
import {measuredTies,tieTrayCapacity} from '@/lib/tieStorage';
import { shoeShelves, shoeColumnWidth } from '@/lib/shoePlanning';
import { remainingInventory, type InventoryBudget } from '@/lib/inventoryBudget';
import { hangingWidths } from '@/lib/hangingAllocation';
import { withUpperStorage } from '@/lib/upperStorage';
import { selectColumns } from '@/lib/columnSelection';
import { accessoryShelves } from '@/lib/accessoryShelves';
import { reserveInventory, validInventoryPlanning } from '@/lib/inventoryPlanning';
import { validColumns, resolveColumns, COLUMN_MIN_WIDTH } from '@/lib/layoutColumns';
import type { ZoneOverrides, LayoutColumn } from '@/types/closet';
import { EMPTY_WARDROBE, LIMITS, SHOE_SPACING, foldedDemand, hangingDemand, capacityReport, ELEMENT_FIT, elementFits, TOE_KICK } from '@/lib/design';
import { shoeLengths, bagDimensions } from '@/lib/fitMeasurements';
import { MAX_DIMENSION, MAX_HEIGHT, MAX_INVENTORY, validPlanning, planningIssues, freeSpans, wallFootprint, overlaps } from '@/lib/planning';
import type { PlanningOptions } from '@/types/closet';
﻿import {
  ClosetType, DrawerPosition, LayoutWarning, VillaAmenities,
  WardrobeItems, ShoeCollection, UserPreferences,
  ClosetLayout, ClosetWall, ClosetZone, ShelfConfig, RodConfig, DrawerConfig,
  ClosetCalculationInput,
} from '@/types/closet';

// â”€â”€ Wall content role â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
type WallRole =
  | 'all'                // single-wall types  -  everything on one wall
  | 'hanging-only'       // back wall of L/U/corridor  -  long + double hang
  | 'drawers-only'       // left wall of U-shape  -  drawers + short hang above
  | 'shoes-only'         // right wall of U-shape  -  dedicated shoe wall
  | 'drawers-and-shoes'; // L-shape side wall / corridor Wall B

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Architectural constants  (sourced from drawing encyclopedia v1.0)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const UNIT_DEPTH  = 24;  // standard storage unit depth
const SHELF_THICK = 1;   // shelf panel thickness
const ROD_INSET   = 1.5; // inches from shelf underside to rod centre


// Rod heights A.F.F. from drawing encyclopedia Ch.14
const ROD_LONG    = 66;  // single long-hang rod  (66" A.F.F. = floor to rod)
const ROD_DBL_HI  = 78;  // double hang upper rod (6'-6")
const ROD_DBL_LO  = 40;  // double hang lower rod (3'-4")

// Shoe shelf clear-space between shelves (Ch.15 reference)
const DRAWER_STD  = 9;   // standard drawer height (inches)
const DRAWER_JEW  = 3;   // shallow jewelry drawer
const DRAWER_GAP  = 1;   // gap between drawer faces
const DRAWER_MARG = 2;   // top + bottom clearance inside drawer zone

// Column minimum widths
const COL_HANG_MIN = COLUMN_MIN_WIDTH['long-hang'];
const COL_SHOE_W   = 24;  // preferred minimum for a dedicated shoe column



// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Engine
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export class ClosetLayoutEngine {
  private customRemaining:StorageItem[]=[];
  private customShare=.5;
  private thresholdWidths=false;
  private drawingRecord?:DrawingRecord;
  private remaining: InventoryBudget | undefined;
  private ceilingHeight: number;
  private customCabinetHeight: boolean;
  private H: number;       // ceiling height
  private W: number;       // primary width (single-wall) or room width (walk-in)
  private D: number;       // unit depth
  private roomW: number;   // room width
  private roomD: number;   // room depth (door-to-back)
  private closetType: ClosetType;
  private drawerPosition: DrawerPosition;
  private wardrobe: WardrobeItems;
  private shoes: ShoeCollection;
  private prefs: UserPreferences;
  private amenities: VillaAmenities;
  private inputWarnings: string[] = [];
  private normalizedWarnings: string[] = [];
  private planning:PlanningOptions;
  /** Canvas-edited column recipes per wall. Validated on the way in, so a corrupt
   * override degrades to the engine's own layout instead of breaking the design. */
  private columns:NonNullable<ZoneOverrides['columns']>;
  private freeform:NonNullable<ZoneOverrides['freeform']>;
  private inputCorrections: NonNullable<ClosetLayout['inputCorrections']> = [];

  // ── Layer 1: Input normaliser ─────────────────────────────────────────────
  // Enforces supported planning bounds.
  // The drawing engine scales dynamically to any size.
  private static normDim(val: number, min: number, max: number, def: number): number {
    const n = Number(val);
    if (!isFinite(n) || n <= 0) return def;
    return Math.min(Math.max(n, min), max);
  }

  constructor(input: ClosetCalculationInput) {
    this.drawingRecord=drawingRecordIssue(input.drawingRecord)?undefined:input.drawingRecord;
    this.planning=validPlanning(input.planning)?input.planning??{}:{};
    if(!validPlanning(input.planning))this.inputWarnings.push('Invalid planning constraints were not applied: '+planningIssues(input.planning).join('; ')+'. Correct the inputs before relying on this layout.');
    this.columns=validColumns(input.zoneOverrides?.columns)?input.zoneOverrides?.columns??{}:{};
    this.freeform=freeformIssue(input.zoneOverrides?.freeform)===null?input.zoneOverrides?.freeform??{}:{};
    if(freeformIssue(input.zoneOverrides?.freeform))this.inputWarnings.push('Free design was not applied: invalid canvas data.');
    const rawH     = input.dimensions.height;
    const rawW     = input.dimensions.width;
    const rawD     = input.dimensions.depth ?? UNIT_DEPTH;
    const rawRoomW = input.roomDimensions?.roomWidth ?? input.dimensions.width;
    const rawRoomD = input.roomDimensions?.roomDepth ?? Math.max(input.dimensions.width * 0.75, 60);

    // Use the same supported bounds as the dimension form.
    // The renderer scales dynamically to any width/height via calcScale() + drawH.
    // Custom cabinet depth is independent of room depth.
    this.H = ClosetLayoutEngine.normDim(rawH, LIMITS.height, MAX_HEIGHT, 108);
    this.ceilingHeight = this.H;
    this.customCabinetHeight = input.dimensions.cabinetHeight !== undefined;
    if(this.customCabinetHeight){
      const requested=input.dimensions.cabinetHeight!;
      this.H=Math.min(this.ceilingHeight,ClosetLayoutEngine.normDim(requested,LIMITS.height,MAX_HEIGHT,this.ceilingHeight));
      if(this.H!==requested){this.inputWarnings.push('Cabinet height adjusted to fit the ceiling and supported range.');this.inputCorrections.push({field:'Cabinet height',requested,effective:this.H});}
    }
    this.W = ClosetLayoutEngine.normDim(rawW, LIMITS.width, MAX_DIMENSION, 120);
    this.D = ClosetLayoutEngine.normDim(rawD, LIMITS.depthMin, LIMITS.depthMax,                      UNIT_DEPTH);
    this.closetType     = input.closetType ?? 'reach-in';
    this.drawerPosition = input.zoneOverrides?.drawerPosition ?? 'bottom';
    this.roomW = ClosetLayoutEngine.normDim(rawRoomW, LIMITS.width, MAX_DIMENSION, this.W);
    this.roomD = ClosetLayoutEngine.normDim(rawRoomD, LIMITS.roomDepth, MAX_DIMENSION, Math.max(this.W * 0.75, 60));
    const cleanCounts = <T extends object>(value: T): T => Object.fromEntries(Object.entries(value).map(([key, val]) => {
      if (key === 'jewelry') return [key, !!val];
      const clean = typeof val === 'number' && Number.isFinite(val) ? Math.min(MAX_INVENTORY,Math.max(0, Math.floor(val))) : 0;
      if (clean !== val) this.inputWarnings.push(key + ' adjusted to ' + clean + ': use a whole count from 0 to '+MAX_INVENTORY+'.');
      return [key, clean];
    })) as T;
    this.wardrobe = cleanCounts({ ...EMPTY_WARDROBE, ...input.wardrobe });
    if(this.planning.storageItems?.some(item=>item.collection==='jewelry'&&item.quantity>0))this.wardrobe.jewelry=false;
    this.shoes = cleanCounts({ boots: 0, heels: 0, sneakers: 0, flats: 0, ...(input.shoes as Partial<ShoeCollection>) });
    if(validInventoryPlanning(input.inventoryPlanning)){const reserved=reserveInventory({wardrobe:this.wardrobe,shoes:this.shoes},input.inventoryPlanning?.reserve);this.wardrobe=reserved.wardrobe;this.shoes=reserved.shoes;}
    this.prefs     = input.userInfo;
    this.amenities = input.amenities ?? {};

    for (const [field, raw, effective] of [
      ['Height', rawH, this.ceilingHeight], ['Width', rawW, this.W], ['Cabinet depth', rawD, this.D],
      ['Room width', rawRoomW, this.roomW], ['Room depth', rawRoomD, this.roomD],
    ] as const) {
      if (raw !== effective) { this.inputWarnings.push(field + ' adjusted from ' + raw + ' to ' + effective + ' inches.'); this.inputCorrections.push({ field, requested: raw, effective }); }
    }
    this.normalizedWarnings=[...this.inputWarnings];
  }

  // â”€â”€ Public API â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  public calculateLayout(): ClosetLayout {
    const orders=collectionOrders(this.planning.storageItems??[]),firstOrder=orders[0]??[];
    let best=this.calculateCandidate(new Set(),firstOrder,.5),examined=1;
    const automatic=best.walls.filter(w=>w.wallId!=='island-unit'&&!this.columns[w.wallId]?.length&&!this.freeform[w.wallId]&&(!this.planning.walls?.[w.wallId]?.priority||this.planning.walls[w.wallId]!.priority==='default')).map(w=>w.wallId);
    const masks=this.planning.allocationMode==='adaptive'?Array.from({length:2**automatic.length},(_,mask)=>new Set(automatic.filter((_,i)=>mask&(1<<i)))):[new Set<ClosetWall['wallId']>()];
    const issueKeys=(layout:ClosetLayout)=>new Set([...constraintReport(layout).errors.filter(result=>result.rule!=='required-demand').map(result=>result.id),...alternativeIssues(layout).filter(([kind])=>kind!=='validation').flatMap(([kind,issues])=>issues.map(issue=>kind+':'+issue))]);
    let objective=decisionObjective(best,this.prefs.priorityItems),conflicts=issueKeys(best);
    const shares=firstOrder.length?[.5,.25,.75,1]:[.5];let limited=false;
    for(const threshold of (this.planning.searchBudget===192&&firstOrder.length?[false,true]:[false])){
      const passLimit=threshold?192:64;
      search:for(const share of shares)for(const order of orders)for(const mask of masks){
        if(!threshold&&share===.5&&order===firstOrder&&mask.size===0)continue;
        if(examined>=passLimit){limited=true;break search;}
        const candidate=this.calculateCandidate(mask,order,share,threshold);examined++;
        const next=decisionObjective(candidate,this.prefs.priorityItems),issues=issueKeys(candidate);
        if(betterObjective(next,objective)&&[...issues].every(issue=>conflicts.has(issue))){best=candidate;objective=next;conflicts=issues;}
      }
    }
    best.decision={policyVersion:OBJECTIVE_POLICY,candidatesExamined:examined,termination:limited?'evaluation limit':'complete',objective,status:conflicts.size?'candidate-with-conflicts':objective.mustFitDeficit>0?'unmet-required-demand':'candidate'};
    if(examined>1)best.recommendations.unshift(`Compared ${examined} deterministic allocation candidates using category/unit demand groups, protected collections, and preserved manual wall rules. ${limited?'Search reached its evaluation limit;':'Bounded search completed;'} global optimality is not established.`);
    return best;
  }

  private partitionRunnerBanks(zones:ClosetZone[],depth:number):ClosetZone[]{
    if(!this.planning.hardware)return zones;
    return zones.flatMap(zone=>{
      if(zone.type!=='drawers'||!zone.drawers?.length||zone.storageItemId)return [zone];
      for(let count=1;count<=64;count++){
        const width=zone.width/count;
        if(zone.drawers.every(d=>runnerGeometry(width,depth,d.height,this.planning))){
          if(count===1)return [zone];
          return Array.from({length:count},(_,i)=>({...zone,x:zone.x+i*width,width,drawers:zone.drawers!.map(d=>({...d}))}));
        }
      }
      return [zone];
    });
  }
  private hardwareStock=new Map<string,number>();
  private fitHardwareDrawer(drawer:DrawerConfig,width:number,depth:number):DrawerConfig|null {
    const fitError=(this.planning.tolerances?.cutError??0)+2*(this.planning.tolerances?.materialError??0);if(fitError)drawer={...drawer,fitError};
    const h=this.planning.hardware;if(!h)return drawer;
    const planning={...this.planning,hardware:{...h,runners:h.runners.map(r=>({...r,stock:this.hardwareStock.get(r.sku)??r.stock})),components:h.components.map(c=>({...c,stock:this.hardwareStock.get(c.sku)??c.stock}))}};
    const fitted=fitRunner(drawer,width,depth,planning);if(!fitted)return null;
    const r=h.runners.find(r=>r.sku===fitted.runnerSKU)!;
    this.hardwareStock.set(r.sku,(this.hardwareStock.get(r.sku)??r.stock)-1);
    for(const c of r.requires){const product=h.components.find(p=>p.sku===c.sku)!;this.hardwareStock.set(c.sku,(this.hardwareStock.get(c.sku)??product.stock)-c.quantity);}
    return fitted;
  }
  private calculateCandidate(adaptiveWalls:ReadonlySet<ClosetWall['wallId']>=new Set(),order:StorageItem[]=[],share=.5,threshold=false):ClosetLayout {
    this.hardwareStock=new Map();
    this.thresholdWidths=threshold;
    this.customShare=share;
    this.customRemaining=structuredClone(order);
    this.inputWarnings=[...this.normalizedWarnings];
    this.remaining = { wardrobe: { ...this.wardrobe }, shoes: { ...this.shoes } };
    let walls: ClosetWall[];
    try { walls = this.buildAllWalls(adaptiveWalls).map(w=>({...w,elevationRef:this.drawingRecord?.wallReferences?.[w.wallId]?.trim()||w.elevationRef})); }
    finally { this.remaining = undefined; }
    const aisleWarnings  = this.planning.wallSegments?.length?[]:this.planning.tolerances?circulation({dimensions:{width:this.W,height:this.H,depth:this.D},roomDimensions:{roomWidth:this.roomW,roomDepth:this.roomD},walls,planning:this.planning} as ClosetLayout).aisles.filter(a=>a.width<this.clearance).map(a=>`${a.name}: ${a.width.toFixed(2)} in; target ${this.clearance} in.`):this.checkAisles();
    const layoutWarnings = this.checkZoneConstraints(walls);
    const capacity = capacityReport({ wardrobe: this.wardrobe, shoes: this.shoes, planning:this.planning }, walls);
    for (const row of capacity) if (row.required > row.available + 0.01) layoutWarnings.push({
      id: 'capacity-' + row.label, severity: 'caution', message: row.label + ' shortfall',
      designerNote: row.required.toFixed(1) + ' ' + row.unit + ' required; ' + row.available.toFixed(1) + ' provided. Allocate additional storage or reduce the inventory.',
    });
    const zones          = walls[0]?.zones ?? [];  // backward-compat

    return {
      planning:this.planning,
      closetType: this.closetType,
      dimensions: { width: this.W, height: this.ceilingHeight, depth: this.D, ...(this.customCabinetHeight?{cabinetHeight:this.H}:{}) },
      walls,
      roomDimensions: { roomWidth: this.roomW, roomDepth: this.roomD },
      capacity,
      zones,
      aisleWarnings,
      layoutWarnings,
      inputWarnings: [...new Set(this.inputWarnings)],
      inputCorrections: this.inputCorrections,
      totalStorage:     this.calcStorage(walls),
      utilizationScore: this.calcUtilization(walls),
      recommendations:  [...aisleWarnings, ...this.calcRecommendations(walls)],
    };
  }

  // â”€â”€ Wall factory  -  one entry per closet type â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private buildAllWalls(adaptiveWalls:ReadonlySet<ClosetWall['wallId']>=new Set()): ClosetWall[] {
    type WallRequest = [ClosetWall['wallId'], string, string, number, number, WallRole];
    const sideW = Math.max(this.roomD - this.depthFor('back'), 0);
    let requests: WallRequest[];
    switch (this.closetType) {
      case 'walkin-l':
        requests = [
          ['back', 'BACK WALL', 'EL-A', this.roomW, this.D, 'hanging-only'],
          ['left', 'LEFT WALL', 'EL-B', sideW, this.D, 'drawers-and-shoes'],
        ]; break;
      case 'walkin-u':
      case 'island':
        requests = [
          ['back', 'BACK WALL', 'EL-A', this.roomW, this.D, 'hanging-only'],
          ['left', 'LEFT WALL', 'EL-B', sideW, this.D, 'drawers-only'],
          ['right', 'RIGHT WALL', 'EL-C', sideW, this.D, 'shoes-only'],
        ]; break;
      case 'corridor':
        requests = [
          ['corridor-a', 'WALL A', 'EL-A', this.roomD, this.D, 'hanging-only'],
          ['corridor-b', 'WALL B', 'EL-B', this.roomD, this.D, 'drawers-and-shoes'],
        ]; break;
      default:
        requests = [['back', 'BACK WALL', 'EL-A', this.closetType === 'walkin-single' ? this.roomW : this.W, this.D, 'all']];
    }
    if(this.planning.wallSegments?.length)requests=this.planning.wallSegments.map((s,i)=>[s.wallId,s.label,`EL-${String.fromCharCode(65+i)}`,Math.hypot(s.end.x-s.start.x,s.end.y-s.start.y),this.D,'all']);
    // Allocate explicit wall choices first; keep the public/drawing wall order.
    // This prevents a spare span on an earlier wall consuming a later priority.
    const rank = (request: WallRequest) => (this.columns[request[0]]?.length||this.freeform[request[0]]) ? 2
      : this.planning.walls?.[request[0]]?.priority && this.planning.walls[request[0]]!.priority !== 'default' ? 1 : 0;
    const walls: ClosetWall[] = new Array(requests.length);
    requests.map((request, index) => ({ request, index }))
      .sort((a, b) => rank(b.request) - rank(a.request) || a.index - b.index)
      .forEach(({ request, index }) => { const candidate:WallRequest=[...request];if(adaptiveWalls.has(candidate[0]))candidate[5]='all';walls[index] = this.wall(...candidate,walls.filter(Boolean)); });
    if (!this.planning.wallSegments?.length && this.closetType === 'island' && this.islandWidth() >= 36){const island=this.buildIslandWall(this.islandWidth(),36),box=wallFootprint(island,{dimensions:{width:this.W,height:this.H,depth:this.D},roomDimensions:{roomWidth:this.roomW,roomDepth:this.roomD},walls});if(island.width<=4||island.unitDepth<=4||island.height<=4)this.inputWarnings.push('Island omitted: allowances leave no usable cabinet envelope.');else if(!this.planning.roomOutline||rectInOutline(box,this.planning.roomOutline))walls.push(island);else this.inputWarnings.push('Island omitted: countertop extends outside the measured room boundary.');}
    return walls;
  }

  private wall(
    wallId:ClosetWall['wallId'],label:string,elevationRef:string,width:number,unitDepth:number,role:WallRole,allocated:ClosetWall[]=[],
  ):ClosetWall {
    const originalDepth=this.D,backDepth=Math.max(0,this.depthFor('back')-2*siteInset(this.planning)),originalPrefs=this.prefs,originalHeight=this.H;
    const wallOptions=this.planning.walls?.[wallId];
    const allowance=siteInset(this.planning),wallTop=Math.max(0,Math.min(originalHeight,wallOptions?.ceilingHeight??this.ceilingHeight)-allowance);
    unitDepth=Math.max(0,this.depthFor(wallId)-2*allowance);this.D=Math.max(0,unitDepth-(wallOptions?.baseboard??0)-(this.planning.fabrication?.backThickness??0));
    for(const [kind,length] of Object.entries(shoeLengths(this.planning)))if(this.shoes[kind as keyof ShoeCollection]>0&&length>this.D){
      this.inputWarnings.push(`${label}: ${kind} need ${length} in of shelf depth including clearance; usable cabinet depth is ${this.D} in after baseboard allowance. These pairs remain unallocated on this wall.`);
    }
    const floorOffset=(wallOptions?.floorOffset??0)+allowance;this.H=Math.max(0,wallTop-floorOffset);
    const priority=this.planning.walls?.[wallId]?.priority;
    const roleMap:Record<string,WallRole>={hanging:'hanging-only',shoes:'shoes-only',folded:'drawers-only',accessories:'all'};
    role=roleMap[priority??'']??role;
    if(priority==='accessories')this.prefs={...this.prefs,priorityItems:['accessories']};
    // Opening measurements are above finished floor, while builders work relative
    // to the raised cabinet base. Compare both bounds in the same coordinates.
    const reserved=(this.planning.windows??[]).map((w,i)=>({window:w,index:i})).filter(({window:w})=>w.wall===wallId&&w.sill<wallTop&&w.sill+w.height>floorOffset+TOE_KICK).map(({window:w,index})=>({start:w.offset,end:w.offset+w.width,source:{kind:'window' as 'window'|'obstacle',id:w.id,label:`Window ${index+1}${w.label?`: ${w.label}`:''}`}}));
    const segment=this.planning.wallSegments?.find(s=>s.wallId===wallId),surveyPlacement=segment?segmentPlacement(segment):undefined,placement=surveyPlacement?{...surveyPlacement,...worldPoint(surveyPlacement,0,allowance)}:undefined;
    const prototype:ClosetWall={wallId,label,elevationRef,width,height:wallTop,unitDepth,zones:[],...(placement?{placement,...(allowance?{surveyPlacement}:{})}:{}),...(allowance?{inset:allowance}:{})};
    const footprint=wallFootprint(prototype,{dimensions:{width:this.W,height:this.H,depth:originalDepth},roomDimensions:{roomWidth:this.roomW,roomDepth:this.roomD},walls:[{...prototype,wallId:'back',unitDepth:backDepth}]});
    const clearanceFootprint=placement?placedBox(placement,-allowance,-allowance,width+2*allowance,unitDepth+2*allowance):{...footprint,x:footprint.x-allowance,y:footprint.y-allowance,width:footprint.width+2*allowance,depth:footprint.depth+2*allowance};
    for(const obstacle of this.planning.obstacles??[])if(overlaps(clearanceFootprint,obstacle)){
      if(placement){const xs=corners(obstacle).map(q=>localPoint(placement,q).x);reserved.push({start:Math.min(...xs),end:Math.max(...xs),source:{kind:'obstacle',id:obstacle.id,label:`Obstacle: ${obstacle.label}`}});continue;}
      const vertical=['left','right','corridor-a','corridor-b'].includes(wallId);
      reserved.push({start:vertical?obstacle.y-footprint.y:obstacle.x-footprint.x,end:vertical?obstacle.y+obstacle.depth-footprint.y:obstacle.x+obstacle.width-footprint.x,source:{kind:'obstacle',id:obstacle.id,label:`Obstacle: ${obstacle.label}`}});
      this.inputWarnings.push(`${label}: storage excluded around obstacle ${obstacle.label}.`);
    }
    if(placement){
      const outline=this.planning.roomOutline??[{x:0,y:0},{x:this.roomW,y:0},{x:this.roomW,y:this.roomD},{x:0,y:this.roomD}];
      for(const [start,end]of segmentExclusions({...placement,...worldPoint(placement,0,-allowance)},width,unitDepth+2*allowance,outline))reserved.push({start,end,source:{kind:'obstacle',id:'room-outline',label:'Outside measured room boundary'}});
      for(const wall of allocated)if(wall.placement)for(const zone of wall.zones){const prior=placedBox(wall.placement,zone.x,0,zone.width,wall.unitDepth);if(overlaps(footprint,prior)){const xs=corners(prior).map(q=>localPoint(placement,q).x);reserved.push({start:Math.min(...xs),end:Math.max(...xs),source:{kind:'obstacle',id:`adjacent-${wall.wallId}`,label:`Corner clearance: ${wall.label}`}});}}
    }else if(this.planning.roomOutline)for(const [start,end]of outlineExclusions(['left','right','corridor-a','corridor-b'].includes(wallId)?{...footprint,x:footprint.x-allowance,width:footprint.width+2*allowance}:{...footprint,y:footprint.y-allowance,depth:footprint.depth+2*allowance},['left','right','corridor-a','corridor-b'].includes(wallId),this.planning.roomOutline))reserved.push({start,end,source:{kind:'obstacle',id:'room-outline',label:'Outside measured room boundary'}});
    if(allowance){this.inputWarnings.push(`${label}: ${allowance.toFixed(3)} in combined site, installation, movement and cutting allowance applied.`);}
    if(this.D<=0)reserved.push({start:0,end:width,source:{kind:'obstacle',id:'no-usable-depth',label:'No usable depth after allowances'}});
    const fitAround=this.planning.windowStrategy==='fit-around';
    const reservations=wallReservations(width,fitAround?reserved.filter(range=>range.source.kind!=='window'):reserved),excluded=reservations.map(r=>[r.start,r.end] as [number,number]);
    const spans=freeSpans(width,excluded).map(([a,b])=>[a+allowance,b-allowance] as [number,number]).filter(([a,b])=>b>a);
    const banded=fitAround||!!wallOptions?.ceilingProfile?.length;
    const wallHeight=this.H,profile=wallOptions?.ceilingProfile,maxSlope=profile?.reduce((n,p,i)=>i?Math.max(n,Math.abs((p.height-profile[i-1].height)/(p.offset-profile[i-1].offset))):n,0)??0,roofAllowance=allowance+maxSlope*(this.planning.tolerances?.siteError??0);
    const effectiveProfile=allowance||roofAllowance?profile?.map(point=>({...point,height:Math.max(0,point.height-roofAllowance)})):profile;
    const free=this.freeform[wallId];
    if(free){
      try{
        const checkedPlanning=allowance?{...this.planning,windows:this.planning.windows?.map(w=>({...w,offset:w.offset-allowance,width:w.width+2*allowance,sill:Math.max(0,w.sill-allowance),height:w.height+2*allowance}))}:this.planning;
        const issues=cupboardFitIssues(free,prototype,checkedPlanning,{floor:floorOffset+TOE_KICK,depth:this.D,spans,profile:effectiveProfile});
        const zones=issues.length?[]:this.freeZones(free,prototype,this.D);
        if(issues.length)this.inputWarnings.push(`Free design for ${label} was not applied: ${issues.slice(0,8).join(' ')}`);
        return {...prototype,zones,...(reservations.length?{reservations}:{})};
      }finally{this.D=originalDepth;this.H=originalHeight;this.prefs=originalPrefs;}
    }
    let zones=spans.flatMap(([start,end])=>{
      if(!banded)return this.buildWall(wallId,label,elevationRef,end-start,unitDepth,role,spans.length===1&&end-start>=width-.001).zones.map(z=>({...z,x:z.x+start}));
      return elevationBands(start,end,wallHeight,floorOffset,effectiveProfile,(this.planning.windows??[]).filter(window=>window.wall===wallId).map(window=>allowance?{...window,offset:window.offset-allowance,width:window.width+2*allowance,sill:Math.max(0,window.sill-allowance),height:window.sill+window.height+allowance-Math.max(0,window.sill-allowance)}:window),fitAround).flatMap(band=>{
        this.H=band.top-band.bottom+TOE_KICK;
        try{return this.buildWall(wallId,label,elevationRef,band.end-band.start,unitDepth,role,true).zones.map(zone=>({...zone,x:zone.x+band.start,y:zone.y+band.bottom-TOE_KICK,rods:zone.rods?.map(rod=>({...rod,height:rod.height+band.bottom-TOE_KICK})),drawers:zone.drawers?.map(drawer=>({...drawer,position:drawer.position+band.bottom-TOE_KICK}))}));}
        finally{this.H=wallHeight;}
      });
    });
    // Append after all spans, so a new shelf above the first span cannot shift
    // organizer IDs belonging to drawers in the second span.
    if(this.planning.upperStorage!==false)zones=withUpperStorage(zones,this.D,this.planning.accessoryShelfOpening);
    zones=withShelfSupports(zones,this.planning);
    this.D=originalDepth;this.H=originalHeight;this.prefs=originalPrefs;
    if(floorOffset)for(const zone of zones){zone.y+=floorOffset;zone.rods?.forEach(r=>r.height+=floorOffset);zone.drawers?.forEach(d=>d.position+=floorOffset);}
    if(excluded.length)this.inputWarnings.push(`${label}: openings and obstacles reserve ${Math.max(0,width-spans.reduce((n,[a,b])=>n+b-a,0)).toFixed(2)} inches of wall width.`);
    return {...prototype,zones,...(reservations.length?{reservations}:{})};
  }

  private get clearance(){return this.planning.clearanceTarget??36;}
  private depthFor(id:ClosetWall['wallId']) { return this.planning.walls?.[id]?.depth??this.D; }

  private freeZones(design:CupboardDesign,wall:ClosetWall,depth:number):ClosetZone[]{
    let zones=withShelfSupports(cupboardZones(design,depth,this.planning),this.planning);
    if(this.planning.hardware||this.planning.tolerances)zones=zones.map(zone=>({...zone,drawers:zone.drawers?.flatMap(drawer=>{const fitted=this.fitHardwareDrawer(drawer,zone.width,depth);if(!fitted)this.inputWarnings.push(`${wall.label}: a free-design drawer was omitted because the selected hardware does not fit. Its intended element remains saved.`);return fitted?[fitted]:[];})}));
    const provided=customStorageRows(this.customRemaining,zones,this.planning);
    this.customRemaining=this.customRemaining.map(item=>({...item,quantity:Math.max(0,item.quantity-(provided.find(row=>row.itemId===item.id)?.available??0))}));
    if(this.remaining)this.remaining=remainingInventory(this.remaining,zones,this.planning);
    return zones;
  }

  /** Build a wall from a user-placed column recipe instead of the engine's own column
   * decision. Each column is still built by the normal zone builders, so an edited wall
   * carries the same rods, shelves and drawer banks a generated one would. */
  private buildZonesFromColumns(columns: LayoutColumn[], width: number): ClosetZone[] {
    const zones: ClosetZone[] = [];
    const drawerH = this.hasAnyDrawers() ? this.calcDrawerStackHeight() : 0;
    let curX = 0;
    for (const column of columns) {
      const w = column.width, top = this.H - TOE_KICK;
      const item=this.planning.storageItems?.find(item=>item.id===column.storageItemId);
      if(item){zones.push(...customColumn(item,w,top,this.D,this.planning).map(zone=>({...zone,x:zone.x+curX})));curX+=w;continue;}
      if(column.storageItemId){this.inputWarnings.push('An edited measured collection is no longer present. Its column remains unallocated; restore the collection or change the column type.');curX+=w;continue;}
      switch (column.type) {
        case 'long-hang':    this.addLongHangZone(zones, curX, w, TOE_KICK, top); break;
        case 'shoe-shelves': this.addShoeColumn(zones, curX, w, TOE_KICK, top); break;
        case 'drawers':      this.addDrawerZone(zones, curX, w, TOE_KICK, Math.max(drawerH, Math.min(top, DRAWER_STD + DRAWER_MARG * 2))); break;
        case 'top-shelves':
          zones.push({ type: 'top-shelves', x: curX, y: TOE_KICK, width: w, height: top,
            shelves: accessoryShelves(w,top,this.D,this.wardrobe.bags,this.wardrobe.belts>0,this.planning.accessoryShelfOpening,this.planning.bagDimensions),
            contentLabel: 'Shelves and accessories' });
          break;
        default:
          if (drawerH > 0) this.buildDrawerAndHang(zones, curX, w, drawerH);
          else this.addShortHangZone(zones, curX, w, TOE_KICK, top);
      }
      curX += w;
    }
    return zones;
  }

  /** Each span sees only unallocated demand. Restore source inventory before
   * reporting, so shortfalls remain relative to the user's full collection. */
  private buildWall(
    wallId: ClosetWall['wallId'], label: string, elevationRef: string,
    width: number, unitDepth: number, role: WallRole,
    /** False when this span is a window/obstacle leftover rather than the whole wall.
     * A narrow leftover reports nothing; a genuinely narrow wall gets shelves. */
    fullSpan = true,
  ): ClosetWall {
    const wardrobe = this.wardrobe, shoes = this.shoes;
    // Explicit recipes describe requested storage, including intentional spare
    // capacity. Their actual capacity still reduces later automatic demand.
    const manual = resolveColumns(this.columns[wallId], { width });
    if (this.remaining && !manual) {
      this.wardrobe = this.remaining.wardrobe;
      this.shoes = this.remaining.shoes;
    }
    try {
      const wall = this.buildWallForDemand(wallId, label, elevationRef, width, unitDepth, role, fullSpan);
      wall.zones=withShelfSupports(wall.zones,this.planning);
      if(this.planning.fabrication)wall.zones=wall.zones.map(zone=>({...zone,drawers:zone.drawers?.map(drawer=>({...drawer,sideThickness:this.planning.fabrication!.drawerSideThickness}))}));
      if(!manual)wall.zones=this.partitionRunnerBanks(wall.zones,this.D);
      if(this.planning.hardware||this.planning.tolerances)wall.zones=wall.zones.map(zone=>({...zone,drawers:zone.drawers?.flatMap(drawer=>{const fitted=this.fitHardwareDrawer(drawer,zone.width,this.D);if(!fitted)this.inputWarnings.push(`${label}: a drawer was omitted because no selected runner fits its dimensions, tolerances and entered gross load.`);return fitted?[fitted]:[];})}));
      const provided=customStorageRows(this.customRemaining,wall.zones,this.planning);
      this.customRemaining=this.customRemaining.map(item=>({...item,quantity:Math.max(0,item.quantity-(provided.find(row=>row.itemId===item.id)?.available??0))}));
      if (this.remaining) this.remaining = remainingInventory(this.remaining, wall.zones,this.planning);
      return wall;
    } finally {
      this.wardrobe = wardrobe;
      this.shoes = shoes;
    }
  }

  private buildWallForDemand(
    wallId:       ClosetWall['wallId'],
    label:        string,
    elevationRef: string,
    width:        number,
    unitDepth:    number,
    role:         WallRole,
    fullSpan =    true,
  ): ClosetWall {
    if (width < LIMITS.width) return { wallId, label, elevationRef, width, height: this.H, unitDepth, zones: [] };
    // A canvas-edited wall replaces the engine's column decision but keeps every other
    // step below (supports, annotation), so overrides are additive per wall.
    const edited = resolveColumns(this.columns[wallId], { width });
    if(edited && edited.length<(this.columns[wallId]?.length??0))this.inputWarnings.push(`${label}: some edited columns cannot meet their minimum widths in this span. Widen the span or revise the column types.`);
    const customZones:ClosetZone[]=[];
    let customWidth=0;
    const priority=this.planning.walls?.[wallId]?.priority;
    const wardrobeDemand=Object.entries(this.wardrobe).some(([,value])=>Number(value)>0)||this.countShoes()>0;
    const customBudget=edited?0:wardrobeDemand?Math.max(0,width*this.customShare):width;
    for(const item of this.customRemaining.filter(item=>item.quantity>0&&(!priority||priority==='default'||priority===item.category))){
      const columnWidth=(this.thresholdWidths?customColumnWidth:sampledColumnWidth)(item,this.H-TOE_KICK,this.D,customBudget-customWidth,this.planning);
      if(!columnWidth)continue;
      customZones.push(...customColumn(item,columnWidth,this.H-TOE_KICK,this.D,this.planning).map(zone=>({...zone,x:zone.x+customWidth})));
      customWidth+=columnWidth;
    }
    width-=customWidth;
    const wantsAccessories = this.wardrobe.bags > 0 || this.wardrobe.belts > 0;
    const hanging=hangingDemand(this.wardrobe,this.planning);
    const clear=this.H-TOE_KICK;
    const otherDemand=(this.hasAnyDrawers()&&elementFits('drawers',clear,this.D))
      ||(this.countShoes()>0&&elementFits('shoe-shelves',clear,this.D)&&this.buildShoeShelves(clear,width).length>0)
      ||(hanging.long>0&&elementFits('long-hang',clear,this.D)&&this.measuredHangingFits('long-hang',clear))
      ||(hanging.short>0&&elementFits('short-hang',clear,this.D)&&this.measuredHangingFits('short-hang',clear));
    const reserve = !edited && wantsAccessories && otherDemand && ['all', 'drawers-only', 'drawers-and-shoes'].includes(role) && width >= 48
      ? Math.min(width / 2, Math.max(this.prefs.priorityItems.includes('accessories') ? 36 : 24,this.wardrobe.bags>0?bagDimensions(this.planning).width+4:0)) : 0;
    const standard = width>=LIMITS.width?(edited ? this.buildZonesFromColumns(edited, width) : this.buildZonesForRole(role, width - reserve)):[];
    const zones=[...customZones,...standard.map(zone=>({...zone,x:zone.x+customWidth}))];
    if (reserve) {
      const shelves=accessoryShelves(reserve,this.H-TOE_KICK,this.D,this.wardrobe.bags,this.wardrobe.belts>0,this.planning.accessoryShelfOpening,this.planning.bagDimensions);
      zones.push({ type: 'top-shelves', x: customWidth+width - reserve, y: TOE_KICK, width: reserve, height: this.H - TOE_KICK, shelves, contentLabel: 'Bags, accessories and adjustable shelves' });
    }
    // Retain useful shelves when the requested elements cannot fit. Never fill a
    // span deliberately excluded by a window or obstacle.
    if (!zones.length && fullSpan) this.addFallbackShelves(zones, 0, width, TOE_KICK, Math.max(1, this.H - TOE_KICK));
    this.annotateZones(zones);
    return { wallId, label, elevationRef, width:width+customWidth, height: this.H, unitDepth, zones };
  }

  /** Island unit — 36" high counter with jewellery drawers + accessory shelf */
  private buildIslandWall(width: number, height: number): ClosetWall {
    width=Math.max(0,width-2*siteInset(this.planning));height=Math.max(0,height-siteInset(this.planning));
    height=Math.min(height,this.H,this.planning.walls?.['island-unit']?.ceilingHeight??this.ceilingHeight);
    const depth=Math.max(0,this.depthFor('island-unit')-2*siteInset(this.planning)-(this.planning.fabrication?.backThickness??0));
    const free=this.freeform['island-unit'];
    if(free){
      const wall:ClosetWall={wallId:'island-unit',label:'ISLAND UNIT',elevationRef:'EL-D',width,height,unitDepth:Math.max(0,this.depthFor('island-unit')-2*siteInset(this.planning)),zones:[]};
      const issues=cupboardFitIssues(free,wall,this.planning,{floor:0,depth});
      if(issues.length)this.inputWarnings.push(`Free design for ISLAND UNIT was not applied: ${issues.slice(0,8).join(' ')}`);
      else wall.zones=this.freeZones(free,wall,depth);
      return wall;
    }
    const canHaveDrawers=elementFits('drawers',height,depth);
    const zones: ClosetZone[] = [];
    // Drawer width is demand-proportional: more folded items → more drawer space.
    // Fractional inches are preserved; the renderer handles sub-inch precision.
    const drawerDemand=this.hasAnyDrawers()?foldedDemand(this.wardrobe)+((this.remaining?.wardrobe??this.wardrobe).jewelry?1:0):0;
    const drawerW  = canHaveDrawers?(drawerDemand>0?Math.max(COLUMN_MIN_WIDTH.drawers,width*Math.min(0.75,0.35+drawerDemand/(drawerDemand+3))):COLUMN_MIN_WIDTH.drawers):0;
    const shelfW   = width - drawerW;
    if(!canHaveDrawers)this.inputWarnings.push('Island drawers omitted: the cabinet depth is too shallow; open shelves are provided instead.');

    // Drawer stack inside the island counter
    const drawers: DrawerConfig[] = [];
    let curY = DRAWER_MARG;
    if ((this.remaining?.wardrobe ?? this.wardrobe).jewelry) {
      drawers.push({ height: DRAWER_JEW, width: drawerW - 4, depth: depth - 6, ...(this.planning.fabrication?{sideThickness:this.planning.fabrication.drawerSideThickness}:{}), position: curY, purpose: 'jewelry' });
      curY += DRAWER_JEW + DRAWER_GAP;
    }
    // Fill remaining height with shallow drawers for accessories
    const remaining = height - curY - DRAWER_MARG;
    const drawerHeight=this.drawerHeight();
    const drawerCount = Math.max(Math.floor(remaining / (drawerHeight + DRAWER_GAP)), 1);
    for (let i = 0; i < drawerCount; i++) {
      drawers.push({ height: drawerHeight, width: drawerW - 4, depth: depth - 6, ...(this.planning.fabrication?{sideThickness:this.planning.fabrication.drawerSideThickness}:{}), position: curY, purpose: i === 0 ? 'belts & ties' : 'accessories' });
      curY += drawerHeight + DRAWER_GAP;
    }
    if(canHaveDrawers)zones.push({ type: 'drawers', x: 0, y: 0, width: drawerW, height, drawers, contentLabel: 'Island drawers' });

    // Open shelf compartment on the other side
    const displayH=height*0.5;
    zones.push({
      type: 'top-shelves', x: drawerW, y: 0, width: shelfW, height,
      shelves: [
        { height: displayH, depth: depth - 4, spacing: height-displayH-SHELF_THICK, count: 1, purpose: 'display' },
      ],
      contentLabel: 'Open display',
    });

    const finalZones=this.planning.hardware||this.planning.tolerances?this.partitionRunnerBanks(zones,depth).map(zone=>({...zone,drawers:zone.drawers?.flatMap(d=>{const fit=this.fitHardwareDrawer(d,zone.width,depth);return fit?[fit]:[];})})):zones;
    return {
      wallId: 'island-unit',
      label: 'ISLAND UNIT',
      elevationRef: 'EL-D',
      width,
      height,
      unitDepth: Math.max(0,this.depthFor('island-unit')-2*siteInset(this.planning)),
      zones:finalZones,
    };
  }

  // â”€â”€ Role dispatcher â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private buildZonesForRole(role: WallRole, W: number): ClosetZone[] {
    const hanging = hangingDemand(this.wardrobe,this.planning);
    const clearHeight=this.H-TOE_KICK;
    const hangingFits=(hanging.long>0&&elementFits('long-hang',clearHeight,this.D)&&this.measuredHangingFits('long-hang',clearHeight))||(hanging.short>0&&elementFits('short-hang',clearHeight,this.D)&&this.measuredHangingFits('short-hang',clearHeight));
    const shoesFit=elementFits('shoe-shelves',clearHeight,this.D)&&Object.entries(this.shoes).some(([key,count])=>count>0&&shoeLengths(this.planning)[key as keyof ShoeCollection]<=this.D);
    const drawersFit=this.hasAnyDrawers()&&elementFits('drawers',clearHeight,this.D);
    const roleHasDemand = role === 'hanging-only' ? hangingFits
      : role === 'shoes-only' ? shoesFit
      : role === 'drawers-only' ? drawersFit
      : role === 'drawers-and-shoes' ? drawersFit || shoesFit : true;
    if (!roleHasDemand) role = 'all';
    switch (role) {
      case 'all':              return this.buildAll(W);
      case 'hanging-only':     return this.buildHanging(W);
      case 'drawers-only':     return this.buildDrawersOnly(W);
      case 'shoes-only':       return this.buildShoesOnly(W);
      case 'drawers-and-shoes':return this.buildDrawersAndShoes(W);
    }
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Role builders
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /**
   * ALL  -  single-wall layout: distributes every item type into columns.
   * Column order (Ch.14): long-hang | double-hang-with-drawers | shoe-shelves
   * AUDIT FIX: Suits are NEVER long-hang — they are double-hang (jacket upper, trousers lower)
   */
  private buildAll(W: number): ClosetZone[] {
    // AUDIT FIX (ISSUE 04): Suits belong entirely in double-hang, never long-hang
    // Long-hang is ONLY for: long dresses, coats, jumpsuits, maxi skirts, full robes
    const longItems  = this.wardrobe.longDresses;
    // Suits go to double-hang: jacket on upper rod, trousers on lower rod
    const shortItems = this.wardrobe.shirts + this.wardrobe.shortJackets +
                       this.wardrobe.pants + this.wardrobe.suits;
    const hasDrawers = this.hasAnyDrawers();
    const totalShoes = this.countShoes();

    let colTypes: ('long-hang' | 'short-hang' | 'shoe-shelves')[] = [];
    if (longItems  > 0)               colTypes.push('long-hang');
    if (shortItems > 0 || hasDrawers) colTypes.push('short-hang');
    if (totalShoes > 0)               colTypes.push('shoe-shelves');
    const accessoryColumn=():ClosetZone[]=>W >= COLUMN_MIN_WIDTH['top-shelves'] ? [{
      type: 'top-shelves', x: 0, y: TOE_KICK, width: W, height: this.H - TOE_KICK,
      shelves: accessoryShelves(W, this.H - TOE_KICK, this.D, this.wardrobe.bags, this.wardrobe.belts>0, this.planning.accessoryShelfOpening,this.planning.bagDimensions),
      contentLabel: this.wardrobe.bags||this.wardrobe.belts?'Bags and accessories':'Spare adjustable storage',
    }] : [];
    if(colTypes.length===0)return accessoryColumn();
    colTypes=this.fitColumnTypes(colTypes,W,hasDrawers);
    if(!colTypes.length&&(this.wardrobe.bags>0||this.wardrobe.belts>0))return accessoryColumn();

    const drawerH    = hasDrawers ? this.calcDrawerStackHeight() : 0;
    // Count the rods that really fit around this drawer position, rather than
    // assuming every short-hang column provides two rods.
    const shortPrototype:ClosetZone[]=[];
    if(hasDrawers)this.buildDrawerAndHang(shortPrototype,0,COL_HANG_MIN,drawerH);
    else this.addShortHangZone(shortPrototype,0,COL_HANG_MIN,TOE_KICK,this.H-TOE_KICK);
    const rodCount=shortPrototype.reduce((n,z)=>n+(z.rods?.length??0),0);
    const widths     = this.distributeWidths(colTypes, W,rodCount);
    const zones: ClosetZone[] = [];
    let curX = 0;

    colTypes.forEach((type, i) => {
      const cW = widths[i];
      if (type === 'shoe-shelves') {
        this.addShoeColumn(zones, curX, cW, TOE_KICK, this.H - TOE_KICK);
      } else if (type === 'long-hang') {
        this.addLongHangZone(zones, curX, cW, TOE_KICK, this.H - TOE_KICK);
      } else {
        if (hasDrawers && drawerH > 0) {
          this.buildDrawerAndHang(zones, curX, cW, drawerH);
        } else {
          this.addShortHangZone(zones, curX, cW, TOE_KICK, this.H - TOE_KICK);
        }
      }
      curX += cW;
    });

    return zones;
  }

  /**
   * HANGING-ONLY  -  back wall of walk-in types: rods span full height, no drawers.
   * Long-hang column (left) + double-hang column (right).
   * AUDIT FIX: Suits are NEVER long-hang — they are double-hang only
   */
  private buildHanging(W: number): ClosetZone[] {
    // AUDIT FIX (ISSUE 04): Suits belong entirely in double-hang, never long-hang
    const longItems  = this.wardrobe.longDresses;
    // All suits go to double-hang (jacket upper + trousers lower)
    const shortItems = this.wardrobe.shirts + this.wardrobe.shortJackets +
                       this.wardrobe.pants + this.wardrobe.suits;

    const hasLong  = longItems  > 0;
    const hasShort = shortItems > 0;

    const zones: ClosetZone[] = [];
    const wanted:('long-hang'|'short-hang')[]=hasLong?(hasShort?['long-hang','short-hang']:['long-hang']):['short-hang'];
    const types=this.fitColumnTypes(wanted,W,false);
    const prototype:ClosetZone[]=[];
    this.addShortHangZone(prototype,0,COL_HANG_MIN,TOE_KICK,this.H-TOE_KICK);
    const widths=this.distributeWidths(types,W,prototype.reduce((n,z)=>n+(z.rods?.length??0),0));
    let x=0;
    types.forEach((type,i)=>{
      if(type==='long-hang')this.addLongHangZone(zones,x,widths[i],TOE_KICK,this.H-TOE_KICK);
      else this.addShortHangZone(zones,x,widths[i],TOE_KICK,this.H-TOE_KICK);
      x+=widths[i];
    });

    return zones;
  }

  /**
   * DRAWERS-ONLY  -  left wall of U-shape: all drawer inventory at base,
   * short-hang above.
   */
  private buildDrawersOnly(W: number): ClosetZone[] {
    const zones: ClosetZone[] = [];
    if (this.hasAnyDrawers()) {
      const dH = this.calcDrawerStackHeight();
      this.buildDrawerAndHang(zones, 0, W, dH);
    } else {
      // No drawers â†’ full-height short hang
      this.addShortHangZone(zones, 0, W, TOE_KICK, this.H - TOE_KICK);
    }
    return zones;
  }

  /**
   * SHOES-ONLY  -  right wall of U-shape: dedicated shoe wall.
   */
  private buildShoesOnly(W: number): ClosetZone[] {
    const zones: ClosetZone[] = [];
    this.addShoeColumn(zones, 0, W, TOE_KICK, this.H - TOE_KICK);
    return zones;
  }

  /**
   * DRAWERS-AND-SHOES  -  L-shape side wall / corridor Wall B.
   * Left portion: drawers + short-hang. Right portion: shoe shelves (if room).
   */
  private buildDrawersAndShoes(W: number): ClosetZone[] {
    const totalShoes = this.countShoes();
    const zones: ClosetZone[] = [];

    if (totalShoes > 0 && elementFits('shoe-shelves',this.H-TOE_KICK,this.D) && W >= COL_HANG_MIN + COL_SHOE_W) {
      const shoeW = this.calcShoeColumnWidth(W - COL_HANG_MIN);
      const hangW = W - shoeW;
      // Hanging/drawer column (left)
      if (this.hasAnyDrawers()) {
        const dH = this.calcDrawerStackHeight();
        this.buildDrawerAndHang(zones, 0, hangW, dH);
      } else {
        this.addShortHangZone(zones, 0, hangW, TOE_KICK, this.H - TOE_KICK);
      }
      // Shoe column (right)
      this.addShoeColumn(zones, hangW, shoeW, TOE_KICK, this.H - TOE_KICK);
    } else {
      // No room for shoe column  -  fallback to drawers-only
      return this.buildDrawersOnly(W);
    }

    return zones;
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Zone construction helpers
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private addLongHangZone(out: ClosetZone[], x: number, w: number, yBottom: number, height: number) {
    if(w<COL_HANG_MIN){this.inputWarnings.push(`Hanging omitted: this span is narrower than the ${COL_HANG_MIN}-inch minimum.`);return;}
    if(!this.zoneFits('long-hang',height))return;
    const requested=this.planning.garmentLengths?.long;
    const rodAFF = Math.min(yBottom + height - SHELF_THICK - ROD_INSET, requested?yBottom+requested+2:ROD_LONG+4);
    if(requested&&rodAFF-yBottom<requested){this.inputWarnings.push('Long garments exceed the available hanging clearance; hanging omitted and demand remains unallocated.');return;}
    out.push({
      type: 'long-hang', x, y: yBottom, width: w, height,
      rods: [{ height: rodAFF, depth: this.D - 2, length: w - 4, purpose: 'long hang' }],
    });
  }

  private addShortHangZone(out: ClosetZone[], x: number, w: number, yBottom: number, height: number) {
    if(w<COL_HANG_MIN){this.inputWarnings.push(`Hanging omitted: this span is narrower than the ${COL_HANG_MIN}-inch minimum.`);return;}
    if (height < 30) return;  // not enough space for any hang zone
    if(!this.zoneFits('short-hang',height))return;
    const zoneTopAFF = yBottom + height;
    const short=this.planning.garmentLengths?.short;
    const upperRod = Math.min(zoneTopAFF - SHELF_THICK - ROD_INSET, Math.max(ROD_DBL_HI, yBottom + (short ? short + 2 : 30)));
    const lowerRod   = short?yBottom+short+2:Math.max(yBottom + 6, ROD_DBL_LO);
    const hasLower   = (upperRod - lowerRod) >= (short?short+2:32) && lowerRod > yBottom + 4;
    if(short&&upperRod-yBottom<short){this.inputWarnings.push('Short garments exceed the available hanging clearance; hanging omitted and demand remains unallocated.');return;}

    const rods: RodConfig[] = [
      { height: upperRod, depth: this.D - 2, length: w - 4, purpose: 'upper rod' },
    ];
    if (hasLower) {
      rods.push({ height: lowerRod, depth: this.D - 2, length: w - 4, purpose: 'lower rod' });
    }
    out.push({ type: 'double-hang', x, y: yBottom, width: w, height, rods });
  }

  private addDrawerZone(out: ClosetZone[], x: number, w: number, yBottom: number, totalH: number) {
    if(w<COLUMN_MIN_WIDTH.drawers){this.inputWarnings.push(`Drawers omitted: this span is narrower than the ${COLUMN_MIN_WIDTH.drawers}-inch minimum.`);return;}
    if(!this.zoneFits('drawers',totalH))return;
    const drawers = this.buildDrawerList(w, yBottom, totalH);
    if (!drawers.length) return;
    out.push({ type: 'drawers', x, y: yBottom, width: w, height: totalH, drawers });
  }

  private addShoeColumn(out: ClosetZone[], x: number, w: number, yBottom: number, totalH: number) {
    if(!this.zoneFits('shoe-shelves',totalH))return;
    const shelves = this.buildShoeShelves(totalH, w);
    if (!shelves.length) return;
    out.push({ type: 'shoe-shelves', x, y: yBottom, width: w, height: totalH, shelves });
  }

  // ── Drawer position dispatcher ───────────────────────────────────────────────

  /** Place drawers at bottom / middle / top of the short-hang column */
  private buildDrawerAndHang(out: ClosetZone[], x: number, w: number, drawerH: number): void {
    const clear=Math.max(0,this.H-TOE_KICK);
    drawerH=Math.min(clear,Math.max(0,drawerH));
    const freeHeight=clear-drawerH;
    switch (this.drawerPosition) {
      case 'top': {
        const hangH = freeHeight;
        this.addShortHangZone(out, x, w, TOE_KICK, hangH);
        this.addDrawerZone(out, x, w, TOE_KICK + hangH, drawerH);
        break;
      }
      case 'middle': {
        // Split free height proportionally to hanging demand rather than a fixed 0.38 ratio.
        const demand=hangingDemand(this.wardrobe,this.planning);
        const totalHang=demand.long+demand.short;
        const lowerRatio=totalHang>0?Math.min(0.55,Math.max(0.25,demand.short/totalHang*0.45)):0.38;
        const lowerH    = Math.min(freeHeight,Math.max(freeHeight*lowerRatio,20));
        const upperY    = TOE_KICK + lowerH + drawerH;
        const upperH    = this.H - upperY;
        this.addShortHangZone(out, x, w, TOE_KICK, lowerH);
        this.addDrawerZone(out, x, w, TOE_KICK + lowerH, drawerH);
        if (upperH >= 20) this.addShortHangZone(out, x, w, upperY, upperH);
        break;
      }
      default: // 'bottom'
        this.addDrawerZone(out, x, w, TOE_KICK, drawerH);
        this.addShortHangZone(out, x, w, TOE_KICK + drawerH, this.H - TOE_KICK - drawerH);
    }
  }

  // ── Zone annotation (inventory labels) ────────────────────────────────────

  /** Set contentLabel on each zone with an inventory summary — used by renderer */
  private annotateZones(zones: ClosetZone[]): void {
    const fmt = (n: number, s: string, p?: string) =>
      n > 0 ? `${n} ${n === 1 ? s : (p ?? s + 's')}` : null;

    for (const zone of zones) {
      if(zone.storageItemId)continue;
      switch (zone.type) {
        case 'long-hang': {
          // AUDIT FIX (ISSUE 04): Long-hang is ONLY for long dresses, coats, etc. — NEVER suits
          const parts = [
            fmt(this.wardrobe.longDresses, 'dress', 'dresses'),
            // Suits removed from long-hang per audit requirement
          ].filter(Boolean) as string[];
          if (parts.length) zone.contentLabel = parts.join(' · ');
          break;
        }
        case 'double-hang': {
          // AUDIT FIX (ISSUE 04): All suits go here (jacket upper rod, trousers lower rod)
          const parts = [
            fmt(this.wardrobe.shirts, 'shirt'),
            fmt(this.wardrobe.shortJackets, 'jacket'),
            fmt(this.wardrobe.pants, 'pant', 'pants'),
            // All suits counted in double-hang, not split with long-hang
            fmt(this.wardrobe.suits, 'suit'),
            fmt(this.wardrobe.ties, 'tie'),
          ].filter(Boolean) as string[];
          if (parts.length) zone.contentLabel = parts.join(' · ');
          break;
        }
        case 'drawers': {
          const parts = [
            this.wardrobe.jewelry ? 'Jewelry' : null,
            fmt(this.wardrobe.tShirts, 'T-shirt'),
            fmt(this.wardrobe.sweaters, 'sweater'),
            fmt(this.wardrobe.jeans, 'jean', 'jeans'),
            this.wardrobe.underwear > 0 ? 'Lingerie' : null,
          ].filter(Boolean) as string[];
          if (parts.length) zone.contentLabel = parts.join(' · ');
          break;
        }
        case 'shoe-shelves': {
          const parts = [
            fmt(this.shoes.sneakers, 'sneaker'),
            fmt(this.shoes.heels, 'heel'),
            fmt(this.shoes.boots, 'boot'),
            fmt(this.shoes.flats, 'flat'),
          ].filter(Boolean) as string[];
          if (parts.length) zone.contentLabel = parts.join(' · ');
          break;
        }
      }
    }
  }

  // ── Constraint warnings ──────────────────────────────────────────────────

  /** Soft constraint checks — returns designer-voice warnings for the UI */
  private checkZoneConstraints(walls: ClosetWall[]): LayoutWarning[] {
    const warnings: LayoutWarning[] = [];

    // Drawer position warnings
    if (this.hasAnyDrawers()) {
      if (this.drawerPosition === 'middle') {
        warnings.push({
          id:          'drawer-middle',
          message:     'Drawers at mid-height',
          designerNote:
            "Mid-height drawers sit beautifully at arm's reach — perfect for jewellery, " +
            'accessories, and anything you touch daily. For heavier folded items like jeans ' +
            'or sweaters, you may find the bottom position a little easier to load.',
          severity: 'info',
        });
      } else if (this.drawerPosition === 'top') {
        warnings.push({
          id:          'drawer-top',
          message:     'Drawers at the top',
          designerNote:
            'Top drawers are the perfect home for lightly-used seasonal pieces — travel ' +
            'clutches, spare scarves, sentimental items you treasure but rarely reach for. ' +
            'For anything you touch daily, Bottom or Middle will serve you better.',
          severity: 'info',
        });
        const drawerH = this.calcDrawerStackHeight();
        const hangH   = this.H - TOE_KICK - drawerH;
        if (hangH < 52) {
          warnings.push({
            id:          'hang-compressed',
            message:     'Hanging space is tighter than ideal',
            designerNote:
              `Moving drawers to the top has left ${hangH}" of hanging space. Your longer ` +
              'garments may sit closer to the floor than ideal — consider lowering the drawers ' +
              'back to Bottom, or confirm your ceiling height is generous enough.',
            severity: 'caution',
          });
        }
      }
    }

    // T3-01: Shelf span warning — any zone wider than 32" without centre support
    for (const wall of walls) {
      for (const zone of wall.zones) {
        if (zone.width-4 > (this.planning.supportSpan??32) && !zone.supports?.length && (zone.type === 'shoe-shelves' || zone.type === 'top-shelves')) {
          warnings.push({
            id:          `shelf-span-${wall.wallId}-${zone.x}-${zone.y}`,
            message:     `Wide shelf span: ${Math.round(zone.width)}"`,
            designerNote:
              `A ${Math.round(zone.width)}" shelf span exceeds the selected ${this.planning.supportSpan??32}" maximum without ` +
              'a centre support. Over time, shelves this wide can sag under weight. Consider adding ' +
              'a vertical divider or choosing a narrower configuration.',
            severity: 'caution',
          });
          break; // one warning per wall is enough
        }
      }
    }

    const demand = hangingDemand(this.wardrobe,this.planning);
    if (demand.long + demand.short > this.calcStorage(walls).hangingRods * 12) warnings.push({ id: 'overflow-capacity', severity: 'caution', message: 'Hanging inventory exceeds generated rods', designerNote: 'See the capacity report for the exact long- and short-hanging shortfalls.' });
    for (const wall of walls) if (wall.width < 12) warnings.push({ id: 'wall-too-short-' + wall.wallId, severity: 'caution', message: wall.label + ' has no usable storage length', designerNote: 'The cabinet depth leaves less than 12 inches on this wall. Enlarge the room or reduce cabinet depth.' });
    return warnings;
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Detail builders
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private buildDrawerList(colW: number, yBottom: number, totalH: number): DrawerConfig[] {
    const drawers: DrawerConfig[] = [];
    let curAFF = yBottom + DRAWER_MARG;
    const maxAFF = yBottom + totalH - DRAWER_MARG;

    if (this.wardrobe.jewelry && curAFF + DRAWER_JEW <= maxAFF) {
      drawers.push({ height: DRAWER_JEW, width: colW - 4, depth: this.D - 6, position: curAFF, purpose: 'jewelry' });
      curAFF += DRAWER_JEW + DRAWER_GAP;
    }
    const drawerHeight = this.drawerHeight();
    const ties=measuredTies(this.planning);
    if(ties&&this.wardrobe.ties>0){
      const tray={height:ties.height+1,width:colW-4,depth:this.D-6,position:curAFF,purpose:'ties'},capacity=tieTrayCapacity(tray,this.planning);
      const count=capacity>0?Math.min(6,Math.ceil(this.wardrobe.ties/capacity)):0;
      for(let i=0;i<count&&curAFF+tray.height<=maxAFF+.000001;i++){
        drawers.push({...tray,position:curAFF});curAFF+=tray.height+DRAWER_GAP;
      }
    }
    while (curAFF + drawerHeight <= maxAFF) {
      drawers.push({ height: drawerHeight, width: colW - 4, depth: this.D - 6, position: curAFF, purpose: 'folded' });
      curAFF += drawerHeight + DRAWER_GAP;
    }
    return drawers;
  }

  /** Shoe shelf heights are stored RELATIVE to zone.y (renderer adds zone.y). */
  private buildShoeShelves(totalH: number, colW: number): ShelfConfig[] {
    return shoeShelves(this.shoes,totalH,colW,this.planning.shoeHeights,{pairWidths:this.planning.shoePairWidths,lengths:this.planning.shoeLengths,usableDepth:this.D,supportSpan:this.planning.supportSpan});
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Width distribution
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  /** Choose shoe width by testing actual row capacity and vertical clearances. */
  private calcShoeColumnWidth(availableWidth=this.W): number {
    return shoeColumnWidth(this.shoes,this.H-TOE_KICK,availableWidth,this.planning.shoeHeights,COL_SHOE_W,{pairWidths:this.planning.shoePairWidths,lengths:this.planning.shoeLengths,usableDepth:this.D,supportSpan:this.planning.supportSpan});
  }

  private fitColumnTypes(types:('long-hang'|'short-hang'|'shoe-shelves')[],width:number,drawers:boolean){
    const demand=hangingDemand(this.wardrobe,this.planning),priority=this.prefs.priorityItems??[];
    // Drop elements the cabinet physically cannot take before competing for width,
    // so a shallow or short unit never gets a rod it has no room for.
    const clear=this.H-TOE_KICK;
    const possible=types.filter(type=>(type!=='shoe-shelves'||this.buildShoeShelves(clear,width).length>0)&&((elementFits(type,clear,this.D)&&this.measuredHangingFits(type,clear))
      || (type==='short-hang' && drawers && elementFits('drawers',clear,this.D))));
    const unfit=types.filter(type=>!possible.includes(type));
    for(const type of unfit){
      if(!this.measuredHangingFits(type,clear)){this.inputWarnings.push(`${type==='long-hang'?'Long':'Short'} garments exceed the available hanging clearance; hanging omitted and demand remains unallocated.`);continue;}
      if(type==='shoe-shelves'&&elementFits(type,clear,this.D)){
        this.inputWarnings.push(`Shoe storage omitted: measured pairs do not fit this span's width, usable depth, or vertical clearance.`);continue;
      }
      const need=ELEMENT_FIT[type];
      this.inputWarnings.push(`${type.replace(/-/g,' ')} omitted: needs at least ${need.height} in of clear height and ${need.depth} in of depth; this cabinet has ${clear.toFixed(0)} by ${this.D.toFixed(0)} in.`);
    }
    if(!possible.length)return [];
    const selected=selectColumns(possible.map(type=>({
      type,minimum:COLUMN_MIN_WIDTH[type],
      score:type==='shoe-shelves'?Object.values(this.shoes).filter(n=>n>0).length+(priority.includes('shoes')?2:0)
        :1+(priority.includes('hanging')?2:0)+(type==='short-hang'&&drawers?1+(priority.includes('folded')?2:0):0),
      demand:type==='shoe-shelves'?this.countShoes():type==='long-hang'?demand.long:demand.short,
    })),width);
    const omitted=possible.filter(type=>!selected.includes(type));
    if(omitted.length)this.inputWarnings.push(`${width.toFixed(2)}-inch span: omitted ${omitted.map(t=>t.replace(/-/g,' ')).join(', ')} to preserve minimum column widths. Change priorities, widen the span, or use fewer column types.`);
    return selected;
  }

  /** Last-resort storage for a span nothing else fits: adjustable shelves, which need
   * the least height and depth of any element. A wall above the supported minimum must
   * never come back empty — an empty elevation reads as a broken drawing, not a choice. */
  private addFallbackShelves(out: ClosetZone[], x: number, w: number, yBottom: number, height: number): void {
    if(w<=0||!elementFits('top-shelves',height,this.D))return;
    const shelves=accessoryShelves(w,height,this.D,0,false,this.planning.accessoryShelfOpening);
    if(!shelves.length)return;
    out.push({
      type: 'top-shelves', x, y: yBottom, width: w, height,
      shelves,
      contentLabel: 'Adjustable shelves',
    });
    this.inputWarnings.push(`${w.toFixed(0)}-inch span: fitted with adjustable shelves because the requested storage does not fit.`);
  }

  /** Guard the actual builders too: priority walls and saved recipes bypass automatic selection. */
  private measuredHangingFits(type:string,height:number):boolean {
    const length=type==='long-hang'?this.planning.garmentLengths?.long:type==='short-hang'?this.planning.garmentLengths?.short:undefined;
    return length===undefined||height>=length+SHELF_THICK+ROD_INSET;
  }

  private zoneFits(type:keyof typeof ELEMENT_FIT,height:number):boolean {
    if(elementFits(type,height,this.D))return true;
    const need=ELEMENT_FIT[type];
    const message=`${type.replace(/-/g,' ')} omitted: needs at least ${need.height} in of clear height and ${need.depth} in of depth; this space has ${height.toFixed(2)} by ${this.D.toFixed(2)} in.`;
    if(!this.inputWarnings.includes(message))this.inputWarnings.push(message);
    return false;
  }

  private distributeWidths(types: ('long-hang' | 'short-hang' | 'shoe-shelves')[], W: number, shortRods=2): number[] {
    const shoeColW   = this.calcShoeColumnWidth();
    const shoeCount  = types.filter(t => t === 'shoe-shelves').length;
    const shortCount = types.filter(t => t === 'short-hang').length;
    const longCount  = types.filter(t => t === 'long-hang').length;

    if (types.length === 1) return [W];
    const minColumn = COL_HANG_MIN;
    const shoeTotal = shoeCount * Math.min(shoeColW, W - (longCount + shortCount) * minColumn);
    const hangAvail = W - shoeTotal;

    const demand=hangingDemand(this.wardrobe,this.planning);
    const snapLong=longCount>0?(shortCount>0?hangingWidths(hangAvail,demand.long,demand.short,shortRods,minColumn)[0]:hangAvail):0;
    const snapShort=shortCount>0?hangAvail-snapLong:0;

    const raw=types.map(t => {
      if (t === 'shoe-shelves') return shoeTotal / shoeCount;
      if (t === 'long-hang')    return snapLong;
      return snapShort;
    });
    // Ensure the widths sum to exactly W; distribute any float drift.
    const sum=raw.reduce((a,b)=>a+b,0),drift=W-sum;
    if(Math.abs(drift)<1e-9)return raw;
    const out=raw.map((w,i)=>({w,i}));
    out.sort((a,b)=>b.w-a.w);
    let remaining=drift;
    for(const {i} of out){
      if(Math.abs(remaining)<1e-9)break;
      const delta=Math.min(Math.abs(remaining),0.25)*Math.sign(remaining);
      raw[i]+=delta;remaining-=delta;
    }
    return raw;
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Drawer height calculator
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private calcDrawerStackHeight(): number {
    const stdCount = Math.min(Math.max(Math.ceil(foldedDemand(this.wardrobe) * 9 / this.drawerHeight()), 1), this.prefs.drawerPreference === 'many-small' ? 6 : 4);
    const ties=measuredTies(this.planning),tieHeight=ties?ties.height+1:0;
    const tieCapacity=ties?tieTrayCapacity({width:COL_HANG_MIN-4,depth:this.D-6,height:tieHeight},this.planning):0;
    const tieCount=tieCapacity>0?Math.min(6,Math.ceil(this.wardrobe.ties/tieCapacity)):0;
    const wanted = tieCount*(tieHeight+DRAWER_GAP)+(this.wardrobe.jewelry ? DRAWER_JEW + DRAWER_GAP : 0) + stdCount * (this.drawerHeight() + DRAWER_GAP) - DRAWER_GAP + DRAWER_MARG * 2;
    // Reserving 32 in for hanging above goes negative in a short cabinet, which used to
    // produce an inverted zone. Give the drawers whatever clear height there is, and
    // report none at all rather than a negative stack.
    const clear = this.H - TOE_KICK;
    const room = this.D>=ELEMENT_FIT['short-hang'].depth && clear >= 32 + ELEMENT_FIT.drawers.height ? clear - 32 : clear;
    return Math.max(0, Math.min(room, wanted));
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Inventory helpers
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private drawerHeight() { return this.prefs.drawerPreference === 'many-small' ? 6 : this.prefs.drawerPreference === 'few-large' ? 12 : 9; }

  private islandWidth() {
    if (this.roomD - this.depthFor('back') - this.depthFor('island-unit') < this.clearance * 2) return 0;
    return Math.max(0, Math.min(72, this.roomW - Math.max(this.depthFor('left'),this.depthFor('right'))*2 - this.clearance * 2));
  }

  private hasAnyDrawers(): boolean {
    return (
      this.wardrobe.tShirts + this.wardrobe.sweaters +
      this.wardrobe.jeans   + this.wardrobe.underwear
    ) > 0 || !!this.wardrobe.jewelry || this.wardrobe.ties > 0;
  }

  private countShoes(): number {
    return this.shoes.sneakers + this.shoes.heels + this.shoes.boots + this.shoes.flats;
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Aisle checks (Ch.4 of Closet Models doc)
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private checkAisles(): string[] {
    const warnings: string[] = [];
    const UD = this.depthFor('back');

    switch (this.closetType) {
      case 'walkin-single':
      case 'walkin-l': {
        if (this.closetType === 'walkin-l' && this.roomW - this.depthFor('left') < this.clearance) warnings.push('Side aisle is ' + (this.roomW - this.depthFor('left')) + ' inches; target is '+this.clearance+' inches.');
        const aisle = this.roomD - UD;
        if (aisle < this.clearance)
          warnings.push(` Front aisle is ${aisle}"  -  personal target is ${this.clearance}". Consider reducing unit depth or widening the room.`);
        break;
      }
      case 'walkin-u':
      case 'island': {
        const lrAisle = this.roomW - this.depthFor('left') - this.depthFor('right');
        const fbAisle = this.roomD - UD;
        if (this.closetType === 'island') {
          const islandWidth = this.islandWidth();
          if (islandWidth < 36) warnings.push('Island clearance is insufficient: island omitted. For a 36-inch island, room width must be at least '+(2*Math.max(this.depthFor('left'),this.depthFor('right'))+36+2*this.clearance)+' inches and room depth at least '+(UD+this.depthFor('island-unit')+2*this.clearance)+' inches.');
          const sideClearance = (lrAisle - islandWidth) / 2;
          const endClearance = (fbAisle - this.depthFor('island-unit')) / 2;
          if (sideClearance < this.clearance || endClearance < this.clearance)
            warnings.push(`Island clearance is ${sideClearance}" at the sides and ${endClearance}" at the ends - personal target is ${this.clearance}" around all sides. Enlarge the room or choose a layout without an island.`);
        }
        if (lrAisle < this.clearance)
          warnings.push(` Left-right aisle is ${lrAisle}"  -  personal target is ${this.clearance}". Room width too narrow for U-shape units.`);
        if (fbAisle < this.clearance)
          warnings.push(` Front-back aisle is ${fbAisle}"  -  personal target is ${this.clearance}". Reduce unit depth or deepen the room.`);
        break;
      }
      case 'corridor': {
        const aisle = this.roomW - this.depthFor('corridor-a') - this.depthFor('corridor-b');
        if (aisle < this.clearance)
          warnings.push(` Corridor aisle is ${aisle}"  -  personal target ${this.clearance}" needed. Room is ${this.roomW}" wide; needs at least ${this.depthFor('corridor-a') + this.depthFor('corridor-b') + this.clearance}".`);
        break;
      }
    }
    return warnings;
  }

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Storage & utilisation summaries
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  private calcStorage(walls: ClosetWall[]) {
    let hangingRods = 0, shelfSpace = 0, drawerCount = 0, shoeCapacity = 0;
    for (const w of walls) {
      for (const z of w.zones) {
        if (z.rods)    hangingRods  += z.rods.reduce((s, r) => s + r.length, 0) / 12;
        if (z.shelves) {
          for (const sh of z.shelves) {
            shelfSpace += (z.width / 12) * (sh.depth / 12);
            // Only shoe-shelf zones contribute to shoe capacity
            if (z.type === 'shoe-shelves') {
              // Capacity per shelf depends on shoe type and zone width
              const pairsPerShelf = sh.count;
              shoeCapacity += pairsPerShelf;
            }
          }
        }
        if (z.drawers) drawerCount += z.drawers.length;
      }
    }
    return {
      hangingRods:  Math.round(hangingRods  * 10) / 10,
      shelfSpace:   Math.round(shelfSpace   * 10) / 10,
      drawerCount,
      shoeCapacity,
    };
  }

  private calcUtilization(walls: ClosetWall[]): number {
    // Compare inventory demand vs provided capacity across three dimensions:
    // hanging linear feet, drawer count, and shoe pairs
    const storage = this.calcStorage(walls);
    const wrd     = this.wardrobe;

    const hanging = hangingDemand(wrd,this.planning);
    const hangDemand = (hanging.long+hanging.short)/12;
    const hangSupply  = Math.max(storage.hangingRods, 0.01);

    // Drawer demand: ~10 folded items per drawer
    const folded       = (wrd.tShirts ?? 0) + (wrd.sweaters ?? 0) + (wrd.jeans ?? 0) + (wrd.underwear ?? 0);
    const drawerDemand = foldedDemand(wrd);
    const drawerSupply = Math.max(storage.drawerCount, 0.01);

    // Shoe demand
    const shoeDemand = this.countShoes();
    const shoeSupply = Math.max(storage.shoeCapacity, 0.01);

    // Weighted average of utilization ratios (hanging 40%, drawers 30%, shoes 30%)
    const hangUtil   = Math.min(hangDemand / hangSupply, 1.5);
    const drawerUtil = Math.min(drawerDemand / drawerSupply, 1.5);
    const shoeUtil   = Math.min(shoeDemand / shoeSupply, 1.5);

    const rawScore = (hangUtil * 0.4 + drawerUtil * 0.3 + shoeUtil * 0.3) * 100;
    return Math.min(Math.round(rawScore), 100);
  }

  private calcRecommendations(walls: ClosetWall[]): string[] {
    const recs: string[] = [];
    const shoes  = this.countShoes();
    const wrd    = this.wardrobe;
    const userType = this.prefs?.userType ?? 'homeowner';

    // ── Personalization-aware recommendations ──
    if (userType === 'renter') {
      recs.push('Renter planning: record existing doors, windows and baseboards before arranging storage. Freestanding furniture may still require anchoring; follow its installation instructions and confirm permission for modifications.');
      if (this.closetType !== 'reach-in' && this.closetType !== 'wardrobe-wall') {
        recs.push('Review the room opening schedule with your landlord or installer before changing a walk-in closet.');
      }
    }
    if (userType === 'architect') {
      recs.push('Architect review: coordinate openings, floor offsets and cabinet depths, then review clearance and capacity warnings before exporting the room schedule.');
      recs.push('These are planning drawings. Verify survey measurements, construction details and installation requirements for the project.');
    }
    if (userType === 'designer') {
      recs.push('Designer note: All measurements are in inches. Elevation drawings include AFF (Above Finished Floor) references for design review.');
      recs.push('Export PDF includes Smart Suggestions suitable for client presentation. Edit design name before exporting for professional labeling.');
    }

    // Layout type summary
    const typeNotes: Partial<Record<ClosetType, string>> = {
      'walkin-u':      'U-shape walk-in: 3 elevation drawings - EL-A (back), EL-B (left), EL-C (right).',
      'walkin-l':      'L-shape walk-in: 2 elevation drawings - EL-A (back wall) and EL-B (side wall).',
      'island':        'Island walk-in: central unit is included only when 36-inch aisles fit on all sides.',
      'corridor':      'Corridor walk-in: 2 facing walls - EL-A (hanging) and EL-B (storage).',
      'walkin-single': 'Single-wall walk-in: back wall fitted; review aisle warnings.',
    };
    const note = typeNotes[this.closetType];
    if (note) recs.push(note);

    // Hanging inventory analysis
    for (const row of capacityReport({ wardrobe: this.wardrobe, shoes: this.shoes, planning:this.planning }, walls)) {
      if (row.required > 0) recs.push(row.label + ': ' + row.required.toFixed(1) + ' ' + row.unit + ' required; ' + row.available.toFixed(1) + ' available.' + (row.required > row.available ? ' Additional storage is needed.' : ' Inventory fits the calculated capacity.'));
    }

    if (this.H < 84) recs.push('Ceiling height below 7 ft - rod heights adjusted to maximise hanging space.');
    if (this.W < 60) recs.push('Compact layout: priority items at most accessible height (18 in. to 60 in. A.F.F.).');
    if (walls.every(w => w.zones.length === 0)) recs.push('Complete your wardrobe inventory to generate a tailored layout.');

    // T3-04: Reach zone labeling by A.F.F.
    if (walls.some(w => w.zones.length > 0)) {
      recs.push(
        'Reach zones — Zone 1 (floor–18" A.F.F.): seasonal/heavy items. ' +
        'Zone 2 (18"–60" A.F.F.): daily-reach prime storage. ' +
        'Zone 3 (60"–ceiling): overhead display & seldom-used items.',
      );
    }

    // T3-02: Kids closet — suggest lower rod height
    const allItems = [
      wrd.longDresses, wrd.suits, wrd.shirts, wrd.shortJackets, wrd.pants,
      wrd.tShirts, wrd.sweaters, wrd.jeans, wrd.underwear,
    ];
    const nonZero = allItems.filter(n => n > 0);
    if (nonZero.length > 0 && nonZero.every(n => n <= 5)) {
      recs.push(
        'Small wardrobe detected (≤ 5 each category) — likely a child\'s closet. ' +
        'Consider a single rod at 36"–42" A.F.F. for easy reach, with shelves above.',
      );
    }

    // T1-03: Villa amenities recommendations
    const am = this.amenities;
    if (am.island)         recs.push('Island unit: central counter with integrated jewellery drawers and belt/tie hooks. Requires min. 36" clear aisle around all sides.');
    if (am.vanity)         recs.push('Vanity station: recommend 30"–36" wide × 30" high counter with mirror above and seated clearance below.');
    if (am.seating)        recs.push('Seating area: ottoman or bench — allocate 24"–30" depth × 48" minimum width in the aisle zone.');
    if (am.mirrorWall)     recs.push('Full mirror wall: place on door-facing wall or opposite the primary hanging wall for maximum visual depth.');
    if (am.displayShelves) recs.push('Open display shelves: glass or floating shelves for handbags/collectibles — recommend 12" depth × 14" spacing.');
    if (am.safe)           recs.push('Hidden safe: integrate into the drawer column base, behind a false panel — standard 14" × 14" × 10" internal.');
    if (am.shoeWall)       recs.push('Dedicated shoe display wall: angled shelves (15° tilt) with LED strip under each shelf for gallery effect.');
    if (am.lighting)       recs.push('Feature lighting: LED strips under shelves and inside glass-door cabinets. Warm white (2700K–3000K) for wood tones.');

    return recs;
  }
}


