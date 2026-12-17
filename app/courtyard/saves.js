import { readDeliveryBook, DELIVERY_BOOK_KEY, LEGACY_DELIVERY_BOOK_KEY } from '../../lib/delivery-routes.js';
import { normalizeShotLibrary } from '../../lib/shot-library.js';

const dictionary = value => !!value && typeof value === 'object' && !Array.isArray(value);

function validProgress(item) {
  if (!dictionary(item)) return false;
  if (Object.hasOwn(item, 'attempts') && (!Number.isSafeInteger(item.attempts) || item.attempts < 0)) return false;
  if (Object.hasOwn(item, 'bestOutcome') && ![null, 'ace', 'double', 'breach', 'miss', 'oob', 'wet'].includes(item.bestOutcome)) return false;
  return ['perfect', 'cleared', 'hasAce', 'hasBreach'].every(key =>
    !Object.hasOwn(item, key) || typeof item[key] === 'boolean');
}

// The old game accepts partial records for display. Never persist a normalized
// subset over rejected records or a newer tab's work on the next shot.
export function courtyardWriter(cards, progressKey, libraryKey, host = window) {
  const expected = new Map();
  function canRead(key, value) {
    if (!dictionary(value)) return false;
    if (key === DELIVERY_BOOK_KEY || key === LEGACY_DELIVERY_BOOK_KEY) {
      const book = key === DELIVERY_BOOK_KEY ? readDeliveryBook(value, null) : readDeliveryBook(null, value);
      return Object.keys(value).every(id => Object.hasOwn(book, id));
    }
    if (key === progressKey) {
      return Object.entries(value).every(([id, item]) =>
        cards.some(card => card.id === id) && validProgress(item));
    }
    if (key !== libraryKey || value.version !== 1 || !dictionary(value.holes)) return false;
    const restored = normalizeShotLibrary(value, cards);
    return Object.entries(value.holes).every(([id, shelf]) => {
      if (!Object.hasOwn(restored, id) || !dictionary(shelf)) return false;
      return ['recent', 'wins'].every(group =>
        Array.isArray(shelf[group]) && restored[id][group].length === shelf[group].length);
    });
  }
  for (const key of [progressKey, libraryKey, DELIVERY_BOOK_KEY, LEGACY_DELIVERY_BOOK_KEY]) {
    try {
      const raw = host.localStorage.getItem(key);
      if (raw === null || canRead(key, JSON.parse(raw))) expected.set(key, raw);
    } catch { /* Unavailable or malformed data stays untouched. */ }
  }
  const unchanged = key => expected.has(key) && host.localStorage.getItem(key) === expected.get(key);
  return (key, text) => {
    const migrating = key === DELIVERY_BOOK_KEY && expected.get(key) === null;
    if (key === LEGACY_DELIVERY_BOOK_KEY || !unchanged(key) || (migrating && !unchanged(LEGACY_DELIVERY_BOOK_KEY))) {
      throw Error('Saved data are unreadable or changed elsewhere.');
    }
    host.localStorage.setItem(key, text);
    expected.set(key, text);
  };
}
