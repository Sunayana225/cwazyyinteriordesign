"""Generate a traceable 1000-work-item program: 200 capabilities, five delivery gates each."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AREAS = {
 'Luxury interface': 'Editorial typography scale|Consistent warm neutral palette|Premium button hierarchy|Material swatch comparisons|Dense panel simplification|Progressive advanced settings|Project presentation cover|Mobile studio navigation|Empty state art direction|Consistent error typography',
 'Spatial presentation': 'Directional material gradients|Cabinet contact shadows|Frame paced pointer rotation|Camera preset transitions|Measured elevation orbit|Clipping plane inspection|Exploded cabinet assembly|Selected part highlighting|Material grain orientation|Transparent obstruction inspection',
 'Rendering performance': 'Large scene part culling|Stable projection bounds|Spatial geometry memoization|Worker projection pipeline|Adaptive interaction detail|Renderer frame diagnostics|SVG export size budget|Idle render scheduling|Camera state persistence|Long task cancellation',
 'Geometry': 'Curved wall approximation|Non perpendicular corner joinery|Measured wall thickness|Wall bow survey samples|Floor slope survey|Ceiling beam intersection|Column wrap storage|Niche placement constraints|Door casing envelopes|Window handle envelopes',
 'Space planning': 'Continuous position optimization|Alternative aisle routing|Corner access comparison|Shared circulation priorities|Seated reach planning|Two person access simulation|Sliding door travel|Hinged door articulation|Island relocation alternatives|Room feature explanation overlays',
 'Inventory intelligence': 'Per garment hanger widths|Boot shaft fit|Shoe pair orientation|Bag handle clearances|Fold compression assumptions|Mixed household ownership|Seasonal rotation alternatives|Duplicate item reconciliation|Collection photo annotations|Inventory uncertainty ranges',
 'Decision making': 'Pareto frontier comparison|Budget versus capacity tradeoffs|Solution diversity guarantees|Explainable rejection trace|Search termination evidence|Seeded adversarial search|Incremental local repairs|Protected manual edits|Preference elicitation history|Optimizer confidence calibration',
 'Organizers': 'Asymmetric tray layouts|Removable tray stacks|Divider join geometry|Finger access clearances|Liner thickness fit|Watch cushion envelopes|Jewelry tangling separation|Bottle upright storage|Organizer fabrication labels|Organizer revision comparison',
 'Hardware': 'Hinge opening envelopes|Soft close accessory matching|Push to open travel|Runner drilling templates|Front attachment locations|Runner notch geometry|Pull out rack adapters|Lift mechanism envelopes|Hardware substitution previews|Supplier assembly equivalence',
 'Tolerance analysis': 'Per wall measurement uncertainty|Correlated cut error intervals|Adjustable foot travel|Scribe strip allowances|Edge band thickness intervals|Finish build thickness|Moisture movement inputs|Out of plumb installation|Assembly accumulation chains|Tolerance sensitivity ranking',
 'Fabrication': 'Dado joint support|Rabbet joint support|Cam connector planning|Dowel pattern planning|Edge band schedules|Back groove geometry|Part machining orientation|Assembly sequence generation|Offcut reuse across materials|Shop label sheet export',
 'Supplier integration': 'Regional catalog discovery|Authenticated supplier adapters|Catalog revision diff|Discontinued SKU remedies|Lead time estimates|Order minimum validation|Pack size purchasing|Delivery region checks|Supplier currency provenance|Catalog field mapping wizard',
 'Cost planning': 'Labor operation estimates|Installation allowance breakdown|Delivery cost inputs|Tax jurisdiction selection|Discount provenance|Budget sensitivity graph|Alternative material quotations|Missing cost completion flow|Price freshness warnings|Quote comparison exports',
 'Conversation': 'Ambiguous measurement clarification|Multi turn intent retention|Proposal rationale tracing|Provider failure recovery|Streaming proposal status|Conversation evaluation corpus|Unsupported request detection|Contradiction reconciliation|User approved preference memory|Proposal comparison history',
 'Project library': 'Named camera bookmarks|Project tags and filtering|Revision visual diff|Partial restore preview|Backup integrity checks|Storage quota forecasting|Archive export bundles|Cross device import reconciliation|Concurrent tab edit conflict flow|Recovery checkpoint browsing',
 'Accessibility': 'Full keyboard scene navigation|Screen reader geometry summaries|High contrast material previews|Touch target audit|Reduced motion camera behavior|Zoom to 400 percent flow|Error announcement consistency|Focus restoration after dialogs|Accessible comparison tables|Color independent constraint states',
 'Drawings and exports': 'Dimension collision avoidance|Scaled sheet layout|Section cut drawings|Hardware schedule pages|Wall datum annotations|Assembly exploded sheets|Vector PDF generation|Drawing revision stamps|Export unit consistency|Accessible print reading order',
 'Reliability and privacy': 'Malformed project fuzz corpus|Catalog schema migrations|Interrupted save recovery|Export cancellation recovery|External feed redirect tests|Assistant quota persistence|Redacted diagnostic bundle|Dependency update rehearsal|Content security policy evaluation|Untrusted text export escaping',
 'Validation evidence': 'Expert scored design corpus|Measured installation case studies|Human preference study|Rendering device matrix|Manufacturing fixture coverage|Optimizer metamorphic properties|Capacity independent oracle|Quote arithmetic audit corpus|Accessibility regression suite|Visual quality reference gallery',
 'Product delivery': 'First design guided flow|Survey measurement tutorial|Capability scope glossary|Manufacturing readiness explanation|Source reference registry|Feature documentation coverage|Release acceptance dashboard|Feedback with selected geometry|International number formatting|Regional unit defaults',
}
GATES = [
 ('behavior', 'Specify observable behavior and exclusions for {f}; record a representative closet fixture and expected outcome.'),
 ('implementation', 'Implement {f} in {a}; preserve measured geometry, existing projects, and explicit preview before destructive replacement.'),
 ('integration', 'Connect {f} to applicable editing, saved project, and export paths; show the same values throughout.'),
 ('resilience', 'Exercise invalid, empty, boundary, and interrupted cases for {f}; ensure a recoverable result without silent data loss.'),
 ('verification', 'Record independent acceptance evidence for {f}; check relevant correctness, accessibility, performance, and visual quality before release.'),
]
items=[]
for ai,(area,features) in enumerate(AREAS.items()):
 for fi,feature in enumerate(features.split('|')):
  capability=f'C{ai*10+fi+1:03}'
  for gi,(gate,acceptance) in enumerate(GATES):
   ident=f'IMP-{len(items)+1:04}'
   items.append(dict(id=ident,capability=capability,area=area,improvement=feature,gate=gate,
    priority='P0' if ai<3 and fi<3 else 'P1' if ai<3 or ai in [3,4,6,8,9,16,17,18] else 'P2',
    wave=1 if ai<3 else 2 if ai in [3,4,6,8,9,16,17,18] else 3,
    status='planned',depends_on='' if gi==0 else f'IMP-{len(items):04}',
    acceptance=acceptance.format(f=feature.lower(),a=area.lower()),evidence=''))
for row in items:
 if row['improvement'] in ['Editorial typography scale','Consistent warm neutral palette','Directional material gradients','Cabinet contact shadows','Frame paced pointer rotation'] and row['gate']=='implementation':
  row['status']='in-progress'
  row['evidence']='docs/luxury-studio-progress.md'
assert len(items)==1000 and len({r['id'] for r in items})==1000
out=ROOT/'docs'/'improvements';out.mkdir(parents=True,exist_ok=True)
progress_path=out/'progress.json'
progress=json.loads(progress_path.read_text(encoding='utf-8')) if progress_path.exists() else {}
gate_names={gate for gate,_ in GATES}
statuses={'planned','in-progress','complete'}
for capability,record in progress.items():
 assert capability in {row['capability'] for row in items},f'Unknown capability: {capability}'
 assert record['status'] in statuses,f'Invalid capability status: {capability}'
 overrides=record.get('gates',{})
 assert isinstance(overrides,dict) and set(overrides)<=gate_names,f'Invalid gates: {capability}'
 assert set(overrides.values())<=statuses,f'Invalid gate status: {capability}'
 assert record['status']!='complete' or all(value=='complete' for value in overrides.values()),f'Conflicting completed gates: {capability}'
# Regenerating the plan must never reset reviewed progress recorded in the backlog.
previous_path=out/'backlog.json'
previous=json.loads(previous_path.read_text(encoding='utf-8')) if previous_path.exists() else []
previous_by_task={(r['improvement'],r['gate']):r for r in previous}
for row in items:
 old=previous_by_task.get((row['improvement'],row['gate']))
 if old:
  row['status']=old['status'];row['evidence']=old['evidence']
 record=progress.get(row['capability'])
 if record:
  row['scope']=record['scope']
  row['evidence']='; '.join(record['evidence'])
  if record['status']=='complete':row['status']='complete'
  elif row['gate'] in record.get('gates',{}):row['status']=record['gates'][row['gate']]
  else:
   target='complete' if row['gate']=='behavior' else 'in-progress' if row['gate']=='implementation' else 'planned'
   rank={'planned':0,'in-progress':1,'complete':2}
   row['status']=max([row['status'],target],key=rank.get)
for row in items:row.setdefault('scope','Capability as described by its acceptance criterion.')
by_id={row['id']:row for row in items}
for row in items:
 assert row['status'] not in ['complete','in-progress'] or not row['depends_on'] or by_id[row['depends_on']]['status']=='complete',f"Unfinished prerequisite: {row['id']}"
(out/'backlog.json').write_text(json.dumps(items,indent=2)+'\n',encoding='utf-8')
with (out/'backlog.csv').open('w',newline='',encoding='utf-8-sig') as fp:
 writer=csv.DictWriter(fp,fieldnames=list(items[0]));writer.writeheader();writer.writerows(items)
complete=sum(row['status']=='complete' for row in items)
active=sum(row['status']=='in-progress' for row in items)
lines=['# Alvéo 1000 improvement program','','This is 1,000 delivery work items across 200 capabilities and 20 areas, not a claim of 1,000 completed features. Each capability has behavior, implementation, integration, resilience and verification gates. Existing related features are the starting point; the requested capability describes its next increment.','','## Execution order','','Wave 1: luxury presentation and interaction performance. Wave 2: geometry, decision quality, hardware, tolerances, drawing accuracy and independent evidence. Wave 3: expanded workflows, sourcing, conversation and product polish. Within each wave address P0 before P1 before P2; complete prerequisite gates first. No new feature may bypass geometry, privacy or capacity checks. Vendor adapters require actual catalog evidence; expert studies require human participants.','','## Recorded progress','','Latest [implementation checkpoint](execution-retained-layout-2026-11-12.md) records the active batch, remaining gaps and validation evidence.','',f'{complete} work items complete; {active} in progress; {len(items)-complete-active} planned. Completed capabilities are bounded by the scope and evidence in [progress.json](progress.json). They do not establish that the entire product roadmap is complete. See [implementation evidence](../luxury-studio-progress.md).','','## Complete work list','']
for area in AREAS:
 lines.extend([f'## {area}',''])
 for r in items:
  if r['area']==area: lines.append(f"- **{r['id']}** · {r['priority']} · wave {r['wave']} · {r['status']} — {r['acceptance']} Prerequisite: {r['depends_on'] or 'none'}."+(f" Scope: {r['scope']} Evidence: {r['evidence']}." if r['evidence'] else ''))
 lines.append('')
(out/'README.md').write_text('\n'.join(lines),encoding='utf-8')
print(f'Created {len(items)} uniquely identified work items covering {len(AREAS)*10} capabilities.')

