'use client';
import {truncateElementLabel} from '@/lib/elementLabel';
import {useEffect,useRef,useState} from 'react';
/** Keep typing local and make one focus session a single undo operation. */
export default function ElementLabelField({value,onCommit,onBusy}:{value:string;onCommit:(value:string,first:boolean)=>void;onBusy:(busy:boolean)=>void}){
 const [text,setText]=useState(value),focused=useRef(false),composing=useRef(false),recorded=useRef(false),draft=useRef(value),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const latest=useRef({value,onCommit,onBusy});latest.current={value,onCommit,onBusy};
 const clear=()=>{if(timer.current!==null)clearTimeout(timer.current);timer.current=null;};
 const flush=()=>{clear();if(draft.current!==latest.current.value){latest.current.onCommit(draft.current,!recorded.current);recorded.current=true;}latest.current.onBusy(false);};
 const restore=()=>{clear();draft.current=latest.current.value;setText(draft.current);latest.current.onBusy(false);};
 useEffect(()=>{if(!focused.current){draft.current=value;setText(value);}},[value]);
 useEffect(()=>()=>{if(timer.current!==null)clearTimeout(timer.current);latest.current.onBusy(false);},[]);
 return <label>Label<input aria-label="3D element label" className="block w-full" maxLength={80} value={text} onFocus={()=>{focused.current=true;composing.current=false;recorded.current=false;}} onChange={event=>{clear();draft.current=truncateElementLabel(event.target.value);setText(draft.current);latest.current.onBusy(true);if(!composing.current)timer.current=setTimeout(flush,120);}} onCompositionStart={()=>{composing.current=true;clear();latest.current.onBusy(true);}} onCompositionEnd={event=>{composing.current=false;draft.current=truncateElementLabel(event.currentTarget.value);setText(draft.current);clear();timer.current=setTimeout(flush,120);}} onBlur={()=>{focused.current=false;composing.current=false;flush();recorded.current=false;}} onKeyDown={event=>{if(event.nativeEvent.isComposing){event.stopPropagation();return;}if(event.key==='Enter'){event.preventDefault();flush();}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();restore();}}}/></label>;
}
