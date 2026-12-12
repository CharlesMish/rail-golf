// Compare local disposable builds produced by art-compare-stage.mjs.
// Playwright is supplied by the review environment. No public debug route.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const [,,origin,out]=process.argv;
assert(/^http:\/\/localhost:\d+$/.test(origin)&&out,'Pass a localhost URL and an output folder');
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={browser:browser.version(),method:'16 warmed frame intervals per normal view. WebGL calls counted including shadow and postprocess passes. Fixed presentation clock only in flight.',yards:{}};
const save=()=>writeFileSync(join(out,'metrics.json'),JSON.stringify(report,null,2)+'\n');
const png=(name,url)=>writeFileSync(join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
function median(ns){
  const a=[...ns].sort((x,y)=>x-y),i=a.length/2;
  return +((a[Math.ceil(i)-1]+a[Math.floor(i)])/2).toFixed(2);
}
try{
 for(const yard of ['exchange','timber']){
  if(process.env.ONLY&&process.env.ONLY!==yard)continue;
  const timber=yard==='timber', p=await browser.newPage({viewport:{width:timber?1024:1364,height:640}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message);});
  p.setDefaultTimeout(90000);
  await p.goto(origin+(timber?'/courtyard/free-play':'/exchange-yard'));
  await p.waitForFunction(()=>window.__art?.phase()==='ready');
  const results=report.yards[yard]={};
  results.device=await p.evaluate(()=>{
    const h=window.__art,{engine,scene,camera,shadows}=h, gl=engine._gl;
    const gpu=gl.getExtension('WEBGL_debug_renderer_info');
    const calls=['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'];
    for(const k of calls){
      if(typeof gl[k]!=='function')continue;
      const draw=gl[k].bind(gl);
      gl[k]=(...args)=>{h.draws++;return draw(...args);};
    }
    h.paint=()=>engine.getRenderingCanvas().toDataURL('image/png');
    h.before=()=>{
      h.draws=0;
      h.start=performance.now();
      h.ball=h.body()?.position.asArray();h.time=h.elapsed();
    };
    h.inventory=()=>({
      meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length,
      vertices:scene.getTotalVertices(),activeMeshes:scene.getActiveMeshes().length,
      shadowList:shadows.getShadowMap().renderList.length,
      shadowMap:shadows.getShadowMap().getSize().width,
      artTextures:scene.textures.filter(t=>/^line-(?:atlas-|ridges)/.test(t.name)).map(t=>({
        name:t.name,width:t.getSize().width,height:t.getSize().height,
        mipmaps:t.getInternalTexture()?.generateMipMaps,
      })),
    });
    h.pose=()=>({camera:camera.position.asArray(),direction:camera.getForwardRay().direction.asArray(),fov:camera.fov});
    // These inspection angles are single frames local to the test. The normal
    // camera is restored before the next frame and before every release.
    scene.onBeforeRenderObservable.add(()=>{
      if(!h.inspection)return;
      const at=h.inspection==='launcher'?h.launcher.position.asArray():h.ball;
      const relative=(x,y,z)=>camera.position.clone().set(at[0]+x,at[1]+y,at[2]+z);
      const equipment=h.inspection==='launcher';
      h.original={position:camera.position.clone(),rotation:camera.rotation.clone(),fov:camera.fov};
      camera.position.copyFrom(equipment?relative(7.8,5.4,-4.6):relative(3.15,1.15,-1.9));
      camera.fov=equipment ? .61 : .49;
      camera.setTarget(equipment?relative(0,2.25,1.55):relative(0,0,0));
      camera.getViewMatrix(true);
    });
    h.restore=()=>{
      if(h.original){
        camera.position.copyFrom(h.original.position);
        camera.rotation.copyFrom(h.original.rotation);camera.fov=h.original.fov;
        h.original=null;
      }
    };
    return {width:engine.getRenderWidth(),height:engine.getRenderHeight(),gpu:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)};
  });
  console.log(yard,results.device);
  assert.deepEqual([results.device.width,results.device.height],[1024,640]);
  async function normal(view){
    const {image,intervals,submission,draws,...metrics}=await p.evaluate(()=>new Promise(resolve=>{
      const h=window.__art,intervals=[],submission=[],draws=[];
      let frame=0,last;
      h.after=()=>{
        frame++;
        if(frame>25){intervals.push(h.start-last);submission.push(performance.now()-h.start);draws.push(h.draws);}
        last=h.start;
        if(frame<41)return;
        h.after=null;
        resolve({...h.inventory(),...h.pose(),intervals,submission,draws,image:h.paint()});
      };
    }));
    png(yard+'-'+view,image);
    const numbers={...metrics,draws:median(draws),intervalMs:median(intervals),submissionMs:median(submission)};
    results[view]={...numbers,samples:{intervals,submission,draws}};save();
    console.log(yard,view,JSON.stringify(numbers));
  }
  await normal('address');
  if(process.env.ADDRESS_ONLY==='1'){
    results.errors=errors;save();assert.deepEqual(errors,[]);
    await p.close();
    continue;
  }
  const {image,...equipment}=await p.evaluate(()=>new Promise(resolve=>{
    const h=window.__art; h.inspection='launcher';let frame=0;
    h.after=()=>{
      if(++frame===5){
        resolve({...h.pose(),image:h.paint()});
        h.after=null;h.inspection=null;
      }
      h.restore();
    };
  }));
  png(yard+'-launcher',image);results.launcher=equipment;save();
  const button=name=>p.getByRole('button',{name});
  await button(/^Survey/i).first().click();
  await normal('survey');
  await button(timber?/Back to aim/i:/Launch view/i).first().click();
  if(timber){
    const tools=p.locator('summary').filter({hasText:'Shot tools'});
    await tools.click();await p.getByLabel('Power control').selectOption('set');
    await p.getByLabel('Set launch power').evaluate(el=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'80');
      el.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await tools.click();
  }
  await p.evaluate(()=>new Promise(resolve=>{
    const h=window.__art;let n=0;
    h.after=()=>{if(++n<25)return;h.paused=true;h.after=null;h.stepClock=true;h.engine.getDeltaTime=()=>1000/30;resolve(true);};
  }));
  await button(timber?/FIRE AT 80/i:/Fire · 80%/i).first().click();
  await p.waitForFunction(()=>window.__art.phase()==='flight');
  // Save normal flight and a custom close view on the immediately following
  // physical frame. No body is moved by the camera and no impact is inserted.
  const images=await p.evaluate(()=>new Promise(resolve=>{
    const h=window.__art, shots={};h.paused=false;
    h.after=()=>{
      if(h.time<.598)return;
      const key=h.inspection?'projectile':'flight';
      shots[key]={...h.pose(),elapsed:h.time,centre:h.ball,draws:h.draws,image:h.paint()};
      if(!h.inspection){h.inspection='projectile';return;}
      h.restore();h.inspection=null;h.after=null;h.paused=true;resolve(shots);
    };
  }));
  for(const [view,{image,...pose}] of Object.entries(images)){
    console.log(yard,view,JSON.stringify(pose));
    png(yard+'-'+view,image);results[view]=pose;
  }
  results.errors=errors;save();assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await browser.close()}
