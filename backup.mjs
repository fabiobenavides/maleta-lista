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
export function createBackup(data,language){
 const value=JSON.parse(JSON.stringify({app:'maleta-lista',version:1,language,data}));
 // Legacy deletes left dangling custom-task associations; keep tasks and their marks,
 // repairing only references to travelers/legs which no longer exist.
 for(const t of value.data.trips)for(const c of t.custom){if(c.person&&!t.people.some(p=>p.id===c.person))c.person='';c.legs=c.legs.filter(id=>t.legs.some(l=>l.id===id))}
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
