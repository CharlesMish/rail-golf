import {scoreLine} from './line-score.js';

// Only scored physical claims from this completed attempt can add a note.
// Tread Run supersedes the broader stack award but satisfies both invitations.
const idea=(id,label,invitation,accept=claim=>claim===id)=>Object.freeze({
  id,label,invitation,
  test:line=>['ground-contact','oob'].includes(line?.lineReceipt?.ending) &&
    line.lineReceipt.claimIds.some(accept),
});
export const TIMBER_IDEAS=Object.freeze([
  idea('skip','Second wind','Come down on the violet pad and let it send you up again.'),
  idea('banks','Through the gallery','Leave Bank A with enough angle to catch Bank B.'),
  idea('roof','Up on the mill','Find a rebound on the sloped mill roof.',id=>id.startsWith('common:mill-roof:')),
  idea('cascade-line','Down the stacks','Change direction off all three stacks in order. The sides count too.',id=>id==='cascade-line'||id==='treads'),
  idea('treads','Tread run','Take the stairs on the top faces alone.'),
  idea('banks-reverse','Reverse gallery','Try the banks the other way round, B then A.'),
  idea('return','Mill return','Let the mill turn a line back towards where it came from.'),
  idea('saw-mill','Saw to mill','Can the saw send the ball into a rebound off the mill?'),
]);

export function timberDescription(shot) {
  const events=shot?.ledger??[];
  const names=events.flatMap(e=>e.kind==='pad-activation'?['Skip pad']:
    e.kind==='redirect'?[e.label.replace(/ (REJECT|REBOUND|KICK)$/,'')]:[]);
  return names.length?names.join(' → '):'Open flight';
}

// Only the verified departures from describeOpenYard can contribute. No
// contact-based notebook check or crossing enters the score. Deliberately
// omit Timber surface tokens when reusing the frozen COMMON, RUN and VARIETY.
export function exchangeScore({redirects,runDistance}) {
  const ledger=[...new Set(redirects)].map(feature=>({kind:'redirect',feature,label:feature}));
  ledger.push({kind:'run',distance:runDistance});
  return scoreLine(ledger);
}
