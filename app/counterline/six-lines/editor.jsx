'use client';
import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import Havok from '@babylonjs/havok';
import {chamberBufferToWav} from '../../../lib/chamber-audio.js';
import {
  voices,
  trains,
  limit,
  readJson,
  importLines,
  format,
  parseCuts,
  colors,
  audible,
  planMachinery,
} from '../../../lib/six-lines.js';
import {sixAndThreeQuarters} from '../../../lib/six-and-three-quarters.js';
import {exchangeShots} from './collection';
import {makeCamera} from './camera.js';
import {film} from './film.js';
import {mix} from './mix.js';
import css from './editor.module.css';

const load = () => Havok();
async function sound(id, signal) {
  const result = await fetch('/scene-audio/' + id + '.mp3', {signal});
  if (!result.ok)
    throw Error(
      id === 'exchange-machinery'
        ? 'Machinery could not load. Turn it off and press Play mix to listen without it.'
        : 'Could not load station audio. Turn down Yard, disable Machinery and select No train to play dry.',
    );
  return result.arrayBuffer();
}
function save(blob, name) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 45000);
}
const letter = (i) => 'ABCDEF'[i];
const display = (t) => t.toFixed(2) + ' s';
function NumberBox({name, value, onChange, min = 0, max = 60, step = 0.001}) {
  // Keep exact 120 Hz starts in the mix. Round only the resting display.
  const [editing, setEditing] = useState(false);
  return (
    <input
      aria-label={name}
      type="number"
      step={step}
      min={min}
      max={max}
      value={editing || value === '' ? value : Number(value.toFixed(3))}
      onFocus={() => setEditing(true)}
      onChange={(e) => onChange(e.target.value === '' ? '' : Math.min(max, Math.max(min, +e.target.value)))}
      onBlur={() => {
        setEditing(false);
        if (value === '') onChange(0);
      }}
    />
  );
}
function Pick({name, choices, value, onChange}) {
  return (
    <select aria-label={name} value={value} onChange={(e) => onChange(e.target.value)}>
      {Object.entries(choices).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}
export default function SixLines({opening = false} = {}) {
  const [session, setSession] = useState(null),
    [shots, setShots] = useState([]),
    [chosen, setChosen] = useState([]),
    [ready, setReady] = useState(false),
    [progress, setProgress] = useState('Opening Six Lines…'),
    [notice, setNotice] = useState(''),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [duration, setDuration] = useState(0),
    [pin, setPin] = useState(-1),
    [camera, setCamera] = useState(false),
    [solo, setSolo] = useState(-1);
  const picker = useRef(null),
    video = useRef(null),
    audio = useRef(null),
    open = useRef(null),
    add = useRef(null),
    runtime = useRef(null);
  const lines = session?.lines ?? [],
    busy = !!progress;
  const name = session?.title.trim().replace(/[^a-z0-9_-]+/gi, '-') || 'Six-Lines';
  const n = lines.reduce((a, l) => a + l.source.take.strikes.length, 0);
  const error = (e) => setNotice(e.message || 'Unable to finish this action.');
  function stop() {
    audio.current?.pause();
  }
  function paint(t, focus = pin) {
    const view = runtime.current?.view;
    if (view) {
      view.draw(t, focus);
      setTime(t);
    }
  }
  function seek(t) {
    const at = Math.max(0, Math.min(duration, t));
    audio.current.currentTime = at;
    paint(at);
  }
  function update(s, newSolo = solo) {
    stop();
    runtime.current.edited = true;
    setSession(s);
    setReady(false);
    setSolo(newSolo);
    setNotice('Press Play mix to hear your edits. Save session to keep them.');
  }
  function part(i, values) {
    update({...session, lines: lines.map((l, j) => (i === j ? {...l, ...values} : l))});
  }
  async function render(s, focus, only, play = false) {
    const r = runtime.current,
      signal = r.abort.signal;
    const selected =
      only >= 0
        ? {
            ...s,
            train: 'off',
            machinery: false,
            scene: 0,
            cuts: '',
            lines: s.lines.map((l, i) => ({
              ...l,
              muted: i !== only,
              start: 0,
              level: i === only ? l.level || 80 : l.level,
            })),
          }
        : s;
    parseCuts(selected.cuts, selected.lines.length);
    setProgress('Rendering the mix…');
    const replies = planMachinery(selected);
    const buffer = await mix(selected, signal, sound, replies);
    signal.throwIfAborted();
    const view = film(video.current, selected, buffer.duration, r.camera, replies);
    const blob = new Blob([chamberBufferToWav(buffer)], {type: 'audio/wav'});
    const previous = r.url;
    const a = audio.current;
    a.src = r.url = URL.createObjectURL(blob);
    if (previous) URL.revokeObjectURL(previous);
    r.view = view;
    r.buffer = buffer;
    r.blob = blob;
    setTime(0);
    setDuration(buffer.duration);
    setReady(true);
    setPin(focus);
    setSolo(only);
    view.draw(0, focus);
    setNotice(
      only >= 0
        ? 'Solo · ' + letter(only) + ' from launch, with the station sounds off.'
        : r.camera
          ? 'Ready · choose a camera or select a note below to jump to a hit.'
          : 'Map view · enable WebGL to follow a ball in 3D.',
    );
    if (play) await a.play().catch(() => setNotice('Mix ready. Press Play mix to start.'));
  }
  async function work(fn) {
    const r = runtime.current;
    if (!r || r.running) return;
    stop();
    r.running = true;
    r.abort = new AbortController();
    try {
      await fn(r);
    } catch (e) {
      if (r === runtime.current) error(e);
    } finally {
      r.running = false;
      if (r === runtime.current) setProgress('');
    }
  }
  async function read(r, files, append = false) {
    setProgress('Checking the recorded flights…');
    const signal = r.abort.signal;
    r.havok ??= await load();
    signal.throwIfAborted();
    const data = files ? await importLines(files, r.havok, append ? lines.length : 0) : await sixAndThreeQuarters(r.havok, signal);
    signal.throwIfAborted();
    if (append && files[0].data.format === format)
      throw Error('Use Open files to replace the whole session.');
    const next = append ? {...session, lines: [...lines, ...data.lines]} : data;
    if (!r.camera && !r.tried) {
      r.tried = true;
      try {
        const rig = await makeCamera(r.havok);
        if (signal.aborted) {
          rig.dispose();
          return;
        }
        r.camera = rig;
        setCamera(true);
      } catch {
        r.camera = null;
      }
    }
    signal.throwIfAborted();
    if (!next.lines.some(audible)) {
      update(next, -1);
      setPin(-1);
      setNotice('Loaded with all lines silent. Unmute a line and press Play mix.');
      return;
    }
    await render(next, -1, -1);
    setSession(next);
    r.edited = append;
  }
  function leave(e) {
    if (runtime.current?.edited && !window.confirm('Leave this arrangement? Unsaved edits will be lost. Choose Cancel to stay and save your session.')) {
      e.preventDefault();
    }
  }
  function chooseShots() {
    void work(async (r) => {
      setProgress('Finding Exchange shots on this device…');
      const options = await exchangeShots();
      r.abort.signal.throwIfAborted();
      setShots(options);
      setChosen([]);
      picker.current.showModal();
    });
  }
  function useChosen() {
    picker.current.close();
    void work(r => read(r, chosen.map(row => row.file()), Boolean(session)));
  }
  async function fromYard(r, id) {
    setProgress('Opening your Exchange shot…');
    const shot = (await exchangeShots()).find(row => row.id === id);
    r.abort.signal.throwIfAborted();
    if (!shot) throw Error('This shot is unavailable on this device. Open a downloaded Journey or record a new shot.');
    await read(r, [shot.file()]);
  }
  useEffect(() => {
    const r = {abort: new AbortController()};
    runtime.current = r;
    const id = new URLSearchParams(window.location.hash.slice(1)).get('take');
    if (opening) void work((a) => read(a, null));
    else if (id) void work(a => fromYard(a,id));
    else {
      // Do not offer file selection or the example until the editor can handle clicks.
      const id = requestAnimationFrame(() => setProgress(''));
      r.abort.signal.addEventListener('abort', () => cancelAnimationFrame(id), {once: true});
    }
    return () => {
      r.abort.abort();
      r.camera?.dispose();
      if (r.url) URL.revokeObjectURL(r.url);
      runtime.current = null;
    };
    // The embedded opening is loaded once, never over later edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!playing || !ready) return;
    let request;
    function tick() {
      const a = audio.current;
      if (a && !a.paused) {
        runtime.current.view.draw(a.currentTime, pin);
        setTime(a.currentTime);
        request = requestAnimationFrame(tick);
      }
    }
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [playing, pin, ready]);
  async function filesChanged(e, append = false) {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    if (!append && runtime.current.edited && !window.confirm('Replace your unsaved edits with the selected files?')) return;
    await work(async (r) => {
      if (files.length + (append ? lines.length : 0) > 6)
        throw Error('Six lines fit here. Choose fewer files or open a new session.');
      if (files.reduce((a, f) => a + f.size, 0) > limit)
        throw Error('These files exceed the Six Lines size limit.');
      const data = await Promise.all(
        files.map(async (f) => ({data: readJson(await f.text()), name: f.name})),
      );
      await read(r, data, append);
    });
  }
  function play() {
    if (playing) {
      stop();
      return;
    }
    if (!ready) {
      void work(() => render(session, pin, solo, true));
      return;
    }
    audio.current.play().catch(error);
  }
  function focus(i) {
    setPin(i);
    if (ready) paint(audio.current.currentTime, i);
  }
  function audition(i) {
    const only = i === solo ? -1 : i;
    // Keep the editor reachable if the underlying mix has become silent
    // or the user was still entering camera cuts when they pressed Solo.
    if (only < 0) {
      setPin(-1);
      setSolo(-1);
      setReady(false);
    }
    void work(() => render(session, only, only, true));
  }
  function saveSession() {
    try {
      parseCuts(session.cuts, lines.length);
      save(new Blob([JSON.stringify(session)], {type: 'application/json'}), name + '.json');
      runtime.current.edited = false;
    } catch (e) {
      error(e);
    }
  }
  async function movie() {
    await work(async (r) => {
      setProgress('Preparing Film…');
      const {encodeFilm} = await import('../encode-film');
      try {
        const {blob, ext} = await encodeFilm(
          {canvas: video.current, draw: (t) => r.view.draw(t, pin)},
          r.buffer,
          r.abort.signal,
          (x) => setProgress('Exporting Film · ' + x + '%'),
        );
        save(blob, name + '.' + ext);
        setNotice('Film exported with the current camera and mix.');
      } finally {
        if (runtime.current === r) paint(audio.current.currentTime);
      }
    });
  }
  const mixReady = ready && !busy && solo < 0;
  return (
    <main className={css.shell}>
      <header>
        <div>
          <small>RAIL GOLF　 /　 COUNTERLINE</small>
          <h1>
            Six Lines <i>· Exchange Yard</i>
          </h1>
        </div>
        <nav>
          <a href="/counterline/six-lines" onClick={leave}>Watch the film</a>
          {session && <a href="/counterline/six-lines?new=1" onClick={leave} className={css.new}><span aria-hidden="true">＋</span> New arrangement</a>}
          {session && <button disabled={busy} onClick={() => open.current.click()}>Open files</button>}
          <input hidden ref={open} type="file" multiple accept=".json" onChange={(e) => filesChanged(e)} />
          <input
            hidden
            ref={add}
            type="file"
            multiple
            accept=".json"
            onChange={(e) => filesChanged(e, true)}
          />
          {session && <button disabled={busy} onClick={saveSession}>Save session</button>}
        </nav>
      </header>
      <dialog ref={picker} className={css.picker} aria-labelledby="choose">
        <h2 id="choose">Your Exchange shots</h2>
        {!shots.length ? <p>No collected shots here yet. In Exchange Yard, fire a shot and choose Collect journey when it lands.</p> :
          <p>Choose up to {6 - lines.length} in the order you want them to enter.</p>}
        <div className={css.options}>
          {shots.map(row => {
            const selected = chosen.includes(row);
            return <button key={row.id} aria-pressed={selected}
              disabled={!selected && chosen.length >= 6 - lines.length}
              onClick={() => setChosen(selected ? chosen.filter(item => item !== row) : [...chosen, row])}>
                <span>{selected ? letter(lines.length + chosen.indexOf(row)) : '＋'}　{row.name}</span>
                <span>{row.notes} notes · {row.seconds.toFixed(1)} s</span>
              </button>;
          })}
        </div>
        <nav>
          <button onClick={() => picker.current.close()}>Cancel</button>
          {shots.length ? <button className={css.primary} disabled={!chosen.length} onClick={useChosen}>Add to mix</button> :
            <a href="/counterline/resonance?line=platform" onClick={leave}>Record a shot</a>}
        </nav>
      </dialog>
      <div className={session ? css.grid : css.start}>
        <section className={css.stage}>
          <canvas
            width="1440"
            height="900"
            ref={video}
            hidden={!session}
            aria-label="Ball camera, Exchange Yard map and timed notes for each line"
          />
          {!session && (
            <article>
              {busy ? <h2>{opening ? 'Six and Three Quarters' : 'Opening Six Lines'}</h2> : <>
                <small>EXCHANGE YARD</small>
                <h2>New arrangement</h2>
                <p>Start with one shot. Add up to five more, choose their instruments and timing, then export a film.</p>
                <nav>
                  <button className={css.primary} onClick={chooseShots}>Choose collected shots</button>
                  <button onClick={() => open.current.click()}>Open files</button>
                </nav>
                <p>Open a saved Six Lines session or up to six Exchange Journey files. Your files stay on this device.</p>
                <hr className={css.rule}/>
                <h2>Need a first shot?</h2>
                <p>Try the marimba line from the film. Press Fire, then choose Collect journey and Arrange in Six Lines.</p>
                <nav>
                  <a href="/counterline/resonance?line=platform">Record a shot →</a>
                  <button onClick={() => work((r) => read(r, null))}>Load the sextet</button>
                </nav>
              </>}
            </article>
          )}
          <audio
            ref={audio}
            onPlaying={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              setPlaying(false);
              paint(duration);
            }}
          />
          {session && (
            <>
              <section className={css.transport}>
                <button disabled={busy} onClick={play} className={css.primary}>
                  {playing ? 'Pause' : solo >= 0 ? 'Play solo' : 'Play mix'}
                </button>
                <button disabled={busy || !ready} onClick={() => seek(0)} aria-label="Rewind">
                  ↺
                </button>
                <input
                  type="range"
                  aria-label="Seek"
                  min={0}
                  max={duration}
                  step=".001"
                  value={time}
                  disabled={!ready || busy}
                  onChange={(e) => seek(+e.target.value)}
                />
                <output>
                  {time.toFixed(2)} / {duration.toFixed(2)}
                </output>
              </section>
              <nav>
                <label>
                  Camera{' '}
                  <select
                    aria-label="Camera"
                    value={pin}
                    disabled={busy || !camera || solo >= 0}
                    onChange={(e) => focus(+e.target.value)}
                  >
                    <option value={-1}>{camera ? 'Director' : 'Map only'}</option>
                    {camera && <option value={-2}>Map only</option>}
                    {lines.map((l, i) => (
                      <option value={i} key={i}>
                        Follow {letter(i)}
                      </option>
                    ))}
                  </select>
                </label>
                {solo >= 0 ? (
                  <button disabled={busy} onClick={() => audition(solo)}>
                    Return to mix
                  </button>
                ) : (
                  <>
                    <button disabled={!mixReady} onClick={() => save(runtime.current.blob, name + '.wav')}>
                      Export WAV
                    </button>
                    <button disabled={!mixReady} onClick={movie}>
                      Export Film
                    </button>
                  </>
                )}
              </nav>
            </>
          )}
          <p role="status">{progress || notice}</p>
          {progress.startsWith('Exporting') && (
            <button onClick={() => runtime.current.abort.abort()}>Cancel Film</button>
          )}
          {session && (
            <fieldset disabled={busy || solo >= 0}>
              <div className={css.machinery}>
                <label>
                  <input
                    type="checkbox"
                    checked={session.machinery}
                    onChange={(e) => update({...session, machinery: e.target.checked})}
                  />
                  Machinery
                </label>
                <input
                  type="range"
                  aria-label="Machinery level"
                  min={0}
                  max={100}
                  step={1}
                  value={session.machineryLevel}
                  disabled={!session.machinery}
                  onChange={(e) => update({...session, machineryLevel: Number(e.target.value)})}
                />
                <output>{session.machineryLevel}%</output>
              </div>
              <p>
                Knocks follow the rebounds. The first audible line leads. Play the mix after edits to update
                the film and audio.
              </p>
              <div className={css.fields}>
                <label>
                  Film title
                  <input
                    maxLength={48}
                    value={session.title}
                    onChange={(e) => update({...session, title: e.target.value})}
                  />
                </label>
                <label>
                  Camera cuts
                  <input
                    maxLength={350}
                    placeholder="Automatic"
                    value={session.cuts}
                    onChange={(e) => update({...session, cuts: e.target.value})}
                  />
                </label>
              </div>
              <p>
                Enter a letter and time for each cut, like C 0, A 9.3. Clear for automatic cuts. Follow locks
                the camera for playback and Film.
              </p>
            </fieldset>
          )}
        </section>
        {session && (
          <section className={css.panel}>
            <div className={css.heading}>
              <h2>
                {lines.length} {lines.length === 1 ? 'shot' : 'shots'} · {n} {n === 1 ? 'note' : 'notes'}
              </h2>
              {lines.length < 6 && <button disabled={busy || solo >= 0} onClick={chooseShots}>Collected shots</button>}
              {lines.length < 6 && <button disabled={busy || solo >= 0} onClick={() => add.current.click()}>Add files</button>}
            </div>
            <fieldset disabled={busy}>
              {lines.map((l, i) => (
                <div key={i} className={css.line} style={{'--tone': colors[i]}}>
                  <div className={css.heading}>
                    <b>{letter(i)}</b>
                    <strong title={l.name}>{l.name}</strong>
                    <button
                      aria-label={'Solo ' + letter(i)}
                      aria-pressed={solo === i}
                      onClick={() => audition(i)}
                    >
                      {solo === i ? 'Mix' : 'Solo'}
                    </button>
                    <button
                      disabled={solo >= 0}
                      aria-label={'Mute ' + letter(i)}
                      aria-pressed={l.muted}
                      onClick={() => part(i, {muted: !l.muted})}
                    >
                      {l.muted ? 'Muted' : 'Mute'}
                    </button>
                    {lines.length > 1 && (
                      <button
                        disabled={solo >= 0}
                        aria-label={'Remove ' + letter(i)}
                        onClick={() => {
                          setPin(-1);
                          update({...session, lines: lines.filter((_, j) => i !== j), cuts: ''});
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <fieldset disabled={solo >= 0} className={css.knobs}>
                    <label>
                      Voice
                      <Pick
                        name={'Voice ' + letter(i)}
                        choices={voices}
                        value={l.voice}
                        onChange={(voice) => part(i, {voice})}
                      />
                    </label>
                    <label>
                      Start (s)
                      <NumberBox
                        name={'Start ' + letter(i)}
                        value={l.start}
                        onChange={(start) => part(i, {start})}
                      />
                    </label>
                    <label>
                      Level
                      <NumberBox
                        step={1}
                        max={100}
                        name={'Level ' + letter(i)}
                        value={l.level}
                        onChange={(level) => part(i, {level})}
                      />
                    </label>
                    <label>
                      Pan
                      <NumberBox
                        step={1}
                        min={-100}
                        max={100}
                        name={'Pan ' + letter(i)}
                        value={l.pan}
                        onChange={(pan) => part(i, {pan})}
                      />
                    </label>
                  </fieldset>
                  <details>
                    <summary>
                      {l.source.take.strikes.length} notes · {display(l.source.take.elapsed)} · View hits
                    </summary>
                    <p>
                      <button
                        disabled={busy}
                        onClick={() =>
                          save(
                            new Blob([JSON.stringify(l.source)], {type: 'application/json'}),
                            letter(i) + '-Journey.json',
                          )
                        }
                      >
                        Save this Journey
                      </button>
                      Rail {l.source.take.setup.railIndex + 1} · yaw {l.source.take.setup.yaw.toFixed(2)}° ·
                      elevation {l.source.take.setup.elevation.toFixed(2)}° ·{' '}
                      {Math.round(100 * l.source.take.setup.charge)}% power
                    </p>
                    {l.source.take.strikes.map((s, j) => (
                      <button
                        key={j}
                        disabled={!ready || (solo >= 0 && i !== solo)}
                        onClick={() => {
                          if (camera) focus(i);
                          seek((solo >= 0 ? 0 : l.start) + s.time - 0.1);
                        }}
                      >
                        {s.time.toFixed(3)} s　{s.note}　{s.piece.replaceAll('-', ' ')}
                      </button>
                    ))}
                  </details>
                </div>
              ))}
            </fieldset>
            <fieldset disabled={busy || solo >= 0} className={css.knobs}>
              <label>
                Train
                <Pick
                  name="Train"
                  choices={trains}
                  value={session.train}
                  onChange={(train) => update({...session, train})}
                />
              </label>
              {['arrival', 'rail', 'scene'].map((k, i) => (
                <label key={k}>
                  {['Start (s)', 'Train %', 'Yard %'][i]}
                  <NumberBox
                    name={k}
                    value={session[k]}
                    step={i ? 1 : 0.001}
                    max={i ? 100 : 60}
                    onChange={(v) => update({...session, [k]: v})}
                  />
                </label>
              ))}
            </fieldset>
            <p>
              Solo plays one shot from launch. Hit times are relative to that launch. Yard controls the
              station clock and gear impacts. Machinery has its own level. One train serves the whole mix.
            </p>
          </section>
        )}
      </div>
      <footer>
        {session && 'Save session keeps your editable shots and mix. '}<a href="/counterline/journeys" onClick={leave}>Journey Studio</a> · <Link href="/" prefetch={false} onClick={leave}>Rail Golf</Link>
      </footer>
    </main>
  );
}
