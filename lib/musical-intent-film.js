// Presentation derived from the admitted audio plan, not rewritten physical notes.
export function intentFilmImpactLabels(plan){
 return Object.fromEntries(plan.events.map(event=>{
  const midi=Math.round(69+12*Math.log2(event.impact.hz/440));
  const note=event.impact.material==='thunk'?'thunk':`${['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][((midi%12)+12)%12]}${Math.floor(midi/12)-1}`;
  return [`${event.instanceId}:${event.impactIndex}`,note];
 }));
}
