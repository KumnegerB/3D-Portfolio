import * as THREE from 'three';

function pathFrom(flat, shape) {
  const count = flat.length / 2;
  const lastX = flat[(count - 1) * 2];
  const lastY = flat[(count - 1) * 2 + 1];
  shape.moveTo((lastX + flat[0]) / 2, (lastY + flat[1]) / 2);
  for (let i = 0; i < count; i++) {
    const x = flat[i * 2];
    const y = flat[i * 2 + 1];
    const next = (i + 1) % count;
    shape.quadraticCurveTo(x, y, (x + flat[next * 2]) / 2, (y + flat[next * 2 + 1]) / 2);
  }
  shape.closePath();
  return shape;
}

export function makeLogoGeometry(contours) {
  const shapes = contours.shapes.map(({ outer, holes }) => {
    const shape = pathFrom(outer, new THREE.Shape());
    for (const hole of holes) shape.holes.push(pathFrom(hole, new THREE.Path()));
    return shape;
  });
  if (!shapes.length) throw new Error('Could not build logo geometry');
  return new THREE.ExtrudeGeometry(shapes, { depth: 0.22, bevelEnabled: false, curveSegments: 2 });
}
