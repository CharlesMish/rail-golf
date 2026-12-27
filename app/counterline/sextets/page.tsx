import Sextets from './sextets';
export const metadata = {title: 'Three sextets · Counterline · Rail Golf'};
export default async function Page({searchParams}: {searchParams: Promise<{piece?: string}>}) {
  return <Sextets opening={(await searchParams).piece === 'night' ? 'night' : 'air'} />;
}
