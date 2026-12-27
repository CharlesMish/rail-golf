import {
  Engine,
  Scene,
  Vector3,
  FreeCamera,
  HemisphericLight,
  DirectionalLight,
  TransformNode,
  HavokPlugin,
  Matrix,
} from '@babylonjs/core';
import {createLineArt} from '../../../lib/line-art.js';
import {buildSpatialLabMaterials} from '../../../lib/spatial-lab-materials.js';
import {OPEN_YARD} from '../../../lib/open-yard.js';
import {RAIL_RULES} from '../../../lib/rail-golf-v02.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const vector = (p) => new Vector3(p.x, p.y, p.z);
// Sample positions by the recording clock. No integration or dependence on the
// previous frame, even when scrubbing backwards or exporting faster than real time.
function at(take, time) {
  const n = Math.max(0, Math.min(take.path.length - 1, time * take.hz));
  const i = Math.floor(n),
    a = take.path[i],
    b = take.path[i + 1];
  return b ? Vector3.Lerp(vector(a), vector(b), n - i) : vector(a);
}
export async function makeCamera(havok) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 500;
  const engine = new Engine(canvas, true, {preserveDrawingBuffer: true, stencil: true});
  try {
    engine.setSize(canvas.width, canvas.height);
    const scene = new Scene(engine);
    scene.enablePhysics(new Vector3(0, -RAIL_RULES.gravity, 0), new HavokPlugin(true, havok));
    const camera = new FreeCamera('follow', new Vector3(1, 8, -12), scene);
    camera.inputs.clear();
    camera.minZ = 0.16;
    camera.maxZ = 650;
    camera.fov = 0.77;
    new HemisphericLight('mr-sky', new Vector3(0, 1, 0), scene);
    const sun = new DirectionalLight('mr-sun', new Vector3(-0.5, -1, 0.4), scene);
    sun.position.set(35, 70, -35);
    const shadows = {addShadowCaster() {}, removeShadowCaster() {}};
    const root = new TransformNode('yard', scene);
    const world = OPEN_YARD.buildWorld(scene, root, buildSpatialLabMaterials(scene).world, shadows);
    scene.physicsEnabled = false;
    const art = createLineArt(scene, shadows, 'exchange');
    art.dress(root);
    const {launcher, yaw, loft} = art.launcher();
    const body = {position: Vector3.Zero()},
      orb = art.projectile(body);
    const viewport = camera.viewport.toGlobal(canvas.width, canvas.height);
    const identity = Matrix.Identity();
    const project = (p) => Vector3.Project(p, identity, scene.getTransformMatrix(), viewport);
    camera.setTarget(new Vector3(0, 5, 30));
    scene.render();
    await scene.whenReadyAsync();
    function frame(take, time, pullback = 0) {
      const {station, rail} = take.launch;
      launcher.position.set(rail.x, rail.y, rail.z);
      yaw.rotation.y = ((take.setup.yaw + station.yaw) * Math.PI) / 180;
      loft.rotation.x = (-take.setup.elevation * Math.PI) / 180;
      const t = Math.max(0, Math.min(time, take.elapsed));
      const p = at(take, t);
      body.position.copyFrom(p);
      orb.sync(
        at(take, t + 0.025)
          .subtract(at(take, t - 0.025))
          .scale(20),
      );
      // Move alongside the ball. Broaden the view at altitude, then settle on
      // the platform edge so rapid roof / floor rebounds don't shake the lens.
      const q = Vector3.Zero();
      for (let i = -6; i <= 6; i++) q.addInPlace(at(take, t + i * 0.045).scale((7 - Math.abs(i)) / 49));
      const high = smooth((q.y - 10) / 37),
        side = Math.tanh(q.x / 9);
      const platform = smooth((q.x - 7) / 6) * smooth((q.z - 48) / 13) * (1 - smooth((q.y - 13) / 10));
      const delta = new Vector3(-side * (7 + high * 5), 4.1 + high * 9, -11 + high * 2.5);
      // Fly over the wall as a shot leaves the far side of the model.
      const beyond = smooth((q.z - 84) / 7);
      delta.z += beyond * 14;
      delta.x += beyond * 5;
      const eye = q.add(delta);
      const target = q.clone();
      const interior = new Vector3(q.x - 15, 8, Math.min(79, q.z - 5));
      const steady = new Vector3(q.x, 7.9 + 0.16 * (q.y - 7.9), q.z);
      camera.position.copyFrom(Vector3.Lerp(eye, interior, platform));
      camera.setTarget(Vector3.Lerp(target, steady, platform));
      if (take.id === 'exchange-v1:forecourt:2:-5.5:12.5:0.71') {
        const u = smooth((t - 3.9) / 1.45);
        camera.position.copyFrom(Vector3.Lerp(eye, new Vector3(q.x + 11, q.y + 5.6, q.z + 4.25), u));
        camera.setTarget(q);
      }
      // Travel down the narrow service passage behind the station.
      if (take.id === 'exchange-v1:forecourt:1:-29.5:12.5:0.88') {
        const u = smooth((t - 1.6) / 1.48);
        const back = new Vector3(q.x - 12.6, q.y + 3.15, 84.2);
        camera.position.copyFrom(Vector3.Lerp(eye, back, u));
        camera.setTarget(q);
      }
      // Look *back* into the viaduct for the return off the two piers.
      if (take.id === 'exchange-v1:freight:0:28:17.5:0.86') {
        const u = smooth((t - 2.6) / 1.55);
        const a = 0.98 + 2.15 * u;
        const along = new Vector3(
          Math.sin(a) * 12 + q.x,
          q.y + 6 - u * 6.1 + 7 * Math.exp(-(((t - 3.24) / 0.38) ** 2)),
          q.z - Math.cos(a) * 12,
        );
        camera.position.copyFrom(along);
        camera.setTarget(q);
      }
      if (take.id === 'exchange-v1:forecourt:2:-1.5:8.5:0.92') {
        const u = smooth((t - 2.2) / 2.95);
        const swing = new Vector3(5 + q.x, q.y + 4.6, q.z - 10.5);
        camera.position.copyFrom(Vector3.Lerp(eye, swing, u));
        camera.setTarget(q);
      }
      if (pullback > 0) {
        const a = smooth(pullback);
        camera.position.copyFrom(Vector3.Lerp(new Vector3(3, 19, -4), new Vector3(-31, 48, -19), a));
        camera.setTarget(Vector3.Lerp(new Vector3(-1, 4, 42), new Vector3(1, 8, 46), a));
      }
      scene.render(false);
      const trail = [];
      for (let j = 24; j >= 0; j--) trail.push(project(at(take, t - j / 60)));
      return {canvas, trail};
    }
    return {
      frame,
      dispose() {
        orb.dispose();
        world.dispose();
        scene.dispose();
        engine.dispose();
      },
    };
  } catch (e) {
    engine.dispose();
    throw e;
  }
}
