// This helper also runs unmodified in the owner checkout with no art import.
// See docs/release/art-of-the-line/PHYSICS.md for the comparison command.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {PhysicsMotionType, PhysicsShapeType, VertexBuffer} from '@babylonjs/core';
import {architectureHarness, havok} from '../../scripts/playgrounds/architecture-harness.mjs';
import {timberFixture} from './open-timber-physics.mjs';
import {courtyardShot} from './courtyard-physics.mjs';
import {COURTYARD_HOLES} from '../../lib/courtyard.js';
import {OPEN_TIMBER_CARDS, OPEN_TIMBER_SCENE} from '../../lib/open-timber.js';
import {OPEN_YARD} from '../../lib/open-yard.js';
import {PLACES_ARCHITECTURE_FORMS} from '../../lib/places-architecture.js';
import {collectDeliveryStepEvents} from '../../lib/delivery-routes.js';
import {cascadeContactTag} from '../../lib/lumber-cascade.js';
import {classifyChallengeRuling, isAceLanding, legacyChargeToCurrent as convert} from '../../lib/rail-golf-v02.js';

const [delivery, gallery, cascade] = COURTYARD_HOLES;
const [gate, lumber] = OPEN_TIMBER_CARDS;
const ramp = OPEN_YARD, canopy = PLACES_ARCHITECTURE_FORMS;
const timber = (name, card, railIndex, yaw, elevation, charge) =>
  ({name, card, setup:{railIndex, yaw, elevation, charge}});
const exchange = (name, config, carriageMode, railIndex, yaw, elevation, charge) =>
  ({name, config, setup:{railIndex, yaw, elevation, charge, carriageMode}});
export const examples = [
  timber('delivery', delivery, 1, 0, 42, .93),
  timber('delivery-sky', delivery, 1, 0, 50, convert(.9)),
  timber('delivery-skip', delivery, 1, 0, 20, convert(.7)),
  timber('delivery-mill', delivery, 1, -14, 65, 1),
  timber('gallery', gallery, 0, -1, 25, convert(.9)),
  timber('cascade', cascade, 1, 0, 30, convert(.05)),
  timber('free-carry', gate, 1, 0, 42, .93),
  timber('empty-lob', gate, 1, 0, 85, 1),
  timber('banks', gate, 0, -1, 25, .93),
  timber('reverse-banks', lumber, 2, 3, 33, .98),
  timber('bank-glance', lumber, 0, 3, 30.5, 1),
  timber('treads', lumber, 1, 0, 30, .46),
  timber('free-skip', lumber, 1, 16, 30, .6),
  timber('mill-return', gate, 1, -24, 40, .58),
  timber('saw-mill', lumber, 1, 45, 55, .56),
  timber('free-exit', gate, 1, 70, 15, 1),
  timber('roof-stall', gate, 1, -25, 35, .79),
  exchange('opening', ramp, 'forecourt', 1, 0, 12, .8),
  exchange('clean-passage', ramp, 'freight', 1, 0, 8, .8),
  exchange('pier-brush', ramp, 'forecourt', 1, 12, 10, .9),
  exchange('wall-to-deck', ramp, 'forecourt', 1, 0, 13, .9),
  exchange('deck-edge', ramp, 'forecourt', 1, 0, 15, .85),
  exchange('freight-transfer', ramp, 'freight', 1, 65, 10, .3),
  exchange('canopy-send', ramp, 'forecourt', 1, 45, 20, .55),
  exchange('roof-pair', ramp, 'freight', 1, -40, 35, .4),
  exchange('grand-tour', ramp, 'forecourt', 0, 6, 12.5, .74),
  exchange('exit', ramp, 'forecourt', 1, 0, 45, .95),
  exchange('v3-canopy', canopy, 'forecourt', 1, 45, 20, .55),
  exchange('v3-freight', canopy, 'freight', 1, -40, 35, .4),
];

const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const array = v => v.asArray();

// Hash authored geometry and recognition metadata as well as body properties.
// UV, albedo and shadow changes intentionally have no role in this signature.
function solids(scene) {
  return digest(scene.getPhysicsEngine().getBodies().map(body => {
    const mesh = body.transformNode;
    return [mesh.name, mesh.metadata, [...mesh.computeWorldMatrix(true).m],
      [...mesh.getVerticesData(VertexBuffer.PositionKind)], [...mesh.getIndices()],
      body.shape.type, body.shape.material, body.getMotionType()];
  }));
}

// Collect every pre/post solver sample and uncompressed callback in the existing
// fixtures. Do not replace their solver, contact decisions or stop conditions.
export function capture({card, config, setup}, present) {
  const h = card ? timberFixture(havok, card, card.target ? {legibility:true} : OPEN_TIMBER_SCENE)
    : architectureHarness(config);
  const {scene} = h;
  const physics = scene.getPhysicsEngine(), solve = physics._step.bind(physics);
  const path = [], callbacks = [], tags = [], routes = [], swept = [];
  let round, visual;
  try {
    const surfaceHash = solids(scene);
    const art = present?.(h, card, config, setup);
    assert.equal(solids(scene), surfaceHash, 'presentation changed a physical surface');
    physics._step = dt => {
      assert.equal(dt, 1 / 120);
      if (!round) {
        const bodies = physics.getBodies().filter(b => b.getMotionType() === PhysicsMotionType.DYNAMIC);
        assert.equal(bodies.length, 1);
        round = bodies[0];
        const count = physics.getBodies().length;
        visual = art?.projectile(round.transformNode);
        assert.equal(physics.getBodies().length, count);
        assert.equal(round.getMassProperties().mass, 1.5);
        assert.equal(round.shape.type, PhysicsShapeType.SPHERE);
        assert.deepEqual(array(round.shape.getBoundingBox().extendSize), Array(3).fill(Math.fround(.43)));
        round.getCollisionObservable().add(e => {
          const mesh = (e.collider === round ? e.collidedAgainst : e.collider).transformNode;
          callbacks.push([path.length, mesh.name, e.point?.asArray(), e.normal?.asArray()]);
          if (card?.target) {
            const tread = cascadeContactTag(mesh.metadata?.cascadeStep, e.point);
            if (tread && !tags.includes(tread)) tags.push(tread);
            if (mesh.metadata?.deliveryRoute === 'mill' && !routes.includes('mill')) routes.push('mill');
          }
        });
      }
      const before = round.transformNode.position.clone(), incoming = round.getLinearVelocity();
      solve(dt);
      const p = round.transformNode.position, v = round.getLinearVelocity();
      const row = [...array(before), ...array(incoming), ...array(p), ...array(v)];
      assert.ok(row.every(Number.isFinite));
      path.push(row);
      if (visual) {
        visual.sync(v);
        assert.deepEqual(array(p), row.slice(6, 9));
        assert.deepEqual(array(v), row.slice(9));
        assert.deepEqual(array(round.getLinearVelocity()), row.slice(9));
      }
      if (card?.target) {
        for (const e of collectDeliveryStepEvents(before, p, card, tags, routes)) {
          swept.push([path.length, e]);
          if (e.kind === 'first-kiss') break;
          if (e.kind === 'sky') routes.push('sky');
          else tags.push(e.kind);
          if (e.kind === 'boost') { routes.push('skip'); break; }
        }
      }
    };
    const result = h.shoot(setup, {fullPath:true});
    let eventHistory = result;
    if (config) {
      assert.equal(result.steps, path.length);
      eventHistory = {record:result.record, impacts:result.impacts};
    } else if (card.target) {
      // The full Timber fixture includes the tee and active disks. Cross-check
      // its real contacts against the older challenge-specific solver fixture.
      const challenge = courtyardShot(havok, card, setup);
      assert.deepEqual(result.point, challenge.point);
      assert.deepEqual(tags, challenge.tags);
      assert.deepEqual(routes, challenge.routes);
      assert.equal(classifyChallengeRuling({hole:card, targetHit:isAceLanding(card,result.point), tags}), challenge.outcome);
      eventHistory = {challenge, swept};
    }
    assert.ok(path.length > 0);
    const terminal = result.record?.reason ?? eventHistory.challenge?.outcome ?? result.reason;
    return {steps:path.length, contacts:callbacks.length, terminal,
      sha256:digest([surfaceHash, setup, path, callbacks, eventHistory])};
  } finally {
    visual?.dispose();
    h.dispose();
  }
}
