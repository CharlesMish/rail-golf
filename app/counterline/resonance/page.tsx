import {Resonance} from '../../lab/yard-music/instrument';

export const metadata = {
  title: 'Exchange Resonance · Counterline · Rail Golf',
  description: 'Play a line through Exchange Yard. Collect its rhythm and arrange two Counterline replies.',
};

export default async function Page({searchParams}: {searchParams: Promise<{line?: string}>}) {
  return <Resonance world="exchange" platform={(await searchParams).line==='platform'}/>;
}
