import * as T from "./three.module.min.js";
export function coast() {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(53, 9 / 16, 0.1, 150);
  const light = new T.DirectionalLight(0xffdfac, 3);
  light.position.set(-8, 7, -2);
  scene.add(light, new T.HemisphereLight(0xffe7ce, 0x407c94, 1.5));
  scene.fog = new T.FogExp2(0xffd59a, 0.029);
  function mesh(geo, color, x, y, z, basic = false) {
    let m = new T.Mesh(
      geo,
      new (basic ? T.MeshBasicMaterial : T.MeshStandardMaterial)({
        color,
        flatShading: true,
        side: T.DoubleSide,
      }),
    );
    scene.add(m);
    m.position.set(x, y, z);
    return m;
  }
  let sun = mesh(new T.SphereGeometry(4, 48, 32), 0xfff4c2, -7, 8, -47, true);
  sun.material.fog = false;
  let sea = mesh(
    new T.PlaneGeometry(90, 85, 160, 180).rotateX(-Math.PI / 2),
    0x087f91,
    0,
    0,
    -18,
  );
  let sand = mesh(new T.BoxGeometry(28, 2, 90), 0xeab36d, 17, -0.87, -15);
  sand.rotation.y = 0.16;
  let seed = 37,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 22; k++) {
    let z = 5 - k * 1.65,
      x = 4 + (z + 15) * 0.16 + rand() * 4,
      h = 3 + rand() * 3;
    let trunk = mesh(
      new T.CylinderGeometry(0.09, 0.19, h, 7),
      0x51382d,
      x,
      h / 2,
      z,
    );
    trunk.rotation.z = 0.19;
    for (let j = 0; j < 9; j++) {
      let a = j * 2.4,
        leaf = mesh(
          new T.SphereGeometry(1, 6, 4),
          j % 2 ? 0x175948 : 0x30754b,
          x - h * 0.095 + Math.cos(a),
          h - 0.2,
          z + Math.sin(a),
        );
      leaf.scale.set(1.45, 0.14, 0.39);
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = -a;
      leaf.rotation.z = rand() * 0.9 - 0.55;
    }
  }
  for (let i = 0; i < 24; i++)
    mesh(
      new T.ConeGeometry(6 + rand() * 6, 7 + rand() * 9, 9),
      0x236064,
      4 * i - 48,
      -2,
      -37 - rand() * 7,
    );
  for (let i = 0; i < 12; i++)
    mesh(
      new T.CylinderGeometry(0.08, 0.12, 2, 7),
      0x503223,
      1 + i * 0.45,
      0.13,
      -6,
    );
  mesh(new T.BoxGeometry(6, 0.19, 1.1), 0x804926, 3.7, 1.1, -6);
  let pos = sea.geometry.attributes.position;
  return (c, t, w, night) => {
    if (renderer.domElement.width !== w)
      renderer.setSize(w, (w * 16) / 9, false);
    scene.background = new T.Color(night ? 0x142944 : 0xffba77);
    scene.fog.color.copy(scene.background);
    light.intensity = night ? 0.3 : 3;
    sun.material.color.set(night ? 0xc7ebff : 0xfff6b8);
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i),
        z = pos.getZ(i);
      pos.setY(
        i,
        0.09 * Math.sin(x * 2 + t * 1.7 + Math.sin(z)) +
          0.075 * Math.cos(z * 3 + t * 2) +
          0.04 * Math.sin(x * 6 + z * 3 - t),
      );
    }
    pos.needsUpdate = true;
    sea.geometry.computeVertexNormals();
    cam.position.set(
      1.8 + 1.6 * Math.sin(t * 0.19),
      3.2 + 0.65 * Math.cos(t * 0.22),
      12 + 3 * Math.cos(t * 0.16),
    );
    cam.lookAt(1, 0, -6);
    renderer.render(scene, cam);
    c.drawImage(renderer.domElement, 0, 0, 540, 960);
  };
}
