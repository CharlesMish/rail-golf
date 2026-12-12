'use client';
import SpatialLab from '../spatial-lab';
import {TILE_COURT} from '@/lib/tile-court';
import styles from './court.module.css';

export default function AutumnCourt(){
  return <div className={styles.study}>
    <SpatialLab config={TILE_COURT} playPresentation="yard" publicYard frameLanding
      yardInvitation="Thread the gate or clear the wall. Drag to aim higher for the tiles."
      yardVersion={<p>Autumn Court is an independent architectural study. The three tiers can each return a shot, but one roof doesn’t guarantee the next. Kept lines stay here.</p>}
    />
  </div>;
}
