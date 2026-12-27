import SixLines from './editor';
export const metadata = {title: 'Six Lines · Counterline · Rail Golf'};
export default async function Page({searchParams}: {searchParams: Promise<{piece?: string}>}) {
  return <SixLines opening={(await searchParams).piece === 'machinery'} />;
}
