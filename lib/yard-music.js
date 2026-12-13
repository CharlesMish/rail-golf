// This layer observes the existing games. A voice choice never changes
// collision materials, the physical setup or the pitch map on a recording.
import {OPEN_YARD} from './open-yard.js';
import {AUTUMN_V3} from './autumn-v3.js';
import {AUTUMN_OPENING} from './autumn-resonance.js';
import {createYardAudio,YARD_VOICES} from './yard-music-audio.js';
import {LONG_OPENING} from './yard-pitch.js';
import {createPlaceRecorder,recordExchange,recordAutumn} from './yard-recording.js';
export {LONG_OPENING,MAP_ID,PITCHES,createYardRecorder} from './yard-pitch.js';

const initialVoice=Object.freeze({
  exchange:'heartwood-marimba-dry-v1',
  autumn:'heartwood-muted-bronze-dry-v1',
  timber:'heartwood-rosewood-dry-v1',
});

export function createYardStudy(world='exchange',clock){
  if(!Object.hasOwn(initialVoice,world))throw Error('Unknown Resonance world.');
  const listeners=new Set();
  let audio=null;
  const voice=initialVoice[world];
  let status={strikes:[],capture:null,recording:null,voice,captureVoice:voice,live:false,
    playing:false,notice:'',enabled:true,skipped:0};
  function publish(change){
    status={...status,...change};
    for(const listener of listeners)listener();
  }
  function sound(){return audio??=createYardAudio(publish,clock);}
  const hooks={
    launch(){
      sound().stop();
      publish({strikes:[],capture:null,recording:null,captureVoice:status.voice,notice:'',live:true,skipped:0});
    },
    strike(strike){
      const played=sound().strike(status.captureVoice,strike);
      publish({strikes:[...status.strikes,strike],skipped:status.skipped+(played?0:1)});
    },
    end(capture,recording,excess){
      if(!capture)audio?.stop();
      publish({live:false,capture,recording,strikes:capture?.strikes??[],skipped:capture?status.skipped:0,notice:!capture
        ? excess?'More than 96 strikes. This take was not saved.':'Shot stopped. No take saved.'
        : !capture.strikes.length?'No pitched surface rang. Try another line.'
        : !recording?'Only the strike list is available. No complete journey was captured.':status.notice});
    },
  };
  // Timber's established Free Play game owns its own bodies, launcher and
  // audio clock. Only the two SpatialLab yards need a buildWorld wrapper.
  const recorder=world==='timber'?createPlaceRecorder('timber',hooks):null;
  const autumn=world==='autumn';
  const config=recorder?null:{
    ...(autumn?AUTUMN_V3:OPEN_YARD),
    id:autumn?'autumn-music-v1':'yard-music-v1',
    title:autumn?'Autumn Court · Resonance':'Exchange Yard · Resonance',
    defaultSetup:autumn?AUTUMN_OPENING:LONG_OPENING,intentions:undefined,
    buildWorld(...args){
      const yard=(autumn?recordAutumn:recordExchange)(args,hooks);
      const adapter=sound();
      return {...yard,audio:adapter,
        onAction(action){adapter.stop();yard.onAction?.(action);},
        dispose(){if(audio===adapter)audio=null;adapter.dispose();yard.dispose();},
      };
    },
  };
  function select(id){
    if(status.live||!Object.hasOwn(YARD_VOICES,id))return;
    audio?.stop();
    publish({voice:id,notice:''});
  }
  return {config,recorder,
    get audio(){return sound();},
    dispose(){recorder?.cancel();audio?.dispose();audio=null;},
    getSnapshot:()=>status,
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    select,
    play(companion,delay){
      if(!status.live&&status.capture?.strikes.length)audio?.replay(status.voice,status.capture,companion,delay);
    },
    compare(id,excerpt){
      if(status.live||!status.capture?.strikes.length||!Object.hasOwn(YARD_VOICES,id)||id==='original')return;
      select(id);
      audio?.replay(id,status.capture,null,0,excerpt);
    },
    stop(){audio?.stop();},
  };
}
