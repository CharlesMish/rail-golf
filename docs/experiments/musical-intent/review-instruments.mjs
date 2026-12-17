// Independent review. Reuses unchanged authoritative Havok validator, adds wider
// neighboring launch inputs. It does not implement or alter either instrument.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { measureInstrument } from '../../../scripts/instrument-foundry/validate.mjs';
const [instrumentFile, probeFile, outputFile, selectedArg] = process.argv.slice(2);
if (!instrumentFile || !probeFile || !outputFile || !selectedArg) throw Error('Pass instrument, probes, evidence output and comma-separated selected probe ids.');
const definition = JSON.parse(await readFile(instrumentFile, 'utf8'));
const originalProbes = JSON.parse(await readFile(probeFile, 'utf8'));
const selected = selectedArg.split(',').map(id => { const found=originalProbes.cases.find(p => p.id===id); if(!found) throw Error(`Missing ${id}`); return found; });
const cases=selected.flatMap(probe=>[probe,...['yaw','elevation'].flatMap(control=>[-1,1].map(delta=>({...probe,id:`${probe.id}-${control}-${delta<0?'minus':'plus'}1`,family:`Independent review: ${probe.family} ${control} ${delta} degree.`,setup:{...probe.setup,[control]:probe.setup[control]+delta}})))]);
const report=await measureInstrument(definition,{format:'rail-golf-instrument-probes',version:1,cases},{sourceSha:'1605088c9d13642a78e2d2fd6851e74391ae188c'});
const compact=r=>({setup:r.setup,notes:r.voicedImpacts.filter(i=>i.gain>0).map(i=>i.note),pieces:r.voicedImpacts.filter(i=>i.gain>0).map(i=>i.piece),times:r.voicedImpacts.filter(i=>i.gain>0).map(i=>i.time),gains:r.voicedImpacts.filter(i=>i.gain>0).map(i=>i.gain),terminal:r.terminal.reason,elapsed:r.terminal.elapsed,pathSHA256:r.pathSHA256,physicalSHA256:r.fullPhysicalSHA256});
const result={reviewer:'Separate implementation-free review lane',sourceSha:report.sourceSha,instrumentSourceBuild:report.instrumentSourceBuild,instrumentId:report.instrumentId,instrumentSHA256:report.instrumentSHA256,sourceHashes:report.sourceHashes,authority:report.authority,cases:report.cases.map(c=>({id:c.id,central:compact(c.central),neighbors:c.neighbors.map(n=>n.rejected?n:{control:n.control,delta:n.delta,...compact(n)})})),resources:report.resources,limits:report.limits};
await writeFile(outputFile,JSON.stringify(result)+'\n');
console.log(JSON.stringify({instrument:result.instrumentId,definitionHash:createHash('sha256').update(JSON.stringify(definition)).digest('hex'),shots:result.cases.reduce((n,c)=>n+1+c.neighbors.filter(i=>!i.rejected).length,0),cases:result.cases.map(c=>({id:c.id,notes:c.central.notes,neighborsSame:c.neighbors.filter(n=>JSON.stringify(n.pieces)===JSON.stringify(c.central.pieces)).length})),resources:result.resources}));
