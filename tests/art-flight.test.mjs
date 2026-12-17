import assert from 'node:assert/strict';
import test from 'node:test';
import {DirectionalLight, HemisphericLight, MeshBuilder, NullEngine, Scene, Vector3, VertexBuffer} from '@babylonjs/core';
import {capture, examples} from './helpers/art-trajectories.mjs';
import {createLineArt} from '../lib/line-art.js';
import {OPEN_TIMBER_CARDS} from '../lib/open-timber.js';
import {OPEN_YARD} from '../lib/open-yard.js';
import {RAIL_RULES} from '../lib/rail-golf-v02.js';
import {stationMuzzle, stationRailPosition} from '../lib/stations.js';

// Independently recorded on #114, 063fbc1107619ac12e3a367ed4ed27d331d5a3a6.
// Each digest covers the complete fixed-step trajectory and event history.
const reference = {
  'delivery': '4707eebf2122925408a2ab629fcb847036a63fb8c78510f54cd80992e304118d',
  'delivery-sky': 'bb2557f11d851bdc38238412bae483637dc8998087cfa696fdc1d3f67cb703d6',
  'delivery-skip': 'e760c70d66b186fb0d787657734e4528bf3a70281fcb369a1c5aae709ad18eeb',
  'delivery-mill': '4fdea24e256bb06297b5b02f3e7a724a0f4da3b7731e297aeb59a58cce92ebf3',
  'gallery': '3dbd7fea6a12cb3ac5bb5fcfd7dabcb9ff1e556f5b21497efd2ca4dcaa197b7e',
  'cascade': '27ccb62d4338a0c3a50b8468959b7e6b8d16c7fb3dcac51b54e80f933ea7d142',
  'free-carry': 'a1e4a153e8199287d5195a43b57aa7823f59be207ab834c435f7900c1e05e376',
  'empty-lob': '1958a62332906d49d89ddee1689b98d3c81a8612e24463f0ee1cfad7b7da9d7c',
  'banks': '184425be6ef2805ff93a99d40990d3144cfab8f17d6ec8555c9bd133ac3c21bd',
  'reverse-banks': 'cfe1a6c55f28dd9c8dfaa59b89853d8190da7d281a032cbd5c5da419fa527eb1',
  'bank-glance': '5f0a41f9aa7e5fed745678d221e456d685be38433698bb73872ffe6df38b4946',
  'treads': 'c378761db87e0682cdee88a25dbc31d10cd2a383002ee8a35e9598b3f2c1c383',
  'free-skip': '619b8c37af01e6de86f87413504bb621bfd3a2dbaf9e60791ebe4132bfdcaa0c',
  'mill-return': 'ab74056d6a4850067c3f894e7e8c9fb2cc37cc51a8597f834b8090b8749b876b',
  'saw-mill': '07693d85beaf7167d6c16af5f2ed2363245856c331edd1237845dc3132b50228',
  'free-exit': '5a406ea106ebd062cc53ae885729554fbc58b6dd845be4e70eebd7a6bb562ad7',
  'roof-stall': 'a73ea62546f165d301676d2286d78bac11465eff4d09e5f63479d537194de18e',
  'opening': 'db74d3291f39b4b477af0726970e0cf02f0594a45840c8318d8099f004e97a56',
  'clean-passage': '3b453875c3f36738cb94b8140f1039dd3b6996afafdb60f58f9bcdae7b2a83a8',
  'pier-brush': 'c75c35cbdfdb081d62ac6648b1e3c80bef5a9c47402f57bf9836db4bf5bab94c',
  'wall-to-deck': '134f22366985e3191bc33882eedc1d2e5d288b372186c67f4c433867ea66bfab',
  'deck-edge': '8e63c0a664abe9441f764646ed65f66fe54008cad4caa48bfe0ec75b22d29f9a',
  'freight-transfer': '41dacbc60ff32aac519e00efa52817bb74587273a5c3887a7c9ac18c430473d9',
  'canopy-send': '8238f7a26799ca4e5fdcc0409b664a53ee346e2188ab0524d2f505fc6f9e23b8',
  'roof-pair': '2d0d9a0db7c2434ada094e8566b9a1efcde78560eb2ae9141b603f366aeeee52',
  'grand-tour': '6c0ab57e5788e7ba9e17e3b8bed65f0190c2941fd6d0088c3481f950cdc121ad',
  'exit': '730c35864cc5a191175fbdfe9e221dfc4d94b72793a75f13faee5ada03a95dca',
  'v3-canopy': '11330b310346b43faab85f716ab1413822b2fa00c1d34f98e60560523ad472b0',
  'v3-freight': '6e9fe91b09ea2ffa65538f9746b6584087b2e4cab226c446a03b1dcd6be34055',
};

function present(h, card, config, setup) {
  const {scene} = h;
  const root = h.root ?? scene.getTransformNodeByName('yard');
  assert.ok(root);
  const lights = card ? 'range' : 'mr';
  new HemisphericLight(lights + '-sky', Vector3.Up(), scene);
  new DirectionalLight(lights + '-sun', Vector3.Down(), scene);
  // Include the actual trim batching path. A shadow render list suffices in NullEngine.
  const casters = h.casters ?? new Set(root.getChildMeshes());
  const shadows = {
    getShadowMap:() => ({renderList:[...casters]}),
    addShadowCaster:mesh => casters.add(mesh), removeShadowCaster:mesh => casters.delete(mesh),
  };
  const art = createLineArt(scene, shadows, card ? 'timber' : 'exchange');
  const receivers = root.getChildMeshes().filter(m => m.physicsBody && m.isVisible && m.isEnabled());
  art.dress(root);
  assert.ok(receivers.length && receivers.every(m => m.isVisible && m.isEnabled() && !m.isDisposed()));
  const printed = root.getChildMeshes().filter(m => m.material?.name.startsWith('line-print-'));
  assert.ok(printed.some(m => receivers.includes(m)), 'expected artwork on active surfaces');
  for (const m of printed) {
    const uv = m.getVerticesData(VertexBuffer.UVKind);
    assert.equal(uv.length, 2*m.getTotalVertices());
    assert.ok(uv.every(v => v >= 0 && v <= 1), m.name);
  }
  if (card) assert.ok(root.getChildMeshes().some(m => m.name.startsWith('timber-trim-')));
  const {launcher, yaw, loft, charge} = art.launcher();
  const station = card?.station ?? config.station(setup);
  const rail = stationRailPosition(setup.railIndex, station);
  launcher.position.set(rail.x, station.y ?? 0, rail.z);
  // Timber rotates the whole carriage at Lumber. Exchange pans the turntable.
  launcher.rotation.y = (card ? station.yaw : 0) * Math.PI / 180;
  yaw.rotation.y = ((card ? 0 : station.yaw) + setup.yaw) * Math.PI / 180;
  loft.rotation.x = -setup.elevation * Math.PI / 180;
  const expected = stationMuzzle(setup, station);
  const muzzle = new Vector3(expected.x, expected.y + (station.y ?? 0), expected.z);
  for (const power of [0, setup.charge, 1, 0]) {
    charge(power);
    const rim = Vector3.TransformCoordinates(new Vector3(0, 0, RAIL_RULES.muzzleLength), loft.computeWorldMatrix(true));
    assert.ok(Vector3.Distance(rim, muzzle) < .00002, 'charge displaced the launch axis');
  }
  return art;
}

for (const shot of examples) {
  test('Open Lines physical transcript remains exact with art · ' + shot.name, () => {
    assert.equal(capture(shot, present).sha256, reference[shot.name]);
  });
}

test('the visible ball fits its 0.43 m envelope in all orientations, follows the carrier and cleans up', () => {
  const engine = new NullEngine(), scene = new Scene(engine), casters = new Set();
  try {
    const art = createLineArt(scene, {
      addShadowCaster:mesh => casters.add(mesh), removeShadowCaster:mesh => casters.delete(mesh),
    }, 'timber');
    const carrier = MeshBuilder.CreateSphere('carrier', {diameter:.86}, scene);
    const count = () => [scene.meshes.length, scene.transformNodes.length, scene.geometries.length, scene.materials.length, casters.size];
    const baseline = count();
    for (let round = 0; round < 3; round++) {
      const ball = art.projectile(carrier);
      const parts = ball.root.getChildMeshes();
      assert.ok(parts.length && !carrier.isVisible);
      assert.ok(parts.every(m => m !== carrier && !m.physicsBody && !m.isPickable));
      ball.select('ball');
      assert.ok(parts.every(m => !m.isVisible));
      const visible = ball.root.getChildMeshes().filter(m => m.isVisible);
      assert.equal(visible.length, 1);
      assert.ok(casters.has(visible[0]));
      ball.select('ball');
      assert.equal(casters.size, baseline.at(-1)+2);
      ball.select('round');
      assert.ok(parts.every(m => m.isVisible));
      for (const [x,y,z] of [[1,10,32],[0,-20,0],[-22,17,-5],[0,0,0]]) {
        const here = new Vector3(2*x, 1+y/3, z+105);
        carrier.position.copyFrom(here);
        ball.sync(new Vector3(x,y,z));
        assert.deepEqual(carrier.position.asArray(), here.asArray());
        if (x || y || z) {
          const nose = Vector3.TransformNormal(Vector3.Forward(), ball.root.computeWorldMatrix(true));
          assert.ok(Vector3.Distance(nose, new Vector3(x,y,z).normalize()) < 1e-6);
        }
        let radius = 0;
        for (const mesh of parts) {
          const vertices = mesh.getVerticesData(VertexBuffer.PositionKind);
          const world = mesh.computeWorldMatrix(true);
          for (let i = 0; i < vertices.length; i += 3) {
            const p = Vector3.TransformCoordinates(Vector3.FromArray(vertices,i),world);
            radius = Math.max(radius, Vector3.Distance(p, here));
          }
        }
        assert.ok(radius > .42 && radius <= .43002, 'visual radius was ' + radius);
      }
      ball.dispose();
      assert.deepEqual(count(), baseline);
      assert.ok(!carrier.isDisposed());
    }
  } finally { scene.dispose(); engine.dispose(); }
});

test('above-ground scenery stays beyond both playable edges, including ball clearance', () => {
  const [card] = OPEN_TIMBER_CARDS;
  const timber = {minX:-card.courseWidth/2, maxX:card.courseWidth/2, minZ:-15, maxZ:card.courseLength+24};
  for (const [yard,bounds] of [['timber', timber], ['exchange', OPEN_YARD.bounds]]) {
    const engine = new NullEngine(), scene = new Scene(engine);
    try {
      createLineArt(scene, null, yard);
      const mesh = scene.getMeshByName('line-riverbank');
      assert.ok(mesh && !mesh.isPickable && !mesh.physicsBody);
      const vertices = mesh.getVerticesData(VertexBuffer.PositionKind), indices = mesh.getIndices();
      const matrix = mesh.computeWorldMatrix(true);
      const {minX, maxX, minZ, maxZ} = bounds;
      const distances = [p => minX-p.x, p => p.x-maxX, p => minZ-p.z, p => p.z-maxZ];
      // All three corners must be outside the *same* edge.
      for (let i = 0; i < indices.length; i += 3) {
        const corners = [0,1,2].map(k => Vector3.TransformCoordinates(Vector3.FromArray(vertices,3*indices[i+k]), matrix));
        if (corners.every(p => p.y < 0)) continue;
        assert.ok(distances.some(d => corners.every(p => d(p) > RAIL_RULES.projectileRadius)), yard);
      }
    } finally { scene.dispose(); engine.dispose(); }
  }
});
