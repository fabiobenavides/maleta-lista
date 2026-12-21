const base='Documentos';
export const modes={air:'Avión',car:'Auto',bus:'Bus',train:'Tren',sea:'Ferry / barco',cruise:'Crucero'};
export const seasons={auto:'Automática',spring:'Primavera',summer:'Verano',fall:'Otoño',winter:'Invierno',wet:'Temporada lluviosa',dry:'Temporada seca'};
export const activities={city:'Ciudad',beach:'Playa o piscina',hike:'Senderismo',snow:'Nieve'};
export const sources={
  wmo:['Avisos oficiales · OMM','https://severeweather.wmo.int/'],
  cr:['Avisos oficiales · IMN Costa Rica','https://www.imn.ac.cr/'],
  eu:['Avisos oficiales · Meteoalarm','https://www.meteoalarm.org/en/live/'],
  us:['Avisos oficiales · National Weather Service','https://www.weather.gov/'],
  iata:['Documentos y tránsito aéreo · IATA','https://www.iata.org/travel-centre'],
  tsa:['Equipaje para controles en EE. UU. · TSA','https://www.tsa.gov/travel/travel-tips'],
  cruise:['Orientación para cruceros · Departamento de Estado de EE. UU.','https://travel.state.gov/en/international-travel/planning/safety-tips/cruise-ships.html'],
  weather:['Pronóstico · Open-Meteo','https://open-meteo.com/en/docs']
};
export const official=(cc)=>cc==='CR'?'cr':cc==='US'?'us':'AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LT LU LV MT NL NO PL PT RO RS SE SI SK'.split(' ').includes(cc)?'eu':'wmo';
export function season(l){
 if(l.season!=='auto')return l.season;
 if(!l.start||!Number.isFinite(l.place?.lat)||Math.abs(l.place.lat)<23.5)return 'auto';
 let m=Number(l.start.slice(5,7)); if(l.place.lat<0)m=(m+5)%12+1;
 return m===12||m<=2?'winter':m<=5?'spring':m<=8?'summer':'fall';
}
export function signals(d){
 const s=[];if(!d?.length)return s;
 if(d.some(x=>x.rain>=60))s.push('rain');
 if(d.some(x=>x.min<=8&&x.min!=null))s.push('cold');
 if(d.some(x=>x.max>=31))s.push('heat');
 if(d.some(x=>x.wind>=50))s.push('wind');
 if(d.some(x=>x.code>=95))s.push('storm');
 return s;
}
export function checklist(t){
 const items=new Map();
 function add(id,title,cat,person='',leg='',src=''){
  if(!items.has(id))items.set(id,{id,title,cat,person,legs:[],src});
  if(leg&&!items.get(id).legs.includes(leg))items.get(id).legs.push(leg);
 }
 const g=(id,title,cat=base,src='')=>add('g:'+id,title,cat,'','',src);
 g('book','Guardar reservas, billetes y direcciones sin conexión');
 g('contact','Guardar contactos de emergencia y asistencia');
 g('payment','Preparar medios de pago y una opción de respaldo','Esenciales');
 g('charge','Preparar cargadores y cables','Esenciales');
 g('bag','Revisar espacio para el regreso y etiquetar el equipaje','Esenciales');
 if(t.kind==='international'){
  g('country','Confirmar documentos de entrada y tránsito por nacionalidad y país con la autoridad oficial');
  g('insurance','Revisar cobertura del seguro y cómo pedir asistencia');
  g('electric','Confirmar enchufe, voltaje y conectividad de cada destino','Esenciales');
 }
 const people=t.people.length?t.people:[{id:'general',name:'',age:''}];
 for(const p of people){
  const v=(id,title,cat='Equipaje',leg='',src='')=>add('p:'+p.id+':'+id,title,cat,p.id==='general'?'':p.id,leg,src);
  v('outfits','Ropa para la duración del viaje y bolsas para ropa usada');
  v('hygiene','Cepillo, pasta y artículos de higiene personal');
  v('shoes','Calzado cómodo para las actividades');
  v('health','Preparar medicamentos habituales, si aplica','Salud');
  if(p.age!==''&&Number(p.age)<3) v('baby','Pañales o mudas, alimentación habitual y bolsa impermeable para trayectos');
  if(p.age!==''&&Number(p.age)<13){v('kid','Muda accesible, merienda y entretenimiento para el trayecto');}
  if(p.age!==''&&Number(p.age)<18&&t.kind==='international')v('minor','Verificar autorización de viaje del menor si corresponde, también en tránsito','Documentos');
  if(p.age!==''&&Number(p.age)>=65)v('access','Confirmar asistencia y accesibilidad si se necesita','Salud');
  if(p.hygiene)v('period','Preparar productos menstruales de preferencia','Salud');
  if(p.glasses)v('glasses','Empacar lentes, estuche y repuesto si lo usás','Salud');
  if(p.assist)v('mobility','Coordinar asistencia o equipo de movilidad con cada operador','Salud');
  if(p.shave)v('shave','Preparar artículos de afeitado; revisar si van en cabina','Equipaje');
  for(const l of t.legs){
   const s=season(l), sig=signals(l.start?l.forecast?.days:[]);
   if(s==='winter'||sig.includes('cold')||l.activity==='snow')v('cold','Abrigo, capas y medias adecuadas al frío','Clima',l.id,sig.includes('cold')?'weather':'');
   if(s==='summer'||sig.includes('heat')||l.activity==='beach'||l.activity==='hike')v('sun','Protección solar, gorra y botella reutilizable','Clima',l.id,sig.includes('heat')?'weather':'');
   if(s==='wet'||sig.includes('rain'))v('rain','Impermeable liviano y protección para documentos','Clima',l.id,sig.includes('rain')?'weather':'');
   if(sig.includes('wind'))v('wind','Llevar capa cortaviento y consultar al operador si hay cambios','Clima',l.id,'weather');
   if(sig.includes('storm'))v('storm','Revisar el aviso oficial y el plan alterno','Clima',l.id,official(l.place?.cc));
   if(l.activity==='beach')v('swim','Traje de baño, toalla liviana y bolsa para ropa mojada','Equipaje',l.id);
   if(l.activity==='hike')v('hike','Calzado con agarre, agua y mapa sin conexión','Equipaje',l.id);
   if(l.activity==='snow')v('snow','Guantes, botas y capas para nieve','Equipaje',l.id);
   if(l.mode==='car'&&p.age!==''&&Number(p.age)<13)v('seat','Verificar sistema de retención infantil según talla, edad y normativa local','Transporte',l.id);
  }
 }
 for(const l of t.legs){
  const row=(id,title,src='',cat='Transporte')=>add('l:'+l.id+':'+id,title,cat,'',l.id,src);
  row('alert','Consultar avisos oficiales cerca de la salida',official(l.place?.cc),'Clima');
  if(l.mode==='air'){row('air','Confirmar terminal, horarios, escalas y franquicia con la aerolínea');row('cab','Revisar condiciones de cabina: líquidos, equipaje y baterías',l.place?.cc==='US'?'tsa':'');if(t.kind==='international')row('transit','Verificar requisitos de entrada y de cada escala aérea','iata','Documentos');}
  if(l.mode==='car'){row('car','Revisar licencia, seguro, asistencia, ruta, peajes y combustible');if(t.kind==='international')row('border','Confirmar requisitos fronterizos del vehículo y del seguro','','Documentos');}
  if(l.mode==='bus'||l.mode==='train')row('station','Confirmar estación, billete, equipaje y tiempo para conexiones');
  if(l.mode==='sea'||l.mode==='cruise'){row('boat','Confirmar terminal, embarque, equipaje y condiciones del operador',l.mode==='cruise'?'cruise':'');row('port','Revisar cambios de itinerario y avisos marítimos del puerto');}
  if(t.kind==='international')row('entry','Verificar los requisitos oficiales de entrada o tránsito para este destino','','Documentos');
 }
 return [...items.values(),...t.custom.map(i=>({cat:'Personalizado',person:'',legs:[],...i}))];
}
export function dateText(d){return d?new Intl.DateTimeFormat('es-CR',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z')):'';}
export function seasonText(l){return season(l)==='auto'?'Sin estación asignada':seasons[season(l)];}

