import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
import {canonicalConfig} from './storage';
import {reviewIssue,type PlanningReview} from './planningReviewSettings';
import {constraintReport} from './constraintReport';
import {hardwareReport} from './hardwareReport';
import {fabricationReport} from './fabrication';
import {surveyState} from './surveyReview';
/** Exact comparison, not a lossy hash. Review data is excluded to prevent recursive
 * snapshots. Customer identity and drawing titles are not needed for this record. */
export function reviewSnapshot(config:ClosetConfiguration){const c=canonicalConfig(config),{review:_review,...planning}=c.planning??{};return JSON.stringify({closetType:c.closetType,dimensions:c.dimensions,roomDimensions:c.roomDimensions,wardrobe:c.wardrobe,shoes:c.shoes,planning,zoneOverrides:c.zoneOverrides,drawerInteriors:c.drawerInteriors,inventoryPlanning:c.inventoryPlanning,userInfo:c.userInfo});}
export function recordPlanningReview(config:ClosetConfiguration,reviewer:string,outcome:PlanningReview['outcome'],notes:string,now=new Date()):PlanningReview {const result:PlanningReview={version:1,reviewer:reviewer.trim(),outcome,notes,reviewedAt:now.toISOString(),snapshot:reviewSnapshot(config)},issue=reviewIssue(result);if(issue)throw new Error(issue);return result;}
export function planningReviewState(config:ClosetConfiguration){const review=config.planning?.review;return !review||reviewIssue(review)?'unrecorded':review.snapshot!==reviewSnapshot(config)?'stale':review.outcome==='changes-requested'?'changes-requested':'current';}
export function coordinationReadiness(config:ClosetConfiguration,layout:ClosetLayout){
 const issues=constraintReport(layout).errors.map(i=>i.message),hardware=hardwareReport(layout),worksheet=fabricationReport(layout),review=planningReviewState(config),drawers=layout.walls.some(w=>w.zones.some(z=>z.drawers?.length)),shelves=layout.walls.some(w=>w.zones.some(z=>z.shelves?.length));
 if(surveyState(config)!=='current')issues.push('Confirm the current room survey.');
 if(drawers&&!hardware.active)issues.push('Drawer runner assemblies have not been selected and checked.');
 issues.push(...hardware.issues.map(i=>i.message),...hardware.notices);
 if(!config.planning?.tolerances)issues.push('Record the bounded site and manufacturing allowances.');
 if(shelves&&(!config.planning?.access?.ratingSource.trim()||!config.planning.access.shelfRatedKg))issues.push('Shelf material/support load ratings and their source are unverified.');
 if(!worksheet.geometryApplied||worksheet.unplaced.length||worksheet.missingPrices.length)issues.push('Complete construction settings, stock nesting and entered prices.');
 if(review!=='current')issues.push(review==='stale'?'The planning review is stale after a design change.':review==='changes-requested'?'The reviewer requested changes.':'Record a named planning coordination review.');
 return {status:issues.length?'requires-review':'reviewed-for-coordination',review,issues:[...new Set(issues)],scope:'A named planning review and imported product checks do not certify anchoring, substrate, structural performance, installation or regulatory compliance.'};
}
