'use client';
import {useEffect,useId,useRef,useState} from 'react';
/** Coalesce typing while keeping a focus session one logical undo operation. */
export default function ElementNumberField({name,label,value,min,max=1200,onCommit,onBusy}:{name:'x'|'y'|'width'|'height';label:string;value:number;min:number;max?:number;onCommit:(value:number,first:boolean)=>void;onBusy:(busy:boolean)=>void}){
 const errorId=useId();
 const [text,setText]=useState(String(value)),[error,setError]=useState('');
 const focused=useRef(false),recorded=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null),draft=useRef(String(value));
 const latest=useRef({value,onCommit,onBusy});latest.current={value,onCommit,onBusy};
 const clear=()=>{if(timer.current!==null)clearTimeout(timer.current);timer.current=null;};
 const valid=(raw:string)=>raw.trim()!==''&&Number.isFinite(Number(raw))&&Number(raw)>=min&&Number(raw)<=max;
 const flush=()=>{clear();const raw=draft.current;if(!valid(raw))return false;const number=Number(raw);if(number!==latest.current.value){latest.current.onCommit(number,!recorded.current);recorded.current=true;}latest.current.onBusy(false);setError('');return true;};
 const restore=()=>{clear();draft.current=String(latest.current.value);setText(draft.current);setError('');latest.current.onBusy(false);};
 useEffect(()=>{if(!focused.current){draft.current=String(value);setText(draft.current);}},[value]);
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current);latest.current.onBusy(false);},[]);
 return <label>{label}<input aria-label={`3D element ${name}`} aria-describedby={error?errorId:undefined} className="block w-full" inputMode="decimal" type="number" min={min} max={max} step=".25" value={text} aria-invalid={!!error} onFocus={()=>{focused.current=true;recorded.current=false;}} onChange={event=>{clear();draft.current=event.target.value;setText(draft.current);latest.current.onBusy(true);if(!valid(draft.current)){setError(`Enter a number from ${min} to ${max} in.`);return;}setError('');timer.current=setTimeout(flush,120);}} onBlur={()=>{focused.current=false;if(!flush())restore();else{draft.current=String(Number(draft.current));setText(draft.current);}recorded.current=false;}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();flush();}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();restore();}}}/>{error&&<span id={errorId} className="element-field-error" role="status">{error}</span>}</label>;
}
