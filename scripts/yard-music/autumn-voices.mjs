// Reproduce the fixed discovery survey. This is intentionally separate from
// the small continuous test suite. No geometry, shots or traces are written.
import assert from 'node:assert/strict';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
import {AUTUMN_PITCHES} from '../../lib/autumn-resonance.js';
import {createYardStudy} from '../../lib/yard-music.js';
import {isVerifiedYardRecording} from '../../lib/yard-recording.js';

let seed=683;
function random(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
const study=createYardStudy('autumn');
const court=architectureHarness(study.config);
const stations=['ridge','approach','cross','grove'];
const sounding=new Set();
const counts={collectible:0,silent:0,attacks:0,mostAttacks:0,largestBytes:0};
const terminals={};
try{
  for(let i=0;i<1000;i++){
    const carriageMode=stations[i%stations.length];
    const setup={
      railIndex:Math.floor(random()*3),
      yaw:Math.round((random()-.5)*(carriageMode==='ridge'?45:90)),
      elevation:Math.round(5+random()*40),
      charge:Math.round(45+random()*55)/100,carriageMode,
    };
    const {record,impacts}=court.shoot(setup);
    terminals[record.reason]=(terminals[record.reason]??0)+1;
    const {capture,recording}=study.getSnapshot();
    assert.ok(capture,JSON.stringify(setup));
    if(!capture.strikes.length){
      assert.equal(recording,null);
      counts.silent++;
      continue;
    }
    assert.ok(isVerifiedYardRecording(recording),JSON.stringify(setup));
    // A raw Havok observer can still hear later callbacks in the terminal
    // step. The public game accepts events only through the first ground hit.
    const ground=impacts.findIndex(e=>e.body==='court-gravel');
    const accepted=ground===-1?impacts:impacts.slice(0,ground+1);
    assert.deepEqual(recording.contacts.map(e=>['court-'+e.piece,e.time]),
      accepted.map(e=>[e.body,e.time]));
    assert.equal(recording.reason,record.reason);
    counts.collectible++;
    counts.attacks+=recording.strikes.length;
    counts.mostAttacks=Math.max(counts.mostAttacks,recording.strikes.length);
    counts.largestBytes=Math.max(counts.largestBytes,Buffer.byteLength(JSON.stringify(recording)));
    for(const strike of recording.strikes)sounding.add(strike.piece);
  }
  assert.deepEqual([...sounding].sort(),Object.keys(AUTUMN_PITCHES).sort());
  console.log(JSON.stringify({...counts,terminals,soundingPieces:sounding.size},null,2));
}finally{
  court.dispose();
}
