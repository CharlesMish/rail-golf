// RAIL_URL=https://… node scripts/release/six-lines-cues.mjs
// Playwright and a Chromium build with H.264 support come from the review environment.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright');
const url = new URL('/counterline/six-lines', process.env.RAIL_URL || 'http://localhost:3000');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  ...(process.env.REVIEW_PROXY ? {proxy: {server: process.env.REVIEW_PROXY}} : {}),
});

async function check(width, first, second) {
  const page = await browser.newPage({viewport: {width, height: 840}, hasTouch: width < 600});
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url.href, {waitUntil: 'networkidle'});
  const video = page.locator('video');
  const names = {0:'The opening', 6:'Three at once', 22:'The yard answers'};
  async function cue(t) {
    // Record the FIRST settled seek and playback. Waiting for currentTime >= t
    // would pass even if the film restarted and eventually reached that point.
    await video.evaluate(v => {
      v.progressCheck = {};
      for (const type of ['playing','seeked']) {
        v.addEventListener(type, () => {v.progressCheck[type] = v.currentTime}, {once:true});
      }
    });
    const button = page.getByRole('button', {name:names[t]});
    if (width < 600) await button.tap();
    else await button.click();
    await page.waitForFunction(() => {
      const v = document.querySelector('video');
      return v.progressCheck.playing !== undefined && !v.paused && !v.seeking;
    });
    const result = await video.evaluate(v => v.progressCheck);
    console.log(width, names[t], result);
    assert.ok(Math.abs(result.playing - t) < 0.35, 'Playback started at the wrong time');
    if (t) assert.ok(Math.abs(result.seeked - t) < 0.15, 'Seek landed at the wrong time');
    await page.waitForFunction(time => document.querySelector('video').currentTime > time + 0.1, t);
  }
  assert.equal(await video.evaluate(v => v.paused), true);
  if (width < 600) {
    await page.getByRole('button', {name:'Play film'}).tap();
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0.2);
  }
  await cue(first);
  await video.evaluate(v => v.pause());
  await cue(second);
  await video.evaluate(v => {v.currentTime = v.duration - 0.25});
  await page.waitForFunction(() => document.querySelector('video').ended);
  await cue(first);
  await cue(0);
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await check(1280, 22, 6);
  await check(390, 6, 22);
} finally {
  await browser.close();
}
