import { locale, tx } from './language.mjs';
const base=tx('Documentos', "Documents");
export const modes={air:tx('Avión', "Flight"),car:tx('Auto', "Car"),bus:'Bus',train:tx('Tren', "Train"),sea:tx('Ferry / barco', "Ferry / boat"),cruise:tx('Crucero', "Cruise")};
export const seasons={auto:tx('Automática', "Automatic"),spring:tx('Primavera', "Spring"),summer:tx('Verano', "Summer"),fall:tx('Otoño', "Fall"),winter:tx('Invierno', "Winter"),wet:tx('Temporada lluviosa', "Rainy season"),dry:tx('Temporada seca', "Dry season")};
export const activities={city:tx('Ciudad', "City"),beach:tx('Playa o piscina', "Beach or pool"),hike:tx('Senderismo', "Hiking"),snow:tx('Nieve', "Snow")};
export const sources={
  wmo:[tx('Avisos oficiales · OMM', "Official warnings · WMO"),'https://severeweather.wmo.int/'],
  cr:[tx('Avisos oficiales · IMN Costa Rica', "Official warnings · Costa Rica IMN"),'https://www.imn.ac.cr/'],
  eu:[tx('Avisos oficiales · Meteoalarm', "Official warnings · Meteoalarm"),'https://www.meteoalarm.org/en/live/'],
  us:[tx('Avisos oficiales · National Weather Service', "Official warnings · National Weather Service"),'https://www.weather.gov/'],
  iata:[tx('Documentos y tránsito aéreo · IATA', "Travel documents and flight connections · IATA"),'https://www.iata.org/travel-centre'],
  tsa:[tx('Equipaje para controles en EE. UU. · TSA', "Baggage at US security checkpoints · TSA"),'https://www.tsa.gov/travel/travel-tips'],
  cruise:[tx('Orientación para cruceros · Departamento de Estado de EE. UU.', "Cruise guidance · US Department of State"),'https://travel.state.gov/en/international-travel/planning/safety-tips/cruise-ships.html'],
  weather:[tx('Pronóstico · Open-Meteo', "Forecast · Open-Meteo"),'https://open-meteo.com/en/docs']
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
function customChecklist(t){
 return t.custom.map(i=>({cat:tx('Personalizado', "Custom"),person:'',legs:[],...i}));
}
export function checklist(t){
 if(t.checklistMode==='custom')return customChecklist(t);
 const items=new Map();
 function add(id,title,cat,person='',leg='',src=''){
  if(!items.has(id))items.set(id,{id,title,cat,person,legs:[],src});
  if(leg&&!items.get(id).legs.includes(leg))items.get(id).legs.push(leg);
 }
 const g=(id,title,cat=base,src='')=>add('g:'+id,title,cat,'','',src);
 g('book',tx('Guardar reservas, billetes y direcciones sin conexión', "Save reservations, tickets and addresses for offline access"));
 g('contact',tx('Guardar contactos de emergencia y asistencia', "Save emergency and assistance contacts"));
 g('payment',tx('Preparar medios de pago y una opción de respaldo', "Prepare payment methods and a backup option"),tx('Esenciales', "Essentials"));
 g('charge',tx('Preparar cargadores y cables', "Pack chargers and cables"),tx('Esenciales', "Essentials"));
 g('bag',tx('Revisar espacio para el regreso y etiquetar el equipaje', "Leave room for the return trip and label your bags"),tx('Esenciales', "Essentials"));
 if(t.kind==='international'){
  g('country',tx('Confirmar documentos de entrada y tránsito por nacionalidad y país con la autoridad oficial', "Confirm entry and transit documents with the official authority for each country and nationality"));
  g('insurance',tx('Revisar cobertura del seguro y cómo pedir asistencia', "Check insurance coverage and how to request assistance"));
  g('electric',tx('Confirmar enchufe, voltaje y conectividad de cada destino', "Check plugs, voltage and connectivity for each destination"),tx('Esenciales', "Essentials"));
 }
 const people=t.people.length?t.people:[{id:'general',name:'',age:''}];
 for(const p of people){
  const v=(id,title,cat=tx('Equipaje', "Packing"),leg='',src='')=>add('p:'+p.id+':'+id,title,cat,p.id==='general'?'':p.id,leg,src);
  v('outfits',tx('Ropa para la duración del viaje y bolsas para ropa usada', "Pack enough clothes for the trip and bags for dirty laundry"));
  v('hygiene',tx('Cepillo, pasta y artículos de higiene personal', "Pack a toothbrush, toothpaste and toiletries"));
  v('shoes',tx('Calzado cómodo para las actividades', "Pack comfortable shoes for your activities"));
  v('health',tx('Preparar medicamentos habituales, si aplica', "Pack regular medications, if applicable"),tx('Salud', "Health"));
  if(p.age!==''&&Number(p.age)<3) v('baby',tx('Pañales o mudas, alimentación habitual y bolsa impermeable para trayectos', "Pack diapers or spare clothes, usual food and a waterproof bag for travel"));
  if(p.age!==''&&Number(p.age)<13){v('kid',tx('Muda accesible, merienda y entretenimiento para el trayecto', "Keep a change of clothes, a snack and something to do within reach"));}
  if(p.age!==''&&Number(p.age)<18&&t.kind==='international')v('minor',tx('Verificar autorización de viaje del menor si corresponde, también en tránsito', "Check whether the minor needs travel authorization, including in transit"),tx('Documentos', "Documents"));
  if(p.age!==''&&Number(p.age)>=65)v('access',tx('Confirmar asistencia y accesibilidad si se necesita', "Confirm accessibility and assistance if needed"),tx('Salud', "Health"));
  if(p.hygiene)v('period',tx('Preparar productos menstruales de preferencia', "Pack your preferred menstrual products"),tx('Salud', "Health"));
  if(p.glasses)v('glasses',tx('Empacar lentes, estuche y repuesto si lo usás', "Pack glasses or contacts, a case and a spare if needed"),tx('Salud', "Health"));
  if(p.assist)v('mobility',tx('Coordinar asistencia o equipo de movilidad con cada operador', "Arrange assistance or mobility equipment with each operator"),tx('Salud', "Health"));
  if(p.shave)v('shave',tx('Preparar artículos de afeitado; revisar si van en cabina', "Pack shaving supplies and check carry-on rules"),tx('Equipaje', "Packing"));
  for(const l of t.legs){
   const s=season(l), sig=signals(l.start?l.forecast?.days:[]);
   if(s==='winter'||sig.includes('cold')||l.activity==='snow')v('cold',tx('Abrigo, capas y medias adecuadas al frío', "Pack a coat, warm layers and socks"),tx('Clima', "Weather"),l.id,sig.includes('cold')?'weather':'');
   if(s==='summer'||sig.includes('heat')||l.activity==='beach'||l.activity==='hike')v('sun',tx('Protección solar, gorra y botella reutilizable', "Pack sun protection, a hat and a reusable bottle"),tx('Clima', "Weather"),l.id,sig.includes('heat')?'weather':'');
   if(s==='wet'||sig.includes('rain'))v('rain',tx('Impermeable liviano y protección para documentos', "Pack a lightweight rain jacket and protect your documents"),tx('Clima', "Weather"),l.id,sig.includes('rain')?'weather':'');
   if(sig.includes('wind'))v('wind',tx('Llevar capa cortaviento y consultar al operador si hay cambios', "Pack a windproof layer and ask the operator about changes"),tx('Clima', "Weather"),l.id,'weather');
   if(sig.includes('storm'))v('storm',tx('Revisar el aviso oficial y el plan alterno', "Check the official warning and your backup plan"),tx('Clima', "Weather"),l.id,official(l.place?.cc));
   if(l.activity==='beach')v('swim',tx('Traje de baño, toalla liviana y bolsa para ropa mojada', "Pack swimwear, a lightweight towel and a wet bag"),tx('Equipaje', "Packing"),l.id);
   if(l.activity==='hike')v('hike',tx('Calzado con agarre, agua y mapa sin conexión', "Pack shoes with good traction, water and an offline map"),tx('Equipaje', "Packing"),l.id);
   if(l.activity==='snow')v('snow',tx('Guantes, botas y capas para nieve', "Pack gloves, boots and layers for snow"),tx('Equipaje', "Packing"),l.id);
   if(l.mode==='car'&&p.age!==''&&Number(p.age)<13)v('seat',tx('Verificar sistema de retención infantil según talla, edad y normativa local', "Check child restraint rules for the child’s height and age"),tx('Transporte', "Transport"),l.id);
  }
 }
 for(const l of t.legs){
  const row=(id,title,src='',cat=tx('Transporte', "Transport"))=>add('l:'+l.id+':'+id,title,cat,'',l.id,src);
  row('alert',tx('Consultar avisos oficiales cerca de la salida', "Check official warnings close to departure"),official(l.place?.cc),tx('Clima', "Weather"));
  if(l.mode==='air'){row('air',tx('Confirmar terminal, horarios, escalas y franquicia con la aerolínea', "Confirm terminals, schedules, connections and baggage allowance with the airline"));row('cab',tx('Revisar condiciones de cabina: líquidos, equipaje y baterías', "Check carry-on rules for liquids, baggage and batteries"),l.place?.cc==='US'?'tsa':'');if(t.kind==='international')row('transit',tx('Verificar requisitos de entrada y de cada escala aérea', "Check entry and transit requirements for each connection"),'iata',tx('Documentos', "Documents"));}
  if(l.mode==='car'){row('car',tx('Revisar licencia, seguro, asistencia, ruta, peajes y combustible', "Check your license, insurance, roadside assistance, route, tolls and fuel"));if(t.kind==='international')row('border',tx('Confirmar requisitos fronterizos del vehículo y del seguro', "Confirm vehicle and insurance requirements for border crossings"),'',tx('Documentos', "Documents"));}
  if(l.mode==='bus'||l.mode==='train')row('station',tx('Confirmar estación, billete, equipaje y tiempo para conexiones', "Confirm station, ticket, baggage and connection times"));
  if(l.mode==='sea'||l.mode==='cruise'){row('boat',tx('Confirmar terminal, embarque, equipaje y condiciones del operador', "Confirm terminal, boarding, baggage and the operator’s requirements"),l.mode==='cruise'?'cruise':'');row('port',tx('Revisar cambios de itinerario y avisos marítimos del puerto', "Check itinerary changes and port marine advisories"));}
  if(t.kind==='international')row('entry',tx('Verificar los requisitos oficiales de entrada o tránsito para este destino', "Check official entry or transit requirements for this destination"),'',tx('Documentos', "Documents"));
 }
 return [...items.values(),...customChecklist(t)];
}
export function dateText(d){return d?new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z')):'';}
export function seasonText(l){return season(l)==='auto'?tx('Sin estación asignada', "No season set"):seasons[season(l)];}

