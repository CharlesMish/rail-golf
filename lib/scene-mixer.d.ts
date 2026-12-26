import type {SceneMix,SceneWorld} from './scene-audio';
export const MIXER_KEY:string;
export const SCENE_CHANNELS:Readonly<Record<SceneWorld,Readonly<Record<string,string>>>>;
export function scenePreferences(data?:unknown):SceneMix;
export function loadScenePreferences(storage?:Storage):SceneMix;
export function saveScenePreferences(settings:SceneMix,storage?:Storage):boolean;
export function sceneLevels(settings:SceneMix,world:SceneWorld):Record<string,number>;
export function sceneMixer(context:BaseAudioContext,destination:AudioNode,settings:SceneMix,world:SceneWorld):{
  buses:Record<string,GainNode>;
  update(next:SceneMix):void;
  dispose():void;
};
