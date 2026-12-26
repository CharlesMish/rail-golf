import {buildScreens,merge} from './inn-kit.js';

// The court-facing wall of the east gallery: x = 22, z 37.5 to 74.5, y 1.85 to
// 7.65. Ten inn bays of 3.636 m leave 32 cm for a post at either end.
export const GALLERY_FACE=Object.freeze({x:22,y:1.85,z:56,length:37,height:5.8});

// Windows only. They join the court's one paint batch, stand no more than 5 cm
// proud, like the lattice they replace, and never become a body or a caster.
export function galleryScreens(paint){
  const {x,y,z,length,height}=GALLERY_FACE;
  const {parts}=buildScreens({bays:10,bands:[height/2,height/2],length,palette:'autumn',relief:.05,band:true});
  for(const layer of ['paint','glass']){
    const {positions,indices,colors}=merge(parts,layer,{babylon:true,yaw:-90,at:[x,y,z]});
    const start=paint.positions.length/3;
    for(const v of positions)paint.positions.push(v);
    for(const v of colors)paint.colors.push(v);
    for(const i of indices)paint.indices.push(start+i);
  }
}
