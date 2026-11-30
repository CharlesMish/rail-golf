// Undo holds immutable score snapshots only. Phrase Library operations are separate.
export const SCORE_HISTORY_LIMITS=Object.freeze({entries:16,bytes:16000000});
export function boundScoreHistory(entries){
 const kept=[];let bytes=0;
 for(let i=entries.length-1;i>=0&&kept.length<SCORE_HISTORY_LIMITS.entries;i--){
  const size=new TextEncoder().encode(JSON.stringify(entries[i])).length;
  if(bytes+size>SCORE_HISTORY_LIMITS.bytes)break;
  bytes+=size;kept.unshift(entries[i]);
 }
 return kept;
}
