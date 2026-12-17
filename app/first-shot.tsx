'use client';

import {useRef} from 'react';
import styles from './start.module.css';

export function FirstShot() {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button className={styles.help} onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">
      <span aria-hidden="true">?</span> How to play
    </button>
    <dialog className={styles.guide} ref={dialog} aria-labelledby="guide-title" onClick={event=>{
      if (event.target === event.currentTarget) dialog.current?.close();
    }}>
      <div>
        <h2 id="guide-title">Your first shot</h2>
        <p>Drag the scene to aim, or use the arrow keys. Once you fire, the ball is on its own.</p>
        <h3>Timber Courtyard</h3>
        <p>Hold the orange button or Space to charge. Release to fire. Try to land on the cyan circle under the flag. For open shooting, choose Free Play.</p>
        <h3>Exchange Yard</h3>
        <p>Press Fire to try the opening shot. Watch where it lands, then choose Next shot and change one thing. The notebook has ideas if you want a challenge.</p>
        <h3>Counterline</h3>
        <p>Turn on your sound and press Fire. Hear the same shot in another voice or collect it for the studio.</p>
        <h3>Two more ways to play</h3>
        <p>In Autumn Court, change stations to explore the curved roofs. Choose a yard under Resonance to hear the architecture. Collect a take, then arrange it with Counterline phrases in Journeys.</p>
        <form method="dialog"><button className={styles.play}>Choose where to play</button></form>
      </div>
    </dialog>
  </>;
}
