// Public Exchange Yard discoveries. The v4 builder, contact tracker, motion,
// termination and Keep contract remain the same as the architectural study.
import {EXCHANGE_RAMP_LAYOUT, EXCHANGE_RAMP_SOLIDS, PLACES_ARCHITECTURE_RAMP} from './places-architecture.js';
import {EXCHANGE_RAMP_INTENTIONS, EXCHANGE_ROOFS, matchIntentions} from './exchange-yard-intentions.js';
import {RAIL_RULES} from './rail-golf-v02.js';
import {createRunTracker} from './line-run.js';

const solids = new Map(EXCHANGE_RAMP_SOLIDS.map(s => [s.id, s]));
const deck = solids.get('viaduct-deck');
const radius = RAIL_RULES.projectileRadius;
const near = deck.z - deck.d / 2 - radius, far = deck.z + deck.d / 2 + radius;
const openings = [
  ['west-abutment', 'west-pier'],
  ['west-pier', 'east-pier'],
  ['east-pier', 'east-abutment'],
].map(([left, right]) => {
  const a = solids.get(left), b = solids.get(right);
  return [a.x + a.w / 2 + radius, b.x - b.w / 2 - radius];
});

function opening(p) {
  if (!(p.y > radius && p.y < deck.y - deck.h / 2 - radius)) return -1;
  return openings.findIndex(([left, right]) => left < p.x && p.x < right);
}

// Sample the synchronous fixed-step flight, never a replay path or predicted arc.
// Each consecutive pair must stay in the same clear opening. Crossing the
// centre plane alone, skimming a pier or dropping to the street inside fails.
function observeLaunch() {
  const run = createRunTracker();
  let previous, transit, touched = false, snapshot;
  const passed = new Set();
  return {
    contact() {
      touched = true;
      run.contact();
    },
    beforeStep(flight) {
      // At the next beforeStep the previous solver step and redirect decision
      // have both finished. There is no next step for the terminal segment.
      const p = flight.mesh.position, t = flight.elapsed, events = flight.evidence;
      const lane = opening(p);
      if (!previous || touched || lane < 0 || lane !== previous.lane) {
        transit = null;
      } else if (previous.z < near && p.z >= near) {
        transit = {toward:'freight', entered:previous.t};
      } else if (previous.z > far && p.z <= far) {
        transit = {toward:'forecourt', entered:previous.t};
      }
      if (transit && (p.z < near || p.z > far)) {
        const {toward, entered} = transit;
        if ((toward === 'freight' ? p.z > far : p.z < near) && !passed.has(toward) && events.length < 500) {
          events.push({kind:'clear-span', lane, toward, entered, exited:t});
          passed.add(toward);
        }
        transit = null;
      }
      if (previous) {
        run.step(p, flight.aggregate.body.getLinearVelocity(), t, !!snapshot || events.some(e => e.kind === 'redirect'));
        // Only one compact distance in the eventual Keep. No sampled history
        // or raw contact can arm the run, including the clear-span event above.
        const current = run.snapshot();
        if (snapshot) snapshot.distance = current.distance;
        else if (current && events.length < 500) {
          snapshot = current;
          events.push(snapshot);
        }
      }
      previous = {z:p.z, t, lane};
      touched = false;
      run.beginStep();
    },
  };
}

const complete = r => r?.environment?.layout === EXCHANGE_RAMP_LAYOUT &&
  r?.endEnvironment?.layout === EXCHANGE_RAMP_LAYOUT &&
  ['first-ground-contact', 'settled', 'out-of-bounds'].includes(r.reason) &&
  Array.isArray(r.contacts) && r.contacts.every(c => typeof c?.body === 'string' && Number.isFinite(c.first)) &&
  Array.isArray(r.evidence) && r.evidence.every(e => typeof e?.kind === 'string');

// The existing tracker has already verified speed, turn, duration, separation
// and contact-free time. Keep its order and use each real feature only once.
function redirects(record) {
  const seen = new Set();
  return record.evidence.filter(e => {
    if (e.kind !== 'redirect' || !solids.has(e.feature) || e.body !== 'exchange-' + e.feature ||
        seen.has(e.feature) || !record.contacts.some(c => c.body === e.body)) return false;
    seen.add(e.feature);
    return true;
  });
}

const regionNames = {
  viaduct:'Railway', hall:'Station', platform:'Station', freight:'Freight dock',
  maintenance:'Canopy', signal:'Signal house', wall:'Retaining walls', store:'West gallery', gallery:'West gallery',
};
function landmark(id) {
  if (id.startsWith('maintenance-pier-')) return 'Canopy';
  if (id === 'loading-ramp') return 'Loading ramp';
  return regionNames[solids.get(id)?.region];
}
function title(id) {
  if (id.startsWith('maintenance-pier-')) {
    const [, x, z] = /^maintenance-pier-(-?1)-(-?1)$/.exec(id);
    return (z === '1' ? 'North' : 'South') + (x === '1' ? 'east' : 'west') + ' canopy pier';
  }
  return id[0].toUpperCase() + id.slice(1).replaceAll('-', ' ');
}
function followedBy(record, from, destinations) {
  const start = record.contacts.find(c => c.body === 'exchange-' + from);
  return start && record.contacts.some(c => c.first > start.first && c.body.startsWith('exchange-') && destinations.includes(c.body.slice(9)));
}
function clearSpan(e) {
  return e.kind === 'clear-span' && ['freight','forecourt'].includes(e.toward) &&
    Number.isInteger(e.lane) && !!openings[e.lane] &&
    Number.isFinite(e.entered) && Number.isFinite(e.exited) && e.entered < e.exited;
}

function returnTicket(record) {
  if (record.station?.id !== 'forecourt') return false;
  const span = record.evidence.find(e => clearSpan(e) && e.toward === 'freight');
  if (!span) return false;
  const qualified = redirects(record);
  const wall = qualified.find(e => e.feature === 'far-retaining-wall');
  const railway = qualified.find(e => e.feature === deck.id);
  return !!wall && !!railway && record.evidence.indexOf(span) < record.evidence.indexOf(wall) &&
    qualified.indexOf(wall) < qualified.indexOf(railway) &&
    railway.point?.y >= deck.y + deck.h / 2 && railway.incoming?.y < 0 && railway.outgoing?.y > 0;
}
function freightTransfer(record) {
  if (record.station?.id !== 'freight') return false;
  const qualified = redirects(record);
  const bank = qualified.findIndex(e => ['station-hall', 'west-loading-gallery'].includes(e.feature));
  return bank >= 0 && qualified.findIndex(e => e.feature === 'loading-ramp') > bank;
}

// Keep the six notebook IDs and their existing credits. A simultaneous seam
// contact has no direction. Deck, piers and parapets are one tour landmark.
const refinements = {
  'ramp-first': {
    test:r => r.contacts[0]?.body === 'exchange-loading-ramp' &&
      r.contacts.every((c,i) => !i || c.first > r.contacts[0].first),
  },
  'ring-the-wall': {test:r => followedBy(r, 'loading-ramp', ['far-retaining-wall'])},
  'canopy-send': {test:r => followedBy(r, 'maintenance-canopy', ['viaduct-deck','station-hall','station-roof','station-platform'])},
  'roof-to-roof': {test:r => EXCHANGE_ROOFS.some(roof => followedBy(r, roof, EXCHANGE_ROOFS.filter(other => other !== roof)))},
  'grand-tour': {
    invitation:'Touch five different landmarks. The railway and its piers count as one.',
    test:r => new Set(r.contacts.map(c => landmark(c.body.slice(9))).filter(Boolean)).size >= 5,
  },
};
export const OPEN_YARD_INTENTIONS = Object.freeze([
  ...EXCHANGE_RAMP_INTENTIONS.map(i => ({...i, ...refinements[i.id]})),
  {id:'through-the-arch', label:'Through the arch',
    invitation:'Slip all the way under the railway without clipping a pier, from either side.',
    test:r => r.evidence.some(clearSpan)},
  {id:'return-ticket', label:'Return ticket',
    invitation:'From Forecourt, slip under the railway, rebound off the far wall and bounce atop the tracks.',
    test:returnTicket},
  {id:'freight-transfer', label:'Freight transfer',
    invitation:'From Freight, bank off the station hall or west gallery and bounce off the ramp.',
    test:freightTransfer},
].map(i => Object.freeze({...i, test:r => complete(r) && !!i.test(r)})));

export const OPEN_YARD = Object.freeze({
  ...PLACES_ARCHITECTURE_RAMP,
  intentions:OPEN_YARD_INTENTIONS,
  buildWorld(...args) {
    const world = PLACES_ARCHITECTURE_RAMP.buildWorld(...args);
    let observer;
    return {...world,
      onLaunch() { observer = observeLaunch(); },
      beforeStep(flight) { observer.beforeStep(flight); },
      contact() { observer.contact(); return null; },
    };
  },
});

export function describeOpenYard(record) {
  const empty = {redirects:[], regions:[], discoveries:[], runDistance:0};
  if (!complete(record)) return empty;
  const qualified = redirects(record);
  const noted = matchIntentions(OPEN_YARD_INTENTIONS, record);
  const run = qualified.length && record.evidence.slice(record.evidence.indexOf(qualified[0]) + 1)
    .find(e => e.kind === 'run' && Number.isFinite(e.distance) && e.distance >= 0);
  return {
    redirects:qualified.map(e => title(e.feature)),
    regions:[...new Set(qualified.map(e => landmark(e.feature)))],
    discoveries:OPEN_YARD_INTENTIONS.filter(i => noted.includes(i.id)).map(i => i.label),
    runDistance:run?.distance ?? 0,
  };
}
