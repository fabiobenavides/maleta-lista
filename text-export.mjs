// Format a checklist snapshot as plain, portable text; no network or storage writes.
const line=value=>String(value??'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim();
export function checklistText(trip,tasks,language='es',scope='all'){
 const en=language==='en';
 // Hidden items are intentionally excluded even if a caller supplies them.
 const items=tasks.filter(task=>!trip.hidden?.[task.id]);
 const people=new Map(trip.people.map(p=>[p.id,line(p.name)]));
 const legs=new Map(trip.legs.map(l=>[l.id,[line(l.city),line(l.country)].filter(Boolean).join(', ')]));
 const done=items.filter(i=>trip.done?.[i.id]).length;
 const out=[(en?'Checklist: ':'Checklist: ')+line(trip.name),
  (scope==='visible'?(en?'Current view':'Vista actual'):(en?'Full checklist':'Checklist completo'))+
  ' · '+done+'/'+items.length+' '+(en?'done':'listos')];
 const groups=new Map();
 for(const task of items){
  const category=line(task.cat)||(en?'Other':'Otros');
  if(!groups.has(category))groups.set(category,[]);
  const context=[people.get(task.person)||(en?'Shared':'Compartido'),...(task.legs??[]).map(id=>legs.get(id)).filter(Boolean)];
  groups.get(category).push((trip.done?.[task.id]?'[x] ':'[ ] ')+line(task.title)+' ('+context.join(' · ')+')');
 }
 for(const [category,rows] of groups)out.push('',category,...rows);
 if(!items.length)out.push('',en?'No tasks in this view.':'No hay tareas en esta vista.');
 return out.join('\n');
}
// The fallback explicitly selects the preview even if clipboard access is denied.
export async function copyText(value,preview,environment=globalThis){
 try{
  if(environment.navigator?.clipboard?.writeText){await environment.navigator.clipboard.writeText(value);return true}
 }catch{}
 preview.focus();preview.select();
 try{return environment.document?.execCommand?.('copy')===true}catch{return false}
}
export function supportsNativeShare(cap=globalThis.Capacitor){
 return !!(cap?.isNativePlatform?.()&&cap.isPluginAvailable?.('Share')&&cap.Plugins?.Share?.share);
}
export async function shareText(value,cap=globalThis.Capacitor){
 if(!supportsNativeShare(cap))throw Error('Native Share unavailable');
 return cap.Plugins.Share.share({text:value});
}
