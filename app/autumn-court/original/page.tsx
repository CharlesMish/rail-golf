'use client';
import SpatialLab from '../../lab/spatial-lab';
import {AUTUMN_COURT} from '@/lib/autumn-court';
import styles from '../../lab/tile-court/court.module.css';

export default function AutumnCourt(){
  return <div className={styles.study}>
    <SpatialLab config={AUTUMN_COURT} playPresentation="yard" publicYard frameLanding
      yardInvitation="Thread the gate or choose Inner crossing for a clear shot at the tower."
      yardVersion={<p>This is the earlier court, including its original saved lines. <a href="/autumn-court">Visit the new Autumn Court →</a></p>}
    />
  </div>;
}
