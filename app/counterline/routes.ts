import { COLLECTION_REPERTOIRE } from '@/lib/collection-repertoire';

// Keep repertoire membership and instrument identity in the shared catalog.
export const groups = COLLECTION_REPERTOIRE.map(group => ({
  ...group,
  href: group.id === 'featured' ? '/counterline' : `/counterline/${group.id}`,
}));

export function restorePath(worldId: string) {
  return groups.find(group => group.ids.includes(worldId))?.href ?? '/counterline';
}
