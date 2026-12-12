import {COURTYARD_HOLES, COURTYARD_SKIP_PAD} from './courtyard.js';

// Same meshes as the challenge yard. In particular no lab roof fill, second pad,
// switch, moving dock or extra origin. The Sky token belongs to Delivery.
export const OPEN_TIMBER_SCENE = Object.freeze({
  legibility:true, loadingPlatformOverlay:false, lineLab:false, hideSkyToken:true,
});

export function openTimberCard(station) {
  if (station !== 'gate' && station !== 'lumber') throw Error('Unknown courtyard station');
  const gate = station === 'gate';
  const base = COURTYARD_HOLES[gate ? 0 : 2];
  return Object.freeze({
    ...base, id:'free-'+station, name:'Free Play', shortName:base.station.label,
    number:gate?'01':'02', target:null, requiredTags:[], perfectAvailable:false,
    mode:'score-only', allowedStations:[station], boost:COURTYARD_SKIP_PAD,
    parLabel:'FREE PLAY', instruction:gate
      ? 'Try the banks or skim the violet pad. The first ground touch ends your line.'
      : 'Follow the timber steps or send a line back across the yard. First ground touch ends it.',
  });
}
export const OPEN_TIMBER_CARDS=Object.freeze([openTimberCard('gate'),openTimberCard('lumber')]);

// Apply only after the ordered swept segment, including any pad impulse.
export function outsideTimberRange(hole, point, elapsed) {
  return Math.abs(point.x)>hole.courseWidth/2 || point.z>hole.courseLength+24 ||
    point.z< -15 || point.y< -8 || elapsed>13;
}
