import {it,expect} from 'vitest';
import {customColumnWidth,type StorageItem} from '@/lib/customStorage';
it('matches exhaustive eighth-inch width enumeration on small shelf and drawer models',()=>{
 for(const method of ['shelf','drawer'] as const)for(const span of [12,32])for(const max of [24,48,72])for(const quantity of [1,13,100,10000]){
  const item:StorageItem={id:'oracle',name:'Oracle',method,category:'accessories',quantity,width:3.125,depth:4.25,height:2.5,layers:2,rotate:false};
  const rows=method==='shelf'?8:6,minimum=method==='shelf'?12:14;
  let expected=0,best=0;
  for(let width=minimum;width<=max;width+=.125){
   const bays=Math.ceil((width-4)/span),clear=(width-4-(bays-1))/bays;
   const capacity=method==='shelf'?rows*bays*Math.floor((clear+1e-8)/3.125)*Math.floor(24/4.25)*2:rows*Math.floor((width-4.5+1e-8)/3.125)*Math.floor(17.5/4.25)*2;
   if(capacity>=quantity&&capacity>0){expected=width;break;}if(capacity>best){best=capacity;expected=width;}
  }
  expect(customColumnWidth(item,50,24,max,{supportSpan:span}),JSON.stringify({method,span,max,quantity})).toBeCloseTo(expected,8);
 }
});
