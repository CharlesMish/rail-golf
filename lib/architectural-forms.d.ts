import type {Scene,Mesh} from '@babylonjs/core';
import type {ExchangeSolid} from './places-architecture';
export function barrelProfile(record:ExchangeSolid):number[][];
export function barrelMesh(record:ExchangeSolid,scene:Scene):Mesh;
export function barrelPlanes(record:ExchangeSolid):number[][];
export function wedgeCorners(record:Pick<ExchangeSolid,'w'|'h'|'d'|'rise'>):number[][];
export function wedgePlanes(record:Pick<ExchangeSolid,'w'|'h'|'d'|'rise'>):number[][];
export function wedgeMesh(record:ExchangeSolid,scene:Scene):Mesh;
