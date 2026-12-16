'use client';
import {useRef} from 'react';

type Mode='hold'|'set';

// A mouse pick should leave Space ready to charge. Keyboard navigation
// keeps focus on the native select so arrow keys still change the mode.
export function YardPower({mode,disabled,change}:{mode:Mode;disabled:boolean;change:(next:Mode)=>void}){
  const pointer=useRef(false);
  return <select aria-label="Power control" value={mode} disabled={disabled}
    title="Timed hold winds up as you hold. Set power repeats the chosen strength."
    onPointerDown={()=>{pointer.current=true;}} onKeyDown={()=>{pointer.current=false;}}
    onBlur={()=>{pointer.current=false;}} onChange={event=>{
      change(event.currentTarget.value as Mode);
      if(pointer.current)event.currentTarget.blur();
    }}>
    <option value="hold">Timed hold</option>
    <option value="set">Set power</option>
  </select>;
}
