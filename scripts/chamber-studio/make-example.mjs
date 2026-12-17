// Rebuild only from the owner's real ensemble and the preserved Havok source.
// Usage: node scripts/chamber-studio/make-example.mjs /path/to/owner-ensemble.json
import fs from 'node:fs';
import crypto from 'node:crypto';
import {validateCounterlineEnsemble} from '../../lib/counterline-ensemble.js';
import {validateCounterlineRecording} from '../../lib/counterline-recording.js';
import {createChamberPhrase,createChamberComposition,chamberPart,chamberPhraseSummary} from '../../lib/chamber-model.js';
if(!process.argv[2])throw Error('Supply the original owner ensemble file explicitly.');
const ownerBytes=fs.readFileSync(process.argv[2]);
const owner=validateCounterlineEnsemble(JSON.parse(ownerBytes));
const referencePath=process.argv[3]??'docs/experiments/chamber-studio/workshop-fourth-phrase.json';
const fourth=validateCounterlineRecording(JSON.parse(fs.readFileSync(referencePath,'utf8')));
const names=['Exchange · your lateral phrase','Hairpin · your close opening','Antiphonal Arc · your canopy phrase','Descending · a single response'];
const sources=[...owner.sources.map((line,i)=>createChamberPhrase(line,owner.acoustics[i],names[i])),createChamberPhrase(fourth.line,fourth.acoustics,names[3])];
const mixes=[{name:'Exchange',gain:.23,pan:-.55,transpose:0},{name:'Hairpin',gain:.3,pan:.45,transpose:0},{name:'Antiphonal Arc',gain:.25,pan:.15,transpose:0},{name:'Descending · lower answer',gain:.22,pan:-.1,transpose:-12}];
const parts=mixes.map((mix,i)=>({...chamberPart(`part-${i+1}`,mix.name),...mix}));
const placements=[{start:0,repeats:3,interval:8},{start:3,repeats:2,interval:8},{start:6,repeats:2,interval:9.5},{start:4.8,repeats:4,interval:5}];
const example=createChamberComposition({id:'chamber-room-for-answers-v1',name:'Room for answers',sources,parts,clips:placements.map((placement,i)=>({id:`entrance-${i+1}`,sourceId:sources[i].id,partId:parts[i].id,...placement}))});
fs.mkdirSync('public/chamber-studio',{recursive:true});fs.writeFileSync('public/chamber-studio/room-for-answers.json',JSON.stringify(example));
const provenance={ownerFileSHA256:crypto.createHash('sha256').update(ownerBytes).digest('hex'),ownerRuntime:'e5a984d25de70057536342c30041a4114da91eda',sourceAuthority:'9179453a28abe92d1cd20bd3e0483fe88effa5ae',sources:sources.map(s=>({id:s.id,physicalId:s.line.id,summary:chamberPhraseSummary(s)})),arrangement:{physicalHistoryModified:false,contactTimesQuantized:false,transposition:'Only fourth part lowered 12 semitones in arrangement metadata; its captured E4 remains unchanged.'}};
fs.writeFileSync('docs/experiments/chamber-studio/example-provenance.json',JSON.stringify(provenance,null,2)+'\n');
console.log(JSON.stringify({output:'public/chamber-studio/room-for-answers.json',sources:sources.length,instances:placements.reduce((n,p)=>n+p.repeats,0),ownerSHA256:provenance.ownerFileSHA256},null,2));
