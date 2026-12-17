// Follow-camera audit for the loading-ramp yard. Actual 120 Hz Havok paths; the
// camera is advanced with the page's own desired/constrain functions. Geometric
// checks only (line of sight, camera inside a solid, frustum, step size). It is
// not a rendered comfort claim.
//   node scripts/exchange-yard/camera-audit.mjs [--output docs/experiments/exchange-yard/camera.json]
import {writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {Ray,Vector3} from '@babylonjs/core';
import {architectureHarness} from '../playgrounds/architecture-harness.mjs';
import {PLACES_ARCHITECTURE_RAMP as CONFIG,EXCHANGE_RAMP_SOLIDS as SOLIDS,EXCHANGE_GROUND,EXCHANGE_REFINED_STATIONS as STATIONS,exchangeSegment} from '../../lib/places-architecture.js';
import {spatialCameraFrame,spatialLaunch} from '../../lib/spatial-lab-session.js';
import {advanceFlightCamera,projectileScreen} from '../../lib/flight-framing.js';
import {RAMP_CASES} from './play-measure.mjs';
const v=a=>({x:a[0],y:a[1],z:a[2]}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),h=architectureHarness(CONFIG);
for(const mesh of h.world.meshes)mesh.computeWorldMatrix(true);
function blocked(position,ball){const from=new Vector3(position.x,position.y,position.z),to=new Vector3(ball.x,ball.y,ball.z),delta=to.subtract(from),distance=delta.length();if(distance<.45)return [];const ray=new Ray(from,delta.normalize(),distance-.44);return h.world.meshes.filter(m=>{const r=ray.intersectsMesh(m,false);return r.hit&&r.distance<distance-.44;}).map(m=>m.name);}
const VIEWPORTS=[[1100,900,60],[940,600,60],[739,480,60],[390,379.8,60],[559,390,30]],cases={};
for(const [id,{setup}] of Object.entries(RAMP_CASES)){
 const result=h.shoot(setup,{fullPath:true}),audits=[];
 for(const [width,height,hz] of VIEWPORTS){
  const initial=spatialCameraFrame(CONFIG,setup,width,height);let frame={position:v(initial.position),target:v(initial.target),fov:initial.fov},previous=null,old=frame.position,index=0;const rows=[];
  for(let time=1/hz;time<result.record.elapsed;time+=1/hz){while(index+1<result.path.length&&result.path[index+1][0]<=time)index++;const ball=v(result.path[index].slice(1,4));
   const ordinary=advanceFlightCamera(frame,ball,previous,CONFIG.flightPresentation.desired(ball,null,null,setup),1/hz,width/height,initial.horizontal,initial.horizontal?.92:.69);frame=CONFIG.flightPresentation.constrain(ordinary,ball);previous=ball;
   const screen=projectileScreen(frame,ball,width/height,initial.horizontal);
   rows.push({time,jump:dist(old,frame.position),distance:dist(frame.position,ball),blocked:blocked(frame.position,ball).length,inside:[EXCHANGE_GROUND,...SOLIDS].filter(s=>exchangeSegment(frame.position,frame.position,s,0)!==null).length,outside:Math.abs(screen.x)>1||Math.abs(screen.y)>1||screen.depth<.1});old=frame.position;}
  const late=rows.filter(r=>r.time>.5);
  audits.push({width,height,hz,samples:rows.length,blocked:rows.filter(r=>r.blocked).length,cameraInsideSolid:rows.filter(r=>r.inside).length,outsideFrustum:rows.filter(r=>r.outside).length,minBallDistance:+Math.min(...rows.map(r=>r.distance)).toFixed(3),maxStepAfterHalfSecond:+Math.max(0,...late.map(r=>r.jump)).toFixed(3)});
 }
 cases[id]={setup,seconds:+result.record.elapsed.toFixed(3),audits};
}
const launch=[];
for(const station of STATIONS)for(const railIndex of [0,1,2])for(let yaw=-70;yaw<=70;yaw+=5)for(const [width,height] of VIEWPORTS){const setup={...CONFIG.defaultSetup,carriageMode:station.id,railIndex,yaw},frame=spatialCameraFrame(CONFIG,setup,width,height),ball=spatialLaunch(CONFIG,setup).muzzle;const screen=projectileScreen({position:v(frame.position),target:v(frame.target),fov:frame.fov},ball,width/height,frame.horizontal);launch.push({blocked:blocked(v(frame.position),ball).length>0,outside:Math.abs(screen.x)>1||Math.abs(screen.y)>1||screen.depth<.1});}
h.dispose();
const all=Object.values(cases).flatMap(c=>c.audits);
const summary={cases:Object.keys(cases).length,frames:all.reduce((n,a)=>n+a.samples,0),blockedFrames:all.reduce((n,a)=>n+a.blocked,0),cameraInsideSolidFrames:all.reduce((n,a)=>n+a.cameraInsideSolid,0),outsideFrustumFrames:all.reduce((n,a)=>n+a.outsideFrustum,0),largestStepAfterHalfSecond:Math.max(...all.map(a=>a.maxStepAfterHalfSecond)),largestStepAt60Hz:Math.max(...all.filter(a=>a.hz===60).map(a=>a.maxStepAfterHalfSecond)),minBallDistance:Math.min(...all.map(a=>a.minBallDistance)),launchViews:launch.length,launchBlocked:launch.filter(l=>l.blocked).length,launchOutside:launch.filter(l=>l.outside).length};
let sha='unknown';try{sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{}
const report={format:'rail-golf-exchange-yard-camera-audit',version:1,sourceSha:sha,authority:'Actual 120 Hz Havok paths; ray, frustum and inside-solid checks of the page camera functions. Not a rendered comfort certification.',summary,cases};
const output=process.argv.includes('--output')?process.argv[process.argv.indexOf('--output')+1]:null;if(output)await writeFile(output,JSON.stringify(report)+'\n');
console.log(JSON.stringify(summary));for(const [id,c] of Object.entries(cases))console.log(id.padEnd(22),c.seconds+'s','blocked',c.audits.map(a=>a.blocked).join('/'),'inside',c.audits.map(a=>a.cameraInsideSolid).join('/'),'outside',c.audits.map(a=>a.outsideFrustum).join('/'),'maxStep',c.audits.map(a=>a.maxStepAfterHalfSecond).join('/'));
