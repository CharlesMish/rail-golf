'use client';
import Link from 'next/link';
import {useEffect, useMemo, useRef, useState} from 'react';
import {Play, Pause, RotateCcw, Volume2, VolumeX, FileDown, FolderOpen, Film, AudioLines} from 'lucide-react';
import {
  catalog,
  changeYard,
  parseArrangement,
  preset,
  TRAINS,
  trainCollision,
  totalTime,
  VOICES,
  YARDS,
  type Arrangement,
  type Part,
} from '@/lib/sextet-arrangement';
import {loadPrints, createPrint, type Prints} from '@/lib/sextet-film';
import {render} from './render';
import css from './sextets.module.css';

const rounded = (x: number) => Math.round(1000 * x) / 1000;
const balance = (x: number) => (x === 0 ? 'Centre' : Math.abs(x) + (x < 0 ? ' L' : ' R'));
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function Fader({
  label,
  value,
  change,
  min = 0,
  max = 100,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  change: (v: number) => void;
}) {
  return (
    <label className={css.fader}>
      <span>{label}</span>
      <output>{min < 0 ? balance(value) : value + '%'}</output>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
    </label>
  );
}
function Entrance({value, onChange}: {value: number; onChange: (n: number) => void}) {
  const [input, setInput] = useState<string | null>(null);
  return (
    <label>
      Start · seconds
      <input
        type="number"
        aria-label="Start in seconds"
        min={0}
        max={36}
        step={0.001}
        value={input ?? value}
        onBlur={() => setInput(null)}
        onChange={(e) => {
          const s = e.target.value;
          setInput(s);
          if (s !== '' && Number.isFinite(+s) && +s >= 0 && +s <= 36) onChange(rounded(+s));
        }}
      />
    </label>
  );
}
function Track({
  part: p,
  index: i,
  selected,
  select,
  solo,
  toggleSolo,
  change,
}: {
  part: Part;
  index: number;
  selected: boolean;
  select: () => void;
  solo: number | null;
  toggleSolo: () => void;
  change: (value: Partial<Part>) => void;
}) {
  const scene =
    p.world === 'exchange'
      ? p.train === 'off' || !p.trainLevel
        ? p.clock && p.scene
          ? 'Clock'
          : 'No train'
        : TRAINS[p.train]
      : catalog[p.world].name;
  const length = catalog[p.world].duration;
  return (
    <div
      className={css.row}
      data-active={selected}
      data-track={i}
      data-muted={p.muted || !p.level || (solo !== null && solo !== i)}
    >
      <button
        className={css.name}
        aria-label={'Edit part ' + (i + 1) + ' · ' + YARDS[p.world]}
        aria-pressed={selected}
        onClick={select}
      >
        <span>0{i + 1}</span>
        <b>{YARDS[p.world]}</b>
        <small>{scene}</small>
      </button>
      <div className={css.position}>
        <div className={css.rail}>
          <span style={{left: (100 * p.start) / 56.1 + '%', width: (100 * length) / 56.1 + '%'}} />
          <input
            aria-label={'Part ' + (i + 1) + ' entrance'}
            type="range"
            min={0}
            max={36}
            step={0.001}
            value={p.start}
            onFocus={select}
            onPointerDown={select}
            onChange={(e) => change({start: +e.target.value})}
          />
        </div>
        <output>{p.start.toFixed(3)} s</output>
      </div>
      <div className={css.switches}>
        <button
          onClick={() => change({muted: !p.muted})}
          aria-label={'Mute part ' + (i + 1)}
          aria-pressed={p.muted}
          title="Mute in preview and export"
        >
          {p.muted ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          onClick={toggleSolo}
          aria-label={'Solo part ' + (i + 1)}
          aria-pressed={solo === i}
          title="Solo in preview"
        >
          Solo
        </button>
      </div>
    </div>
  );
}

export default function Sextets({opening}: {opening: 'air' | 'night'}) {
  const [piece, setPiece] = useState(() => preset(opening));
  const [selected, setSelected] = useState(0),
    [solo, setSolo] = useState<number | null>(null);
  const [prints, setPrints] = useState<Prints | null>(null),
    [printError, setPrintError] = useState(false),
    [reload, retry] = useState(0);
  const [note, message] = useState(''),
    [busy, setBusy] = useState(''),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0);
  const [volume, setVolume] = useState(80);
  const screen = useRef<HTMLCanvasElement>(null),
    file = useRef<HTMLInputElement>(null);
  const monitor = useRef<GainNode | null>(null),
    ctx = useRef<AudioContext | null>(null);
  const ref = useRef<ReturnType<typeof createPrint> | null>(null);
  const pos = useRef(0),
    task = useRef<AbortController | null>(null);
  const decoded = useRef(new Map<string, Promise<AudioBuffer>>());
  const mix = useRef<{key: string; buffer: AudioBuffer} | null>(null);
  const player = useRef<AudioBufferSourceNode | null>(null),
    frame = useRef(0);
  const {parts, title} = piece,
    part = parts[selected],
    duration = totalTime(parts);
  const empty = parts.every((p) => p.muted || !p.level);
  const shown = useMemo(
    () => (solo === null ? piece : {...piece, parts: piece.parts.map((p, i) => ({...p, muted: i !== solo}))}),
    [piece, solo],
  );
  const saveName =
    title
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'Three-sextets';
  useEffect(() => {
    const cache = decoded.current;
    return () => {
      task.current?.abort();
      cancelAnimationFrame(frame.current);
      player.current?.stop();
      void ctx.current?.close();
      cache.clear();
    };
  }, []);
  useEffect(() => {
    const job = new AbortController();
    loadPrints(job.signal)
      .then((art) => {
        if (!job.signal.aborted) setPrints(art);
      })
      .catch(() => {
        if (!job.signal.aborted) setPrintError(true);
      });
    return () => job.abort();
  }, [reload]);
  useEffect(() => {
    if (!prints || !screen.current) return;
    ref.current = createPrint(screen.current, prints, shown);
    ref.current.draw(pos.current);
  }, [prints, shown]);
  function seek(t: number) {
    pos.current = t;
    setTime(t);
    ref.current?.draw(t);
  }
  function pause() {
    if (player.current) {
      player.current.onended = null;
      player.current.stop();
      player.current.disconnect();
      player.current = null;
    }
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  }
  function stop() {
    pause();
    task.current?.abort();
    task.current = null;
    setBusy('');
    message('');
  }
  function edit(next: Arrangement) {
    stop();
    if (pos.current >= totalTime(next.parts) || pos.current >= duration) seek(0);
    setPiece(next);
  }
  function replace(next: Arrangement) {
    edit(next);
    setSolo(null);
    setSelected(0);
    seek(0);
  }
  function change(update: Partial<Part>, index = selected) {
    edit({...piece, parts: parts.map((p, i) => (i === index ? {...p, ...update} : p))});
  }
  function start(buffer: AudioBuffer, clock: AudioContext) {
    const source = clock.createBufferSource();
    source.buffer = buffer;
    const gain = clock.createGain();
    monitor.current = gain;
    gain.gain.value = volume / 100;
    source.connect(gain).connect(clock.destination);
    player.current = source;
    const from = pos.current >= duration - 0.001 ? 0 : pos.current;
    const origin = clock.currentTime - from;
    source.onended = () => {
      if (source !== player.current) return;
      pause();
      seek(duration);
    };
    const tick = () => {
      if (source !== player.current) return;
      seek(Math.min(duration, clock.currentTime - origin));
      frame.current = requestAnimationFrame(tick);
    };
    source.start(0, from);
    setPlaying(true);
    tick();
  }
  async function run(kind: 'listen' | 'wav' | 'film') {
    stop();
    const job = new AbortController(),
      signal = job.signal;
    task.current = job;
    setBusy('Mixing the three parts…');
    try {
      const listen = kind === 'listen';
      if (listen) {
        ctx.current ??= new AudioContext();
        await ctx.current.resume();
      }
      signal.throwIfAborted();
      const audible = listen ? shown.parts : parts;
      const key = JSON.stringify(audible);
      if (mix.current?.key !== key) {
        const buffer = await render(audible, decoded.current, signal);
        signal.throwIfAborted();
        mix.current = {key, buffer};
      }
      const {buffer} = mix.current;
      if (listen) start(buffer, ctx.current!);
      else if (kind === 'wav') {
        const {chamberBufferToWav} = await import('@/lib/chamber-audio');
        signal.throwIfAborted();
        download(new Blob([new Uint8Array(chamberBufferToWav(buffer))], {type: 'audio/wav'}), saveName + '.wav');
        message('Stereo WAV ready · 48 kHz');
      } else {
        setBusy('Preparing Film…');
        const {encodeFilm} = await import('../encode-film');
        signal.throwIfAborted();
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1350;
        const film = createPrint(canvas, prints!, piece);
        const result = await encodeFilm(film, buffer, signal, (n) => {
          if (!signal.aborted) setBusy('Exporting Film · ' + n + '%');
        });
        signal.throwIfAborted();
        download(result.blob, saveName + '.' + result.ext);
        message('Film ready · ' + result.ext.toUpperCase() + ' with stereo sound');
      }
    } catch (error) {
      if (!signal.aborted) message(error instanceof Error ? error.message : 'Could not prepare this performance.');
    } finally {
      if (task.current === job) {
        task.current = null;
        setBusy('');
      }
    }
  }
  function listenLevel(n: number) {
    setVolume(n);
    if (monitor.current && ctx.current) monitor.current.gain.setTargetAtTime(n / 100, ctx.current.currentTime, 0.01);
  }
  const overlap = trainCollision(parts);
  const advice =
    solo !== null
      ? 'Solo affects playback only. Muted parts stay out of the export.'
      : empty
        ? 'Unmute a part and raise its level to export.'
        : overlap
          ? 'Two copies of the same train overlap. Try Roof Reply or No train for one part.'
          : 'Edits pause playback. Solo and listening volume only affect preview.';
  return (
    <main className={css.page}>
      <div className={css.wrap}>
        <nav>
          <Link prefetch={false} href="/">
            ← Rail Golf
          </Link>
          <a href="/counterline">Counterline</a>
          <a href="/counterline/journeys">Journeys</a>
          <a href="/counterline/six-lines">Six Lines</a>
        </nav>
        <header>
          <div>
            <p className={css.kicker}>Counterline · Arrange &amp; film</p>
            <h1>Three sextets</h1>
          </div>
          <div className={css.choices}>
            <span>Start from</span>
            <button disabled={!!busy} onClick={() => replace(preset('air'))}>
              A Change of Air
            </button>
            <button disabled={!!busy} onClick={() => replace(preset('night'))}>
              Night Service
            </button>
          </div>
        </header>
        <div className={css.grid}>
          <section className={css.preview} aria-label="Film preview">
            <div className={css.screen}>
              <canvas width={864} height={1080} ref={screen} aria-label={'Performance film · ' + title} />
              {!prints && (
                <div className={css.loading}>
                  {printError ? (
                    <button
                      onClick={() => {
                        setPrintError(false);
                        retry((n) => n + 1);
                      }}
                    >
                      Retry loading Film
                    </button>
                  ) : (
                    'Preparing the three yards…'
                  )}
                </div>
              )}
            </div>
            <div className={css.transport}>
              <div className={css.controls}>
                <button
                  className={css.primary}
                  disabled={!!busy || (empty && solo === null)}
                  onClick={() => (playing ? pause() : void run('listen'))}
                >
                  {playing ? <Pause /> : <Play />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  aria-label="Back to start"
                  onClick={() => {
                    pause();
                    seek(0);
                  }}
                >
                  <RotateCcw />
                </button>
                <output>
                  {time.toFixed(1)} / {duration.toFixed(1)} s
                </output>
                <label>
                  {volume ? <Volume2 /> : <VolumeX />}
                  <input
                    aria-label="Listening volume"
                    type="range"
                    min={0}
                    max={100}
                    value={volume}
                    onChange={(e) => listenLevel(+e.target.value)}
                  />
                </label>
              </div>
              <input
                aria-label="Film time"
                type="range"
                step={0.01}
                min={0}
                max={duration}
                value={time}
                onChange={(e) => {
                  pause();
                  seek(+e.target.value);
                }}
              />
            </div>
          </section>
          <section aria-label="Arrangement" className={css.editor}>
            <fieldset disabled={!!busy}>
              <div className={css.saves}>
                <label className={css.title}>
                  Film title
                  <input
                    value={title}
                    maxLength={46}
                    placeholder="Three sextets"
                    onChange={(e) => edit({...piece, title: e.target.value})}
                  />
                </label>
                <button onClick={() => file.current?.click()}>
                  <FolderOpen />
                  Open
                </button>
                <button
                  onClick={() =>
                    download(
                      new Blob([JSON.stringify(piece, null, 2)], {type: 'application/json'}),
                      saveName + '.json',
                    )
                  }
                >
                  <FileDown />
                  Save
                </button>
                <input
                  ref={file}
                  hidden
                  aria-label="Open arrangement"
                  type="file"
                  accept=".json,application/json"
                  onChange={async (e) => {
                    const f = e.currentTarget.files?.[0];
                    e.currentTarget.value = '';
                    if (!f) return;
                    stop();
                    try {
                      if (f.size > 16384) throw Error();
                      replace(parseArrangement(await f.text()));
                      message('Arrangement opened.');
                    } catch {
                      message('Choose a saved three-sextet JSON file. For Exchange Yard Journey files, open Six Lines. Your current mix is unchanged.');
                    }
                  }}
                />
              </div>
              <p className={css.help}>Select a part to edit it. Drag its entrance to stagger the six shots.</p>
              <div className={css.parts}>
                {parts.map((p, i) => (
                  <Track
                    key={i}
                    index={i}
                    part={p}
                    selected={selected === i}
                    solo={solo}
                    select={() => setSelected(i)}
                    change={(v) => change(v, i)}
                    toggleSolo={() => {
                      stop();
                      setSolo(solo === i ? null : i);
                    }}
                  />
                ))}
              </div>
              <div className={css.desk} data-track={selected}>
                <h2>
                  <span>0{selected + 1}</span> {catalog[part.world].name}
                </h2>
                <div className={css.pickers}>
                  <label>
                    Yard
                    <select
                      aria-label="Yard"
                      value={part.world}
                      onChange={(e) =>
                        change(
                          changeYard(
                            part,
                            e.target.value as Part['world'],
                            parts.filter((_, i) => i !== selected),
                          ),
                        )
                      }
                    >
                      {Object.entries(YARDS).map(([key, name]) => (
                        <option key={key} value={key}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Entrance
                    key={selected + '-' + part.world}
                    value={part.start}
                    onChange={(start) => change({start})}
                  />
                </div>
                <div className={css.faders}>
                  <Fader label="Level" value={part.level} change={(level) => change({level})} />
                  <Fader label="Pan" min={-100} value={part.pan} change={(pan) => change({pan})} />
                  <Fader
                    label={part.world === 'exchange' ? 'Station' : part.world === 'timber' ? 'Mill' : 'Wind & chimes'}
                    value={part.scene}
                    max={125}
                    change={(scene) => change({scene})}
                  />
                </div>
                {part.world === 'exchange' && (
                  <>
                    <div className={css.pickers}>
                      <label>
                        Instruments
                        <select
                          aria-label="Instruments"
                          value={part.voice}
                          onChange={(e) => change({voice: e.target.value as Part['voice']})}
                        >
                          {Object.entries(VOICES).map(([key, name]) => (
                            <option key={key} value={key}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Train
                        <select
                          aria-label="Train"
                          value={part.train}
                          onChange={(e) => change({train: e.target.value as Part['train']})}
                        >
                          {Object.entries(TRAINS).map(([key, name]) => (
                            <option key={key} value={key}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className={css.checks}>
                      <Fader
                        label="Train level"
                        max={125}
                        value={part.trainLevel}
                        change={(trainLevel) => change({trainLevel})}
                      />
                      <label>
                        <input
                          type="checkbox"
                          disabled={part.train === 'off'}
                          checked={part.train !== 'off' && part.whistle}
                          onChange={(e) => change({whistle: e.target.checked})}
                        />
                        Whistle
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={part.clock}
                          onChange={(e) => change({clock: e.target.checked})}
                        />
                        Clock
                      </label>
                    </div>
                  </>
                )}
              </div>
            </fieldset>
            <div className={css.actions}>
              <button className={css.primary} disabled={!!busy || !prints || empty} onClick={() => void run('film')}>
                <Film />
                Export Film
              </button>
              <button disabled={!!busy || empty} onClick={() => void run('wav')}>
                <AudioLines />
                Export WAV
              </button>
              {busy && <button onClick={stop}>Cancel</button>}
            </div>
            <p className={css.notice} role="status">
              {busy || note || advice}
            </p>
            <details>
              <summary>How arrangements work</summary>
              <p>
                Each part plays one recorded sextet. Repeat a yard to use its same six shots again. The clock, train
                and instruments belong to each copy. Original shots and your game sound settings stay untouched.
              </p>
              <p>
                Start times run from 0 to 36 seconds. Muting keeps the space of that part. Export uses the full
                timeline, including tails. Film saves as MP4 or WebM depending on browser support.
              </p>
              <p>
                Save downloads a small JSON arrangement. Open it here to edit again. Save before switching pieces or
                leaving this page.
              </p>
            </details>
          </section>
        </div>
      </div>
    </main>
  );
}
