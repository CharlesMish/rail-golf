import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Output,
  Mp4OutputFormat,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
} from 'mediabunny';

// Both Film editors supply a time-addressable canvas and a finished mix.
export async function encodeFilm(
  {canvas, draw}: {canvas: HTMLCanvasElement; draw: (t: number) => void},
  buffer: AudioBuffer,
  signal: AbortSignal,
  progress: (percent: number) => void,
) {
  const {width, height} = canvas,
    fps = 30;
  const picture = {width, height, frameRate: fps, bitrate: width * height > 1_000_000 ? 5_600_000 : 4_000_000};
  const sound = {numberOfChannels: 2, sampleRate: buffer.sampleRate, bitrate: 192_000};
  const mp4 = (await canEncodeVideo('avc', picture)) && (await canEncodeAudio('aac', sound));
  const codec = mp4 ? 'avc' : (await canEncodeVideo('vp9', picture)) ? 'vp9' : 'vp8';
  if (!mp4 && (!(await canEncodeVideo(codec, picture)) || !(await canEncodeAudio('opus', sound))))
    throw Error(
      'This browser cannot encode Film with sound. Try desktop Chrome or Edge, or download WAV and your arrangement.',
    );
  signal.throwIfAborted();

  const target = new BufferTarget();
  const output = new Output({
    target,
    format: mp4 ? new Mp4OutputFormat({fastStart: 'in-memory'}) : new WebMOutputFormat(),
  });
  const video = new CanvasSource(canvas, {codec, bitrate: picture.bitrate, keyFrameInterval: 2});
  const audio = new AudioBufferSource({codec: mp4 ? 'aac' : 'opus', bitrate: sound.bitrate});
  output.addVideoTrack(video, {frameRate: fps});
  output.addAudioTrack(audio);
  let stopped = false;
  try {
    await output.start();
    const frames = Math.ceil(buffer.duration * fps);
    async function paint() {
      for (let i = 0; i < frames; i++) {
        signal.throwIfAborted();
        if (stopped) return;
        draw(i / fps);
        await video.add(i / fps, Math.min(1 / fps, buffer.duration - i / fps));
        if (i % 12 === 0) {
          progress(Math.floor((i / frames) * 100));
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      video.close();
    }
    // Feed tracks concurrently so interleaving and encoder backpressure
    // never depend on real time, display refresh or the size of the tab.
    await Promise.all([paint(), audio.add(buffer).then(() => audio.close())]);
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength) throw Error('The encoder did not finish this film.');
    const ext = mp4 ? 'mp4' : 'webm';
    return {blob: new Blob([target.buffer], {type: 'video/' + ext}), ext};
  } catch (error) {
    stopped = true;
    await output.cancel().catch(() => {});
    throw error;
  }
}
