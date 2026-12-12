import { MannersGame } from '../../manners-game';

export const metadata = {
  title: 'Free Play · Timber Courtyard · Rail Golf',
  description: 'Shoot from either end of Timber Courtyard. Discover rebounds and keep the lines you like.',
};

export default function FreePlayPage() {
  return <MannersGame courtyard freePlay />;
}
