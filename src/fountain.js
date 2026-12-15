import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Assemble all the turned stone, brass and moving water in four draw calls.
export function buildFountain(scene, scheme, hasStatue) {
  const fountain = new T.Group();
  fountain.name = 'Courtyard fountain';
  scene.add(fountain);
  const stone = [], brass = [], pools = [], streams = [];
  const time = { value: 0 };
  function add(parts, material, solid = true) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = mesh.receiveShadow = solid;
    fountain.add(mesh);
  }
  function turn(parts, profile, sides = 72) {
    const mesh = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides);
    parts.push(mesh);
    return mesh;
  }
  function pool(r, y) {
    pools.push(new T.CircleGeometry(r, 72).rotateX(-Math.PI / 2).translate(0, y, 0));
  }

  turn(stone, [
    [2.25, -0.05], [2.25, 0.079], [2.22, 0.11], [2.16, 0.11], [2.13, 0.16],
    [2.13, 0.31], [2.16, 0.34], [2.22, 0.36], [2.24, 0.38], [2.24, 0.425],
    [2.215, 0.45], [2.01, 0.45], [1.985, 0.425], [1.985, 0.31],
  ]);
  turn(brass, [[2.13, 0.266], [2.145, 0.273], [2.145, 0.302], [2.13, 0.308]]);
  pool(2, 0.386);

  // Each jet follows a ballistic arc, with a small crown of spray at its foot.
  function arc(a, start, peak, end, width) {
    const point = (r, y, angle = a) => new T.Vector3(r * Math.sin(angle), y, r * Math.cos(angle));
    const base = point(...start), foot = point(...end);
    const path = new T.QuadraticBezierCurve3(base, base.clone().lerp(foot, 0.5).setY(peak), foot);
    streams.push(new T.TubeGeometry(path, 18, width, 6));
    for (let i = 0; i < 7; i++) {
      const drop = new T.SphereGeometry(0.012 + i * 0.001, 5, 3);
      drop.translate(foot.x, foot.y, foot.z);
      // Pack a common phase and direction into each droplet's unused texture coordinates.
      const uv = drop.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, 2 + i * 0.618 + a, i * 2.4 + a);
      streams.push(drop);
    }
  }
  for (let i = 0; i < 8; i++) {
    // Leave the plaque and the front of the casting unobstructed.
    const a = hasStatue ? 0.73 + (i % 4) * 0.56 + (i >= 4 ? Math.PI : 0) : (i + 0.5) * Math.PI / 4;
    const nozzle = new T.SphereGeometry(0.08, 10, 6);
    brass.push(nozzle.translate(0, 0.365, 1.91).rotateY(a));
    const landing = hasStatue ? [1.62, 0.38, a - 0.22 * Math.sign(Math.sin(2 * a))] : [1.18, 0.38];
    arc(a, [1.91, 0.42], hasStatue ? 1.18 : 1.54, landing, 0.023);
  }

  if (hasStatue) {
    // The monument and the stonework beneath it share an octagonal footprint.
    turn(stone, [
      [1.8, 0.31], [1.8, 0.47], [1.87, 0.5], [1.87, 0.555], [1.84, 0.58], [0, 0.58],
    ], 8).rotateY(Math.PI / 8).scale(1, 1, 0.46);
  } else {
    // Two bowls with rolled rims, a baluster stem and a gilt finial.
    function bowl(y, r, level, reach, count) {
      turn(stone, [
        [0.44, -0.84], [0.44, -0.73], [0.37, -0.67], [0.31, -0.65],
        [0.32, -0.6], [0.25, -0.55], [0.18, -0.4], [0.19, -0.32],
        [0.29, -0.28], [0.58, -0.22], [0.84, -0.12], [0.95, -0.02],
        [1, 0], [1, 0.046], [0.91, 0.046], [0.91, -0.035],
      ].map(([x, dy]) => [x * r, y + dy]));
      turn(brass, [[r, y], [r + 0.008, y + 0.01], [r, y + 0.04]]);
      pool(r * 0.93, y + 0.027);
      for (let i = 0; i < count; i++)
        arc(i * 2 * Math.PI / count, [r * 0.89, y + 0.02], y + 0.4, [reach, level], 0.026);
    }
    bowl(1.21, 0.86, 0.38, 1.1, 12);
    bowl(1.96, 0.48, 1.23, 0.7, 8);
    turn(stone, [[0.15, 1.94], [0.15, 2.05], [0.1, 2.09], [0.08, 2.21], [0.16, 2.26], [0, 2.26]]);
    turn(brass, [[0.13, 2.25], [0.17, 2.26], [0.16, 2.29], [0, 2.29]]);
    brass.push(new T.SphereGeometry(0.133, 24, 16).translate(0, 2.397, 0));
  }
  add(stone, new T.MeshLambertMaterial({ color: 0xe4d3b4 }));
  add(brass, new T.MeshPhongMaterial({ color: scheme.colors[3], shininess: 34, specular: 0xffe3a0 }));

  add(pools, new T.ShaderMaterial({
    uniforms: { t: time },
    vertexShader: `
      varying vec2 p, radial;
      void main() {
        p = position.xz;
        radial = 2.*uv - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float t;
      varying vec2 p, radial;
      void main() {
        float r = length(p);
        float wave = sin(17.*p.x + t*1.8 + 1.4*sin(19.*p.y + t)) +
                     sin(25.*p.y - t*2.1 + sin(14.*p.x + t)) +
                     sin(43.*r - t*5. + sin(23.*p.x - t));
        vec3 pool = mix(vec3(.014,.20,.22), vec3(.17,.60,.62), .5 + wave*.12);
        float d = length(radial);
        pool *= .62 + .38*smoothstep(.18,.46,d)*(1.-smoothstep(.89,1.,d));
        pool += smoothstep(2.55,3.,wave) * vec3(1.,.98,.83);
        gl_FragColor = vec4(pool, 1.);
        #include <colorspace_fragment>
      }`,
  }), false);
  add(streams, new T.ShaderMaterial({
    uniforms: { t: time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float t;
      varying float glint;
      void main() {
        vec3 p = position;
        if (uv.x > 1.5) {
          float u = fract(t*2.5 + uv.x);
          p += vec3(.17*u*cos(uv.y), .52*u*(1.-u), .17*u*sin(uv.y));
          glint = 1.-u*.42;
        } else {
          float flow = sin(uv.x*46. - t*19. + uv.y*6.283);
          p += normal*.006*flow;
          glint = 1.-abs((normalMatrix*normal).z)*.65 + .3*flow;
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      varying float glint;
      void main() {
        gl_FragColor = vec4(vec3(.25,.52,.62) + glint*.75, .36 + .58*glint);
        #include <colorspace_fragment>
      }`,
  }), false);
  return (t) => { time.value = t; };
}
