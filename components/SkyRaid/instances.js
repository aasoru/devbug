// Shows the first `count` of an instanced mesh's instances, just written, and sends the graphics card
// only those: none at all when there are none, which is most of the meshes most of the time.
export function showInstances(mesh, count) {
  mesh.count = count;
  if (count === 0) return;
  for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
    if (!attribute) continue;
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}
