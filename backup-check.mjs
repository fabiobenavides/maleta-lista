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

// Individually sharing trips is deliberately separate from a full restore.
const {createTripBackup,parseTripBackup,suggestTripName,importTripBackup}=await import('./backup.mjs');
const source=structuredClone(trip);
source.done['p:'+id(2)+':outfits']=true;
source.done['l:'+id(3)+':car']=true;
source.hidden['p:'+id(2)+':shoes']=true;
source.hidden['l:'+id(3)+':alert']=true;
source.done['p:general:health']=true;
source.done['p:'+id(99)+':outfits']=true; // historical mark
const singleRaw=createTripBackup(source),single=parseTripBackup(singleRaw);
assert.deepEqual(single,{app:'maleta-lista-trip',version:1,trip:source});
assert.throws(()=>parseBackup(singleRaw));
assert.throws(()=>parseTripBackup(raw));
assert.throws(()=>parseTripBackup(' '.repeat(MAX_BACKUP_BYTES+1)));
for(const mutate of [
 b=>b.app='mandado-listo-list',b=>b.version=2,b=>b.language='en',
 b=>b.trip.custom[0].person=id(123),b=>b.trip.custom[0].legs=[id(123)],
 b=>b.trip.done['<img>']=true,b=>b.trip.people.push(b.trip.people[0]),b=>b.trip.name='',
 b=>b.trip.extra='not supported'
]){const b=structuredClone(single);mutate(b);assert.throws(()=>parseTripBackup(JSON.stringify(b)))}
const target=structuredClone(db);
const existing=structuredClone(target);
let seq=50;const nextId=()=>id(++seq);
assert.equal(suggestTripName(target,single),source.name+' (2)');
const copyStorage=initial();
assert.equal(importTripBackup(copyStorage,target,single,'Cancelled',nextId,false),false);
assert.equal(copyStorage.getItem(STORAGE_KEY),'old');
assert.throws(()=>importTripBackup(copyStorage,target,single,source.name,nextId,true),/tripNameDuplicate/);
assert.throws(()=>importTripBackup(copyStorage,target,single,'   ',nextId,true),/tripNameInvalid/);
const result=importTripBackup(copyStorage,target,single,suggestTripName(target,single),nextId,true);
const imported=result.data.trips[1];
assert.equal(result.tripId,imported.id);assert.equal(result.data.active,imported.id);
assert.deepEqual(target,existing);assert.deepEqual(single.trip,source);
assert.deepEqual(result.data.trips[0],existing.trips[0]);
assert.deepEqual(result.data.templates,existing.templates);
assert.equal(copyStorage.getItem(LANGUAGE_KEY),'es');
assert.deepEqual(JSON.parse(copyStorage.getItem(STORAGE_KEY)),result.data);
for(const key of ['id','name'])assert.notEqual(imported[key],source[key]);
assert.notEqual(imported.people[0].id,source.people[0].id);
assert.notEqual(imported.legs[0].id,source.legs[0].id);
assert.notEqual(imported.custom[0].id,source.custom[0].id);
assert.equal(imported.custom[0].person,imported.people[0].id);
assert.deepEqual(imported.custom[0].legs,[imported.legs[0].id]);
assert.deepEqual(imported.legs[0].forecast,source.legs[0].forecast);
assert.equal(imported.done[imported.custom[0].id],true);
assert.equal(imported.done['p:'+imported.people[0].id+':outfits'],true);
assert.equal(imported.done['l:'+imported.legs[0].id+':car'],true);
assert.equal(imported.hidden['p:'+imported.people[0].id+':shoes'],true);
assert.equal(imported.hidden['l:'+imported.legs[0].id+':alert'],true);
assert.equal(imported.hidden['g:payment'],true);
assert.equal(imported.done['p:general:health'],true);
assert.equal(Object.keys(imported.done).length,Object.keys(source.done).length);
assert.equal(imported.done['p:'+id(99)+':outfits'],undefined);
assert.deepEqual(parseBackup(createBackup(result.data,'es')).data,result.data);
const again=importTripBackup(copyStorage,result.data,single,suggestTripName(result.data,single),nextId,true);
assert.equal(again.data.trips[2].name,source.name+' (3)');
assert.notEqual(again.tripId,imported.id);
assert.throws(()=>importTripBackup(blocked,target,single,'Copy',nextId,true),/tripStorageFail/);
assert.deepEqual(target,existing);
const collided=()=>source.id;
assert.throws(()=>importTripBackup(copyStorage,target,single,'Copy',collided,true));
const legacyCopy=parseTripBackup(createTripBackup(legacy.trips[0]));
assert.equal(legacyCopy.trip.custom[0].person,'');assert.deepEqual(legacyCopy.trip.custom[0].legs,[]);
const customOnly={...source,checklistMode:'custom'};
assert.equal(parseTripBackup(createTripBackup(customOnly)).trip.checklistMode,'custom');
const emptyTrip={id:id(101),name:'New trip',kind:'local',people:[],legs:[],custom:[],done:{},hidden:{}};
const emptyCopy=importTripBackup(copyStorage,{active:'',trips:[],templates:[]},parseTripBackup(createTripBackup(emptyTrip)),'New trip',nextId,true);
assert.equal(emptyCopy.data.trips.length,1);
assert.equal(emptyCopy.data.active,emptyCopy.data.trips[0].id);
console.log('Single trip JSON roundtrip, all references and checklist marks remapped, duplicate names, repeat import, cancellation, wrong file type and atomic storage failure passed.');
