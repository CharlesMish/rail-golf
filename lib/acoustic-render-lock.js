// Browsers cannot abort an OfflineAudioContext already rendering. Reject a
// second job until that context finishes, even after the UI cancels its result.
let running=false;
export async function acousticRenderJob(work){
 if(running)throw Error('An acoustic render is still finishing. Try again shortly; cancelled audio will not play.');
 running=true;try{return await work();}finally{running=false;}
}
