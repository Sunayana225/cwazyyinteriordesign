'use client';
import {useState,useId,useEffect} from 'react';
import {MAX_DIMENSION} from '@/lib/planning';
export function Measure({label,value,min=0,max=MAX_DIMENSION,onChange}:{label:string;value:number;min?:number;max?:number;onChange:(n:number)=>void}){
  const [raw,setRaw]=useState(String(value)),[error,setError]=useState(''),id=useId();
  useEffect(()=>{setRaw(String(value));setError('');},[value]);
  return <div><label htmlFor={id} className="text-sm block">{label}</label><input id={id} aria-invalid={!!error} aria-describedby={error?`${id}-error`:undefined} className="border rounded p-2 w-full" type="number" min={min} max={max} step={.125} value={raw} onChange={e=>setRaw(e.target.value)} onBlur={()=>{const n=Number(raw);if(!raw.trim()||!Number.isFinite(n)||n<min||n>max){setError(`Use ${min}–${max} inches.`);return;}setError('');onChange(n);}}/>{error&&<span id={`${id}-error`} role="alert">{error}</span>}</div>;
}
