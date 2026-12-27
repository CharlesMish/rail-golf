'use client';
import Link from 'next/link';

import {useRef, useState} from 'react';
import css from './screening.module.css';

const moments = [
  [0, '0:00', 'The opening', 'Follow the colored dots. Each one marks a note played when a ball strikes the yard.'],
  [5.55, '0:06', 'Three at once', 'Watch the three panels. At 6.75 seconds, the deck, wall and roof sound one chord.'],
  [21.85, '0:22', 'The yard answers', 'Listen between the marimba notes. Wooden knocks follow the ball as its bounces get shorter.'],
] as const;
const film = '/six-lines/six-and-three-quarters.mp4';

export default function Screening() {
  const player = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState('');
  const [fallback, setFallback] = useState('');
  async function copy() {
    const link = new URL('/counterline/six-lines', window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setCopied('Link copied');
      setTimeout(() => setCopied(''), 2400);
    } catch {
      setFallback(link);
    }
  }
  async function play(at?: number) {
    const v = player.current;
    if (!v) return;
    if (at === undefined && !v.paused) {
      v.pause();
      return;
    }
    if (at !== undefined) v.currentTime = at;
    if (v.getBoundingClientRect().top < 0 || v.getBoundingClientRect().bottom > window.innerHeight)
      v.scrollIntoView({block:'center'});
    try {
      await v.play();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setError(true);
    }
  }
  return <main className={css.page}>
    <div className={css.wrap}>
      <header>
        <Link href="/" prefetch={false} className={css.brand}>Rail <i>Golf</i></Link>
        <span>Six Lines</span>
        <nav aria-label="Six Lines">
          <button type="button" onClick={copy} aria-live="polite">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2"/></svg>
            {copied || 'Copy film link'}
          </button>
          <a href="/counterline/six-lines?new=1"><b aria-hidden="true">＋</b> New arrangement</a>
        </nav>
      </header>
      {fallback && <label className={css.fallback}>Copy this film link <input readOnly value={fallback} onFocus={e => e.target.select()}/></label>}
      <section className={css.feature}>
        <div className={css.title}>
          <small>Exchange Yard　/　Film 01</small>
          <h1>Six and Three <i>Quarters</i></h1>
          <p>Six golf shots become a sextet. The ball plays the marimba, a freight train blows its whistle, and the station knocks back.</p>
        </div>
        <div className={css.screen}>
          <video ref={player} preload="none" playsInline controls width="1440" height="900"
            poster="/six-lines/three-lines.jpg" aria-label="Six and Three Quarters, a 32-second instrumental film"
            onPlaying={() => {setPlaying(true);setEnded(false);setError(false)}}
            onPause={() => setPlaying(false)} onEnded={() => {setPlaying(false);setEnded(true)}} onError={() => setError(true)}>
            <source src={film} type="video/mp4"/>
            <track kind="captions" label="English" srcLang="en" src="/six-lines/listen.vtt"/>
            <a href={film}>Open the film</a>
          </video>
          {error && <p role="alert">Having trouble playing? <a href={film}>Open the MP4</a> or try the remix.</p>}
        </div>
        <div className={css.actions}>
          <button onClick={() => play()}><svg viewBox="0 0 16 16" aria-hidden="true"><path d={playing ? 'M2 1h4v14H2zM10 1h4v14h-4z' : 'M2 1v14l13-7z'}/></svg>{playing?'Pause':ended?'Replay':'Play film'}<time>0:32</time></button>
          <a href="/counterline/six-lines?piece=machinery">Remix these shots <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <section className={css.guide} aria-label="Jump to a moment in the film">
        {moments.map(([seconds,clock,title,blurb])=>
          <button key={clock} onClick={()=>play(seconds)}>
            <time><span aria-hidden="true">▶ </span>{clock}</time>
            <strong>{title}</strong>
            <span>{blurb}</span>
          </button>
        )}
      </section>
      <footer>
        <div><strong>Try the marimba shot</strong><p>The launcher is already aimed. Press Fire, then collect the journey to start your own piece.</p></div>
        <a href="/counterline/resonance?line=platform">Play Exchange Yard <span aria-hidden="true">→</span></a>
      </footer>
    </div>
  </main>;
}
