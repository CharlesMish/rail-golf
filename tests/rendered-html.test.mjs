import assert from "node:assert/strict";
import test from "node:test";

test("serves the Rail Golf experience and metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );

  assert.equal(response.status, 200);
  const entrance = await response.text();
  assert.match(entrance, /<title>Rail Golf<\/title>/i);
  assert.match(entrance, /Play trick shots in Timber Courtyard/);
  assert.doesNotMatch(entrance, /Starter Project|codex-preview|ADDRESS LAB|Diverter Floor|SHOOT SWITCH/);
  assert.doesNotMatch(entrance, /<canvas|\.wasm|manners-game-|webAudio|\/lab\/|Loading Havok/i);
  for (const href of ['/courtyard','/exchange-yard','/counterline','/autumn-court','/counterline/resonance','/counterline/resonance/timber','/counterline/resonance/autumn']) {
    assert.ok(entrance.includes('href="' + href + '"'), href);
  }
  for (const path of ['/autumn-court','/counterline/resonance','/counterline/resonance/timber','/counterline/resonance/autumn','/autumn-court/original','/counterline/resonance/listen','/counterline/journeys','/counterline/sextets','/courtyard/free-play','/exchange-yard','/exchange-yard?layout=forms','/counterline','/counterline/explore','/counterline/variants','/counterline/studies','/counterline/studio','/counterline/audition']) {
    const page = await worker.fetch(new Request('http://localhost'+path,{headers:{accept:'text/html'}}),
      {ASSETS:{fetch:async()=>new Response('Not found',{status:404})}},
      {waitUntil(){},passThroughOnException(){}});
    assert.equal(page.status,200,path);
    const view=await page.text();
    assert.match(view,/href="\/"/,path);
    assert.doesNotMatch(view,/href="\/lab\//,path);
    if(path==='/courtyard/free-play'){
      assert.match(view,/Free Play stations/);
      assert.match(view,/Lumber Walk/);
      assert.match(view,/href="\/courtyard"/);
      assert.doesNotMatch(view,/Kicker Pallet|Winning lines|LOCKED|Linecraft|LAND HERE/);
    } else if(path.startsWith('/autumn-court'))assert.match(view,/Autumn Court/);
    else if(path==='/counterline/resonance')assert.match(view,/Exchange Yard · Resonance/);
    else if(path==='/counterline/resonance/autumn')assert.match(view,/Autumn Court · Resonance/);
    else if(path==='/counterline/resonance/timber')assert.match(view,/Free Play stations/);
    else if(path==='/counterline/resonance/listen')assert.match(view,/One line, four voices/);
    else if(path==='/counterline/journeys')assert.match(view,/href="\/counterline\/sextets"/);
    else if(path==='/counterline/sextets'){
      for(const feature of ['Three sextets','A Change of Air','Night Service','Export Film','Export WAV'])assert.ok(view.includes(feature));
    }
    else assert.match(view,path.startsWith('/counterline')?/Counterline/:/Exchange Yard/,path);
  }
  const lab = await worker.fetch(
    new Request("http://localhost/lab/diverter", {headers:{accept:"text/html"}}),
    {ASSETS:{fetch:async()=>new Response("Not found",{status:404})}},
    {waitUntil(){},passThroughOnException(){}},
  );
  assert.equal(lab.status,200);
  const labHtml=await lab.text();
  assert.match(labHtml,/Diverter Floor/);assert.match(labHtml,/Reset Card/);
  assert.match(labHtml,/SHOOT SWITCH/);assert.match(labHtml,/Recall restores the recorded starting state/);
  assert.doesNotMatch(labHtml,/Across the Yard|Switchback Gallery|Lumber Cascade/);
  const practice = await worker.fetch(
    new Request("http://localhost/practice", {headers:{accept:"text/html"}}),
    {ASSETS:{fetch:async()=>new Response("Not found",{status:404})}},
    {waitUntil(){},passThroughOnException(){}},
  );
  assert.equal(practice.status,200);
  assert.match(await practice.text(), /Open Seat/);

  const courtyard = await worker.fetch(
    new Request("http://localhost/courtyard", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.equal(courtyard.status, 200);
  const yardHtml = await courtyard.text();
  // The original game still owns all of these checks at its direct address.
  assert.match(yardHtml,/href="\/courtyard\/free-play"/);
  const html = yardHtml;
  assert.match(html, /Winning lines/);
  assert.match(html, /BUILD .*?(?:[a-f0-9]{10}|unknown)/);
  assert.doesNotMatch(html, /Diverter Floor|SHOOT SWITCH|ADDRESS LAB/);
  assert.match(yardHtml, /Across the Yard/);
  assert.match(yardHtml, /Switchback Gallery, LOCKED/);
  assert.match(yardHtml, /Timber Courtyard/);
  assert.match(yardHtml, /GOLD SKY TOKEN/);
  assert.match(yardHtml, /Lumber Cascade, LOCKED/);
  assert.match(yardHtml, /Lumber Walk/);

  const integrated = await worker.fetch(new Request("http://localhost/lab/courtyard-diverter",{headers:{accept:"text/html"}}),
    {ASSETS:{fetch:async()=>new Response("Not found",{status:404})}},{waitUntil(){},passThroughOnException(){}});
  assert.equal(integrated.status,200);
  const integratedHtml=await integrated.text();
  assert.match(integratedHtml,/The loading dock can be switched. Explore a line to the Mill Bell./);
  assert.match(integratedHtml,/FLOOR .*?A/);assert.match(integratedHtml,/BUILD/);
  assert.match(integratedHtml,/SKIP PAD/);assert.match(integratedHtml,/Reset Card/);
  assert.doesNotMatch(integratedHtml,/raises|degrees|LEVEL|RISE|Delivery route collection|Lumber Walk.*locked/);

  const lineResponse=await worker.fetch(new Request("http://localhost/lab/lines",{headers:{accept:"text/html"}}),
    {ASSETS:{fetch:async()=>new Response("Not found",{status:404})}},{waitUntil(){},passThroughOnException(){}});
  assert.equal(lineResponse.status,200);const lineHtml=await lineResponse.text();
  assert.match(lineHtml,/NON-CANONICAL PLACEHOLDERS/);
  // Boot must not mount an interactive forensic overlay above the boot/error UI.
  assert.doesNotMatch(lineHtml,/class="line-receipt/);
  assert.match(lineHtml,/data-line-lab="true"/);
  assert.match(lineHtml,/data-active-card="mill-delivery" data-active-station="gate"/);
  assert.match(lineHtml,/Action trace/);
  assert.doesNotMatch(html,/data-line-lab="true"|Action trace/);
  assert.match(lineHtml,/04 Open Line, OPEN/);assert.doesNotMatch(lineHtml,/Saw Bay/);assert.match(lineHtml,/Yard Gate/);assert.match(lineHtml,/Lumber Walk/);assert.match(lineHtml,/MAX · 100%/);assert.match(html,/MAX · 100%/);assert.doesNotMatch(html,/Open Line|Saw Bay|VARIETY/);
  assert.match(lineHtml,/02 Switchback Gallery, OPEN/);assert.match(lineHtml,/03 Lumber Cascade, OPEN/);
  assert.match(lineHtml,/line-hud-total/);assert.match(lineHtml,/>LINE<\/span>/);assert.match(lineHtml,/SHOOT SWITCH/);assert.match(lineHtml,/KICKER PALLET/);assert.match(lineHtml,/EXPORT SURVEY/);assert.match(lineHtml,/CLEAR SURVEY LOG/);assert.doesNotMatch(html,/KICKER PALLET|SURVEY LOG/);assert.doesNotMatch(html,/line-hud-total/);
  assert.match(lineHtml,/Copy current Set Power setup/);assert.doesNotMatch(lineHtml,/Dispatch Bay|Delivery route collection/);
  assert.doesNotMatch(html,/LINE TOTAL|NON-CANONICAL|Copy current Set Power/);

});

test('Six Lines opens on a silent film with distinct paths to a remix and a fresh session', async () => {
  const {default: worker} = await import('../dist/server/index.js');
  async function visit(query = '') {
    const response = await worker.fetch(
      new Request('https://rail-golf.cmish.dev/counterline/six-lines' + query, {headers: {accept: 'text/html'}}),
      {ASSETS: {fetch: async () => new Response('Not found', {status:404})}},
      {waitUntil() {}, passThroughOnException() {}},
    );
    assert.equal(response.status, 200);
    return response.text();
  }
  const first = await visit('?utm_source=share');
  assert.match(first, /<video[^>]*preload="none"/);
  assert.doesNotMatch(first, /<video[^>]*autoplay|<canvas/i);
  assert.match(first, /six-and-three-quarters\.mp4/);
  assert.match(first, /href="\/counterline\/six-lines\?new=1"/);
  assert.match(first, /href="\/counterline\/six-lines\?piece=machinery"/);
  assert.match(first, /twitter:card/);
  assert.match(first, /og:image/);
  for (const query of ['?new=1', '?piece=machinery']) {
    const editor = await visit(query);
    assert.match(editor, /<canvas/);
    assert.doesNotMatch(editor, /<video/);
  }
});
