// Local, disposable instrumentation only. Never publish the generated build.
// From the candidate checkout, run this script with the source checkout and
// a NEW absolute path as arguments. Install dependencies in the source first.
import {cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync} from 'node:fs';
import {resolve, join, basename, dirname, sep} from 'node:path';
import {strict as assert} from 'node:assert';
const [, , input, out]=process.argv;
assert(input && out && !existsSync(out),'Specify a source and a new instrumented directory');
const source=resolve(input), target=resolve(out);
assert(!target.startsWith(source+sep),'Use a new staging directory outside the checkout');
const omit=new Set(['.git','.sites-runtime','.wrangler','.next','dist','node_modules','docs','tests']);
mkdirSync(target);
cpSync(source, target, {recursive:true,filter:path=>
  dirname(path)!==source||(!omit.has(basename(path))&&!/^\.(?:env|dev\.vars)/.test(basename(path)))});
symlinkSync(join(source,'node_modules'),join(target,'node_modules'),'dir');
for(const file of ['app/manners-game.tsx','app/lab/spatial-lab.tsx']){
  const path=join(target,file), timber=file.includes('manners');
  let text=readFileSync(path,'utf8');
  const first=timber?'engine.runRenderLoop(() => {':'activeEngine.runRenderLoop(()=>{';
  const last=timber?'scene.render();\n        });':'activeScene.render();\n        });';
  assert(text.includes(first)&&text.includes(last),'Review comparison hooks against '+path);
  // Leave DOM controls, real Havok session, geometry and materials intact.
  text=text.replace(first,`
    const comparison:any = (window as any).__art={
      engine,scene,shadows,launcher,camera,
      flight:()=>${timber?'flight':'session.flight'},
      body:()=>${timber?'flight?.bodyMesh':'session.flight?.mesh'},
      elapsed:()=>${timber?'flight?.physicsElapsed':'session.flight?.elapsed'},
      phase:()=>phaseRef.current
    };
    ${first}
    if(comparison.paused)return;
    comparison.before?.();
  `).replace(last,`${last.split('\n')[0]}
    comparison.after?.();
  });`);
  if(timber){
    // At a common physics instant, the original intro camera uses wall time.
    // Use simulation time for this comparison shot, never for the timings.
    const i=text.indexOf(first);
    assert(text.slice(i).includes('const now = performance.now();'),'Review Timber clock hook');
    text=text.slice(0,i)+text.slice(i).replace('const now = performance.now();',
      'const now = comparison.stepClock && flight ? flight.launchedAt + flight.physicsElapsed * 1000 : performance.now();');
  }
  writeFileSync(path,text);
}
console.log('Disposable instrumented tree created at',target);
