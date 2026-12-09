import {expect,it} from 'vitest';
import {readSpatialView,serializeSpatialView} from '@/lib/spatialView';
const view={camera:{angle:380,elevation:42},zoom:125,labels:false,lighting:'warm' as const};
it('persists a bounded camera preference and removes unknown fields',()=>{
 const raw=serializeSpatialView(view);expect(readSpatialView(raw)).toEqual({version:1,...view,camera:{angle:20,elevation:42}});
 expect(readSpatialView(JSON.stringify({...JSON.parse(raw),foreign:'discard'}))).not.toHaveProperty('foreign');
});
it('ignores corrupt, unsupported or extreme saved camera data',()=>{
 const valid=JSON.parse(serializeSpatialView(view));
 for(const raw of [null,'{','null','{}','x'.repeat(2049),JSON.stringify({...valid,version:2}),JSON.stringify({...valid,zoom:200}),JSON.stringify({...valid,labels:1}),JSON.stringify({...valid,lighting:'<script>'}),JSON.stringify({...valid,camera:{angle:181,elevation:10}}),JSON.stringify({...valid,camera:{angle:0,elevation:9}})])expect(readSpatialView(raw)).toBeNull();
 expect(()=>serializeSpatialView({...view,zoom:NaN})).toThrow();
});
