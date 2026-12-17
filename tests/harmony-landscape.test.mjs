import test from 'node:test';
import assert from 'node:assert/strict';
import { NullEngine, Scene, VertexBuffer } from '@babylonjs/core';
import { landscape } from '../lib/line-landscape.js';

test('Timber has one connected meadow around all four sides with only inner and outer rims', () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    landscape(scene, true);
    const [bank] = scene.meshes;
    assert.equal(scene.meshes.length, 1);
    assert.ok(!bank.isPickable && !bank.physicsBody && !bank.receiveShadows);
    const p = bank.getVerticesData(VertexBuffer.PositionKind);
    const n = bank.getVerticesData(VertexBuffer.NormalKind);
    const indices = bank.getIndices(), edges = new Map();
    const vertex = index => Array.from(p.slice(index*3, index*3+3));
    for (let i = 0; i < indices.length; i += 3) {
      // Skip the steep, open-bottomed fir crowns in this same batch.
      if (n[3*indices[i]+1] < .6) continue;
      const tri = [0,1,2].map(j => vertex(indices[i+j]));
      for (let j = 0; j < 3; j++) {
        const key = JSON.stringify([tri[j],tri[(j+1)%3]].sort());
        edges.set(key, (edges.get(key) ?? 0)+1);
      }
    }
    let inner = 0, outer = 0;
    const setback = ([x,,z]) => Math.max(Math.abs(x)-50, Math.abs(z-91)-108);
    for (const [key,count] of edges) {
      if (count === 2) continue;
      assert.equal(count,1);
      const pair = JSON.parse(key);
      if (pair.every(v => setback(v) === 0 && v[1] < 0)) inner++;
      else if (pair.every(v => setback(v) === 162)) outer++;
      else assert.fail('Unexpected open seam at '+key);
    }
    assert.ok(inner > 0 && outer === inner);
  } finally { scene.dispose(); engine.dispose(); }
});
