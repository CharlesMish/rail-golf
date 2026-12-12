import {Fold,UP,randomSource,plus,tint} from './tile-court-shapes.js';

// Fine brass inlay on the stone and on the gallery's 68 cm flat crown.
export function stationInlays(stations){
  const line=new Fold();
  for(const {x,z,y=0,yaw} of stations){
    const r=yaw*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const p=(u,v,h)=>[x+c*u+s*v,y+.055+h,z-s*u+c*v];
    line.mark(p(-4.65,0,0),p(4.65,0,0),.51,UP,'49382e');
    for(const side of [-1,1])line.mark(p(-4.65,.19*side,.005),p(4.65,.19*side,.005),.047,UP,'e2aa58');
    for(let i=-8;i<=8;i++){
      const end=i%8===0?.21:.084;
      line.mark(p(i/2,-end,.009),p(i/2,end,.009),i%8===0?.22:.046,UP,'ffd28a');
    }
  }
  // Extend the raked apron into the formerly bare approach to each side
  // of the gate. Flat colour only, below all rail and petal markings.
  const rng=randomSource(165);
  for(const side of [-1,1]){
    const point=(u,z,y)=>[side*u,y,z];
    const edge=z=>24+1.8*Math.cos(.3*z)+1.7*Math.sin(.37*z);
    for(let z=-5;z<24;z++){
      const a=edge(z),b=edge(z+1);
      line.face([point(19,z,.012),point(a,z,.012),point(b,z+1,.012),point(19,z+1,.012)],UP,'c5ad86');
      line.face([point(a,z,.012),point(a+1+rng(),z,.012),point(b,z+1,.012)],UP,'999745');
    }
    for(let i=0;i<9;i++){
      const x=19.1+i*.47;
      line.mark(point(x,-5,.019),point(x,i<6?24:11,.019),.03+rng()*.04,UP,'988666');
    }
    for(let i=0;i<150;i++){
      const q=point(25+rng()*10,rng()*30-6,.02);
      line.face([q,plus(q,[.34,0,.035]),plus(q,[.17,0,.23])],UP,i%3?'a9a348':'b96621');
    }
  }
  return line;
}

// A shallow stream between the temple and the existing mountain groves.
// Work in coordinates (distance along the boundary, distance out). Every
// triangle stays beyond a termination plane, even in the near approaches.
export function autumnSurround(){
  const batch=new Fold(),rng=randomSource(74501);
  // A few wind-bent trees fringe the river, with a lower silhouette than the
  // conifers behind them. Keep the entire crown outside the playable yard.
  function maple(base,h){
    const [x,,z]=base;
    const p=(a,y,b)=>[x+h*a,y*h,z+h*b];
    const fork=p(.055,.45,0);
    batch.beam(base,fork,.31,.17,'4c2823',5);
    for(const [dx,dy,dz,hue] of [[-.24,.64,0,'ba3321'],[.23,.66,.04,'d63911'],[.10,.84,.10,'d8651a'],[-.1,.97,-.04,'ee8b21'],[0,.68,-.2,'a5311d']]){
      const tip=p(dx,dy,dz);
      batch.beam(fork,tip,.12,.055,'51291d',4);
      const leaf=Array.from({length:7},(_,i)=>{
        const a=2*Math.PI*i/7,r=.21+.10*rng();
        return p(dx+r*Math.cos(a),dy-.03+.05*rng(),dz+r*Math.sin(a));
      });
      for(let i=0;i<7;i++){
        const a=leaf[i],b=leaf[(i+1)%7];
        batch.face([a,b,p(dx,dy+.125,dz)],UP,tint(hue,.83+.28*rng()));
        batch.face([b,a,p(dx,dy-.14,dz)],[0,-1,0],tint(hue,.58));
      }
    }
  }
  function bank(start,end,point,seed){
    const length=end-start,n=Math.ceil(length/2.7);
    const strip=u=>{
      const a=u*.15+seed,fade=Math.sin(Math.PI*(u-start)/length);
      const wave=(Math.sin(a)+.4*Math.sin(2.2*a))*fade;
      const shore=4.8+.85*wave;
      return [[0,.008,'8b844e'],[1+.45*Math.cos(a)*fade,.05,'938947'],[shore-.65,.39,'a6894c'],
        [shore,.16,'c69956'],[shore+.2,.035,'475f59'],[shore+1,.035,'699291'],
        [9+.8*Math.cos(a)*fade,.035,'608782'],[10+Math.cos(a)*fade,.17,'79784c'],
        [13+.5*wave,1.35,'909348'],[20,2.6+wave,'586440'],[27,.08,'405447']]
        .map(([v,y,c])=>[point(u,v,y),tint(c)]);
    };
    let row=strip(start);
    for(let i=1;i<=n;i++){
      const u=start+length*i/n,next=strip(u);
      for(let j=1;j<row.length;j++){
        const vs=[row[j-1],row[j],next[j],next[j-1]];
        batch.face(vs.map(v=>v[0]),UP,vs.map(v=>v[1]));
      }
      row=next;
      for(let k=0;k<3;k++){
        const v=6+rng()*2,w=.2+rng()*.9;
        batch.mark(point(u-w,v,.054),point(u,v,.054),.06+rng()*.08,UP,k?'8bae9a':'edce87');
      }
    }
    // Creek stones, tapered reed tufts and dark pines in front of the
    // distant maple mounds break up straight lines in the Survey view.
    for(let i=0;i<length*.27;i++){
      const u=start+rng()*length,v=1.42+rng()*2.7,h=.45+rng()*1.05;
      const rock=point(u,v,.1);
      batch.beam(rock,plus(rock,[.1,h*.54,.1]),h*.74,h*.43,i%2?'716f58':'6d7550',5);
      for(let j=0;j<6;j++){
        const root=point(u+rng()-.5,v+.28,.19);
        const leaf=plus(root,[rng()-.5,.4+h*rng(),rng()-.5]);
        batch.face([root,plus(root,[.14,0,.13]),leaf],UP,j%2?'cc9e3f':'8a943d');
      }
    }
    for(let i=0;i<length*.07;i++){
      const u=start+rng()*length,v=12+rng()*13,h=6+rng()*11;
      const bark=point(u,v,0);
      batch.beam(bark,point(u,v,h*.64),.35,.19,'493529',5);
      const hue=['234b47','415948','35524a'][i%3];
      for(let j=0;j<3;j++){
        const p=plus(bark,[0,h*(.30+j*.21),0]);
        batch.beam(p,plus(p,[0,h*.49,0]),h*(.2-.038*j),.04,tint(hue,.93+.13*j),6);
      }
    }
    for(let i=5;i<length;i+=19+rng()*11){
      maple(point(start+i,4.4,.08),6+rng()*1.7);
    }
  }
  // Mitre the four banks so the water continues around each corner.
  for(const side of [-1,1]){
    bank(-17.1,94.1,(u,v,y)=>[side*(36.1+v),y,u+v*(u-38.5)/55.6],side);
    bank(-36.1,36.1,(u,v,y)=>[u*(1+v/36.1),y,38.5+side*(55.6+v)],side*5);
  }
  return batch;
}
