import {timberPaint} from './line-timber.js';
import {exchangePaint} from './line-exchange.js';
export function yardPaint(scene,timber){return timber?timberPaint(scene):exchangePaint(scene);}
