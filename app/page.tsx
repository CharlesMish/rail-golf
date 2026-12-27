import styles from './start.module.css';
import { FirstShot } from './first-shot';

const yards = [
  {
    path: '/courtyard', title: 'Timber Courtyard', image: 'timber-courtyard',
    mode: 'Challenges & Free Play', action: 'Courtyard',
    description: 'Land on the cyan Mill Bell. Unlock bank shots and a run down the lumber stacks.',
  },
  {
    path: '/exchange-yard', title: 'Exchange Yard', image: 'exchange-yard',
    mode: 'Free play', action: 'Exchange',
    description: 'Over the roofs or under the railway? Try to bring the ball back to the tee.',
  },
];

// The entrance uses stills from the actual canvas. Only the chosen destination
// imports a scene, requests WebGL, or opens player storage.
export default function Home() {
  return <main className={styles.start}>
    <div className={styles.wrap}>
      <header className={styles.mast}>
        <div>
          <h1>Rail <span>Golf</span></h1>
          <p>Aim from the rail. See where it lands.</p>
        </div>
        <svg className={styles.arc} aria-hidden="true" viewBox="0 0 440 96" fill="none">
          <path d="M2 84 Q143 -71 274 82 Q333 1 395 82" stroke="currentColor" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round"/>
          <path d="M235 82H430M263 88H288M386 88H426" stroke="currentColor" opacity=".45"/>
          <path d="M410 82V25L437 34L410 43Z" stroke="#ff9559" fill="#ff9559" strokeWidth="2"/>
          <circle cx="274" cy="82" r="4" fill="currentColor"/>
          <circle cx="340" cy="42" r="7.5" fill="#fff8e7"/>
        </svg>
        <FirstShot />
      </header>
      <div className={styles.yards}>
        {yards.map((yard, i) => <a className={styles.yard} key={yard.path} href={yard.path} aria-label={`Play ${yard.title} · ${yard.mode}`} aria-describedby={yard.image}>
          <div className={styles.photo}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already encoded, local gameplay still */}
            <img alt="" src={`/start/${yard.image}.webp`} fetchPriority="high"/>
          </div>
          <div className={styles.copy}>
            <div className={styles.kind}>
              {i === 0 ? <svg viewBox="0 0 20 20"><path d="M5 18V2l12 4-12 4M2 18h7"/></svg> :
                <svg viewBox="0 0 20 20"><path d="M2 16V5h16v11M2 8h16M5 16v-2a5 5 0 0 1 10 0v2M5 5V2m5 3V2m5 3V2"/></svg>}
              {yard.mode}
            </div>
            <h2>{yard.title}</h2>
            <p id={yard.image}>{yard.description}</p>
            <span className={styles.play}><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 1v14l12-7z"/></svg>Play<span className={styles.longLabel}>{yard.action}</span></span>
          </div>
        </a>)}
      </div>
      <a className={styles.music} href="/counterline" aria-label="Open Counterline · Musical workshop" aria-describedby="music-intro">
        <div className={styles.musicPhoto} />
        <div className={styles.musicCopy}>
          <div className={styles.kind}>
            <svg viewBox="0 0 20 20"><path d="M2 8v4M6 4v12M10 1v18M14 6v8M18 8v4"/></svg>
            Musical workshop
          </div>
          <h2>Counterline</h2>
          <p id="music-intro">Turn rebounds into notes. Collect phrases and arrange them into music.</p>
        </div>
        <span className={styles.open}>Open<span className={styles.longLabel}>Counterline</span> <span aria-hidden="true">→</span></span>
      </a>
      <a className={styles.film} href="/counterline/six-lines">
        <span aria-hidden="true">▶</span><b>Six and Three Quarters</b>
        <span>Six shots become a song in Exchange Yard.</span>
        <strong>Watch film · 0:32</strong>
      </a>
      <nav className={styles.visits} aria-label="New places to try">
        <a href="/autumn-court">
          {/* eslint-disable-next-line @next/next/no-img-element -- local in-game capture */}
          <img src="/start/autumn-court.webp" alt=""/>
          <div><span className={styles.kind}>Third yard · audition</span><h2>Autumn Court</h2></div>
          <span aria-hidden="true">→</span>
        </a>
        <div className={styles.resonance}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local in-game capture */}
          <img src="/start/resonance.webp" alt=""/>
          <div>
            <h2>Resonance</h2>
            <div className={styles.routes}>
              <a href="/counterline/resonance" aria-label="Play Exchange Resonance">Exchange</a>
              <a href="/counterline/resonance/timber" aria-label="Play Timber Resonance">Timber</a>
              <a href="/counterline/resonance/autumn" aria-label="Play Autumn Resonance">Autumn</a>
            </div>
          </div>
        </div>
      </nav>
    </div>
  </main>;
}
