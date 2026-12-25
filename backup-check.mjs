import assert from 'node:assert/strict';
import {createBackup,parseBackup,restoreBackup,STORAGE_KEY,LANGUAGE_KEY,MAX_BACKUP_BYTES} from './backup.mjs';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const trip={id:id(1),name:'Costa Rica <script>',kind:'international',checklistMode:'auto',
 people:[{id:id(2),name:'Ana',age:'18',profile:'other',glasses:true}],
 legs:[{id:id(3),city:'San José',country:'Costa Rica',start:'2026-12-25',end:'2026-12-26',mode:'car',activity:'city',season:'auto',place:{lat:9,lon:-84,cc:'CR'},forecast:{when:123456789,partial:false,days:[{date:'2026-12-25',min:12,max:20,rain:25}]}}],
 custom:[{id:'c:'+id(4),title:'Pack',person:id(2),legs:[id(3)]}],done:{['c:'+id(4)]:true,'g:book':false},hidden:{'g:payment':true}};
const db={active:trip.id,trips:[trip],templates:[{id:id(5),name:'Plantilla',tasks:['Uno','Dos']}]};
const raw=createBackup(db,'en'),backup=parseBackup(raw);
assert.deepEqual(backup.data,db);assert.equal(backup.language,'en');
const initial=()=>{let d=new Map([[STORAGE_KEY,'old'],[LANGUAGE_KEY,'es']]);return {getItem:k=>d.has(k)?d.get(k):null,setItem:(k,v)=>d.set(k,v),removeItem:k=>d.delete(k)}};
const storage=initial();
assert.equal(restoreBackup(storage,backup,false),false);
assert.equal(storage.getItem(STORAGE_KEY),'old');assert.equal(storage.getItem(LANGUAGE_KEY),'es');
assert.equal(restoreBackup(storage,backup,true),true);
assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY)),db);assert.equal(storage.getItem(LANGUAGE_KEY),'en');
const blocked=initial(),write=blocked.setItem;blocked.setItem=(k,v)=>{if(k===STORAGE_KEY)throw Error('quota');write(k,v)};
assert.throws(()=>restoreBackup(blocked,backup,true));assert.equal(blocked.getItem(STORAGE_KEY),'old');assert.equal(blocked.getItem(LANGUAGE_KEY),'es');
for(const mutate of [
 b=>b.app='mandado-listo',b=>b.version=2,b=>b.language='xx',b=>b.data.active=id(8),
 b=>b.data.trips[0].custom[0].person=id(8),b=>b.data.trips[0].custom[0].legs=[id(8)],
 b=>b.data.trips[0].legs[0].start='2026-02-30',b=>b.data.trips[0].legs[0].mode='invalid',
 b=>b.data.trips[0].custom[0].cat='<img onerror=alert(1)>',
 b=>b.data.trips[0].done['bad<script>']=true,b=>b.data.trips.push(b.data.trips[0]),
 b=>Object.defineProperty(b.data,'__proto__',{value:{},enumerable:true})
]){const b=structuredClone(backup);mutate(b);assert.throws(()=>parseBackup(JSON.stringify(b)))}
assert.throws(()=>parseBackup('{'));assert.throws(()=>parseBackup(' '.repeat(MAX_BACKUP_BYTES+1)));
assert.deepEqual(parseBackup(createBackup({active:'',trips:[],templates:[]},'es')).data,{active:'',trips:[],templates:[]});
const legacy=structuredClone(db);legacy.trips[0].people=[];legacy.trips[0].legs=[];const fixed=parseBackup(createBackup(legacy,'es'));assert.equal(fixed.data.trips[0].custom[0].person,'');assert.deepEqual(fixed.data.trips[0].custom[0].legs,[]);assert.equal(legacy.trips[0].custom[0].person,id(2));
console.log('Backup roundtrip, cancellation, persistence failure, invalid files and legacy references passed.');
