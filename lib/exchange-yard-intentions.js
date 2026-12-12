// Optional physical intentions for Exchange Yard. Pure functions over a completed
// shot record. They read what the shot physically did (ordered first contacts,
// the launch station and where the line ended). They never fire, score, gate,
// alter a record or decide a contact. A yard without `intentions` is unaffected.
const name=contact=>String(contact?.body??'').replace('exchange-','');
export const EXCHANGE_ROOFS=Object.freeze(['station-roof','west-store-roof','signal-roof','maintenance-canopy']);
/** Solids in the order the line first met them. */
export function intentionContacts(record){return Array.isArray(record?.contacts)?[...record.contacts].sort((a,b)=>a.first-b.first).map(name).filter(n=>n&&n!=='street'):[];}
const later=(names,a,b)=>{const i=names.indexOf(a);return i>=0&&names.some((n,j)=>j>i&&b.includes(n));};
const southOfCrossing=record=>record?.reason==='first-ground-contact'&&Array.isArray(record.position)&&record.position[2]<28.5;

export const EXCHANGE_RAMP_INTENTIONS=Object.freeze([
 Object.freeze({id:'ramp-first',label:'Up the ramp',invitation:'Catch the loading ramp before anything else, under the crossing or over it.',
  test:record=>intentionContacts(record)[0]==='loading-ramp'}),
 Object.freeze({id:'ring-the-wall',label:'Ring the far wall',invitation:'Let the ramp carry a line on to the far retaining wall.',
  test:record=>later(intentionContacts(record),'loading-ramp',['far-retaining-wall'])}),
 Object.freeze({id:'bring-one-home',label:'Bring one home',invitation:'From Forecourt, touch the far wall and finish back on your own side of the crossing.',
  test:record=>record?.setup?.carriageMode==='forecourt'&&intentionContacts(record).includes('far-retaining-wall')&&southOfCrossing(record)}),
 Object.freeze({id:'canopy-send',label:'Canopy send',invitation:'Let the maintenance canopy pass a line on to the crossing or the station.',
  test:record=>later(intentionContacts(record),'maintenance-canopy',['viaduct-deck','station-hall','station-roof','station-platform'])}),
 Object.freeze({id:'roof-to-roof',label:'Roof to roof',invitation:'Touch two different roofs in one line.',
  test:record=>new Set(intentionContacts(record).filter(n=>EXCHANGE_ROOFS.includes(n))).size>=2}),
 Object.freeze({id:'grand-tour',label:'Grand tour',invitation:'Five different structures in one line.',
  test:record=>new Set(intentionContacts(record)).size>=5}),
]);
/** Ids of the intentions a completed, uninterrupted record satisfies. */
export function matchIntentions(intentions,record){
 if(!record||record.reason==='interrupted'||!Array.isArray(intentions))return [];
 return intentions.filter(intention=>{try{return Boolean(intention.test(record));}catch{return false;}}).map(intention=>intention.id);
}
export const notebookKey=layout=>`rail-golf-yard-notebook:${layout}`;
/** Read noted intention ids for one physical layout. Unknown ids and malformed storage are ignored. */
export function readNotebook(storage,layout,intentions){
 try{const parsed=JSON.parse(storage?.getItem(notebookKey(layout))??'null');
  if(!parsed||parsed.layout!==layout||!Array.isArray(parsed.noted))return [];
  const known=new Set(intentions.map(i=>i.id));return [...new Set(parsed.noted.filter(id=>typeof id==='string'&&known.has(id)))];
 }catch{return [];}
}
export function writeNotebook(storage,layout,noted){
 try{storage?.setItem(notebookKey(layout),JSON.stringify({layout,noted:[...new Set(noted)]}));return true;}catch{return false;}
}
export function clearNotebook(storage,layout){try{storage?.removeItem(notebookKey(layout));return true;}catch{return false;}}
