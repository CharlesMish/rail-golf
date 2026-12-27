import {openJourneyVault} from '../../../lib/journey-vault.js';
import {readJson} from '../../../lib/six-lines.js';

// Reuse the Journey file reader, including the full physical verification.
// A collection summary never becomes a playable line by itself.
export async function exchangeShots() {
  const vault = await openJourneyVault();
  const entries = vault.entries().filter(({mix, take}) => !mix && take.version === 1 && take.strikes.length);
  if (!entries.length && vault.warning()) throw Error(vault.warning());
  return entries.map(({id, title, take}) => {
    const {carriageMode, yaw, elevation} = take.setup;
    const name = title || [carriageMode, yaw + '°', elevation + '°'].join(' · ');
    return {
      id, name, notes: take.strikes.length, seconds: take.elapsed,
      file: () => ({name, data: readJson(vault.file(id))}),
    };
  });
}
