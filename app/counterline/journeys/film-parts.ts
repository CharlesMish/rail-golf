import type {JourneyInput} from '@/lib/journey-audio';
import type {YardRecording} from '@/lib/yard-recording';

export function heardNote(note:string,lower:boolean){
  return lower?note.replace(/(-?\d+)$/,octave=>String(Number(octave)-1)):note;
}
function place(take:YardRecording,offset=0,lower=false){
  const world=take.version===1?'Exchange Yard':take.world==='timber'?'Timber Courtyard':'Autumn Court';
  return {source:take,lower,name:world,station:take.launch.station.label.split(' · ')[0],offset,
    end:offset+take.elapsed,times:take.strikes.map(s=>offset+s.time)};
}
export function filmParts({take,companions}:Pick<JourneyInput,'take'|'companions'>){
  return [place(take),...companions.map(({yard,phrase,offset,lower})=>yard?place(yard,offset,lower):{
    source:phrase.line,lower,name:phrase.name.split(' · opening capture')[0],station:'',
    offset,end:offset+Number(phrase.line.terminal.elapsed),
    times:phrase.line.performance?.impacts.map(s=>offset+s.time)??[]
  })];
}
