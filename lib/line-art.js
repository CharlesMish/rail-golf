import {Color3,Color4,Scene} from '@babylonjs/core';
import {equipment} from './line-equipment.js';
import {landscape} from './line-landscape.js';
import {yardPaint} from './line-paint.js';
import {batchTimber} from './line-batching.js';

// Opt in only from the two public yard entry points. The original edition
// remains available on the same origin, including its saves and launch audio.
export function showLineArt(){
  return typeof window!=='undefined' && new URLSearchParams(window.location.search).get('look')!=='classic';
}

export function createLineArt(scene,shadows,yard){
  const timber=yard==='timber';
  const sky=scene.getLightByName(timber?'range-sky':'mr-sky');
  const sun=scene.getLightByName(timber?'range-sun':'mr-sun');
  if(sky){
    sky.intensity=.92;sky.diffuse=new Color3(.78,.88,1);
    sky.groundColor=new Color3(.36,.35,.36);
  }
  if(sun){
    sun.intensity=1.1;sun.diffuse=new Color3(1,.86,.66);
    sun.direction.copyFromFloats(-.58,-.93,.39);
  }
  // A shared daylight grade. The lab and historical cameras keep their grades.
  scene.imageProcessingConfiguration.toneMappingEnabled=false;
  scene.imageProcessingConfiguration.exposure=1;
  scene.imageProcessingConfiguration.contrast=1;
  scene.fogMode=Scene.FOGMODE_LINEAR;
  // The survey camera sits well above the entire model. Keep the same
  // depth contrast across the field as the camera pulls back.
  scene.onBeforeRenderObservable.add(()=>{
    const lift=Math.max(0,(scene.activeCamera?.position.y??0)-12);
    scene.fogStart=(timber?93:61)+lift*1.14;
    scene.fogEnd=(timber?329:254)+lift*1.26;
  });
  scene.fogColor=new Color3(.76,.83,.81);
  scene.clearColor=new Color4(.69,.84,.86,1);
  landscape(scene,timber);
  const dress=yardPaint(scene,timber);
  return {...equipment(scene,shadows),dress(root){
    dress(root);
    if(timber)batchTimber(root,shadows);
  }};
}
