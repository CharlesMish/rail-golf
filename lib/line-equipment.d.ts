import type {Scene,ShadowGenerator} from '@babylonjs/core';
import type {createLineArt} from './line-art';
export function equipment(scene:Scene,shadows:ShadowGenerator):Pick<ReturnType<typeof createLineArt>, 'projectile'|'launcher'>;
