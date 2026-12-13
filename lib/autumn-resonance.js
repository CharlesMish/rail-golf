import {AUTUMN_V3,AUTUMN_V3_LAYOUT} from './autumn-v3.js';
import {spatialLaunch,spatialSetup} from './spatial-lab-session.js';

// A little descending staircase at the end of a path through the tower,
// gallery and hall. This is a launch suggestion, never a prewritten score.
export const AUTUMN_OPENING=Object.freeze({
  railIndex:2,yaw:-3,elevation:24,charge:.46,carriageMode:'ridge',
});

// Stone carries the bass. Carpentry answers in the middle octave. The
// tower's three ceramic skirts step up C–E–A above the surrounding roofs.
export const AUTUMN_PITCHES=Object.freeze({
  'tower-plinth':48,'gallery-terrace':52,'hall-terrace':55,
  'landing-1':50,'landing-2':52,'landing-3':55,'landing-4':57,
  'lower-tower':60,'middle-tower':64,'upper-tower':69,
  'lower-balcony':57,'middle-balcony':60,'upper-balcony':67,
  'lower-cornice':62,'middle-cornice':67,'upper-cornice':72,
  'lower-tower-tiles':72,'middle-tower-tiles':76,'upper-tower-tiles':81,'tower-finial':79,
  'west-gate-posts':60,'east-gate-posts':64,'gate-lintel':67,'gate-roof':72,
  'west-portal':62,'east-portal':69,'west-plaster-wall':55,'east-plaster-wall':57,
  'west-coping':67,'east-coping':69,'north-wall':60,'north-coping':72,
  'west-cloister':60,'east-cloister':64,'west-cloister-roof':69,'east-cloister-roof':74,
  'great-hall':67,'hall-veranda':60,'hall-cornice':69,'great-hall-roof':79,
  'east-gallery':62,'gallery-roof':74,
});
const silent=new Set(['gravel','west-maple','east-maple','north-maple','lantern-maple',
  'east-inner-stones','west-garden-stones','east-garden-stones']);

export const AUTUMN_MUSIC=Object.freeze({
  world:'autumn',layout:AUTUMN_V3_LAYOUT,pitchMap:'autumn-pentatonic-v1',opening:AUTUMN_OPENING,
  // A closed geometry reference, checked against every vertex and face in
  // the fixture. Restores build our own V3 solids, never arbitrary file data.
  geometry:Object.freeze({kind:'court-indexed-v3',bodies:50,triangles:15532,
    sha256:'347881373bca1d6cbf47f58967ee8e27c6e0cc48504876d18c96ab9bd0a333a5'}),
  launch:setup=>spatialLaunch(AUTUMN_V3,setup),
  validSetup(setup){
    if(!AUTUMN_V3.stationChoices.some(s=>s.id===setup.carriageMode))return false;
    const normalized=spatialSetup(AUTUMN_V3,setup);
    return Object.keys(setup).every(k=>setup[k]===normalized[k]);
  },
  validPiece:piece=>Object.hasOwn(AUTUMN_PITCHES,piece)||silent.has(piece),
  pitch:piece=>Object.hasOwn(AUTUMN_PITCHES,piece)?AUTUMN_PITCHES[piece]:null,
});
