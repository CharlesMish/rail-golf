import take from '@/docs/places-in-harmony/evidence/exchange-journey.json';
import {ListeningRoom} from './room';

export const metadata={title:'One line, four voices · Counterline · Rail Golf'};

// Pass just the measured attacks from the pinned v1 capture. The test suite
// verifies the source flight. There's no renderer, storage or solver to start.
export default function Page(){
  return <ListeningRoom strikes={take.strikes.map(({note,time,hz,normalSpeed})=>({note,time,hz,normalSpeed}))}/>;
}
