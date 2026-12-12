// Check comparability before putting the old and new captures side by side.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';

const [,,before,after,out]=process.argv;
assert(before&&after&&out,'Pass two art-compare output folders and a third folder for the review');
const read=dir=>JSON.parse(readFileSync(join(dir,'metrics.json'),'utf8'));
const old=read(before),current=read(after);
assert.equal(old.browser,current.browser);
const selected=[];
for(const yard of ['exchange','timber']){
  const a=old.yards[yard],b=current.yards[yard];
  assert.deepEqual(a.device,b.device);
  for(const side of [a,b])assert.deepEqual(side.errors,[]);
  for(const view of ['launcher','address','survey','flight','projectile']){
    const name=yard+'-'+view;
    const left=a[view],right=b[view];
    // Allow for subpixel easing of the Timber camera on the final frame.
    assert.equal(left.fov,right.fov,name);
    for(const key of ['camera','direction']){
      const tolerance=key==='camera' ? .005 : .0001;
      assert.ok(left[key].every((n,i)=>Math.abs(n-right[key][i])<tolerance),name+' '+key);
    }
    if(view==='flight'||view==='projectile'){
      assert.equal(left.centre.length,3,name);
      assert.ok(Math.abs(left.elapsed-(view==='flight' ? 18 : 19)/30)<1e-6,name);
      assert.equal(left.elapsed,right.elapsed,name);
      assert.deepEqual(left.centre,right.centre,name);
    }
    // One inspection pair per shared piece of equipment. Standard in-game views for both yards.
    if(yard==='exchange'||!['launcher','projectile'].includes(view))selected.push(name);
  }
}
mkdirSync(out,{recursive:true});
copyFileSync(join(before,'metrics.json'),join(out,'before.json'));
copyFileSync(join(after,'metrics.json'),join(out,'after.json'));
const width=704,height=440,gap=4;
for(const name of selected){
  const pair=await Promise.all([before,after].map(async(dir,i)=>({
    input:await sharp(join(dir,name+'.png')).resize(width,height).png().toBuffer(),
    left:i*(width+gap),top:0,
  })));
  await sharp({create:{width:2*width+gap,height,channels:3,background:'#192632'}})
    .composite(pair).webp({quality:84}).toFile(join(out,name+'.webp'));
}
