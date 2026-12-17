import test from 'node:test';
import assert from 'node:assert/strict';
import {boundScoreHistory,SCORE_HISTORY_LIMITS} from '../lib/counterline-score-history.js';

test('arrangement undo keeps at most sixteen immutable snapshots and drops oldest first',()=>{
 const scores=Array.from({length:20},(_,i)=>({id:`score-${i}`}));
 const result=boundScoreHistory(scores);
 assert.equal(result.length,16);assert.equal(result[0],scores[4]);assert.equal(result.at(-1),scores.at(-1));
 assert.equal(scores.length,20);
});
test('history respects aggregate UTF-8 bytes, not only snapshot count',()=>{
 const scores=Array.from({length:12},(_,i)=>({id:i,payload:'é'.repeat(1000000)}));
 const result=boundScoreHistory(scores);
 assert.equal(result.length,7);
 assert.ok(new TextEncoder().encode(result.map(x=>JSON.stringify(x)).join('')).length<=SCORE_HISTORY_LIMITS.bytes);
 assert.equal(result.at(-1),scores.at(-1));
});
