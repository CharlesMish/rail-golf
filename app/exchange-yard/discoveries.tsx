import {OPEN_YARD_INTENTIONS} from '@/lib/open-yard';
import {EXCHANGE_RAMP_INTENTIONS} from '@/lib/exchange-yard-intentions';
import type {SpatialRecord} from '@/lib/spatial-lab-session';
import type {ArcadeScore} from '@/lib/line-arcade';
import {Evaluation,IdeasForNext,Notebook,useDiscoveries} from '../open-lines/discoveries';

export function ExchangeDiscoveries({layout,station,record,score}:{score:ArcadeScore|null;layout:string;station:string;record:SpatialRecord|null}) {
  const book=useDiscoveries(layout,OPEN_YARD_INTENTIONS,station,record,EXCHANGE_RAMP_INTENTIONS.length);
  return <>
    {score&&<>
      <IdeasForNext book={book}/>
      <Evaluation score={score}/>
    </>}
    <Notebook book={book}/>
  </>;
}
