import {EXCHANGE_ROOFS} from './exchange-yard-intentions.js';
import {EXCHANGE_RAMP_LAYOUT,EXCHANGE_RAMP_SOLIDS} from './places-architecture.js';
import {scoreLine} from './line-score.js';
import {REDIRECT_GATES} from './line-recognition.js';

// A view of the current launch only. No saved path, notebook, shelf entry,
// challenge outcome or audio event participates. Keep writes its original record.
const timberNames = {
  skip:'Second wind', return:'Mill return', banks:'Bank A → B', 'banks-reverse':'Bank B → A',
  treads:'Tread run', 'cascade-line':'Down the stacks', 'saw-mill':'Saw → mill',
};
function caption(label) {
  const name=label.replace(/ (REJECT|KICK|REBOUND)$/,'').toLowerCase();
  return name.charAt(0).toUpperCase()+name.slice(1);
}

export function timberArcade(ledger) {
  const abandoned=ledger.some(e=>e.kind==='termination'&&!['ground-contact','oob'].includes(e.reason));
  const score=scoreLine(abandoned ? [] : ledger);
  // The Timber weights, rule identity and provenance remain placeholder-v5.
  for(const award of score.awards) {
    const bank=award.id==='common:bank-a'?'Bank A':award.id==='common:bank-b'?'Bank B':null;
    award.label=bank??timberNames[award.id]??caption(award.label);
  }
  return score;
}

export const EXCHANGE_ARCADE_RULE='exchange-arcade-v1';
const solids=new Map(EXCHANGE_RAMP_SOLIDS.map(s=>[s.id,s]));
const deck=solids.get('viaduct-deck');
const names={
  'far-retaining-wall':'Far wall','west-retaining-wall':'West wall','east-retaining-wall':'East wall',
  'west-loading-gallery':'West gallery','viaduct-deck':'Railway deck','maintenance-canopy':'Canopy',
  'maintenance-pier--1--1':'SW canopy pier','maintenance-pier--1-1':'NW canopy pier',
  'maintenance-pier-1--1':'SE canopy pier','maintenance-pier-1-1':'NE canopy pier',
};
const endings=new Set(['first-ground-contact','settled','out-of-bounds']);
function liveOrComplete(r,live) {
  const station=r?.setup?.carriageMode;
  if(station!=='forecourt'&&station!=='freight')return false;
  if(live)return r.start?.layout===EXCHANGE_RAMP_LAYOUT&&(r.ended===null||endings.has(r.ended));
  return r.environment?.layout===EXCHANGE_RAMP_LAYOUT&&r.endEnvironment?.layout===EXCHANGE_RAMP_LAYOUT&&
    endings.has(r.reason)&&r.station?.id===station;
}

// Read a tracker decision with its measured departure intact. Never infer a
// direction change from contact order, a visually prominent corner or a label.
function qualified(e,bodies) {
  return e.kind==='redirect'&&solids.has(e.feature)&&e.body==='exchange-'+e.feature&&bodies.has(e.body)&&
    Number.isFinite(e.turn)&&e.turn>=REDIRECT_GATES.minTurnDegrees&&
    Number.isFinite(e.freeSeconds)&&e.freeSeconds>=REDIRECT_GATES.freeSeconds&&
    Number.isFinite(e.separation)&&e.separation>=REDIRECT_GATES.minSeparation;
}

// Trust only the v4 observer's actual fixed-step passage event. The ball's
// sampled trail, even two points on opposite sides of the deck, cannot prove it.
function passage(event,elapsed) {
  return event.kind==='clear-span'&&Number.isInteger(event.lane)&&event.lane>=0&&event.lane<3&&
    ['freight','forecourt'].includes(event.toward)&&Number.isFinite(event.entered)&&
    Number.isFinite(event.exited)&&event.entered>=0&&event.entered<event.exited&&event.exited<=elapsed;
}

export function exchangeArcade(record,live=false) {
  if(!liveOrComplete(record,live)||!Array.isArray(record.evidence)||!Array.isArray(record.contacts))
    return {...scoreLine([]),ruleSet:EXCHANGE_ARCADE_RULE};

  // Pay the first confirmed departure per feature. The tracker decides which
  // episodes qualify. Its rejected candidates and all raw contacts pay nothing.
  // Preserve evidence indices even though Timber-specific tokens are removed.
  const station=record.setup.carriageMode;
  const bodies=new Set(record.contacts.map(c=>c.body));
  const redirects=new Map();
  let arch, outbound, roof, route;
  function link(id,label,points,...evidence) {
    if(!route||points>route.points)route={id,label,tier:'SIGNATURE',points,evidence};
  }
  const ledger=record.evidence.map((e,i)=>{
    if(e.kind==='run')return {kind:'run',distance:e.distance};
    const wall=redirects.get('far-retaining-wall');
    const outAndBack=outbound!==undefined&&wall!==undefined&&outbound<wall;
    if(passage(e,record.elapsed)) {
      arch??={id:'arch',label:'Through the arch',tier:'NAMED',points:150,evidence:[i]};
      if(station==='forecourt'&&e.toward==='freight')outbound??=i;
      if(outAndBack&&e.toward==='forecourt'&&record.evidence[outbound].exited<=e.entered)
        link('round-trip','Round trip',400,outbound,wall,i);
    }
    const id=e.feature;
    if(redirects.has(id)||!qualified(e,bodies))
      return {kind:'ignored'};
    if(id===deck.id&&outAndBack&&e.point?.y>=deck.y+deck.h/2&&e.incoming?.y<0&&e.outgoing?.y>0)
      link('return-ticket','Return ticket',400,outbound,wall,i);
    if(station==='freight'&&id==='loading-ramp') {
      const bank=redirects.get('station-hall')??redirects.get('west-loading-gallery');
      if(bank!==undefined)link('freight-transfer','Freight transfer',300,bank,i);
    }
    if(redirects.has('maintenance-canopy')&&[deck.id,'station-hall','station-roof','station-platform'].includes(id))
      link('canopy-send','Canopy send',250,redirects.get('maintenance-canopy'),i);
    if(EXCHANGE_ROOFS.includes(id)) {
      if(roof!==undefined)link('roof-to-roof','Roof to roof',350,roof,i);
      roof??=i;
    }
    redirects.set(id,i);
    return {kind:'redirect',feature:id,label:names[id]??caption(id.replaceAll('-',' '))};
  });

  // Freeze RUN and VARIETY before adding one gap and the strongest journey.
  // A gap cannot retroactively start a run or inflate the distinct feature count.
  const base=scoreLine(ledger);
  const extra=[arch,route].filter(Boolean);
  const awards=[...base.awards,...extra].sort((a,b)=>a.evidence.at(-1)-b.evidence.at(-1));
  const used=new Set(extra.flatMap(a=>a.evidence));
  const bonus=extra.reduce((sum,a)=>sum+a.points,0);
  return {...base,ruleSet:EXCHANGE_ARCADE_RULE,awards,claimIds:awards.map(a=>a.id),
    total:base.total+bonus,claimTotal:base.claimTotal+bonus,ignored:base.ignored.filter(e=>!used.has(e.index))};
}
