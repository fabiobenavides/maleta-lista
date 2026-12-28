// Versioned local backup; all imported fields are validated before storage is changed.
export const MAX_BACKUP_BYTES=5*1024*1024;
export const STORAGE_KEY='maleta-lista-v1';
export const LANGUAGE_KEY='maleta-lista-language';
const fail=()=>{throw Error('Invalid Maleta Lista backup');};
const obj=(x,allowed)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.getPrototypeOf(x)!==Object.prototype||Object.keys(x).some(k=>!allowed.includes(k)))fail();};
const arr=(x,max=10000)=>{if(!Array.isArray(x)||x.length>max)fail();};
const str=(x,max=300,empty=false)=>{if(typeof x!=='string'||x.length>max||(!empty&&!x.trim()))fail();};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ident=x=>{if(typeof x!=='string'||!uuid.test(x))fail()};
const one=(x,values)=>{if(!values.includes(x))fail()};
const bool=x=>{if(typeof x!=='boolean')fail()};
const num=(x,min,max)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail()};
const date=(x,empty=true)=>{if(empty&&x==='')return;if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x)||!Number.isFinite(Date.parse(x))||new Date(x).toISOString().slice(0,10)!==x)fail()};
const unique=(rows)=>{const ids=new Set();for(const r of rows){if(ids.has(r.id))fail();ids.add(r.id)}return ids};
const marks=x=>{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.getPrototypeOf(x)!==Object.prototype)fail();
 for(const [k,v] of Object.entries(x)){
  // Generated marks may survive deleted travelers/legs or rule changes; preserve them as history.
  if(!/^g:[a-z]+$|^p:(?:general|[0-9a-f-]{36}):[a-z]+$|^l:[0-9a-f-]{36}:[a-z]+$|^c:[0-9a-f-]{36}$/i.test(k))fail();
  bool(v);
 }
};
function validateData(db){
 obj(db,['active','trips','templates']);arr(db.trips);arr(db.templates);
 for(const t of db.trips){
  obj(t,['id','name','kind','people','legs','custom','done','hidden','checklistMode']);
  ident(t.id);str(t.name);one(t.kind,['local','international']);
  if(t.checklistMode!==undefined)one(t.checklistMode,['auto','custom']);
  arr(t.people);arr(t.legs);arr(t.custom);marks(t.done);marks(t.hidden);
  for(const p of t.people){
   obj(p,['id','name','age','profile','hygiene','shave','glasses','assist']);
   ident(p.id);str(p.name);if(typeof p.age!=='string'||(p.age!==''&&(!/^\d{1,3}$/.test(p.age)||Number(p.age)>120)))fail();
   one(p.profile,['adult','woman','man','child','other']);
   for(const k of ['hygiene','shave','glasses','assist'])if(p[k]!==undefined)bool(p[k]);
  }
  for(const l of t.legs){
   obj(l,['id','city','country','start','end','mode','activity','season','place','forecast']);
   ident(l.id);str(l.city);str(l.country);date(l.start);date(l.end);
   if(l.end&&(!l.start||l.end<l.start))fail();
   one(l.mode,['air','car','bus','train','sea','cruise']);one(l.activity,['city','beach','hike','snow']);one(l.season,['auto','spring','summer','fall','winter','wet','dry']);
   if(l.place!=null){obj(l.place,['lat','lon','cc']);num(l.place.lat,-90,90);num(l.place.lon,-180,180);if(typeof l.place.cc!=='string'||!/^([A-Z]{2})$/.test(l.place.cc))fail()}
   if(l.forecast!=null){obj(l.forecast,['days','partial','when']);arr(l.forecast.days,366);bool(l.forecast.partial);num(l.forecast.when,0,8640000000000000);
    for(const d of l.forecast.days){obj(d,['date','min','max','rain','wind','code']);date(d.date,false);for(const k of ['min','max','rain','wind','code'])if(d[k]!=null)num(d[k],-1000,1000)}
   }
  }
  const people=unique(t.people),legs=unique(t.legs);
  for(const c of t.custom){obj(c,['id','title','person','legs']);if(typeof c.id!=='string'||!c.id.startsWith('c:'))fail();ident(c.id.slice(2));str(c.title,300);if(c.person!==''&&!people.has(c.person))fail();arr(c.legs);if(new Set(c.legs).size!==c.legs.length||c.legs.some(l=>!legs.has(l)))fail()}
  unique(t.custom);
 }
 const trips=unique(db.trips);
 if((db.trips.length&&!trips.has(db.active))||(!db.trips.length&&db.active!==''))fail();
 for(const tpl of db.templates){obj(tpl,['id','name','tasks']);ident(tpl.id);str(tpl.name);arr(tpl.tasks,100);if(!tpl.tasks.length)fail();for(const task of tpl.tasks)str(task,160)}
 unique(db.templates);
 return db;
}
function validate(x){
 obj(x,['app','version','language','data']);one(x.app,['maleta-lista']);one(x.version,[1]);one(x.language,['en','es']);validateData(x.data);return x;
}
const bytes=s=>new TextEncoder().encode(s).length;
function repairTripReferences(t){
 for(const c of t.custom){if(c.person&&!t.people.some(p=>p.id===c.person))c.person='';c.legs=c.legs.filter(id=>t.legs.some(l=>l.id===id))}
}
export function createBackup(data,language){
 const value=JSON.parse(JSON.stringify({app:'maleta-lista',version:1,language,data}));
 // Legacy deletes left dangling custom-task associations; keep tasks and their marks,
 // repairing only references to travelers/legs which no longer exist.
 for(const t of value.data.trips)repairTripReferences(t);
 validate(value);const content=JSON.stringify(value,null,2);if(bytes(content)>MAX_BACKUP_BYTES)fail();return content;
}
export function parseBackup(raw){
 if(typeof raw!=='string'||bytes(raw)>MAX_BACKUP_BYTES)fail();
 return validate(JSON.parse(raw));
}
// The caller must obtain explicit confirmation; commit only after persistence succeeds.
export function restoreBackup(storage,backup,confirmed){
 if(!confirmed)return false;
 validate(backup);
 // Store the complete data in one atomic localStorage.setItem. Language preference
 // is separate: record it first, rolling it back if the data write fails.
 const previous=storage.getItem(LANGUAGE_KEY);
 storage.setItem(LANGUAGE_KEY,backup.language);
 try{storage.setItem(STORAGE_KEY,JSON.stringify(backup.data))}
 catch(err){try{if(previous===null)storage.removeItem(LANGUAGE_KEY);else storage.setItem(LANGUAGE_KEY,previous)}catch{}throw err}
 return true;
}

// Single-trip files deliberately use a different envelope from full backups.
// They contain neither other trips nor the recipient's templates or preferences.
const TRIP_TYPE='maleta-lista-trip';
function validateTripBackup(value){
 obj(value,['app','version','trip']);one(value.app,[TRIP_TYPE]);one(value.version,[1]);
 validateData({active:value.trip?.id,trips:[value.trip],templates:[]});
 return value;
}
export function createTripBackup(trip){
 const copy=JSON.parse(JSON.stringify(trip));
 repairTripReferences(copy);
 const value=validateTripBackup({app:TRIP_TYPE,version:1,trip:copy});
 const content=JSON.stringify(value,null,2);
 if(bytes(content)>MAX_BACKUP_BYTES)fail();
 return content;
}
export function parseTripBackup(raw){
 if(typeof raw!=='string'||bytes(raw)>MAX_BACKUP_BYTES)fail();
 return validateTripBackup(JSON.parse(raw));
}
const normalizedName=name=>name.trim().normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const nameTaken=(db,name)=>db.trips.some(t=>normalizedName(t.name)===normalizedName(name));
export function suggestTripName(db,backup){
 const name=validateTripBackup(backup).trip.name.trim().slice(0,80);
 if(!nameTaken(db,name))return name;
 for(let i=2;i<=db.trips.length+2;i++){
  const suffix=' ('+i+')', candidate=name.slice(0,80-suffix.length)+suffix;
  if(!nameTaken(db,candidate))return candidate;
 }
 fail();
}
export function importTripBackup(storage,db,backup,name,makeId,confirmed){
 if(confirmed!==true)return false;
 const source=validateTripBackup(backup).trip;
 name=typeof name==='string'?name.trim():'';
 if(!name||name.length>80)throw Error('tripNameInvalid');
 if(nameTaken(db,name))throw Error('tripNameDuplicate');
 if(db.trips.length>=10000)fail();
 // Use fresh identities for the copy, including all referenced task identities.
 const used=new Set();
 const remember=t=>{
  used.add(t.id);
  for(const p of t.people)used.add(p.id);
  for(const l of t.legs)used.add(l.id);
  for(const c of t.custom)used.add(c.id.slice(2));
  for(const key of [...Object.keys(t.done),...Object.keys(t.hidden)]){
   const parts=key.split(':');if(['p','l','c'].includes(parts[0].toLowerCase()))used.add(parts[1]);
  }
 };
 db.trips.forEach(remember);remember(source);for(const tpl of db.templates)used.add(tpl.id);
 function fresh(){
  for(let i=0;i<20;i++){const next=makeId();ident(next);if(!used.has(next)){used.add(next);return next}}
  fail();
 }
 const people=new Map(),legs=new Map(),custom=new Map();
 function remap(map,old){if(!map.has(old))map.set(old,fresh());return map.get(old)}
 function remapMarks(marks){
  return Object.fromEntries(Object.entries(marks).map(([key,value])=>{
   const [type,old,task]=key.split(':'),kind=type.toLowerCase();
   if(kind==='g'||(kind==='p'&&old.toLowerCase()==='general'))return [key,value];
   if(kind==='p')return [type+':'+remap(people,old)+':'+task,value];
   if(kind==='l')return [type+':'+remap(legs,old)+':'+task,value];
   return [type+':'+remap(custom,old),value];
  }));
 }
 const trip=JSON.parse(JSON.stringify(source));
 trip.id=fresh();trip.name=name;
 trip.people=trip.people.map(p=>({...p,id:remap(people,p.id)}));
 trip.legs=trip.legs.map(l=>({...l,id:remap(legs,l.id)}));
 trip.custom=trip.custom.map(c=>({...c,id:'c:'+remap(custom,c.id.slice(2)),person:c.person?remap(people,c.person):'',legs:c.legs.map(l=>remap(legs,l))}));
 trip.done=remapMarks(trip.done);trip.hidden=remapMarks(trip.hidden);
 validateTripBackup({app:TRIP_TYPE,version:1,trip});
 const data={...db,active:trip.id,trips:[...db.trips,trip]};
 // One storage write; don't change existing data or the in-memory state on failure.
 try{storage.setItem(STORAGE_KEY,JSON.stringify(data))}catch{throw Error('tripStorageFail')}
 return {data,tripId:trip.id};
}
