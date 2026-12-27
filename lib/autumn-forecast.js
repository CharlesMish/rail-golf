// Only the two public Autumn views draw forecasts. The solver, shelf and Film
// always see a concrete profile and direction, never a request to draw again.
import {APRON_PROFILE,WIND_STRENGTHS,autumnWeather,newDiagonal} from './autumn-wind.js';

const key='rail-golf:autumn:forecast-v1';
export function fixedWind(state){
  return {wind:state.wind??'still',profile:state.windProfile??APRON_PROFILE,auto:false};
}
export function drawWind(current,random=Math.random){
  const wind=newDiagonal(current?.wind,random);
  const other=Object.keys(WIND_STRENGTHS).filter(p=>p!==current?.profile);
  const profile=!current||current.wind==='still'?APRON_PROFILE:other[Math.floor(random()*other.length)];
  return {wind,profile,auto:current?.auto??true};
}
function normalize({wind,profile=APRON_PROFILE,auto=false}){
  const weather=autumnWeather(wind,profile);
  return weather?{wind,profile,auto:auto===true}:fixedWind({});
}
export function createForecast(environment,linked,host,random=Math.random){
  let current,pending=false;
  function save(){
    try{host?.sessionStorage.setItem(key,JSON.stringify({...current,pending}))}
    catch{ /* The court also works without storage. */ }
  }
  function apply(value){
    current=normalize(value);
    pending=false;
    const {layout}=environment.snapshot();
    environment.restore(current.wind==='still'?{layout}:{layout,wind:current.wind,windProfile:current.profile});
    save();
    return current;
  }
  // A reload before firing keeps the forecast. An explicit launch link wins.
  if(!linked){
    try{
      const saved=JSON.parse(host?.sessionStorage.getItem(key)??'null');
      if(saved){
        current=normalize(saved);
        pending=current.auto&&saved.pending===true;
      }
    }catch{ /* Ignore stale or unavailable storage. */ }
  }
  apply(linked??(pending||!current?drawWind(current,random):current));
  return {
    get value(){return current},
    apply,
    fired(){
      if(current.auto){pending=true;save()}
    },
    ready(action){
      // Recall explicitly pins the original conditions, including calm.
      if(action==='recall')return apply(fixedWind(environment.snapshot()));
      return apply(pending?drawWind(current,random):current);
    },
  };
}
