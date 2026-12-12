import type {Scene,Mesh,TransformNode,Vector3,ShadowGenerator} from '@babylonjs/core';
export function showLineArt():boolean;
export function createLineArt(scene:Scene,shadows:ShadowGenerator,yard:'timber'|'exchange'):{
  dress(root:TransformNode):void;
  launcher():{launcher:TransformNode;yaw:TransformNode;loft:TransformNode;charge(value:number):void};
  projectile(body:Mesh):{root:TransformNode;select(mode:'round'|'ball'):void;sync(velocity:Vector3):void;dispose():void};
};
