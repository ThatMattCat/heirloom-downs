import * as T from 'three';

// Keep even the smallest bits of timberwork and planting to one draw per shape.
export function estateBatch(scene, slab, shadeMat) {
  const cube = new T.BoxGeometry(1, 1, 1),
    round = new T.CylinderGeometry(1, 1, 1, 12),
    leaf = new T.IcosahedronGeometry(1, 0),
    bulb = new T.SphereGeometry(1, 8, 6),
    mainMat = new T.MeshLambertMaterial(),
    batches = new Map(),
    dummy = new T.Object3D(),
    frame = new T.Matrix4();
  function set(x, y, z, angle = 0) {
    frame.makeRotationY(angle).setPosition(x, y, z);
  }
  function push(shape, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(shape)) batches.set(shape, []);
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batches.get(shape).push([dummy.matrix.clone().premultiply(frame), c.isColor ? c : new T.Color(c)]);
  }
  function flush(name, cast = true) {
    for (const [shape, q] of batches) {
      const m = new T.InstancedMesh(shape, shape === slab ? shadeMat : mainMat, q.length);
      m.name = name;
      q.forEach(([mat, col], i) => {
        m.setMatrixAt(i, mat);
        m.setColorAt(i, col);
      });
      m.castShadow = cast && shape !== slab;
      m.receiveShadow = shape !== slab;
      if (shape === slab) m.renderOrder = 1;
      scene.add(m);
    }
    batches.clear();
  }
  const shape = (geometry) => (...args) => push(geometry, ...args);
  return { box: shape(cube), cyl: shape(round), bush: shape(leaf), globe: shape(bulb), push, set, flush };
}
