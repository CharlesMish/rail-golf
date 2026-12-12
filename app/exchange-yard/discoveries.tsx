import {describeOpenYard,OPEN_YARD_INTENTIONS} from '@/lib/open-yard';
import {EXCHANGE_RAMP_INTENTIONS} from '@/lib/exchange-yard-intentions';
import type {SpatialRecord} from '@/lib/spatial-lab-session';
import {exchangeScore} from '@/lib/open-lines';
import {Evaluation,IdeasForNext,Notebook,useDiscoveries} from '../open-lines/discoveries';

export function ExchangeDiscoveries({layout,station,record}:{layout:string;station:string;record:SpatialRecord|null}) {
  const book=useDiscoveries(layout,OPEN_YARD_INTENTIONS,station,record,EXCHANGE_RAMP_INTENTIONS.length);
  const description=describeOpenYard(record);
  return <>
    {record&&['first-ground-contact','out-of-bounds','settled'].includes(record.reason)&&<>
      <IdeasForNext book={book}/>
      <Evaluation score={exchangeScore(description)}/>
    </>}
    <Notebook book={book}/>
  </>;
}
