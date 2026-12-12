'use client';
import SpatialLab from '../lab/spatial-lab';
import {AUTUMN_COURT} from '@/lib/autumn-court';
import styles from '../lab/tile-court/court.module.css';

export default function AutumnCourt(){
  return <div className={styles.study}>
    <SpatialLab config={AUTUMN_COURT} playPresentation="yard" publicYard frameLanding
      yardInvitation="Thread the gate or choose Inner crossing for a clear shot at the tower."
      yardVersion={<p>Third world audition · The garden ends at the outer walls and the edge of the approach. The woods and water beyond are scenery. The <a href="/lab/tile-court">original court</a> keeps its own lines.</p>}
    />
  </div>;
}
