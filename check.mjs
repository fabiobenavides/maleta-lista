import assert from 'node:assert/strict';
import {checklist,season,signals,official} from './rules.mjs';
const base={kind:'international',people:[{id:'p1',age:'8'},{id:'p2',age:'42',hygiene:true}],custom:[],legs:[
{id:'a',mode:'air',season:'auto',start:'2027-01-20',place:{lat:-32,cc:'AR'},activity:'city'},
{id:'b',mode:'sea',season:'winter',start:'2027-01-24',activity:'beach'},
{id:'c',mode:'car',season:'wet',activity:'hike',start:'',forecast:{days:[{min:0,code:97}]}},
]};
assert.equal(season(base.legs[0]),'summer');
assert.equal(season({...base.legs[0],place:{lat:45}}),'winter');
assert.equal(season({...base.legs[0],place:{lat:9.9}}),'auto');
assert.deepEqual(signals([{min:null,max:31,wind:50,code:96}]),['heat','wind','storm']);
assert.equal(official('CR'),'cr');
const items=checklist(base);
const has=k=>items.find(i=>i.id===k);
for(const k of ['l:a:transit','l:b:boat','l:c:border','p:p1:seat','p:p1:minor','p:p2:period','p:p1:swim','p:p1:rain'])assert.ok(has(k),k);
assert.equal(has('p:p1:period'),undefined);
assert.equal(has('p:p1:storm'),undefined);
assert.deepEqual(has('p:p1:sun').legs,['a','b','c']);
assert.equal(checklist({...base,kind:'local'}).some(i=>i.id.endsWith(':border')||i.id.endsWith(':minor')),false);
assert.equal(items.length,new Set(items.map(i=>i.id)).size);
console.log('OK: hemisferios, trópico, señales del tiempo, fuentes, transporte, menores, preferencias, agrupación, viaje local e IDs.');

