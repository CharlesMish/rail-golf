import type {Scene,AbstractMesh,StandardMaterial,AbstractEngine} from '@babylonjs/core';
import type {WorldcraftLine} from './worldcraft-model';
import type {ChamberFilmFrame,ChamberFilmPlan} from './chamber-film';
export type ChamberFilmStats={engines:number;scenes:number;cameras:number;panels:number;columns:number;rows:number;meshes:number;materials:number;physicsBodies:0;shadowCasters:0;textures:number;width:number;height:number;renderCount:number;meanRenderCpuMs:number;seconds:number};
export function buildChamberFilmWorld(scene:Scene,line:WorldcraftLine,index?:number):{meshes:AbstractMesh[];materials:StandardMaterial[];objectMeshes:Map<string,AbstractMesh>;ball:AbstractMesh;launch:AbstractMesh;dispose():void};
export function createChamberFilm(canvas:HTMLCanvasElement,options?:{maxParts?:4|6;onStats?:(stats:ChamberFilmStats)=>void}):{render(seconds:number):(ChamberFilmFrame&{error:string})[];resize():void;stats():ChamberFilmStats;setPlan(plan:ChamberFilmPlan):void;dispose():void};

/** Code-owned verification seam; the viewer owns and disposes this engine. */
export function createChamberFilmWithEngine(canvas:Pick<HTMLCanvasElement,'clientWidth'|'clientHeight'>,engine:AbstractEngine,options?:{maxParts?:4|6;onStats?:(stats:ChamberFilmStats)=>void}):ReturnType<typeof createChamberFilm>;
