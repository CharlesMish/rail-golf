// NullEngine only supplies rendering. The projectile, bodies and solver are real Havok.
// This mirrors the public swept landing plane, not the lab's collision-based landing.
import { NullEngine, Scene, Vector3, MeshBuilder, HavokPlugin, PhysicsAggregate, PhysicsShapeType, TransformNode, StandardMaterial } from '@babylonjs/core';
import { stationMuzzle, stationAim } from '../../lib/stations.js';
import { collectDeliveryStepEvents, padImpulse } from '../../lib/delivery-routes.js';
import { COURTYARD_TARGETS } from '../../lib/courtyard.js';
import { buildCourtyard } from '../../lib/courtyard-scene.js';
import { createYardPresentationMaterials } from '../../lib/yard-presentation.js';
import { RAIL_RULES, chargeToSpeed } from '../../lib/rail-golf-v02.js';
import { appendLineEvidence, recordLineContact, scoreLine } from '../../lib/line-score.js';
import { createRedirectTracker, createSawMillTracker, redirectFeature } from '../../lib/line-recognition.js';
import { createRunTracker } from '../../lib/line-run.js';
import { outsideTimberRange } from '../../lib/open-timber.js';

export function timberFixture(havok, card, options) {
  const engine = new NullEngine(), scene = new Scene(engine);
  scene.enablePhysics(new Vector3(0, -RAIL_RULES.gravity, 0), new HavokPlugin(true, havok));
  const physics = scene.getPhysicsEngine();
  physics.setTimeStep(1 / 120);
  physics.setSubTimeStep(1000 / 120);
  const bodies = [], material = new StandardMaterial('fixture', scene);
  const materials = Object.fromEntries(['timber','brick','machine','bark','sand','steel','amber','boost'].map(k => [k, material]));
  Object.assign(materials, createYardPresentationMaterials(scene, materials));
  const add = (mesh, shape, x, y, z, friction, restitution) => {
    mesh.position.set(x, y, z);
    bodies.push(new PhysicsAggregate(mesh, shape, { mass: 0, friction, restitution }, scene));
  };
  add(MeshBuilder.CreateBox('ground', { width: card.courseWidth, height: 1, depth: card.courseLength + 42 }, scene),
    PhysicsShapeType.BOX, 0, -.5, (card.courseLength + 8) / 2, .8, .1);
  add(MeshBuilder.CreateBox('tee', { width: 13, height: .34, depth: 7.5 }, scene),
    PhysicsShapeType.BOX, 0, .16, -.5, .9, .06);
  for (const target of COURTYARD_TARGETS) {
    const active = target.id === card.target?.id;
    add(MeshBuilder.CreateCylinder(target.id, { height: active ? .22 : .16, diameter: target.radius * 2, tessellation: 64 }, scene),
      PhysicsShapeType.CYLINDER, target.x, active ? .2 : .16, target.z, .74, .12);
  }
  buildCourtyard(scene, new TransformNode('yard', scene), materials, { addShadowCaster() {} }, b => bodies.push(b), card, options);
  function shoot(setup) {
    const muzzle = stationMuzzle(setup, card.station), aim = stationAim(setup, card.station);
    const ball = MeshBuilder.CreateSphere('round', { diameter: RAIL_RULES.projectileRadius * 2 }, scene);
    ball.position.set(muzzle.x, muzzle.y, muzzle.z);
    const aggregate = new PhysicsAggregate(ball, PhysicsShapeType.SPHERE,
      { mass: RAIL_RULES.projectileMass, friction: .28, restitution: .38 }, scene);
    const {body} = aggregate;
    const ledger = [], contacts = [], tags = [], run = createRunTracker();
    const trackers = [createRedirectTracker(), createSawMillTracker()];
    body.setCollisionCallbackEnabled(true);
    body.getCollisionObservable().add(e => {
      const node = (e.collider === body ? e.collidedAgainst : e.collider).transformNode;
      run.contact();
      // Keep raw callbacks for independent assertions, outside the game's ledger.
      recordLineContact(contacts, node, e.point);
      const point = e.point ?? ball.position;
      for (const tracker of trackers) tracker.contact(e.point ? redirectFeature(node, point) : undefined, node.name, point);
    });
    body.applyImpulse(new Vector3(aim.x, aim.y, aim.z).scale(chargeToSpeed(setup.charge) * RAIL_RULES.projectileMass), ball.position);
    let previous = ball.position.clone(), elapsed = 0;
    const finish = (reason, point) => {
      appendLineEvidence(ledger, {kind:'termination', reason});
      if (run.snapshot()) appendLineEvidence(ledger, run.snapshot());
      trackers[0].finish();
      for (const diagnostic of trackers[0].drainDiagnostics()) appendLineEvidence(ledger, diagnostic);
      return { ledger, contacts, elapsed, point, reason };
    };
    try {
      for (let tick = 0; tick < 1600; tick++) {
        run.beginStep();
        for (const tracker of trackers) tracker.beginStep(body.getLinearVelocity(), elapsed);
        physics._step(1 / 120);
        elapsed += 1 / 120;
        const current = ball.position.clone();
        for (const tracker of trackers) {
          const event = tracker.endStep(current, body.getLinearVelocity(), elapsed);
          if (event) appendLineEvidence(ledger, event);
        }
        for (const diagnostic of trackers[0].drainDiagnostics()) appendLineEvidence(ledger, diagnostic);
        for (const e of collectDeliveryStepEvents(previous, current, card, tags)) {
          if (e.kind === 'first-kiss') return finish('ground-contact', e.point);
          if (e.kind === 'boost' && body.getLinearVelocity().y < 0) {
            tags.push(e.kind);
            appendLineEvidence(ledger, {kind:'pad-activation', surface:'skip-pad', point:e.point});
            const kick = padImpulse(body.getLinearVelocity(), card);
            body.applyImpulse(new Vector3(kick.x, kick.y, kick.z), current);
            break;
          }
        }
        const milestone = run.step(current, body.getLinearVelocity(), elapsed, scoreLine(ledger).awards.length > 0);
        if (milestone) appendLineEvidence(ledger, milestone);
        if (outsideTimberRange(card, current, elapsed)) return finish('oob', current);
        previous = current;
      }
      throw Error('Public Timber flight failed to stop within its existing time limit');
    } finally { aggregate.dispose(); ball.dispose(); }
  }
  return { scene, shoot, dispose() {
    for (const b of bodies) b.dispose();
    scene.dispose();
    engine.dispose();
  } };
}
