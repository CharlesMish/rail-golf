// Compare fixed control grids. No best-line selection and no synthetic impacts.
// A line can count in multiple descriptive columns. The yard still has no score.
import {architectureHarness} from './architecture-harness.mjs';
import {AUTUMN_V3} from '../../lib/autumn-v3.js';
import {AUTUMN_COURT} from '../../lib/autumn-court.js';

const rows=[];
for(const court of [AUTUMN_COURT,AUTUMN_V3]){
  const h=architectureHarness(court);
  try{
    console.log(court.id,h.resources());
    const row={court:court.id,total:0,floor:0,exit:0,settled:0,timeout:0,
      gallery:0,firstGallery:0,tower:0,twoRoofs:0,twoTower:0,firstGate:0,threeRoofs:0};
    for(let yaw=-70;yaw<=70;yaw+=5)
      for(const elevation of [6,10,14,18,22,26,30,34,38,42,46,50,55,60])
        for(const charge of [.45,.65,.85]){
          const {record}=h.shoot({carriageMode:'cross',railIndex:1,yaw,elevation,charge});
          row.total++;
          if(record.reason==='out-of-bounds'){row.exit++;continue;}
          if(record.reason==='settled'){row.settled++;continue;}
          if(record.reason==='safety-timeout'){row.timeout++;continue;}
          if(record.reason!=='first-ground-contact'||record.contacts.at(-1).body!=='court-gravel')
            throw Error('Unexpected terminal evidence');
          row.floor++;
          const redirects=record.evidence.filter(e=>e.kind==='redirect').map(e=>e.feature);
          const roofs=new Set(redirects.filter(id=>/-(roof|tiles)$/.test(id)));
          const tiers=[...roofs].filter(id=>id.endsWith('-tower-tiles'));
          if(redirects.some(id=>id.includes('gallery')))row.gallery++;
          if(redirects[0]?.includes('gallery'))row.firstGallery++;
          if(redirects[0]?.includes('gate'))row.firstGate++;
          if(tiers.length)row.tower++;
          if(tiers.length>=2)row.twoTower++;
          if(roofs.size>=2)row.twoRoofs++;
          if(roofs.size>=3)row.threeRoofs++;
        }
    rows.push(row);
  }finally{h.dispose();}
}
console.table(rows);
