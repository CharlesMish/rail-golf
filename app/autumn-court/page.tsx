'use client';
import SpatialLab from '../lab/spatial-lab';
import {AUTUMN_V3} from '@/lib/autumn-v3';
import styles from '../lab/tile-court/court.module.css';

export default function AutumnCourt(){
  return <div className={styles.study}>
    <SpatialLab config={AUTUMN_V3} playPresentation="yard" publicYard frameLanding
      yardInvitation="Thread the gate or choose Inner crossing to sweep from tower to gallery."
      yardVersion={<p>The woods and water beyond the garden are scenery. <a href="/autumn-court/original">Open the earlier court and its saved lines →</a></p>}
    />
  </div>;
}
