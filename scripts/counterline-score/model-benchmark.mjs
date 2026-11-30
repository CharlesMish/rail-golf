// CPU-only preparation/preview sample; not a browser or phone frame-rate claim.
import {readFile,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import {intentToScore,prepareScoreEditing,previewScorePlacement} from '../../lib/counterline-score-model.js';
const root=new URL('../../',import.meta.url),owner=JSON.parse(await readFile(new URL('public/counterline-score/after-the-rain-owner-original.json',root),'utf8'));
const score=intentToScore(owner),start=performance.now(),context=prepareScoreEditing(score),prepareMs=performance.now()-start,costs=[];
for(let i=0;i<1000;i++){const before=performance.now();previewScorePlacement(context,'higher-answer',{start:11+i/10000});costs.push(performance.now()-before);}costs.sort((a,b)=>a-b);
const report={source:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),environment:'Node CPU only; no rendering or physical-phone inference',node:process.version,platform:process.platform,arch:process.arch,sources:score.sources.length,instances:context.plan.instances.length,prepareMs,previews:1000,medianMs:costs[500],p95Ms:costs[950],maxMs:costs[999]};
if(process.argv.includes('--write'))await writeFile(new URL('docs/experiments/counterline-score/model-benchmark.json',root),JSON.stringify(report)+'\n');
console.log(JSON.stringify(report,null,2));
