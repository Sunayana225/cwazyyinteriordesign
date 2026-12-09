'use client';

import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
const StudioToolDirectory=dynamic(()=>import('./StudioToolDirectory'),{loading:()=> <p role="status">Opening design tools…</p>});
import { ROLE_WORKFLOWS } from '@/lib/userRoles';
import type { StudioTool } from '@/lib/userRoles';
import type { UserRole } from '@/types/closet';

export type { StudioTool } from '@/lib/userRoles';

export function StudioGuide({ onAction, hasLayout, hasDrawers, canEdit, hasFloorPlan, role='homeowner' }: {
  onAction: (tool: StudioTool) => void; hasLayout: boolean; hasDrawers: boolean; canEdit: boolean; hasFloorPlan: boolean;
  role?:UserRole;
}) {
  const workflow=ROLE_WORKFLOWS[role];
  const [directoryReady,setDirectoryReady]=useState(false);

  const [showStarter, setShowStarter] = useState(true);
  const collapseKey=`alveo-studio-guide-collapsed:${role}`;
  useEffect(() => {
    try { setShowStarter((localStorage.getItem(collapseKey)??(role==='homeowner'?localStorage.getItem('alveo-studio-guide-collapsed'):null)) !== 'true'); } catch { setShowStarter(true); }
  }, [collapseKey,role]);
  const toggleStarter = () => {
    const next = !showStarter;
    setShowStarter(next);
    try { localStorage.setItem(collapseKey, String(!next)); } catch { /* Keep the current session preference. */ }
  };
  const unavailable = (tool: StudioTool) => tool === 'library' ? '' : !hasLayout ? 'Complete your room and inventory first.' :
    ['drawers', 'arrange', 'style', 'room', 'inventory','collections','construction','access'].includes(tool) && !canEdit ? 'Editing is unavailable in this preview.' :
    tool === 'drawers' && !hasDrawers ? 'Add folded clothes or jewelry to include drawers.' : '';
  return <section id="studio-guide" className="studio-guide" aria-labelledby="studio-guide-title" tabIndex={-1}>
    <div className="studio-guide-intro"><BookOpen size={18} aria-hidden="true"/><div><p className="studio-role-label">{workflow.label} workspace</p><h3 id="studio-guide-title">{workflow.heading}</h3><p>{workflow.description}</p></div><button type="button" className="studio-guide-toggle" aria-expanded={showStarter} aria-controls="studio-getting-started" onClick={toggleStarter}>{showStarter ? 'Hide getting started' : 'Show getting started'}</button></div>
    <div id="studio-getting-started" className="studio-guide-start" hidden={!showStarter}>
      {workflow.tasks.map((task,index)=>{
        const content=<><span>{String(index+1).padStart(2,'0')}</span><strong>{task.title}</strong><small>{task.action==='brief'||task.action==='gallery'?task.detail:unavailable(task.action)||task.detail}</small></>;
        if(task.action==='brief')return <a key={task.action} href="#design-brief" onClick={()=>document.getElementById('design-brief')?.focus()}>{content}</a>;
        if(task.action==='gallery')return <Link key={task.action} href="/gallery">{content}</Link>;
        const tool=task.action;
        return <button key={tool} type="button" disabled={!!unavailable(tool)} onClick={()=>onAction(tool)}>{content}</button>;
      })}
    </div>
    {role==='renter'&&<p className="studio-role-note">This mode helps plan around existing features. Installation permissions and anchoring still need to be checked for the selected furniture.</p>}
    {role==='browsing'&&<p className="studio-role-note">Gallery designs are editable starting points. Replace their measurements and inventory before assessing your own storage fit.</p>}
    <details className="studio-tool-directory" onToggle={e=>{if(e.currentTarget.open)setDirectoryReady(true);}}><summary>Explore all design tools</summary>{directoryReady&&<StudioToolDirectory {...{onAction,hasLayout,hasDrawers,canEdit,hasFloorPlan,role}}/>}</details>
  </section>;
}
