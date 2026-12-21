import {modes,seasons,activities,sources,official,seasonText,signals,checklist,dateText} from './rules.mjs';
const by=(s)=>document.querySelector(s), dlg=by('#dialog');
const e=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>crypto.randomUUID();
const key='maleta-lista-v1';
let db={active:'',trips:[]}, tab='plan', filter={person:'all',leg:'all',pending:false}, timer;
try{let x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.trips))db=x;}catch{}
const t=()=>db.trips.find(x=>x.id===db.active);
const L=(l)=>[l.city,l.country].filter(Boolean).join(', ');
function toast(s){clearTimeout(timer);by('#toast').textContent=s;timer=setTimeout(()=>by('#toast').textContent='',4200)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{toast('El navegador no permite guardar. No cerrés esta página si querés conservar los cambios.');}}
function btn(txt,act,arg='',cls=''){return '<button type="button" class="'+cls+'" data-act="'+act+'" data-id="'+e(arg)+'">'+txt+'</button>';}
function opt(values,cur){return Object.entries(values).map(([v,a])=>'<option value="'+e(v)+'"'+(v===cur?' selected':'')+'>'+e(a)+'</option>').join('')}
function link(src){return '<a target="_blank" rel="noopener noreferrer" href="'+sources[src][1]+'">'+e(sources[src][0])+'</a>';}
function fields(name,label,value,extra=''){return '<label>'+label+'<input name="'+name+'" value="'+e(value)+'" '+extra+'></label>';}
function select(name,label,values,cur){return '<label>'+label+'<select name="'+name+'">'+opt(values,cur)+'</select></label>';}
function sync(){save();render()}
function resetFilters(){filter={person:'all',leg:'all',pending:false};}
function newTrip(name,kind){return{id:id(),name,kind,people:[],legs:[],custom:[],done:{},hidden:{}}}
function demo(){
 const x=newTrip('Ejemplo: Costa Rica a Panamá','international');
 x.people=[{id:id(),name:'Alex',age:'39',profile:'adult',hygiene:false},{id:id(),name:'Mar',age:'36',profile:'adult',hygiene:true},{id:id(),name:'Sam',age:'8',profile:'child'}];
 x.legs=[{id:id(),city:'Ciudad de Panamá',country:'Panamá',start:'',end:'',mode:'air',season:'auto',activity:'city',place:{lat:8.9936,lon:-79.5197,cc:'PA'}},{id:id(),city:'Isla Taboga',country:'Panamá',start:'',end:'',mode:'sea',season:'auto',activity:'beach',place:{lat:8.7992,lon:-79.5554,cc:'PA'}}];
 db.trips.push(x);db.active=x.id;tab='plan';resetFilters();sync();
}
const sigLabels={rain:'Posible lluvia',cold:'Temperatura baja',heat:'Temperatura alta',wind:'Rachas fuertes',storm:'Tormentas en el modelo'};
function legCard(l){
 const days=l.forecast?.days??[], sg=signals(days);
 return '<article class="entry"><div class="row between"><h3>'+e(L(l))+'</h3><span class="pill">'+modes[l.mode]+'</span></div>'+
 '<p class="muted">'+(l.start?e(dateText(l.start)+(l.end&&l.end!==l.start?' al '+dateText(l.end):''))+' · ':'Sin fechas · ')+e(seasonText(l))+' · '+e(activities[l.activity])+'</p>'+
 '<div class="buttons">'+btn('Editar','leg-edit',l.id,'small')+btn('Ver pronóstico','forecast',l.id,'small')+'</div>'+
 (l.forecast?'<p><small>Consulta: '+e(new Date(l.forecast.when).toLocaleString('es-CR'))+' · '+link('weather')+'</small></p>'+
 (days.length?'<div class="days">'+days.map(d=>'<div class="day"><b>'+e(dateText(d.date))+'</b><span>'+e(d.min??'—')+' / '+e(d.max??'—')+' °C</span><span>Lluvia '+(d.rain==null?'—':e(d.rain)+' %')+'</span></div>').join('')+'</div><div class="row">'+sg.map(s=>'<span class="pill warn">'+sigLabels[s]+'</span>').join('')+'</div>'+(!l.start?'<p><small>Vista orientativa: sin fechas del viaje, estos datos no cambian tu checklist.</small></p>':'')+(l.forecast.partial?'<p><small>El pronóstico cubre solo parte del tramo.</small></p>':'' ):'<p class="muted">No hay pronóstico para esas fechas. Volvé a consultar cerca de la salida.</p>'):'')+
 '<div class="mutedlink">'+link(official(l.place?.cc))+'</div></article>';
}
function plan(x){return '<div class="layout"><section class="panel"><div class="row between"><h2>Itinerario</h2>'+btn('Agregar tramo','leg-add','','primary')+'</div><p class="muted">Agregá destinos de paso y escalas si querés revisarlos por separado.</p>'+
 (x.legs.length?x.legs.map(legCard).join(''):'<p class="empty">Todavía no hay destinos.</p>')+'</section><section class="panel"><div class="row between"><h2>Viajeros</h2>'+btn('Agregar persona','person-add','','primary')+'</div><p class="muted">La edad y las preferencias elegidas personalizan lo que lleva cada persona.</p>'+
 (x.people.length?x.people.map(p=>'<article class="entry"><div class="row between"><div><h3>'+e(p.name)+'</h3><small>'+e(({adult:'Adulto',child:'Niño o adolescente',woman:'Mujer',man:'Hombre',other:'Otro / sin indicar'})[p.profile]??'Viajero')+(p.age!==''?' · '+e(p.age)+' años':'')+'</small></div>'+btn('Editar','person-edit',p.id,'small')+'</div></article>').join(''):'<p class="empty">Sin viajeros: se genera un checklist general.</p>')+'</section></div>';}
function list(x){
 const all=checklist(x), items=all.filter(i=>!x.hidden[i.id]), done=items.filter(i=>x.done[i.id]).length;
 const ppl=Object.fromEntries(x.people.map(p=>[p.id,p.name]));
 const legs=Object.fromEntries(x.legs.map(l=>[l.id,L(l)]));
 const filt=items.filter(i=>(filter.person==='all'||i.person===(filter.person==='shared'?'':filter.person))&&(filter.leg==='all'||i.legs.includes(filter.leg))&&(!filter.pending||!x.done[i.id]));
 const cats=[...new Set(filt.map(i=>i.cat))];
 return '<section class="panel"><div class="row between"><h2>Checklist</h2><span class="pill">'+done+' de '+items.length+' listos</span></div><div class="progress" role="progressbar" aria-label="Tareas listas" aria-valuemin="0" aria-valuemax="'+Math.max(1,items.length)+'" aria-valuenow="'+done+'"><span style="width:'+Math.round(100*done/Math.max(1,items.length))+'%"></span></div>'+
 '<div class="row filters"><select aria-label="Filtrar por viajero" id="personFilter">'+opt({all:'Todos los viajeros',shared:'Compartido',...ppl},filter.person)+'</select><select aria-label="Filtrar por tramo" id="legFilter">'+opt({all:'Todos los tramos',...legs},filter.leg)+'</select><label class="opts"><input type="checkbox" id="pendingFilter"'+(filter.pending?' checked':'')+'> Solo pendientes</label></div>'+
 '<form id="custom" class="row custom"><input name="title" aria-label="Tarea personalizada" placeholder="Agregar una tarea propia" required maxlength="160"><button class="primary">Agregar</button></form>'+
 (cats.length?cats.map(c=>'<div class="group"><h3>'+c+'</h3>'+filt.filter(i=>i.cat===c).map(i=>'<div class="check'+(x.done[i.id]?' checked':'')+'"><input type="checkbox" id="check-'+e(i.id)+'" data-check="'+e(i.id)+'"'+(x.done[i.id]?' checked':'')+'><label for="check-'+e(i.id)+'"><span>'+e(i.title)+'</span><small>'+[ppl[i.person]||'Compartido',...i.legs.map(v=>legs[v])].map(e).join(' · ')+(i.src?' · '+link(i.src):'')+'</small></label>'+btn('<span aria-hidden="true">×</span><span class="sr-only">Ocultar tarea</span>','hide',i.id,'small')+'</div>').join('')+'</div>').join(''):'<p class="empty">No hay tareas con estos filtros.</p>')+
 (all.some(i=>x.hidden[i.id])?'<p class="tinyline">'+btn('Restaurar tareas ocultas','unhide','','small')+'</p>':'')+'</section>';
}
function references(x){
 const ks=new Set(['wmo','weather']);for(const l of x.legs){ks.add(official(l.place?.cc));if(x.kind==='international'&&l.mode==='air')ks.add('iata');if(l.mode==='air'&&l.place?.cc==='US')ks.add('tsa');if(l.mode==='cruise')ks.add('cruise');}
 return '<section class="panel"><h2>Fuentes del viaje</h2><p class="empty">Las recomendaciones son preparativos, no determinaciones de requisitos. Para documentos, revisá con las autoridades de cada destino y escala, según el pasaporte de cada viajero. Para clima, usá los avisos de la autoridad local: las señales en esta app salen del pronóstico y no son alertas oficiales ni notificaciones.</p><ul class="linklist">'+[...ks].map(k=>'<li>'+link(k)+'</li>').join('')+'</ul></section>';
}
function render(){
 const x=t();by('#bar').innerHTML='<div class="row">'+(db.trips.length?'<select aria-label="Elegir viaje" id="trip-select">'+opt(Object.fromEntries(db.trips.map(z=>[z.id,z.name])),db.active)+'</select>':'')+btn('Nuevo viaje','trip-add','','primary')+'</div>'+(!db.trips.length?btn('Cargar ejemplo','demo'):'');
 if(!x){by('#app').innerHTML='<section class="panel"><h2>Armá tu primer viaje</h2><p class="empty">Empezá con un destino cercano o con una ruta por varios países. Podés probar primero el ejemplo con un vuelo y un ferry.</p></section>';return;}
 by('#app').innerHTML='<div class="row between triphead"><div><span class="pill">'+(x.kind==='international'?'Internacional':'Local')+'</span><h2>'+e(x.name)+'</h2></div>'+btn('Editar viaje','trip-edit','','small')+'</div><nav class="tabs" aria-label="Secciones del viaje">'+[['plan','Plan'],['list','Checklist'],['sources','Fuentes']].map(([a,b])=>btn(b,'tab',a,tab===a?'active':'')).join('')+'</nav>'+(tab==='plan'?plan(x):tab==='list'?list(x):references(x));
}
function dialog(title,content,saveFn,remove){
 by('#dialog-content').innerHTML='<h2 id="dialog-title">'+title+'</h2><form id="editor">'+content+'<footer class="row between"><div>'+(remove?btn('Eliminar','remove-confirm','','danger'):'')+'</div><div class="buttons">'+btn('Cancelar','close')+'<button class="primary">Guardar</button></div></footer></form>';
 by('#editor').onsubmit=(ev)=>{ev.preventDefault();if(saveFn(new FormData(ev.target),ev.target)!==false){dlg.close();sync();}};
 if(remove)dlg.querySelector('[data-act=remove-confirm]').onclick=()=>{if(confirm('¿Querés eliminar este registro?')){remove();dlg.close();sync();}};
 dlg.showModal();
}
function editTrip(x){
 dialog(x?'Editar viaje':'Nuevo viaje',fields('name','Nombre del viaje',x?.name,'required maxlength="80" placeholder="Ej. Vacaciones en Panamá"')+select('kind','Tipo de viaje',{local:'Local',international:'Internacional'},x?.kind??'local'),d=>{
  const name=d.get('name').trim();if(!name){toast('Escribí un nombre.');return false;}
  if(x){x.name=name;x.kind=d.get('kind');}else{const z=newTrip(name,d.get('kind'));db.trips.push(z);db.active=z.id;tab='plan';resetFilters();}
 },x?()=>{db.trips=db.trips.filter(z=>z!==x);db.active=db.trips[0]?.id??'';resetFilters();tab='plan'}:null);
}
function editPerson(p){
 const x=t(), prefs={hygiene:'Productos menstruales',shave:'Artículos de afeitado',glasses:'Lentes o lentes de contacto',assist:'Asistencia o equipo de movilidad'};
 dialog(p?'Editar viajero':'Agregar viajero',fields('name','Nombre o apodo',p?.name,'required maxlength="50"')+'<div class="gridfields">'+fields('age','Edad al viajar',p?.age??'','type="number" min="0" max="120" step="1" placeholder="Opcional"')+select('profile','Perfil (opcional)',{adult:'Adulto',woman:'Mujer',man:'Hombre',child:'Niño o adolescente',other:'Otro / sin indicar'},p?.profile??'other')+'</div><fieldset class="opts"><legend>Qué necesita empacar</legend>'+Object.entries(prefs).map(([k,v])=>'<label><input type="checkbox" name="'+k+'"'+(p?.[k]?' checked':'')+'> '+v+'</label>').join('')+'</fieldset>',d=>{
 const name=d.get('name').trim();if(!name){toast('Escribí un nombre o apodo.');return false;}
 const row={id:p?.id??id(),name,age:d.get('age'),profile:d.get('profile'),...Object.fromEntries(Object.keys(prefs).map(k=>[k,d.has(k)]))};if(p)Object.assign(p,row);else x.people.push(row);
 },p?()=>{x.people=x.people.filter(z=>z!==p);resetFilters()}:null);
}
function editLeg(l){
 const x=t();let place=l?.place, chosen=l?{city:l.city,country:l.country}:null, req=0;
 dialog(l?'Editar tramo':'Agregar tramo','<div class="gridfields">'+fields('city','Ciudad o destino',l?.city,'required maxlength="80"')+fields('country','País',l?.country,'required maxlength="65"')+'</div><div class="row tinyline">'+btn('Ubicar para el clima','geo','','small')+'<small id="geostatus">'+(place?'Ubicación seleccionada.':'También podés guardar sin ubicar.')+'</small></div><div id="georesults"></div><div class="gridfields tinyline">'+fields('start','Inicio',l?.start,'type="date"')+fields('end','Fin (opcional)',l?.end,'type="date"')+select('mode','Transporte',modes,l?.mode??'car')+select('activity','Actividad',activities,l?.activity??'city')+select('season','Temporada',seasons,l?.season??'auto')+'</div><p class="tinyline"><small>En zonas tropicales podés elegir temporada seca o lluviosa según la región. La estación automática usa hemisferio y fecha fuera de los trópicos.</small></p>',d=>{
 const city=d.get('city').trim(), country=d.get('country').trim(), start=d.get('start'), end=d.get('end');
 if(!city||!country||(!start&&end)||(start&&end&&end<start)){toast('Revisá destino, país y orden de las fechas.');return false;}
 if(!chosen||country!==chosen.country||city!==chosen.city)place=null;
 const keep=l&&l.city===city&&l.country===country&&l.start===start&&l.end===end&&l.place===place;
 const row={id:l?.id??id(),city,country,start,end,place,mode:d.get('mode'),activity:d.get('activity'),season:d.get('season'),forecast:keep?l.forecast:null};
 if(l)Object.assign(l,row);else x.legs.push(row);
 },l?()=>{x.legs=x.legs.filter(z=>z!==l);resetFilters()}:null);
 const f=by('#editor'), status=by('#geostatus'), results=by('#georesults');
 f.querySelector('[data-act=geo]').onclick=async()=>{
  const name=f.elements.city.value.trim();if(name.length<2){status.textContent='Escribí al menos dos letras de la ciudad.';return;}
  const version=++req;results.replaceChildren();status.textContent='Buscando…';
  try{
   const q=new URLSearchParams({name,count:'8',language:'es',format:'json'});
   const data=await get('https://geocoding-api.open-meteo.com/v1/search?'+q);
   if(version!==req||!f.isConnected)return;
   status.textContent=data.results?.length?'Elegí la ubicación exacta.':'Sin resultados. Probá una ciudad cercana.';
   for(const p of data.results??[]){
    const b=document.createElement('button');b.type='button';b.className='result';b.textContent=[p.name,p.admin1,p.country].filter(Boolean).join(' · ');
    b.onclick=()=>{place={lat:p.latitude,lon:p.longitude,cc:p.country_code};chosen={city:p.name,country:p.country||p.country_code};f.elements.city.value=chosen.city;f.elements.country.value=chosen.country;results.replaceChildren();status.textContent='Ubicación seleccionada.';};results.append(b);
   }
  }catch{if(f.isConnected)status.textContent='No se pudo buscar. Podés guardar el destino manualmente.';}
 };
}
async function get(url){
 const c=new AbortController(), timeout=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(url,{signal:c.signal,referrerPolicy:'no-referrer'});if(!r.ok)throw Error(r.status);return await r.json();}finally{clearTimeout(timeout);}
}
async function forecast(l,b){
 if(!l.place){toast('Editá el tramo y elegí una ubicación para consultar el clima.');return;}
 const snapshot=[l.start,l.end,l.place], x=t();
 b.disabled=true;b.textContent='Consultando…';
 try{
  const p=new URLSearchParams({latitude:l.place.lat,longitude:l.place.lon,timezone:'auto',forecast_days:'16',daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max,weather_code'});
  const {daily:d}=await get('https://api.open-meteo.com/v1/forecast?'+p);
  if(!d?.time)throw Error('Sin pronóstico');
  if(!x.legs.includes(l)||l.start!==snapshot[0]||l.end!==snapshot[1]||l.place!==snapshot[2])return;
  const days=d.time.map((date,j)=>({date,min:d.temperature_2m_min?.[j],max:d.temperature_2m_max?.[j],rain:d.precipitation_probability_max?.[j],wind:d.wind_gusts_10m_max?.[j],code:d.weather_code?.[j]}));
  const dates=l.start?days.filter(z=>z.date>=l.start&&z.date<=(l.end||l.start)):days.slice(0,5);
  l.forecast={days:dates,partial:!!(l.start&&(l.start<days[0]?.date||(l.end||l.start)>days.at(-1)?.date)),when:Date.now()};sync();
 }catch{toast('No se pudo consultar el clima. Revisá la fuente oficial del tramo.');}
 finally{if(b.isConnected){b.disabled=false;b.textContent='Ver pronóstico';}}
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
render();
