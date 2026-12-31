import {checklistText,copyText,supportsNativeShare,shareText} from './text-export.mjs';
import {createBackup,parseBackup,restoreBackup,MAX_BACKUP_BYTES,createTripBackup,parseTripBackup,suggestTripName,importTripBackup} from './backup.mjs?v=trip-transfer-1';
import {presetTemplates, cleanTasks, copyTemplateTasks, maxTemplateTasks, maxTaskLength} from './templates.mjs';
import {language, locale, languageUrl, tx} from './language.mjs';
import {modes,seasons,activities,sources,official,seasonText,signals,checklist,dateText} from './rules.mjs?v=templates-1';
const by=(s)=>document.querySelector(s), dlg=by('#dialog');
const e=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>crypto.randomUUID();
const key='maleta-lista-v1';
let db={active:'',trips:[],templates:[]}, page='trip', tab='plan', filter={person:'all',leg:'all',pending:false}, timer;
try{let x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.trips))db=x;}catch{}
if(!Array.isArray(db.templates))db.templates=[];
// Restore the current checklist view after a language switch.
const viewKey='maleta-lista-language-view';
try {
 const view=JSON.parse(sessionStorage.getItem(viewKey));
 sessionStorage.removeItem(viewKey);
 if(view?.trip===db.active && ['plan','list','sources'].includes(view.tab)){
  page=view.page==='templates'?'templates':'trip';
  tab=view.tab;
  if(view.filter) filter=view.filter;
 }
} catch {}
const t=()=>db.trips.find(x=>x.id===db.active);
const L=(l)=>[l.city,l.country].filter(Boolean).join(', ');
function toast(s){clearTimeout(timer);by('#toast').textContent=s;timer=setTimeout(()=>by('#toast').textContent='',4200)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{toast(tx('El navegador no permite guardar. No cerrés esta página si querés conservar los cambios.', "Your browser cannot save changes. Keep this page open if you want to keep working."));}}
function btn(txt,act,arg='',cls=''){return '<button type="button" class="'+cls+'" data-act="'+act+'" data-id="'+e(arg)+'">'+txt+'</button>';}
function opt(values,cur){return Object.entries(values).map(([v,a])=>'<option value="'+e(v)+'"'+(v===cur?' selected':'')+'>'+e(a)+'</option>').join('')}
function link(src){return '<a target="_blank" rel="noopener noreferrer" href="'+sources[src][1]+'">'+e(sources[src][0])+'</a>';}
function fields(name,label,value,extra=''){return '<label>'+label+'<input name="'+name+'" value="'+e(value)+'" '+extra+'></label>';}
function select(name,label,values,cur){return '<label>'+label+'<select name="'+name+'">'+opt(values,cur)+'</select></label>';}
function sync(){save();render()}
function resetFilters(){filter={person:'all',leg:'all',pending:false};}
function newTrip(name,kind){return{id:id(),name,kind,people:[],legs:[],custom:[],done:{},hidden:{}}}
function demo(){
 page='trip';
 const x=newTrip(tx('Ejemplo: Costa Rica a Panamá', "Example: Costa Rica to Panama"),'international');
 x.people=[{id:id(),name:'Alex',age:'39',profile:'adult',hygiene:false},{id:id(),name:'Mar',age:'36',profile:'adult',hygiene:true},{id:id(),name:'Sam',age:'8',profile:'child'}];
 x.legs=[{id:id(),city:tx('Ciudad de Panamá', "Panama City"),country:tx('Panamá', "Panama"),start:'',end:'',mode:'air',season:'auto',activity:'city',place:{lat:8.9936,lon:-79.5197,cc:'PA'}},{id:id(),city:tx('Isla Taboga', "Taboga Island"),country:tx('Panamá', "Panama"),start:'',end:'',mode:'sea',season:'auto',activity:'beach',place:{lat:8.7992,lon:-79.5554,cc:'PA'}}];
 db.trips.push(x);db.active=x.id;tab='plan';resetFilters();sync();
}
const sigLabels={rain:tx('Posible lluvia', "Possible rain"),cold:tx('Temperatura baja', "Low temperatures"),heat:tx('Temperatura alta', "High temperatures"),wind:tx('Rachas fuertes', "Strong gusts"),storm:tx('Tormentas en el modelo', "Thunderstorms in the forecast")};
function legCard(l){
 const days=l.forecast?.days??[], sg=signals(days);
 return '<article class="entry"><div class="row between"><h3>'+e(L(l))+'</h3><span class="pill">'+modes[l.mode]+'</span></div>'+
 '<p class="muted">'+(l.start?e(dateText(l.start)+(l.end&&l.end!==l.start?tx(' al ', " to ")+dateText(l.end):''))+' · ':tx('Sin fechas · ', "No dates · "))+e(seasonText(l))+' · '+e(activities[l.activity])+'</p>'+
 '<div class="buttons">'+btn(tx('Editar', "Edit"),'leg-edit',l.id,'small')+btn(tx('Ver pronóstico', "Check forecast"),'forecast',l.id,'small')+'</div>'+
 (l.forecast?tx('<p><small>Consulta: ', "<p><small>Checked: ")+e(new Date(l.forecast.when).toLocaleString(locale))+' · '+link('weather')+'</small></p>'+
 (days.length?'<div class="days">'+days.map(d=>'<div class="day"><b>'+e(dateText(d.date))+'</b><span>'+e(d.min??'—')+' / '+e(d.max??'—')+tx(' °C</span><span>Lluvia ', " °C</span><span>Rain ")+(d.rain==null?'—':e(d.rain)+' %')+'</span></div>').join('')+'</div><div class="row">'+sg.map(s=>'<span class="pill warn">'+sigLabels[s]+'</span>').join('')+'</div>'+(!l.start?tx('<p><small>Vista orientativa: sin fechas del viaje, estos datos no cambian tu checklist.</small></p>', "<p><small>For reference only: without travel dates, this forecast does not affect your checklist.</small></p>"):'')+(l.forecast.partial?tx('<p><small>El pronóstico cubre solo parte del tramo.</small></p>', "<p><small>The forecast covers only part of this leg.</small></p>"):'' ):tx('<p class="muted">No hay pronóstico para esas fechas. Volvé a consultar cerca de la salida.</p>', "<p class=\"muted\">No forecast for these dates. Check again closer to departure.</p>")):'')+
 '<div class="mutedlink">'+link(official(l.place?.cc))+'</div></article>';
}
function plan(x){return tx('<div class="layout"><section class="panel"><div class="row between"><h2>Itinerario</h2>', "<div class=\"layout\"><section class=\"panel\"><div class=\"row between\"><h2>Itinerary</h2>")+btn(tx('Agregar tramo', "Add leg"),'leg-add','','primary')+tx('</div><p class="muted">Agregá destinos de paso y escalas si querés revisarlos por separado.</p>', "</div><p class=\"muted\">Add stops and connections to plan them separately.</p>")+
 (x.legs.length?x.legs.map(legCard).join(''):tx('<p class="empty">Todavía no hay destinos.</p>', "<p class=\"empty\">No destinations yet.</p>"))+tx('</section><section class="panel"><div class="row between"><h2>Viajeros</h2>', "</section><section class=\"panel\"><div class=\"row between\"><h2>Travelers</h2>")+btn(tx('Agregar persona', "Add traveler"),'person-add','','primary')+tx('</div><p class="muted">La edad y las preferencias elegidas personalizan lo que lleva cada persona.</p>', "</div><p class=\"muted\">Use each traveler’s age and preferences to tailor their checklist.</p>")+
 (x.people.length?x.people.map(p=>'<article class="entry"><div class="row between"><div><h3>'+e(p.name)+'</h3><small>'+e(({adult:tx('Adulto', "Adult"),child:tx('Niño o adolescente', "Child or teen"),woman:tx('Mujer', "Woman"),man:tx('Hombre', "Man"),other:tx('Otro / sin indicar', "Other / prefer not to say")})[p.profile]??tx('Viajero', "Traveler"))+(p.age!==''?' · '+e(p.age)+tx(' años', " years old"):'')+'</small></div>'+btn(tx('Editar', "Edit"),'person-edit',p.id,'small')+'</div></article>').join(''):tx('<p class="empty">Sin viajeros: se genera un checklist general.</p>', "<p class=\"empty\">No travelers yet. The app creates a general checklist.</p>"))+'</section></div>';}
function visibleTasks(x,items=checklist(x).filter(i=>!x.hidden[i.id])){
 return items.filter(i=>(filter.person==='all'||i.person===(filter.person==='shared'?'':filter.person))&&(filter.leg==='all'||i.legs.includes(filter.leg))&&(!filter.pending||!x.done[i.id]));
}
function list(x){
 const all=checklist(x), items=all.filter(i=>!x.hidden[i.id]), done=items.filter(i=>x.done[i.id]).length;
 const ppl=Object.fromEntries(x.people.map(p=>[p.id,p.name]));
 const legs=Object.fromEntries(x.legs.map(l=>[l.id,L(l)]));
 const filt=visibleTasks(x,items);
 const cats=[...new Set(filt.map(i=>i.cat))];
 return '<section class="panel"><div class="row between"><h2>Checklist</h2><span class="pill">'+done+tx(' de ', " of ")+items.length+tx(' listos</span></div><div class="progress" role="progressbar" aria-label="Tareas listas" aria-valuemin="0" aria-valuemax="', " ready</span></div><div class=\"progress\" role=\"progressbar\" aria-label=\"Completed tasks\" aria-valuemin=\"0\" aria-valuemax=\"")+Math.max(1,items.length)+'" aria-valuenow="'+done+'"><span style="width:'+Math.round(100*done/Math.max(1,items.length))+'%"></span></div>'+
 tx('<div class="row filters"><select aria-label="Filtrar por viajero" id="personFilter">', "<div class=\"row filters\"><select aria-label=\"Filter by traveler\" id=\"personFilter\">")+opt({all:tx('Todos los viajeros', "All travelers"),shared:tx('Compartido', "Shared"),...ppl},filter.person)+tx('</select><select aria-label="Filtrar por tramo" id="legFilter">', "</select><select aria-label=\"Filter by leg\" id=\"legFilter\">")+opt({all:tx('Todos los tramos', "All legs"),...legs},filter.leg)+'</select><label class="opts"><input type="checkbox" id="pendingFilter"'+(filter.pending?' checked':'')+tx('> Solo pendientes</label></div>', "> Show only pending</label></div>")+
 tx('<form id="custom" class="row custom"><input name="title" aria-label="Tarea personalizada" placeholder="Agregar una tarea propia" required maxlength="160"><button class="primary">Agregar</button></form>', "<form id=\"custom\" class=\"row custom\"><input name=\"title\" aria-label=\"Custom task\" placeholder=\"Add your own task\" required maxlength=\"160\"><button class=\"primary\">Add</button></form>")+
 (filt.length?'<div class="template-actions">'+btn(tx('Guardar esta vista como plantilla','Save this view as a template'),'template-from-view','','small')+'</div>':'')+
 (cats.length?cats.map(c=>'<div class="group"><h3>'+c+'</h3>'+filt.filter(i=>i.cat===c).map(i=>'<div class="check'+(x.done[i.id]?' checked':'')+'"><input type="checkbox" id="check-'+e(i.id)+'" data-check="'+e(i.id)+'"'+(x.done[i.id]?' checked':'')+'><label for="check-'+e(i.id)+'"><span>'+e(i.title)+'</span><small>'+[ppl[i.person]||tx('Compartido', "Shared"),...i.legs.map(v=>legs[v])].map(e).join(' · ')+(i.src?' · '+link(i.src):'')+'</small></label>'+(i.id.startsWith('c:')?btn(tx('Editar','Edit'),'task-edit',i.id,'small'):'')+btn(tx('<span aria-hidden="true">×</span><span class="sr-only">Ocultar tarea</span>', "<span aria-hidden=\"true\">×</span><span class=\"sr-only\">Hide task</span>"),'hide',i.id,'small')+'</div>').join('')+'</div>').join(''):tx('<p class="empty">No hay tareas con estos filtros.</p>', "<p class=\"empty\">No tasks match these filters.</p>"))+
 (all.some(i=>x.hidden[i.id])?'<p class="tinyline">'+btn(tx('Restaurar tareas ocultas', "Restore hidden tasks"),'unhide','','small')+'</p>':'')+'</section>';
}
function references(x){
 const ks=new Set(['wmo','weather']);for(const l of x.legs){ks.add(official(l.place?.cc));if(x.kind==='international'&&l.mode==='air')ks.add('iata');if(l.mode==='air'&&l.place?.cc==='US')ks.add('tsa');if(l.mode==='cruise')ks.add('cruise');}
 return tx('<section class="panel"><h2>Fuentes del viaje</h2><p class="empty">Las recomendaciones son preparativos, no determinaciones de requisitos. Para documentos, revisá con las autoridades de cada destino y escala, según el pasaporte de cada viajero. Para clima, usá los avisos de la autoridad local: las señales en esta app salen del pronóstico y no son alertas oficiales ni notificaciones.</p><ul class="linklist">', "<section class=\"panel\"><h2>Travel sources</h2><p class=\"empty\">These are planning suggestions, not official requirements. Check travel documents with authorities for each destination and connection, based on each traveler’s passport. Check local authorities for weather warnings. The app’s forecast indicators are not official warnings or notifications.</p><ul class=\"linklist\">")+[...ks].map(k=>'<li>'+link(k)+'</li>').join('')+'</ul></section>';
}

function availableTemplates(){
 return [...presetTemplates(language),...db.templates];
}
function templateLibrary(trip){
 const cards=availableTemplates();
 const intro=tx('Elegí una plantilla inicial o guardá tus propias listas. Al usar una plantilla, el viaje recibe una copia: los cambios posteriores no se aplican a viajes anteriores.', 'Choose a starter template or save your own lists. Each trip gets a copy, so later edits do not affect existing trips.');
 const section=(title, rows)=>'<section class="panel"><h3>'+title+'</h3>'+
  (rows.length?rows.map(tpl=>'<article class="entry template-card"><h4>'+e(tpl.name)+'</h4><ul class="template-items">'+
  tpl.tasks.map(t=>'<li>'+e(t)+'</li>').join('')+'</ul><div class="buttons">'+
  btn(tx('Crear viaje','Create trip'),'template-trip',tpl.id,'primary small')+
  (trip?btn(tx('Agregar al viaje actual','Add to current trip'),'template-apply',tpl.id,'small'):'')+
  btn(tx('Duplicar','Duplicate'),'template-copy',tpl.id,'small')+
  (!tpl.preset?btn(tx('Editar plantilla','Edit template'),'template-edit',tpl.id,'small'):'')+
  '</div></article>').join(''):'<p class="empty">'+tx('Todavía no tenés plantillas propias.','You do not have any custom templates yet.')+'</p>')+
  '</section>';
 return '<section><div class="row between template-head"><h2>'+tx('Plantillas de viaje','Trip templates')+'</h2>'+
  btn(tx('Nueva plantilla','New template'),'template-new','','primary')+'</div><p class="muted template-head">'+intro+'</p>'+
  (trip?'<p class="template-head"><span class="pill">'+tx('Viaje actual: ','Current trip: ')+e(trip.name)+'</span></p>':'')+
  '<div class="layout">'+section(tx('Plantillas iniciales','Starter templates'),cards.filter(t=>t.preset))+
  section(tx('Mis plantillas','My templates'),db.templates)+'</div></section>';
}
function templateEditor(original, seed={}){
 const name=original?.name??seed.name??'';
 const tasks=original?.tasks??seed.tasks??[];
 dialog(original?tx('Editar plantilla','Edit template'):tx('Nueva plantilla','New template'),
  fields('name',tx('Nombre de la plantilla','Template name'),name,'required maxlength="80"')+
  '<label>'+tx('Tareas, una por línea','Tasks, one per line')+
  '<textarea name="tasks" rows="7" required aria-describedby="template-help">'+e(tasks.join('\n'))+'</textarea></label>'+
  '<p id="template-help" class="muted">'+tx('Agregá, editá o reordená hasta 100 tareas.','Add, edit, or reorder up to 100 tasks.')+'</p>', (d, form)=>{
   const values=cleanTasks(d.get('tasks').split(/\r?\n/));
   const title=d.get('name').trim();
   const nameField=form.elements.name, taskField=form.elements.tasks;
   for(const field of [nameField,taskField])field.setCustomValidity('');
   if(!title)nameField.setCustomValidity(tx('Escribí un nombre.','Enter a name.'));
   if(!values.length)taskField.setCustomValidity(tx('Agregá al menos una tarea.','Add at least one task.'));
   else if(values.length>maxTemplateTasks||values.some(s=>s.length>maxTaskLength))taskField.setCustomValidity(
    tx('Usá hasta 100 tareas y 160 caracteres por tarea.','Use up to 100 tasks and 160 characters per task.'));
   if(!form.reportValidity())return false;
   if(original){original.name=title;original.tasks=values;}
   else db.templates.push({id:id(),name:title,tasks:values});
   return true;
  }, original?()=>{db.templates=db.templates.filter(t=>t.id!==original.id);}:null);
 const form=by('#editor');
 form.addEventListener('input',ev=>{ev.target.setCustomValidity?.('');});
}
function applyTemplate(trip, template){
 const additions=copyTemplateTasks(template,checklist(trip).map(item=>item.title),id);
 if(!additions.length){toast(tx('El viaje ya contiene esas tareas.','This trip already has those tasks.'));return;}
 trip.custom.push(...additions);
 page='trip';tab='list';resetFilters();sync();
 toast(tx('Plantilla agregada al viaje.','Template added to the trip.'));
}
function newTripFromTemplate(template){
 dialog(tx('Crear viaje desde plantilla','Create trip from template'),
  fields('name',tx('Nombre del viaje','Trip name'),template.name,'required maxlength="80"')+
  select('kind',tx('Tipo de viaje','Trip type'),{local:'Local',international:tx('Internacional','International')},'local')+
  '<p class="muted">'+tx('El checklist empieza solo con las tareas de esta plantilla. Podés agregar sugerencias automáticas después en Editar viaje.', 'The checklist starts with only this template’s tasks. You can turn on automatic suggestions later in Edit trip.')+'</p>',d=>{
   const name=d.get('name').trim();
   if(!name){toast(tx('Escribí un nombre.','Enter a name.'));return false;}
   const trip=newTrip(name,d.get('kind'));
   trip.checklistMode='custom';
   trip.custom=copyTemplateTasks(template,[],id);
   db.trips.push(trip);db.active=trip.id;page='trip';tab='list';resetFilters();
  });
}
function editCustomTask(trip, task){
 dialog(tx('Editar tarea','Edit task'),
  fields('title',tx('Tarea','Task'),task.title,'required maxlength="160"'),d=>{
   const title=d.get('title').trim();
   if(!title){toast(tx('Escribí una tarea.','Enter a task.'));return false;}
   task.title=title;
  });
}

function render(){
 const x=t();by('#bar').innerHTML='<div class="row">'+(db.trips.length?tx('<select aria-label="Elegir viaje" id="trip-select">', "<select aria-label=\"Choose a trip\" id=\"trip-select\">")+opt(Object.fromEntries(db.trips.map(z=>[z.id,z.name])),db.active)+'</select>':'')+btn(tx('Nuevo viaje', "New trip"),'trip-add','','primary')+btn(page==='templates'?tx('Volver a viajes','Back to trips'):tx('Plantillas','Templates'),'templates-toggle')+'</div>'+(!db.trips.length?btn(tx('Cargar ejemplo', "Load example"),'demo'):'');
 if(page==='templates'){by('#app').innerHTML=templateLibrary(x);return;}
 if(!x){by('#app').innerHTML=tx('<section class="panel"><h2>Armá tu primer viaje</h2><p class="empty">Empezá con un destino cercano o con una ruta por varios países. Podés probar primero el ejemplo con un vuelo y un ferry.</p></section>', "<section class=\"panel\"><h2>Plan your first trip</h2><p class=\"empty\">Start with a nearby destination or a trip across several countries. Try the sample trip with a flight and a ferry.</p></section>");return;}
 by('#app').innerHTML='<div class="row between triphead"><div><span class="pill">'+(x.kind==='international'?tx('Internacional', "International"):'Local')+'</span><h2>'+e(x.name)+'</h2></div>'+tx('</div><nav class="tabs" aria-label="Secciones del viaje">', "</div><nav class=\"tabs\" aria-label=\"Trip sections\">")+[['plan','Plan'],['list','Checklist'],['sources',tx('Fuentes', "Sources")]].map(([a,b])=>btn(b,'tab',a,tab===a?'active':'')).join('')+'</nav>'+(tab==='plan'?plan(x):tab==='list'?list(x):references(x));
}
const settings=by('#settings-dialog');
function settingsDialog(){
 const trip=t();
 const tripAction=(label,act)=>'<button type="button" class="small" data-act="'+act+'"'+(trip?'':' disabled')+'>'+label+'</button>';
 settings.innerHTML='<div class="row between"><h2 id="settings-title">'+tx('Configuración','Settings')+'</h2><button type="button" class="small" data-act="settings-close" aria-label="'+tx('Cerrar','Close')+'">✕</button></div>'+
  '<section class="settings-group" aria-labelledby="trip-actions-title"><h3 id="trip-actions-title">'+tx('Acciones de viaje','Trip actions')+'</h3><p class="muted">'+(trip?tx('Selección: ','Selected: ')+e(trip.name):tx('Creá o importá un viaje para habilitar estas opciones.','Create or import a trip to enable these options.'))+'</p>'+
  tripAction(tx('Editar viaje','Edit trip'),'trip-edit')+
  tripAction(tx('Exportar este viaje (JSON)','Export this trip (JSON)'),'trip-export')+
  tripAction(tx('Exportar checklist como texto','Export checklist as text'),'text-export')+'</section>'+
  '<section class="settings-group" aria-labelledby="backup-actions-title"><h3 id="backup-actions-title">'+tx('Copias de seguridad','Backup & restore')+'</h3><p class="muted">'+tx('Transferí un viaje individual o todos tus datos.','Transfer one trip or all your data.')+'</p>'+
  btn(tx('Exportar todo (JSON)','Export all (JSON)'),'backup-open-export','','small')+
  btn(tx('Importar respaldo completo','Import full backup'),'backup-open-import','','small')+
  btn(tx('Importar viaje','Import trip'),'trip-import','','small')+'</section>';
 settings.showModal();
 settings.querySelector('[data-act=settings-close]').focus();
}
function textExportDialog(trip){
 const title=tx('Exportar checklist como texto','Export checklist as text');
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+title+'</h2><p>'+tx('Revisá el texto antes de copiarlo o compartirlo. Puede contener nombres, destinos y tareas personales. No incluye edades ni campos de preferencias aparte.','Review the text before copying or sharing. May contain names, destinations and personal tasks. Ages and separate preference fields are omitted.')+'</p><label>'+tx('Qué exportar','What to export')+'<select name="textScope">'+opt({visible:tx('Vista actual (filtros aplicados)','Current view (active filters)'),all:tx('Checklist completo (sin ocultas)','Full checklist (excluding hidden)')},'visible')+'</select>'+'</label><label>'+tx('Vista previa del texto','Text preview')+'<textarea id="text-preview" rows="12" readonly></textarea></label><p id="text-status" role="status" aria-live="polite"></p><div class="buttons">'+btn(tx('Copiar texto','Copy text'),'text-copy','','primary')+(supportsNativeShare()?btn(tx('Compartir texto','Share text'),'text-share','','small'):'')+btn(tx('Cerrar','Close'),'close')+'</div>';
 const scope=dlg.querySelector('[name=textScope]'),preview=by('#text-preview'),status=by('#text-status');
 const update=()=>{const all=checklist(trip).filter(i=>!trip.hidden[i.id]);preview.value=checklistText(trip,scope.value==='visible'?visibleTasks(trip,all):all,language,scope.value);status.textContent=''};
 scope.onchange=update;
 dlg.querySelector('[data-act=text-copy]').onclick=async()=>{
  status.textContent=await copyText(preview.value,preview)?tx('Texto copiado. Podés pegarlo en un mensaje o correo.','Text copied. Paste it into a message or email.'):tx('No se pudo copiar automáticamente. El texto está seleccionado: mantené presionado y elegí Copiar, o usá Ctrl+C.','Automatic copy was unavailable. The text is selected: long-press and choose Copy, or press Ctrl+C.');
 };
 if(supportsNativeShare())dlg.querySelector('[data-act=text-share]').onclick=async ev=>{
  const button=ev.currentTarget;button.disabled=true;
  try{await shareText(preview.value)}catch{status.textContent=tx('No se pudo compartir. Podés copiar el texto.','Sharing was unavailable. You can copy the text.')}finally{button.disabled=false}
 };
 update();dlg.showModal();
}
function backupDialog(mode){
 const content=tx('El archivo contiene tus viajes, viajeros, plantillas, tareas y preferencias. Es un JSON sin cifrar; solo compartilo con quien confiás. No se envía a ningún servidor por la app.','This file contains your trips, travelers, templates, tasks and preferences. It is unencrypted JSON; share only with someone you trust. The app does not upload it to a server.');
 const exporting=mode==='export';
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+(exporting?tx('Exportar respaldo completo','Export full backup'):tx('Importar respaldo completo','Import full backup'))+'</h2><p>'+content+'</p>'+
  (exporting?'<div class="buttons">'+btn(tx('Exportar respaldo','Export backup'),'backup-export','','primary')+'</div>':
   '<p>'+tx('Antes de restaurar, exportá una copia de tus datos actuales. Restaurar reemplaza todo, no combina archivos.','Before restoring, export your current data. Restore replaces everything; it does not merge files.')+'</p><label>'+tx('Elegir archivo JSON','Choose JSON file')+'<input type="file" id="backup-file" accept=".json,application/json"></label><p id="backup-status" role="status" aria-live="polite"></p>')+
  '<div class="buttons">'+btn(tx('Cerrar','Close'),'close')+'</div>';
 if(exporting){dlg.showModal();return;}
 let readRequest=0;
 by('#backup-file').onchange=async ev=>{
  const input=ev.target,status=by('#backup-status'),file=input.files?.[0];input.value='';if(!file)return;const request=++readRequest;
  if(file.size>MAX_BACKUP_BYTES){status.textContent=tx('Archivo demasiado grande (máximo 5 MB).','File too large (5 MB maximum).');return}
  try{
   const backup=parseBackup(await file.text());if(!status.isConnected||!dlg.open||request!==readRequest)return;
   const question=tx('Vas a REEMPLAZAR todos tus viajes, tareas, plantillas e idioma por este respaldo. Exportá una copia de los datos actuales primero. ¿Confirmás la restauración?','You are about to REPLACE all your trips, tasks, templates and language with this backup. Export your current data first. Confirm restore?');
   const preview=tx('Viajes: ','Trips: ')+backup.data.trips.length+tx(' · Plantillas: ',' · Templates: ')+backup.data.templates.length+'\n\n';
   if(!confirm(preview+question)){status.textContent=tx('Restauración cancelada.','Restore cancelled.');return}
   try{restoreBackup(localStorage,backup,true)}catch{status.textContent=tx('No se pudo guardar el respaldo restaurado; tus datos actuales no cambiaron.','Could not save the restored backup; your current data did not change.');return}
   db=backup.data;try{sessionStorage.removeItem(viewKey)}catch{}
   dlg.close();page='trip';tab='plan';resetFilters();location.replace(languageUrl(backup.language));render();
  }catch{if(status.isConnected)status.textContent=tx('Archivo inválido, incompatible o dañado. No se cambió ningún dato.','Invalid, incompatible or damaged backup. No data changed.')}
 };
 dlg.showModal();
}
async function shareJson(content,filename,title){
 const cap=globalThis.Capacitor;
 if(cap?.isNativePlatform?.()){
  if(!cap.isPluginAvailable('Filesystem')||!cap.isPluginAvailable('Share'))throw Error('Native export not available');
  const {Filesystem,Share}=cap.Plugins;
  const file=await Filesystem.writeFile({path:filename,data:content,directory:'CACHE',encoding:'utf8'});
  await Share.share({title,files:[file.uri]});
 }else{
  const url=URL.createObjectURL(new Blob([content],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
}
const exportFilename=prefix=>prefix+'-'+new Date().toISOString().slice(0,10)+'-'+crypto.randomUUID()+'.json';
async function exportBackup(button){
 button.disabled=true;
 try{
  await shareJson(createBackup(db,language),exportFilename('maleta-lista'),tx('Respaldo de Maleta Lista','Maleta Lista backup'));
 }catch{toast(tx('No se pudo exportar o compartir el respaldo.','Could not export or share the backup.'))}
 finally{button.disabled=false}
}
function exportTripDialog(trip){
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+tx('Exportar este viaje','Export this trip')+'</h2><p>'+e(trip.name)+'</p><p class="muted">'+tx('El JSON incluye solo este viaje: viajeros, destinos, tareas, progreso, tareas ocultas y pronósticos guardados. No incluye otros viajes ni tus plantillas o preferencias. Contiene información personal sin cifrar; compartilo solo con personas de confianza.','The JSON includes only this trip: travelers, destinations, tasks, progress, hidden tasks and saved forecasts. It does not include other trips or your templates or preferences. It contains unencrypted personal information; share only with people you trust.')+'</p><div class="buttons">'+btn(tx('Cerrar','Close'),'close')+btn(tx('Exportar JSON','Export JSON'),'trip-export-confirm','','primary')+'</div>';
 dlg.querySelector('[data-act=trip-export-confirm]').onclick=async ev=>{
  const button=ev.currentTarget;button.disabled=true;
  try{await shareJson(createTripBackup(trip),exportFilename('maleta-lista-viaje'),tx('Viaje de Maleta Lista','Maleta Lista trip'))}
  catch{toast(tx('No se pudo exportar o compartir el viaje.','Could not export or share the trip.'))}
  finally{button.disabled=false}
 };
 dlg.showModal();
}
function importTripDialog(){
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+tx('Importar viaje','Import trip')+'</h2><p>'+tx('Elegí un JSON exportado desde “Exportar este viaje”. Se agregará como una copia independiente; tus otros viajes, plantillas e idioma se mantienen.','Choose a JSON file from “Export this trip”. It will be added as an independent copy; your other trips, templates and language stay unchanged.')+'</p><label>'+tx('Elegir archivo de viaje','Choose trip file')+'<input type="file" id="trip-file" accept=".json,application/json"></label><p id="trip-import-status" role="status" aria-live="polite"></p><form id="trip-import-form" hidden><p id="trip-import-preview"></p>'+fields('name',tx('Nombre para la copia','Name for the copy'),'','required maxlength="80"')+'<div class="buttons"><button class="primary" type="submit">'+tx('Importar como copia','Import as copy')+'</button></div></form><div class="buttons">'+btn(tx('Cerrar','Close'),'close')+'</div>';
 const form=by('#trip-import-form'),status=by('#trip-import-status'),preview=by('#trip-import-preview');
 let readRequest=0,backup=null;
 by('#trip-file').onchange=async ev=>{
  const input=ev.target,file=input.files?.[0];input.value='';if(!file)return;const request=++readRequest;
  backup=null;form.hidden=true;status.textContent='';
  if(file.size>MAX_BACKUP_BYTES){status.textContent=tx('Archivo demasiado grande (máximo 5 MB).','File too large (5 MB maximum).');return}
  try{
   const parsed=parseTripBackup(await file.text());
   if(!status.isConnected||!dlg.open||request!==readRequest)return;
   const trip=parsed.trip;
   preview.textContent=trip.name+' · '+tx('Viajeros: ','Travelers: ')+trip.people.length+' · '+tx('Destinos: ','Destinations: ')+trip.legs.length+' · '+tx('Tareas propias: ','Custom tasks: ')+trip.custom.length;
   form.elements.name.value=suggestTripName(db,parsed);backup=parsed;form.hidden=false;
  }catch{if(status.isConnected&&request===readRequest)status.textContent=tx('Archivo de viaje inválido o incompatible. Para un respaldo completo, usá Copias de seguridad. No se cambió ningún dato.','Invalid or incompatible trip file. For a full backup, use Backup & restore. No data changed.')}
 };
 form.onsubmit=ev=>{
  ev.preventDefault();if(!backup||form.hidden)return;
  try{
   const result=importTripBackup(localStorage,db,backup,form.elements.name.value,id,true);
   db=result.data;dlg.close();page='trip';tab='plan';resetFilters();render();
   toast(tx('Viaje importado como copia. Tus otros viajes siguen intactos.','Trip imported as a copy. Your other trips are unchanged.'));
  }catch(err){
   status.textContent=err.message==='tripNameDuplicate'?tx('Ya existe un viaje con ese nombre. Elegí otro.','A trip with that name already exists. Choose another.'):
    err.message==='tripNameInvalid'?tx('Ingresá un nombre válido de hasta 80 caracteres.','Enter a valid name of up to 80 characters.'):
    err.message==='tripStorageFail'?tx('No se pudo guardar el viaje. Tus datos actuales no cambiaron.','Could not save the trip. Your current data did not change.'):
    tx('No se pudo importar el viaje. No se cambió ningún dato.','Could not import the trip. No data changed.');
  }
 };
 dlg.showModal();
}
function dialog(title,content,saveFn,remove){
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+title+'</h2><form id="editor">'+content+'<footer class="row between"><div>'+(remove?btn(tx('Eliminar', "Delete"),'remove-confirm','','danger'):'')+'</div><div class="buttons">'+btn(tx('Cancelar', "Cancel"),'close')+tx('<button class="primary">Guardar</button></div></footer></form>', "<button class=\"primary\">Save</button></div></footer></form>");
 by('#editor').onsubmit=(ev)=>{ev.preventDefault();if(saveFn(new FormData(ev.target),ev.target)!==false){dlg.close();sync();}};
 if(remove)dlg.querySelector('[data-act=remove-confirm]').onclick=()=>{if(confirm(tx('¿Querés eliminar este registro?', "Delete this record?"))){remove();dlg.close();sync();}};
 dlg.showModal();
}
function editTrip(x){
 dialog(x?tx('Editar viaje', "Edit trip"):tx('Nuevo viaje', "New trip"),fields('name',tx('Nombre del viaje', "Trip name"),x?.name,tx('required maxlength="80" placeholder="Ej. Vacaciones en Panamá"', "required maxlength=\"80\" placeholder=\"e.g. Vacation in Panama\""))+select('kind',tx('Tipo de viaje', "Trip type"),{local:'Local',international:tx('Internacional', "International")},x?.kind??'local')+(x?select('checklistMode',tx('Modo del checklist','Checklist mode'),{auto:tx('Sugerencias automáticas y tareas propias','Automatic suggestions and custom tasks'),custom:tx('Solo tareas propias o de plantillas','Only custom or template tasks')},x.checklistMode??'auto'):'') ,d=>{
  const name=d.get('name').trim();if(!name){toast(tx('Escribí un nombre.', "Enter a name."));return false;}
  if(x){x.name=name;x.kind=d.get('kind');x.checklistMode=d.get('checklistMode');resetFilters();}else{page='trip';const z=newTrip(name,d.get('kind'));db.trips.push(z);db.active=z.id;tab='plan';resetFilters();}
 },x?()=>{db.trips=db.trips.filter(z=>z!==x);db.active=db.trips[0]?.id??'';resetFilters();tab='plan'}:null);
}
function editPerson(p){
 const x=t(), prefs={hygiene:tx('Productos menstruales', "Menstrual products"),shave:tx('Artículos de afeitado', "Shaving supplies"),glasses:tx('Lentes o lentes de contacto', "Glasses or contact lenses"),assist:tx('Asistencia o equipo de movilidad', "Assistance or mobility equipment")};
 dialog(p?tx('Editar viajero', "Edit traveler"):tx('Agregar viajero', "Add traveler"),fields('name',tx('Nombre o apodo', "Name or nickname"),p?.name,'required maxlength="50"')+'<div class="gridfields">'+fields('age',tx('Edad al viajar', "Age at time of travel"),p?.age??'',tx('type="number" min="0" max="120" step="1" placeholder="Opcional"', "type=\"number\" min=\"0\" max=\"120\" step=\"1\" placeholder=\"Optional\""))+select('profile',tx('Perfil (opcional)', "Profile (optional)"),{adult:tx('Adulto', "Adult"),woman:tx('Mujer', "Woman"),man:tx('Hombre', "Man"),child:tx('Niño o adolescente', "Child or teen"),other:tx('Otro / sin indicar', "Other / prefer not to say")},p?.profile??'other')+tx('</div><fieldset class="opts"><legend>Qué necesita empacar</legend>', "</div><fieldset class=\"opts\"><legend>Packing preferences</legend>")+Object.entries(prefs).map(([k,v])=>'<label><input type="checkbox" name="'+k+'"'+(p?.[k]?' checked':'')+'> '+v+'</label>').join('')+'</fieldset>',d=>{
 const name=d.get('name').trim();if(!name){toast(tx('Escribí un nombre o apodo.', "Enter a name or nickname."));return false;}
 const row={id:p?.id??id(),name,age:d.get('age'),profile:d.get('profile'),...Object.fromEntries(Object.keys(prefs).map(k=>[k,d.has(k)]))};if(p)Object.assign(p,row);else x.people.push(row);
 },p?()=>{x.people=x.people.filter(z=>z!==p);for(const c of x.custom)if(c.person===p.id)c.person='';resetFilters()}:null);
}
function editLeg(l){
 const x=t();let place=l?.place, chosen=l?{city:l.city,country:l.country}:null, req=0;
 dialog(l?tx('Editar tramo', "Edit leg"):tx('Agregar tramo', "Add leg"),'<div class="gridfields">'+fields('city',tx('Ciudad o destino', "City or destination"),l?.city,'required maxlength="80"')+fields('country',tx('País', "Country"),l?.country,'required maxlength="65"')+'</div><div class="row tinyline">'+btn(tx('Ubicar para el clima', "Find location for forecast"),'geo','','small')+'<small id="geostatus">'+(place?tx('Ubicación seleccionada.', "Location selected."):tx('También podés guardar sin ubicar.', "You can also save without selecting a location."))+'</small></div><div id="georesults"></div><div class="gridfields tinyline">'+fields('start',tx('Inicio', "Start"),l?.start,'type="date"')+fields('end',tx('Fin (opcional)', "End (optional)"),l?.end,'type="date"')+select('mode',tx('Transporte', "Transport"),modes,l?.mode??'car')+select('activity',tx('Actividad', "Activity"),activities,l?.activity??'city')+select('season',tx('Temporada', "Season"),seasons,l?.season??'auto')+tx('</div><p class="tinyline"><small>En zonas tropicales podés elegir temporada seca o lluviosa según la región. La estación automática usa hemisferio y fecha fuera de los trópicos.</small></p>', "</div><p class=\"tinyline\"><small>In tropical regions, choose the dry or rainy season for your destination. Outside the tropics, the automatic setting uses the hemisphere and date.</small></p>"),d=>{
 const city=d.get('city').trim(), country=d.get('country').trim(), start=d.get('start'), end=d.get('end');
 if(!city||!country||(!start&&end)||(start&&end&&end<start)){toast(tx('Revisá destino, país y orden de las fechas.', "Check the destination, country and date order."));return false;}
 if(!chosen||country!==chosen.country||city!==chosen.city)place=null;
 const keep=l&&l.city===city&&l.country===country&&l.start===start&&l.end===end&&l.place===place;
 const row={id:l?.id??id(),city,country,start,end,place,mode:d.get('mode'),activity:d.get('activity'),season:d.get('season'),forecast:keep?l.forecast:null};
 if(l)Object.assign(l,row);else x.legs.push(row);
 },l?()=>{x.legs=x.legs.filter(z=>z!==l);for(const c of x.custom)c.legs=c.legs.filter(id=>id!==l.id);resetFilters()}:null);
 const f=by('#editor'), status=by('#geostatus'), results=by('#georesults');
 f.querySelector('[data-act=geo]').onclick=async()=>{
  const name=f.elements.city.value.trim();if(name.length<2){status.textContent=tx('Escribí al menos dos letras de la ciudad.', "Enter at least two letters of the city’s name.");return;}
  const version=++req;results.replaceChildren();status.textContent=tx('Buscando…', "Searching…");
  try{
   const q=new URLSearchParams({name,count:'8',language,format:'json'});
   const data=await get('https://geocoding-api.open-meteo.com/v1/search?'+q);
   if(version!==req||!f.isConnected)return;
   status.textContent=data.results?.length?tx('Elegí la ubicación exacta.', "Select the correct location."):tx('Sin resultados. Probá una ciudad cercana.', "No results. Try a nearby city.");
   for(const p of data.results??[]){
    const b=document.createElement('button');b.type='button';b.className='result';b.textContent=[p.name,p.admin1,p.country].filter(Boolean).join(' · ');
    b.onclick=()=>{place={lat:p.latitude,lon:p.longitude,cc:p.country_code};chosen={city:p.name,country:p.country||p.country_code};f.elements.city.value=chosen.city;f.elements.country.value=chosen.country;results.replaceChildren();status.textContent=tx('Ubicación seleccionada.', "Location selected.");};results.append(b);
   }
  }catch{if(f.isConnected)status.textContent=tx('La búsqueda requiere internet. Podés guardar el destino manualmente.', "Search needs internet. You can enter the destination manually.");}
 };
}
async function get(url){
 if(navigator.onLine===false)throw Error('offline');
 const c=new AbortController(), timeout=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(url,{signal:c.signal,referrerPolicy:'no-referrer'});if(!r.ok)throw Error(r.status);return await r.json();}finally{clearTimeout(timeout);}
}
async function forecast(l,b){
 if(!l.place){toast(tx('Editá el tramo y elegí una ubicación para consultar el clima.', "Edit the leg and select a location to check the forecast."));return;}
 const snapshot=[l.start,l.end,l.place], x=t();
 b.disabled=true;b.textContent=tx('Consultando…', "Checking…");
 try{
  const p=new URLSearchParams({latitude:l.place.lat,longitude:l.place.lon,timezone:'auto',forecast_days:'16',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max,weather_code'});
  const {daily:d}=await get('https://api.open-meteo.com/v1/forecast?'+p);
  if(!d?.time)throw Error(tx('Sin pronóstico', "No forecast"));
  if(!db.trips.includes(x)||!x.legs.includes(l)||l.start!==snapshot[0]||l.end!==snapshot[1]||l.place!==snapshot[2])return;
  const days=d.time.map((date,j)=>({date,min:d.temperature_2m_min?.[j],max:d.temperature_2m_max?.[j],rain:d.precipitation_probability_max?.[j],wind:d.wind_gusts_10m_max?.[j],code:d.weather_code?.[j]}));
  const dates=l.start?days.filter(z=>z.date>=l.start&&z.date<=(l.end||l.start)):days.slice(0,5);
  l.forecast={days:dates,partial:!!(l.start&&(l.start<days[0]?.date||(l.end||l.start)>days.at(-1)?.date)),when:Date.now()};sync();
 }catch{toast(tx('No se pudo actualizar el pronóstico. Revisá tu conexión; tus viajes y el checklist siguen disponibles.', "Unable to update the forecast. Check your connection; trips and checklists remain available."));}
 finally{if(b.isConnected){b.disabled=false;b.textContent=tx('Ver pronóstico', "Check forecast");}}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 const {act,id:a}=b.dataset,x=t();
 if(act==='settings'){settingsDialog();return;}
 if(settings.contains(b)){settings.close();if(act==='settings-close')return;}
 if(act==='templates-toggle'){
  page=page==='templates'?'trip':'templates';render();
  by('[data-act="templates-toggle"]')?.focus();
 }
 if(act==='template-new')templateEditor(null);
 if(act==='template-from-view'&&x)templateEditor(null,{name:x.name,tasks:cleanTasks(visibleTasks(x).map(i=>i.title))});
 if(act==='task-edit'&&x){
  const task=x.custom.find(i=>i.id===a);
  if(task)editCustomTask(x,task);
 }
 if(['template-copy','template-edit','template-apply','template-trip'].includes(act)){
  const template=availableTemplates().find(i=>i.id===a);
  if(!template)return;
  if(act==='template-copy')templateEditor(null,{name:template.name.slice(0,72)+tx(' (copia)',' (copy)'),tasks:template.tasks});
  if(act==='template-edit'&&!template.preset)templateEditor(template);
  if(act==='template-apply'&&x)applyTemplate(x,template);
  if(act==='template-trip')newTripFromTemplate(template);
 }
 if(act==='text-export'&&x)textExportDialog(x);
 if(act==='trip-export'&&x)exportTripDialog(x);
 if(act==='trip-import')importTripDialog();
 if(act==='backup-open-export')backupDialog('export');
 if(act==='backup-open-import')backupDialog('import');
 if(act==='backup-export')exportBackup(b);
 if(act==='demo')demo();
 if(act==='trip-add')editTrip();
 if(act==='trip-edit'&&x)editTrip(x);
 if(act==='person-add')editPerson();
 if(act==='person-edit')editPerson(x.people.find(z=>z.id===a));
 if(act==='leg-add')editLeg();
 if(act==='leg-edit')editLeg(x.legs.find(z=>z.id===a));
 if(act==='forecast')forecast(x.legs.find(z=>z.id===a),b);
 if(act==='tab'){tab=a;render();}
 if(act==='close')dlg.close();
 if(act==='hide'){x.hidden[a]=true;sync();}
 if(act==='unhide'){x.hidden={};sync();}
});
document.addEventListener('change',ev=>{
 const el=ev.target,x=t();
 if(el.id==='trip-select'){db.active=el.value;page='trip';tab='plan';resetFilters();sync();}
 if(el.id==='personFilter'){filter.person=el.value;render();by('#personFilter')?.focus();}
 if(el.id==='legFilter'){filter.leg=el.value;render();by('#legFilter')?.focus();}
 if(el.id==='pendingFilter'){filter.pending=el.checked;render();by('#pendingFilter')?.focus();}
 if(el.dataset.check){const k=el.dataset.check;x.done[k]=el.checked;sync();document.getElementById('check-'+k)?.focus();}
});
document.addEventListener('submit',ev=>{
 if(ev.target.id!=='custom')return;
 ev.preventDefault();const title=new FormData(ev.target).get('title').trim();if(!title)return;
 t().custom.push({id:'c:'+id(),title,person:filter.person==='all'||filter.person==='shared'?'':filter.person,legs:filter.leg==='all'?[]:[filter.leg]});sync();by('#custom input')?.focus();
});
function initLanguage(){
 document.documentElement.lang=locale;
 document.querySelector('meta[name=description]').content=tx('Checklist de viaje por destino, tramo y viajero.','Travel checklist by destination, leg and traveler.');
 const copy={
  tag:tx('Organizador de viajes','Travel planner'),
  eyebrow:tx('TU CHECKLIST DE VIAJE','YOUR TRAVEL CHECKLIST'),
  title1:tx('Todo listo','All packed.'),
  title2:tx('para salir.','Ready to go.'),
  intro:tx('Organizá lo que llevás, lo que tenés que revisar y lo que cambia en cada tramo.','Keep track of what to pack, what to check and what changes from one leg to the next.'),
  privacy:tx('Los viajes y las casillas se guardan en este navegador, sin sincronización. Solo se consulta la ciudad o sus coordenadas en Open-Meteo cuando usás las funciones de clima. No guardés números de pasaporte ni otros datos sensibles.','Trips and checklist progress are saved in this browser and are not synced. Weather functions send only the city or its coordinates to Open-Meteo. Do not save passport numbers or other sensitive information.')
 };
 for(const node of document.querySelectorAll('[data-copy]')) node.textContent=copy[node.dataset.copy];
 by('#settings').setAttribute('aria-label',tx('Configuración','Settings'));
 const nav=by('#language-switch');nav.setAttribute('aria-label',tx('Idioma','Language'));
 for(const link of nav.querySelectorAll('a')){
  const target=link.hreflang;
  link.href=languageUrl(target);
  if(target===language) link.setAttribute('aria-current','true');
  link.addEventListener('click',()=>{
   try{sessionStorage.setItem(viewKey,JSON.stringify({trip:db.active,page,tab,filter}));}catch{}
  });
 }
}
initLanguage();
render();
