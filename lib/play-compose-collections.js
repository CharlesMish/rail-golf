import {shortlistRestorePath} from './shortlist-audition.js';

// Routes only. Instrument definitions, physical identities and library keys stay unchanged.
export const PLAY_COMPOSE_COLLECTIONS=Object.freeze([
 {href:'/lab/play-compose/discover',label:'Claude’s new instruments · 5'},
 {href:'/lab/play-compose/shortlist',label:'Grok’s shortlist · 6'},
 {href:'/lab/play-compose/original',label:'Original instruments · 7'},
]);
export function playComposeRestorePath(worldId){
 const path=shortlistRestorePath(worldId);
 if(path==='/lab/counterline-playable')return '/lab/play-compose/discover';
 if(path==='/lab/counterline-placement/shortlist')return '/lab/play-compose/shortlist';
 if(path==='/lab/counterline-placement/studies')return '/lab/play-compose/studies';
 return '/lab/play-compose/original';
}
