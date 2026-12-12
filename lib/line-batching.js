import {Mesh, StandardMaterial} from '@babylonjs/core';

// Hand-picked static trim in the public yard. Never infer that an untagged
// mesh is expendable. Names are anchored to buildCourtyard's own serials.
const trim = /^courtyard-(?:end-grain|stack-gap|stack-strap|fence-post|fence-rail|bank-board|bank-cap|strike-band|step-[abc]-(?:end-grain|band|tally)|receiving-sleeper|lumber-walk-plank|station-marker|pad-stripe|pad-edge|window-mullion|work-track|distance-sleeper)-\d+$/;
const bank = /^courtyard-bank-[ab]-\d+$/;

export function batchTimber(root, shadows) {
  const renderList = shadows?.getShadowMap?.()?.renderList;
  // Headless probes may intentionally supply no live shadow generator.
  if (!renderList || !shadows.removeShadowCaster || !shadows.addShadowCaster) return;
  const casters = new Set(renderList);
  const groups = new Map();
  for (const mesh of root.getChildMeshes()) {
    if (!trim.test(mesh.name) || !casters.has(mesh) ||
        !(mesh instanceof Mesh) || !(mesh.material instanceof StandardMaterial) ||
        mesh.metadata != null || mesh.physicsBody || mesh.physicsImpostor || mesh.getChildren().length ||
        mesh.parent !== root && !(mesh.parent?.parent === root && bank.test(mesh.parent.name)) ||
        !mesh.isVisible || mesh.visibility !== 1 || !mesh.isEnabled() || !mesh.receiveShadows ||
        mesh.animations.length || mesh.actionManager || mesh.skeleton || mesh.instances.length ||
        mesh.hasThinInstances || mesh.subMeshes.length !== 1 || mesh.getTotalVertices() !== 24 ||
        mesh.onBeforeRenderObservable.hasObservers() || mesh.onAfterRenderObservable.hasObservers() ||
        mesh.onDisposeObservable.hasObservers()) continue;
    const key = [mesh.material.uniqueId, mesh.isPickable, mesh.sideOrientation, mesh.renderingGroupId,
      ...mesh.getVerticesDataKinds()].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(mesh);
  }
  for (const pieces of groups.values()) {
    if (pieces.length < 2) continue;
    // Babylon bakes world positions, normals and existing per-face UVs.
    // Keep the source intact until a replacement exists.
    const batch = Mesh.MergeMeshes(pieces, false);
    if (!batch) continue;
    const first = pieces[0];
    batch.name = 'timber-trim-' + first.material.name;
    batch.setParent(root);
    batch.receiveShadows = true;
    batch.isPickable = first.isPickable;
    batch.renderingGroupId = first.renderingGroupId;
    for (const piece of pieces) {
      shadows.removeShadowCaster(piece, false);
      piece.dispose(false, false);
    }
    shadows.addShadowCaster(batch, false);
  }
}
