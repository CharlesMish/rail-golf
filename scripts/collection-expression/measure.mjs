import fs from 'node:fs';
import {collectionSize,emptyCollection,phraseInterpretation} from '../../lib/phrase-collection.js';
import {acousticPlan} from '../../lib/acoustic-foundry.js';
import {acousticNote} from '../../lib/acoustic-voices.js';
import {notePlan5} from '../../lib/acoustic-donors/heartwood/engine5.js';
// Exact presets read from CharlesMish/heartwood synth.js at the pinned authority.
const REF4={profile:0,soft:.55,position:.5,damping:.42,velocity:.72,preserve:true,metal:false,voice:'original',shape:0,richness:0,tail:.5,beat:.35,fm:.3,ring:false,octave:0,coupling:0,resonance:0,length:1,fadeIn:0,release:.055,engine:4,impact:0,room:0,spread:0};
const REF={...REF4,engine:5,soft:.5,position:.4,richness:.5,resonance:.3,impact:.5,room:.2,spread:.3};
export const presets={
 'Concert marimba':{...REF,profile:.5,soft:.45,position:.42,damping:.36,richness:.55,coupling:.35,resonance:.75,impact:.45,room:.3,spread:.45,tail:.45},
 'Hard rosewood':{...REF,profile:.5,soft:.18,position:.4,damping:.5,richness:.6,impact:.7,resonance:.4,room:.25},
 'Soft wood':{...REF,voice:'wood',soft:.7,position:.36,damping:.55,shape:.8,richness:.55,tail:.3,ring:true,impact:.4,resonance:.4,room:.25},
 'Silver bell':{...REF,metal:true,soft:.22,position:.32,damping:.22,resonance:0,impact:.3,room:.3,spread:.35},
 'Bronze pair':{...REF,voice:'bronze',soft:.25,position:.32,damping:.28,shape:.25,richness:.6,tail:.7,beat:.4,ring:true,resonance:0,impact:.35,room:.3,spread:.4},
 'Bronze — muted':{...REF,voice:'bronze',soft:.35,position:.32,damping:.8,shape:.25,richness:.55,tail:.4,beat:.18,length:.25,ring:true,resonance:0,impact:.45},
};
const sample=JSON.parse(fs.readFileSync('public/play-compose/bow-and-answer.json'));
const evidence={donor:{repository:'CharlesMish/heartwood',sha:'b034f023e7b22b99f6183cc8436ad9d564f312ca',file:'synth.js',blob:'3cfd83f85dc4c41de44b33b9e1333ab2f20bda96'},scope:'Plans only. No subjective listening judgment. Dry routing; donor presets unaltered except room/spread zero and measured velocity.',presets,comparison:[],physicalSizes:sample.score.sources.map(p=>({name:p.name,...collectionSize(p)})),voices:[]};
for(const [name,settings] of Object.entries(presets))for(const midi of [48,60,72]){const p=notePlan5({...settings,room:0,spread:0},midi,44100);evidence.comparison.push({name,midi,duration:p.duration,partials:p.partials.length,ratios:p.partials.map(x=>x.frequency/(440*2**((midi-69)/12))),sources:p.partials.length+(p.strike?1:0)});}
for(const voice of ['original-v1','heartwood-marimba-dry-v1','heartwood-rosewood-dry-v1','heartwood-marimba-damped-v1','heartwood-muted-bronze-dry-v1']){const p=acousticPlan(phraseInterpretation(sample.score.sources[0],voice));evidence.voices.push({voice,duration:p.duration,peakSources:p.peakSources,peakNodes:p.peakNodes});}
evidence.collection64Representative={...collectionSize({...emptyCollection(),phrases:Array.from({length:64},(_,i)=>sample.score.sources[i%3])}),note:'Size projection from existing three captures, not a valid 64-identity physical collection.'};
evidence.bronzeC4=acousticNote('heartwood-muted-bronze-dry-v1',261.6255653005986,23.04,.5,.25).duration;
fs.writeFileSync('docs/experiments/collection-expression/measurements.json',JSON.stringify(evidence,null,2)+'\n');
