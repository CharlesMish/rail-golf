// Curved receiver contract, rail-golf-curved-receiver-v1. Pure data and geometry:
// no Babylon, no physics, no audio. One code-owned shape, the Receiving Bow's
// ten-facet convex prism (chord 12 m, height 7 m, sagitta 2.5 m), with the bank's
// contact coefficients. Authors place it (x, z, yaw) and voice it. They cannot
// size it, bend it, supply a mesh or change its restitution.
//
// A world opts in with geometry:'rail-golf-curved-receiver-v1'. A world without
// that field is validated, identified, built and filmed exactly as before; a bow
// in a world without it, or the field without a bow, is refused.
export const CURVED_GEOMETRY='rail-golf-curved-receiver-v1';
export const CURVED_RECEIVERS=Object.freeze({
 bow:Object.freeze({label:'Bow',chord:12,height:7,sagitta:2.5,segments:10,
  // Plan bounding box and the box used for overlap admission and camera bounds.
  width:12,depth:2.5,centerY:3.5,pitch:0,
  // The bank's numbers. Not an authoring field.
  friction:.18,restitution:.86,
  // Acoustic role: a voiced bank-coefficient receiver. Recorded impacts carry
  // role 'bank', so the existing scheduler, tunings and captures read it unchanged.
  acousticRole:'bank'}),
});
export const isCurvedKind=kind=>typeof kind==='string'&&Object.hasOwn(CURVED_RECEIVERS,kind);

// The circular-segment profile the receiving-arc study and the maintenance canopy use.
export function curvedProfile(kind){
 const spec=CURVED_RECEIVERS[kind];if(!spec)throw Error('Unknown curved receiver');
 const {chord:w,sagitta:h,segments}=spec,radius=(w*w/4+h*h)/(2*h);
 return Array.from({length:segments+1},(_,i)=>{const x=-w/2+w*i/segments;return [x,Math.sqrt(Math.max(0,radius*radius-x*x))-(radius-h)];});
}

/**
 * Local triangles of the closed prism. x across the chord, y up from the ground,
 * z toward the chord. The crown faces local -z (the tee at yaw 0) and the plan
 * bounding box is centred on the origin, so (x, z) of a piece is the centre of
 * its footprint, as for every catalog box. Triangles are wound outward.
 * The visible triangles and the collision hull are this same vertex set.
 */
export function curvedMeshData(kind){
 const spec=CURVED_RECEIVERS[kind];if(!spec)throw Error('Unknown curved receiver');
 const profile=curvedProfile(kind),n=profile.length,positions=[],indices=[],shift=spec.sagitta/2;
 for(const y of [0,spec.height])for(const [x,rise] of profile)positions.push(x,y,-rise+shift);
 for(let i=1;i<n-1;i++){indices.push(0,i,i+1);indices.push(n,n+i+1,n+i);}
 for(let i=0;i<n-1;i++)indices.push(i,i+1,n+i+1,i,n+i+1,n+i);
 indices.push(0,n-1,2*n-1,0,2*n-1,n);
 const centre=[0,spec.height/2,shift-spec.sagitta/3];
 for(let k=0;k<indices.length;k+=3){
  const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
  const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2];
  const vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
  const cx=(positions[a]+positions[b]+positions[c])/3-centre[0],cy=(positions[a+1]+positions[b+1]+positions[c+1])/3-centre[1],cz=(positions[a+2]+positions[b+2]+positions[c+2])/3-centre[2];
  // Babylon is left-handed: an outward face has a negative right-handed cross product along the centre direction.
  if(-(uy*vz-uz*vy)*cx-(uz*vx-ux*vz)*cy-(ux*vy-uy*vx)*cz<0)[indices[k+1],indices[k+2]]=[indices[k+2],indices[k+1]];
 }
 return {positions,indices};
}

/** World-space vertices of a placed piece: rotate local by yaw (Babylon's y rotation), then translate. */
export function curvedWorldVertices(record){
 const {positions}=curvedMeshData(record.kind),r=record.yaw*Math.PI/180,c=Math.cos(r),s=Math.sin(r),out=[];
 for(let i=0;i<positions.length;i+=3){const x=positions[i],y=positions[i+1],z=positions[i+2];out.push({x:record.x+x*c+z*s,y,z:record.z-x*s+z*c});}
 return out;
}
