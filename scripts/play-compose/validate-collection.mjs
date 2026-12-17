import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {playableInstruments} from '../../lib/playable-collection.js';
import {measureInstrument} from '../instrument-foundry/validate.mjs';
const sourceSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const rows=[];
for(const instrument of playableInstruments()){
 const id=instrument.preset.id,curved=id==='answering-bow-v1';
 const group=curved?'curved':'playable';
 const reportGroup=curved?'curved-instrument':['cloister-v1','rain-garden-v1'].includes(id)?'playable-instruments':'playable-instruments-2';
 const probes=JSON.parse(await readFile(new URL(`../../worlds/instruments/${group}/${id}/probes.json`,import.meta.url)));
 const previous=JSON.parse(await readFile(new URL(`../../docs/experiments/${reportGroup}/evidence/${id}.json`,import.meta.url)));
 const report=await measureInstrument(instrument,probes,{sourceSha});
 let maxGainDifference=0;
 const withoutGain=event=>{const copy={...event};delete copy.gain;return copy;};
 const compareImpacts=(actual,expected)=>{
  assert.deepEqual(actual?.map(withoutGain),expected?.map(withoutGain),'pitch, surface and timestamps must match exactly');
  actual?.forEach((event,i)=>{const error=Math.abs(event.gain-expected[i].gain);maxGainDifference=Math.max(maxGainDifference,error);assert.ok(error<=1e-14,'gain differs beyond floating-point evaluation noise');});
 };
 const cases=report.cases.map(c=>{
  const old=previous.cases.find(o=>o.id===c.id);assert.ok(old);
  assert.equal(c.central.pathSHA256,old.central.pathSHA256,`${id}/${c.id} central path changed`);
  compareImpacts(c.central.voicedImpacts,old.central.voicedImpacts);
  for(let i=0;i<c.neighbors.length;i++){assert.equal(c.neighbors[i].pathSHA256,old.neighbors[i].pathSHA256,`${id}/${c.id} neighbor ${i}`);compareImpacts(c.neighbors[i].voicedImpacts,old.neighbors[i].voicedImpacts);}
  return {id:c.id,kind:c.kind,pathSHA256:c.central.pathSHA256,impacts:c.central.voicedImpacts,terminal:c.central.terminal,neighborsReproduced:c.neighbors.filter(n=>!n.rejected).length,rejectedNeighbors:c.neighbors.filter(n=>n.rejected).length};
 });
 const row={instrument:id,fired:report.cases.reduce((n,c)=>n+1+c.neighbors.filter(r=>!r.rejected).length,0),allCentralAndNeighborPathsMatch:true,voicedPitchesAndTimesMatchExactly:true,maxGainDifference,gainTolerance:1e-14,sourceHashes:report.sourceHashes,cases,resources:report.resources};
 rows.push(row);console.log(`${id}: ${row.fired} actual shots; paths and acoustic events match prior evidence`);
}
await writeFile(new URL('../../docs/experiments/play-compose/collection-regression.json',import.meta.url),JSON.stringify({authority:'Actual Havok at 120 Hz / NullEngine; not rendered or listening evidence',sourceSha,rows},null,2)+'\n');
