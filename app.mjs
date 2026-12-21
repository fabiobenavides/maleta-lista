import {language, locale, languageUrl, tx} from './language.mjs';
import {modes,seasons,activities,sources,official,seasonText,signals,checklist,dateText} from './rules.mjs';
const by=(s)=>document.querySelector(s), dlg=by('#dialog');
const e=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>crypto.randomUUID();
const key='maleta-lista-v1';
let db={active:'',trips:[]}, tab='plan', filter={person:'all',leg:'all',pending:false}, timer;
try{let x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.trips))db=x;}catch{}
// Restore the current checklist view after a language switch.
const viewKey='maleta-lista-language-view';
try {
 const view=JSON.parse(sessionStorage.getItem(viewKey));
 sessionStorage.removeItem(viewKey);
 if(view?.trip===db.active && ['plan','list','sources'].includes(view.tab)){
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
function list(x){
 const all=checklist(x), items=all.filter(i=>!x.hidden[i.id]), done=items.filter(i=>x.done[i.id]).length;
 const ppl=Object.fromEntries(x.people.map(p=>[p.id,p.name]));
 const legs=Object.fromEntries(x.legs.map(l=>[l.id,L(l)]));
 const filt=items.filter(i=>(filter.person==='all'||i.person===(filter.person==='shared'?'':filter.person))&&(filter.leg==='all'||i.legs.includes(filter.leg))&&(!filter.pending||!x.done[i.id]));
 const cats=[...new Set(filt.map(i=>i.cat))];
 return '<section class="panel"><div class="row between"><h2>Checklist</h2><span class="pill">'+done+tx(' de ', " of ")+items.length+tx(' listos</span></div><div class="progress" role="progressbar" aria-label="Tareas listas" aria-valuemin="0" aria-valuemax="', " ready</span></div><div class=\"progress\" role=\"progressbar\" aria-label=\"Completed tasks\" aria-valuemin=\"0\" aria-valuemax=\"")+Math.max(1,items.length)+'" aria-valuenow="'+done+'"><span style="width:'+Math.round(100*done/Math.max(1,items.length))+'%"></span></div>'+
 tx('<div class="row filters"><select aria-label="Filtrar por viajero" id="personFilter">', "<div class=\"row filters\"><select aria-label=\"Filter by traveler\" id=\"personFilter\">")+opt({all:tx('Todos los viajeros', "All travelers"),shared:tx('Compartido', "Shared"),...ppl},filter.person)+tx('</select><select aria-label="Filtrar por tramo" id="legFilter">', "</select><select aria-label=\"Filter by leg\" id=\"legFilter\">")+opt({all:tx('Todos los tramos', "All legs"),...legs},filter.leg)+'</select><label class="opts"><input type="checkbox" id="pendingFilter"'+(filter.pending?' checked':'')+tx('> Solo pendientes</label></div>', "> Show only pending</label></div>")+
 tx('<form id="custom" class="row custom"><input name="title" aria-label="Tarea personalizada" placeholder="Agregar una tarea propia" required maxlength="160"><button class="primary">Agregar</button></form>', "<form id=\"custom\" class=\"row custom\"><input name=\"title\" aria-label=\"Custom task\" placeholder=\"Add your own task\" required maxlength=\"160\"><button class=\"primary\">Add</button></form>")+
 (cats.length?cats.map(c=>'<div class="group"><h3>'+c+'</h3>'+filt.filter(i=>i.cat===c).map(i=>'<div class="check'+(x.done[i.id]?' checked':'')+'"><input type="checkbox" id="check-'+e(i.id)+'" data-check="'+e(i.id)+'"'+(x.done[i.id]?' checked':'')+'><label for="check-'+e(i.id)+'"><span>'+e(i.title)+'</span><small>'+[ppl[i.person]||tx('Compartido', "Shared"),...i.legs.map(v=>legs[v])].map(e).join(' · ')+(i.src?' · '+link(i.src):'')+'</small></label>'+btn(tx('<span aria-hidden="true">×</span><span class="sr-only">Ocultar tarea</span>', "<span aria-hidden=\"true\">×</span><span class=\"sr-only\">Hide task</span>"),'hide',i.id,'small')+'</div>').join('')+'</div>').join(''):tx('<p class="empty">No hay tareas con estos filtros.</p>', "<p class=\"empty\">No tasks match these filters.</p>"))+
 (all.some(i=>x.hidden[i.id])?'<p class="tinyline">'+btn(tx('Restaurar tareas ocultas', "Restore hidden tasks"),'unhide','','small')+'</p>':'')+'</section>';
}
function references(x){
 const ks=new Set(['wmo','weather']);for(const l of x.legs){ks.add(official(l.place?.cc));if(x.kind==='international'&&l.mode==='air')ks.add('iata');if(l.mode==='air'&&l.place?.cc==='US')ks.add('tsa');if(l.mode==='cruise')ks.add('cruise');}
 return tx('<section class="panel"><h2>Fuentes del viaje</h2><p class="empty">Las recomendaciones son preparativos, no determinaciones de requisitos. Para documentos, revisá con las autoridades de cada destino y escala, según el pasaporte de cada viajero. Para clima, usá los avisos de la autoridad local: las señales en esta app salen del pronóstico y no son alertas oficiales ni notificaciones.</p><ul class="linklist">', "<section class=\"panel\"><h2>Travel sources</h2><p class=\"empty\">These are planning suggestions, not official requirements. Check travel documents with authorities for each destination and connection, based on each traveler’s passport. Check local authorities for weather warnings. The app’s forecast indicators are not official warnings or notifications.</p><ul class=\"linklist\">")+[...ks].map(k=>'<li>'+link(k)+'</li>').join('')+'</ul></section>';
}
function render(){
 const x=t();by('#bar').innerHTML='<div class="row">'+(db.trips.length?tx('<select aria-label="Elegir viaje" id="trip-select">', "<select aria-label=\"Choose a trip\" id=\"trip-select\">")+opt(Object.fromEntries(db.trips.map(z=>[z.id,z.name])),db.active)+'</select>':'')+btn(tx('Nuevo viaje', "New trip"),'trip-add','','primary')+'</div>'+(!db.trips.length?btn(tx('Cargar ejemplo', "Load example"),'demo'):'');
 if(!x){by('#app').innerHTML=tx('<section class="panel"><h2>Armá tu primer viaje</h2><p class="empty">Empezá con un destino cercano o con una ruta por varios países. Podés probar primero el ejemplo con un vuelo y un ferry.</p></section>', "<section class=\"panel\"><h2>Plan your first trip</h2><p class=\"empty\">Start with a nearby destination or a trip across several countries. Try the sample trip with a flight and a ferry.</p></section>");return;}
 by('#app').innerHTML='<div class="row between triphead"><div><span class="pill">'+(x.kind==='international'?tx('Internacional', "International"):'Local')+'</span><h2>'+e(x.name)+'</h2></div>'+btn(tx('Editar viaje', "Edit trip"),'trip-edit','','small')+tx('</div><nav class="tabs" aria-label="Secciones del viaje">', "</div><nav class=\"tabs\" aria-label=\"Trip sections\">")+[['plan','Plan'],['list','Checklist'],['sources',tx('Fuentes', "Sources")]].map(([a,b])=>btn(b,'tab',a,tab===a?'active':'')).join('')+'</nav>'+(tab==='plan'?plan(x):tab==='list'?list(x):references(x));
}
function dialog(title,content,saveFn,remove){
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+title+'</h2><form id="editor">'+content+'<footer class="row between"><div>'+(remove?btn(tx('Eliminar', "Delete"),'remove-confirm','','danger'):'')+'</div><div class="buttons">'+btn(tx('Cancelar', "Cancel"),'close')+tx('<button class="primary">Guardar</button></div></footer></form>', "<button class=\"primary\">Save</button></div></footer></form>");
 by('#editor').onsubmit=(ev)=>{ev.preventDefault();if(saveFn(new FormData(ev.target),ev.target)!==false){dlg.close();sync();}};
 if(remove)dlg.querySelector('[data-act=remove-confirm]').onclick=()=>{if(confirm(tx('¿Querés eliminar este registro?', "Delete this record?"))){remove();dlg.close();sync();}};
 dlg.showModal();
}
function editTrip(x){
 dialog(x?tx('Editar viaje', "Edit trip"):tx('Nuevo viaje', "New trip"),fields('name',tx('Nombre del viaje', "Trip name"),x?.name,tx('required maxlength="80" placeholder="Ej. Vacaciones en Panamá"', "required maxlength=\"80\" placeholder=\"e.g. Vacation in Panama\""))+select('kind',tx('Tipo de viaje', "Trip type"),{local:'Local',international:tx('Internacional', "International")},x?.kind??'local'),d=>{
  const name=d.get('name').trim();if(!name){toast(tx('Escribí un nombre.', "Enter a name."));return false;}
  if(x){x.name=name;x.kind=d.get('kind');}else{const z=newTrip(name,d.get('kind'));db.trips.push(z);db.active=z.id;tab='plan';resetFilters();}
 },x?()=>{db.trips=db.trips.filter(z=>z!==x);db.active=db.trips[0]?.id??'';resetFilters();tab='plan'}:null);
}
function editPerson(p){
 const x=t(), prefs={hygiene:tx('Productos menstruales', "Menstrual products"),shave:tx('Artículos de afeitado', "Shaving supplies"),glasses:tx('Lentes o lentes de contacto', "Glasses or contact lenses"),assist:tx('Asistencia o equipo de movilidad', "Assistance or mobility equipment")};
 dialog(p?tx('Editar viajero', "Edit traveler"):tx('Agregar viajero', "Add traveler"),fields('name',tx('Nombre o apodo', "Name or nickname"),p?.name,'required maxlength="50"')+'<div class="gridfields">'+fields('age',tx('Edad al viajar', "Age at time of travel"),p?.age??'',tx('type="number" min="0" max="120" step="1" placeholder="Opcional"', "type=\"number\" min=\"0\" max=\"120\" step=\"1\" placeholder=\"Optional\""))+select('profile',tx('Perfil (opcional)', "Profile (optional)"),{adult:tx('Adulto', "Adult"),woman:tx('Mujer', "Woman"),man:tx('Hombre', "Man"),child:tx('Niño o adolescente', "Child or teen"),other:tx('Otro / sin indicar', "Other / prefer not to say")},p?.profile??'other')+tx('</div><fieldset class="opts"><legend>Qué necesita empacar</legend>', "</div><fieldset class=\"opts\"><legend>Packing preferences</legend>")+Object.entries(prefs).map(([k,v])=>'<label><input type="checkbox" name="'+k+'"'+(p?.[k]?' checked':'')+'> '+v+'</label>').join('')+'</fieldset>',d=>{
 const name=d.get('name').trim();if(!name){toast(tx('Escribí un nombre o apodo.', "Enter a name or nickname."));return false;}
 const row={id:p?.id??id(),name,age:d.get('age'),profile:d.get('profile'),...Object.fromEntries(Object.keys(prefs).map(k=>[k,d.has(k)]))};if(p)Object.assign(p,row);else x.people.push(row);
 },p?()=>{x.people=x.people.filter(z=>z!==p);resetFilters()}:null);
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
 },l?()=>{x.legs=x.legs.filter(z=>z!==l);resetFilters()}:null);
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
  }catch{if(f.isConnected)status.textContent=tx('No se pudo buscar. Podés guardar el destino manualmente.', "Search was unavailable. You can enter the destination manually.");}
 };
}
async function get(url){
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
  if(!x.legs.includes(l)||l.start!==snapshot[0]||l.end!==snapshot[1]||l.place!==snapshot[2])return;
  const days=d.time.map((date,j)=>({date,min:d.temperature_2m_min?.[j],max:d.temperature_2m_max?.[j],rain:d.precipitation_probability_max?.[j],wind:d.wind_gusts_10m_max?.[j],code:d.weather_code?.[j]}));
  const dates=l.start?days.filter(z=>z.date>=l.start&&z.date<=(l.end||l.start)):days.slice(0,5);
  l.forecast={days:dates,partial:!!(l.start&&(l.start<days[0]?.date||(l.end||l.start)>days.at(-1)?.date)),when:Date.now()};sync();
 }catch{toast(tx('No se pudo consultar el clima. Revisá la fuente oficial del tramo.', "The forecast is unavailable. Check the official source for this leg."));}
 finally{if(b.isConnected){b.disabled=false;b.textContent=tx('Ver pronóstico', "Check forecast");}}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 const {act,id:a}=b.dataset,x=t();
 if(act==='demo')demo();
 if(act==='trip-add')editTrip();
 if(act==='trip-edit')editTrip(x);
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
 if(el.id==='trip-select'){db.active=el.value;tab='plan';resetFilters();sync();}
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
 const nav=by('#language-switch');nav.setAttribute('aria-label',tx('Idioma','Language'));
 for(const link of nav.querySelectorAll('a')){
  const target=link.hreflang;
  link.href=languageUrl(target);
  if(target===language) link.setAttribute('aria-current','true');
  link.addEventListener('click',()=>{
   try{sessionStorage.setItem(viewKey,JSON.stringify({trip:db.active,tab,filter}));}catch{}
  });
 }
}
initLanguage();
render();
