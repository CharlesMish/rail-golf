import type {Metadata} from 'next';
import SixLines from './editor';
import Screening from './screening';

const title = 'Six and Three Quarters · Six Lines · Rail Golf';
const description = 'Six shots through Exchange Yard make a 32-second marimba sextet. Watch the ball, hear the rebounds, then remix the shots or record your own.';
const url = 'https://rail-golf.cmish.dev/counterline/six-lines';
const image = {
  url: 'https://rail-golf.cmish.dev/six-lines/platform.jpg',
  width: 1200, height: 626,
  alt: 'Three shots meet on the viaduct, retaining wall and store roof in Exchange Yard.',
};

type Query = {piece?: string; new?: string};
type Props = {searchParams: Promise<Query>};
function editor(q: Query) {
  return q.piece === 'machinery' || q.new === '1';
}
export async function generateMetadata({searchParams}: Props): Promise<Metadata> {
  if (editor(await searchParams)) return {title: 'Six Lines · Exchange Yard · Rail Golf', robots: {index:false}};
  return {
    title, description,
    alternates: {canonical: url},
    openGraph: {type: 'website', title, description, url, images: [image]},
    twitter: {card: 'summary_large_image', title, description, images: [image]},
  };
}
export default async function Page({searchParams}: Props) {
  const q = await searchParams;
  return editor(q) ? <SixLines opening={q.piece === 'machinery'}/> : <Screening/>;
}
