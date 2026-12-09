'use client';
import {useRef,useState} from 'react';
import {Search,ArrowUpRight} from 'lucide-react';
import {ROLE_WORKFLOWS,type StudioTool} from '@/lib/userRoles';
import type {UserRole} from '@/types/closet';
const TOOLS: { id: StudioTool; title: string; description: string; keywords: string }[] = [
  {id:'access',title:'Check reach and opening space',description:'Review personal reach, drawer travel, service clearances, and entered shelf load ratings.',keywords:'reach accessibility load weight strength drawer opening collision span rating'},
  {id:'collections',title:'Measure any collection',description:'Pack custom items, jewelry, folded clothes, luggage, or hanging collections using actual dimensions.',keywords:'custom measured quantity jewelry watches scarf luggage folded stack rotation'},
  {id:'construction',title:'Plan construction and pricing',description:'Set material thickness, nest cabinet cut parts, and build a supplier-price worksheet.',keywords:'cost quote price currency stock cut list kerf grain labor tax sku manufacturing plywood'},
  { id: 'drawers', title: 'Design drawer compartments', description: 'Divide a drawer, choose an organizer template, and size each compartment.', keywords: 'jewelry jewellery tray dividers watches rings' },
  { id: 'arrange', title: 'Rearrange a wall', description: 'Move, resize, or replace storage columns on the selected wall.', keywords: 'shelves hanging layout width' },
  { id: 'style', title: 'Choose finishes & hardware', description: 'Explore wood, handles, design styles, and accent colors.', keywords: 'luxury rustic glam brass walnut material' },
  { id: 'spatial', title: 'Explore the 3D room', description: 'See how the cabinetry sits within your space.', keywords: 'perspective render view' },
  { id: 'floor', title: 'Inspect the floor plan', description: 'Review the room from above and select a wall to edit.', keywords: 'walk in island top view' },
  { id: 'fit', title: 'Check storage fit', description: 'See capacity shortfalls and compare feasible drawer layouts.', keywords: 'capacity allocation alternatives shortage optimization' },
  { id: 'room', title: 'Add doors, windows & obstacles', description: 'Model room openings and adjust clearance and shelf assumptions.', keywords: 'door window column aisle ceiling height geometry' },
  { id: 'inventory', title: 'Plan for your household', description: 'Add household profiles, seasonal items, and reserve capacity.', keywords: 'people wardrobe clothes import csv growth future' },
  { id: 'library', title: 'Manage saved designs', description: 'Save versions, organize favorites, and compare your designs.', keywords: 'library save rename duplicate compare' },
  { id: 'print', title: 'Prepare drawings for export', description: 'Choose paper, measurements, and project details before printing.', keywords: 'pdf download print share' },
];

export default function StudioToolDirectory({onAction,hasLayout,hasDrawers,canEdit,hasFloorPlan,role}:{onAction:(tool:StudioTool)=>void;hasLayout:boolean;hasDrawers:boolean;canEdit:boolean;hasFloorPlan:boolean;role:UserRole}){
 const workflow=ROLE_WORKFLOWS[role];const [query,setQuery]=useState('');const searchRef=useRef<HTMLInputElement>(null);
  const rank=(id:StudioTool)=>{const index=workflow.tools.indexOf(id);return index<0?workflow.tools.length:index;};
  const available = TOOLS.filter(tool => tool.id !== 'floor' || hasFloorPlan).sort((a,b)=>rank(a.id)-rank(b.id));
  const matches = available.filter(tool => `${tool.title} ${tool.description} ${tool.keywords}`.toLowerCase().includes(query.trim().toLowerCase()));
  const unavailable = (tool: StudioTool) => tool === 'library' ? '' : !hasLayout ? 'Complete your room and inventory first.' :
    ['drawers', 'arrange', 'style', 'room', 'inventory','collections','construction','access'].includes(tool) && !canEdit ? 'Editing is unavailable in this preview.' :
    tool === 'drawers' && !hasDrawers ? 'Add folded clothes or jewelry to include drawers.' : '';
 return <>    <div className="studio-tool-directory">

      <label className="studio-tool-search"><Search size={16} aria-hidden="true"/><span className="sr-only">Find a design tool</span><input ref={searchRef} type="search" placeholder="Try “jewelry”, “windows”, or “PDF”" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <p role="status" className="studio-tool-count">{matches.length} {matches.length === 1 ? 'tool' : 'tools'} found</p>
      <div className="studio-tool-results">{matches.map(tool => <button type="button" key={tool.id} disabled={!!unavailable(tool.id)} onClick={() => onAction(tool.id)}><span><strong>{tool.title}</strong><small>{unavailable(tool.id) || tool.description}</small></span><ArrowUpRight size={16} aria-hidden="true"/></button>)}</div>
      {!matches.length && <p className="studio-tool-empty">No matching tools. Try a material, object, or task. <button type="button" onClick={() => { setQuery(''); searchRef.current?.focus(); }}>Show all tools</button></p>}
    </div></>;
}
