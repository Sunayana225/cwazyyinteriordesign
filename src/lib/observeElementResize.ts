/** Use native element observation where available; keep older browsers usable after layout and window resize. */
export function observeElementResize(element:Element,callback:()=>void):()=>void{
 let observer:ResizeObserver|null=null;
 try{if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(callback);observer.observe(element);return()=>observer?.disconnect();}}catch{observer?.disconnect();}
 const frame=requestAnimationFrame(callback);window.addEventListener('resize',callback);
 return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',callback);};
}
