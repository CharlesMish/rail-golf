import type {DirectionalLight,HemisphericLight,Scene,ShadowGenerator} from '@babylonjs/core';
import type {createLineArt} from './line-art';
import type {createWorldcraftPresentation} from './worldcraft-presentation';
export function counterlineFinish(scene:Scene,presentation:ReturnType<typeof createWorldcraftPresentation>,shadows:ShadowGenerator,sky:HemisphericLight,sun:DirectionalLight):Pick<ReturnType<typeof createLineArt>,'launcher'|'projectile'>;
