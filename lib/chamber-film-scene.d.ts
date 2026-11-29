import type {Scene,AbstractMesh,StandardMaterial} from '@babylonjs/core';
import type {WorldcraftLine} from './worldcraft-model';
import type {ChamberPlan} from './chamber-model';
import type {ChamberFilmFrame} from './chamber-film';
export type ChamberFilmStats={engines:number;scenes:number;cameras:number;meshes:number;materials:number;physicsBodies:0;shadowCasters:0;textures:number;width:number;height:number;renderCount:number;meanRenderCpuMs:number;seconds:number};
export function buildChamberFilmWorld(scene:Scene,line:WorldcraftLine,index?:number):{meshes:AbstractMesh[];materials:StandardMaterial[];objectMeshes:Map<string,AbstractMesh>;ball:AbstractMesh;launch:AbstractMesh;dispose():void};
export function createChamberFilm(canvas:HTMLCanvasElement,options?:{onStats?:(stats:ChamberFilmStats)=>void}):{render(seconds:number):(ChamberFilmFrame&{error:string})[];resize():void;stats():ChamberFilmStats;setPlan(plan:ChamberPlan):void;dispose():void};
