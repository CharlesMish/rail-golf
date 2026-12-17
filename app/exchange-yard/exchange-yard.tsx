'use client';
import Link from 'next/link';

import { useSyncExternalStore } from 'react';
import { PLACES_ARCHITECTURE_FORMS } from '@/lib/places-architecture';
import { OPEN_YARD } from "@/lib/open-yard";
import SpatialLab from '../lab/spatial-lab';
import styles from '../lab/places-architecture/yard-play.module.css';

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener);
  return () => window.removeEventListener('popstate', listener);
}

function readLayout() {
  return new URL(window.location.href).searchParams.get('layout') === 'forms' ? 'canopy' : 'ramp';
}

// Wait for the URL before starting a scene, so a canopy link never opens a ramp session.
export default function ExchangeYard() {
  const layout = useSyncExternalStore(subscribe, readLayout, () => null);
  if (layout === null) return <main className={styles.shell}>
    <section className={styles.message}>
      <Link href="/" prefetch={false}>← Rail Golf</Link>
      <h1>Opening Exchange Yard…</h1>
    </section>
  </main>;
  const ramp = layout === 'ramp';
  const config = ramp ? OPEN_YARD : PLACES_ARCHITECTURE_FORMS;
  return <SpatialLab key={config.id} config={config} playPresentation="yard" publicYard
    yardVersion={<p>
      <a href={ramp ? '/exchange-yard?layout=forms' : '/exchange-yard'}>
        {ramp ? 'Play the canopy yard without the ramp' : 'Play the yard with the loading ramp'} →
      </a>
      <br />Each yard has its own kept lines.
    </p>}
  />;
}
