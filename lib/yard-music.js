// A local interpretation of the v4 yard. Nothing here changes a collider,
// touches the score or imports a Worldcraft line as a playground recording.
import {OPEN_YARD} from './open-yard.js';
import {createYardAudio} from './yard-music-audio.js';
import {LONG_OPENING} from './yard-pitch.js';
import {recordExchange} from './yard-recording.js';
export {LONG_OPENING,MAP_ID,PITCHES,createYardRecorder} from './yard-pitch.js';

// The recorder observes pre-step velocity and the actual Havok contact event.
// onResolve and contact return no intervention to the simulation.
export function createYardStudy() {
  const listeners=new Set();
  let audio=null;
  let status={strikes:[],capture:null,recording:null,voice:'heartwood-marimba-dry-v1',live:false,
    playing:false,notice:'',enabled:true,skipped:0};
  function publish(change){
    status={...status,...change};
    for(const listener of listeners)listener();
  }
  const config={
    ...OPEN_YARD, id:'yard-music-v1', title:'Exchange Yard · Resonance',
    defaultSetup:LONG_OPENING, intentions:undefined,
    buildWorld(...args){
      const voice=createYardAudio(publish);
      audio=voice;
      const yard=recordExchange(args,{
        launch(){
          voice.stop();
          publish({strikes:[],capture:null,recording:null,notice:'',live:true,skipped:0});
        },
        strike(strike){
          const played=voice.strike(status.voice,strike);
          publish({strikes:[...status.strikes,strike],skipped:status.skipped+(played?0:1)});
        },
        end(capture,recording,excess){
          if(!capture)voice.stop();
          publish({live:false,capture,recording,strikes:capture?.strikes??[],skipped:capture?status.skipped:0,notice:!capture
            ? excess?'More than 96 strikes. This take was not saved.':'Shot stopped. No take saved.'
            : !capture.strikes.length?'No pitched surface rang. Try a lower line.'
            : !recording?'Only the strike list is available. No complete journey was captured.':status.notice});
        },
      });
      return {...yard,audio:voice,
        onAction(){voice.stop();},
        dispose(){if(audio===voice)audio=null;voice.dispose();yard.dispose();},
      };
    },
  };
  return {config,
    getSnapshot:()=>status,
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    select(voice){if(status.live)return;audio?.stop();publish({voice,notice:''});},
    play(companion,delay){
      if(!status.live&&status.capture?.strikes.length)audio?.replay(status.voice,status.capture,companion,delay);
    },
    stop(){audio?.stop();},
  };
}
