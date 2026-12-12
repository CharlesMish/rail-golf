import Counterline from '../lab/places-counterline/counterline';
import { collectionInstruments } from '@/lib/collection-repertoire';
import { groups } from './routes';

export default function Discovery({ group = 'featured' }: { group?: string }) {
  const current = groups.find(entry => entry.id === group)!;
  return (
    <Counterline
      key={group}
      publicPlay
      collectionMode
      instrumentMode
      intentBridge
      intentDestination="/counterline/studio"
      directAim
      allowInstrumentImport={false}
      exhibitionInstruments={collectionInstruments(group)}
      collectionPath={current.href}
      collectionOptions={groups.map(({ href, label }) => ({ href, label }))}
    />
  );
}
