'use client';

import {useEffect, useMemo, useRef, useSyncExternalStore} from 'react';
import {matchIntentions, readNotebook, writeNotebook, clearNotebook, notebookKey, type YardIntention} from '@/lib/exchange-yard-intentions';
import styles from './yard-play.module.css';

const CHANGED = 'yard-notebook-change';

export function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener('storage', listener);
  };
}

export function openNotebook(layout: string, intentions: readonly YardIntention[]) {
  // Accessing the localStorage property itself can throw. Keep a working
  // notebook for this visit even in a browser that denies the getter.
  let temporary: string[] | null = null;
  const snapshot = () => {
    if (temporary) return JSON.stringify({noted: temporary, temporary: true});
    try {
      const raw = window.localStorage.getItem(notebookKey(layout));
      if (raw === null) return '{}';
      const value = JSON.parse(raw);
      const noted = readNotebook({getItem: () => raw}, layout, intentions);
      if (value?.layout !== layout || !Array.isArray(value.noted) || value.noted.length !== noted.length) {
        return JSON.stringify({noted, temporary: true});
      }
      return JSON.stringify({noted});
    } catch {
      return '{"temporary":true}';
    }
  };
  const update = (ids: string[], clear = false) => {
    const current = JSON.parse(snapshot());
    const next = clear ? [] : [...new Set<string>([...(current.noted ?? []), ...ids])];
    let saved = false;
    if (!current.temporary) {
      try {
        saved = clear ? clearNotebook(window.localStorage, layout) : writeNotebook(window.localStorage, layout, next);
      } catch { /* Keep this session usable. */ }
    }
    if (!saved) temporary = next;
    window.dispatchEvent(new Event(CHANGED));
  };
  return {snapshot, update};
}

export function YardNotebook({layout,intentions,record}:{layout:string;intentions:readonly YardIntention[];record:unknown}) {
  const notebook = useMemo(() => openNotebook(layout, intentions), [layout, intentions]);
  const raw = useSyncExternalStore(subscribe, notebook.snapshot, () => '{}');
  const {noted = [], temporary} = JSON.parse(raw) as {noted?: string[], temporary?: boolean};
  const current = useMemo(() => matchIntentions(intentions, record), [intentions, record]);
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (handled.current === record) return;
    handled.current = record;
    // Clearing the book while looking at a result must not count that shot twice.
    if (current.some(id => !noted.includes(id))) notebook.update(current);
  }, [current, noted, notebook, record]);
  const label = (id: string) => intentions.find(i => i.id === id)?.label ?? id;
  return <>
    {current.length > 0 && <p className={styles.noted} role="status">This line · {current.map(label).join(' · ')}</p>}
    {temporary && <p className={styles.shelfWarning} role="status">Notebook changes last only until you leave this yard. Earlier saves are untouched.</p>}
    <details>
      <summary>Yard notebook · {noted.length}/{intentions.length}</summary>
      <p>Try one of these ideas or invent your own. There’s no score or time limit.</p>
      <ul className={styles.notebook}>{intentions.map(i => <li key={i.id} data-noted={noted.includes(i.id)}><strong>{noted.includes(i.id)?'✓ ':''}{i.label}</strong><span>{i.invitation}</span></li>)}</ul>
      <button disabled={!noted.length} onClick={() => notebook.update([], true)}>Clear notebook</button>
    </details>
  </>;
}
