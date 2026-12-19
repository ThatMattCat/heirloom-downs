import * as T from 'three';
import { makeHorse } from './horse.js';
import { createLand } from './land.js';
import { buildPaddock } from './paddock.js';
import { buildEstate } from './estate.js';
import { archiveRoom } from './archive-room.js';
import { familyRecords } from './family.js';
import { pose, createTrack } from './track.js';
import { appearance, clamp, silks, designs, metals } from './career.js';

function dispose(root) {
  const seen = new Set();
  function free(x) {
    if (x && !seen.has(x)) {
      seen.add(x);
      x.dispose?.();
    }
  }
  function mat(m) {
    if (!m) return;
    if (Array.isArray(m)) return m.forEach(mat);
    for (const k in m) if (m[k]?.isTexture) free(m[k]);
    if (m.uniforms)
      for (const k in m.uniforms) if (m.uniforms[k].value?.isTexture) free(m.uniforms[k].value);
    free(m);
  }
  root.traverse((o) => {
    if (o.isInstancedMesh) free(o);
    free(o.geometry);
    mat(o.material);
    free(o.shadow);
    free(o.skeleton);
  });
  root.removeFromParent();
}
const vec = (...v) => new T.Vector3(...v),
  { sin, cos, PI, exp } = Math;
function contact(radius = 1) {
  const e = document.createElement('canvas');
  e.width = e.height = 96;
  const c = e.getContext('2d'),
    g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, 'rgba(25,14,4,.61)');
  g.addColorStop(0.62, 'rgba(31,22,8,.27)');
  g.addColorStop(1, 'rgba(37,25,12,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  const m = new T.Mesh(
    new T.PlaneGeometry(1.6 * radius, 3.2 * radius),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(e),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  m.rotation.x = -PI / 2;
  m.position.y = 0.024;
  return m;
}
function grade() {
  return new T.ShaderMaterial({
    uniforms: {
      img: { value: null },
      dep: { value: null },
      pixel: { value: new T.Vector2(1 / 900, 1 / 900) },
      focal: { value: 4 },
      strength: { value: 1 },
      rush: { value: 0 },
      late: { value: 0 },
    },
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 q;uniform sampler2D img,dep;uniform vec2 pixel;uniform float focal,strength,rush,late;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  float d=texture2D(dep,q).r;
  float dst=.08/(1.-d*(1.-.08/1400.));
  float diff=1.-focal/max(dst,.001);
  float b=smoothstep(.19,.88,diff)*strength+smoothstep(.38,1.35,-diff)*.46*strength;
  vec3 src=texture2D(img,q).rgb;
  vec2 center=q-.5;
  float len=dot(center,center);
  vec3 col=src;float w=1.;
  if(b>.08||rush*len>.02){
    float ang=hash(gl_FragCoord.xy)*6.2832;
    vec2 v=vec2(cos(ang),sin(ang));
    mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
    for(int j=0;j<12;j++){
      float f=(float(j)+.55)/12.;
      vec2 uv=q+v*pixel*sqrt(f)*b*3.4-center*(len*len)*rush*f*.22;
      vec3 p=texture2D(img,uv).rgb;
      float a=1.+min(1.4,dot(p,p)*.27);
      col+=p*a;w+=a;v=turn*v;
    }
    col/=w;
  }
  col=max(vec3(0.),col);
  vec3 bloom=max(vec3(0.),col-.67);
  col+=bloom*vec3(.065,.044,.009);
  float y=dot(col,vec3(.23,.69,.08));
  col=mix(vec3(y),col,1.085);
  col=max(vec3(0.),col*vec3(1.035,1.012,.995)+vec3(.0007,.0027,.0045)*(1.-min(1.,y*3.)));
  col=pow(col,vec3(1.055));
  col+=.029*late*vec3(1.,.45,.1);
  vec3 high=max(vec3(0.),col-.79);
  col=min(vec3(.79),col)+.21*(1.-exp(-4.76*high));
  col*=1.04-.60*len;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(hash(gl_FragCoord.yx)-.5)*.006;
 }`,
    depthTest: false,
    depthWrite: false,
  });
}
function kickup(scene, dirt) {
  const n = 320,
    mesh = new T.InstancedMesh(
      new T.TetrahedronGeometry(1),
      new T.MeshLambertMaterial({ flatShading: true }),
      n,
    );
  mesh.frustumCulled = false;
  scene.add(mesh);
  const dummy = new T.Object3D(),
    pool = Array.from({ length: n }, () => ({ life: -1, x: 0, y: 0, z: 0 }));
  let last = 0;
  for (let i = 0; i < n; i++)
    mesh.setColorAt(
      i,
      new T.Color(dirt ? 0xb37d4b : i % 4 === 2 ? 0x775435 : 0x72a338).multiplyScalar(
        0.65 + Math.random() * 0.82,
      ),
    );
  return (horses, dt) => {
    for (let h of horses) {
      if (h.speed < 3) continue;
      const { x, z, yaw } = h.position;
      for (let i = 0; i < dt * 35 + Math.random() - 1; i++) {
        let q = pool[last++ % n],
          a = sin(yaw),
          b = cos(yaw),
          l = Math.random() > 0.5 ? 0.19 : -0.19;
        q.x = x + 0.88 * a + l * b;
        q.z = z + 0.88 * b - l * a;
        q.y = 0.07;
        q.tx = Math.random() * 1.4 - 0.7 + 2 * a;
        q.tz = Math.random() * 1.4 - 0.7 + 2 * b;
        q.ty = 0.7 + Math.random() * 2.1;
        q.life = 0.33 + Math.random() * 0.32;
        q.size = (dirt ? 0.041 : 0.028) * (0.5 + Math.random());
      }
    }
    let j = 0;
    for (let p of pool)
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.tx * dt;
        p.y += p.ty * dt;
        p.z += p.tz * dt;
        p.ty -= 10 * dt;
        if (p.y < 0) p.life = -1;
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.ty * 2, p.life * 25, p.tx * 7);
        let k = p.size * clamp(p.life * 5, 0, 1);
        dummy.scale.set(k * 1.45, k * 0.55, k);
        dummy.updateMatrix();
        mesh.setMatrixAt(j++, dummy.matrix);
      }
    mesh.count = j;
    mesh.instanceMatrix.needsUpdate = true;
  };
}
export class World {
  constructor(canvas, quality) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({
      canvas,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: false,
      antialias: false,
    });
    const r = this.renderer;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    r.outputColorSpace = T.SRGBColorSpace;
    this.cam = new T.PerspectiveCamera(38, innerWidth / innerHeight, 0.08, 1400);
    this.post = new T.Scene();
    this.quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.shader = grade();
    this.post.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.shader));
    this.rt = new T.WebGLRenderTarget(10, 10, {
      type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
      depthTexture: new T.DepthTexture(10, 10),
      samples: 4,
    });
    this.shader.uniforms.img.value = this.rt.texture;
    this.shader.uniforms.dep.value = this.rt.depthTexture;
    this.portraits = new Map();
    this.quality = quality;
    this.autoScale = 1;
    this.focus = vec();
    this.angle = -0.37;
    this.face = this.angle;
    this.zoom = 1;
    this.zoomTo = 1;
    this.showcase = false;
    this.res();
    this.t = 0;
  }
  res() {
    let w = innerWidth,
      h = innerHeight;
    this.narrow = w <= 730 && h > w;
    let mul =
      this.quality === 'High'
        ? Math.min(devicePixelRatio, 2)
        : this.quality === 'Low'
          ? 0.8
          : Math.min(devicePixelRatio, 1.5) * this.autoScale;
    mul = Math.min(mul, Math.sqrt((this.quality === 'High' ? 5500000 : 2600000) / (w * h)));
    this.renderer.setPixelRatio(mul);
    this.renderer.setSize(w, h, false);
    let W = this.canvas.width,
      H = this.canvas.height;
    this.rt.samples = this.quality === 'Low' ? 0 : 4;
    this.rt.setSize(W, H);
    this.shader.uniforms.pixel.value.set(1 / W, 1 / H).multiplyScalar(H / 940);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  clear() {
    if (this.scene) {
      this.tour?.dispose?.();
      dispose(this.scene);
      this.scene.clear();
      this.scene = null;
      this.horse = null;
      this.group = null;
      this.debris = null;
      this.props = null;
      this.land = null;
      this.ring = null;
      this.tour = null;
    }
    this.renderer.renderLists.dispose();
  }
  project(x, y, z) {
    const q = vec(x, y, z).project(this.cam);
    return [(q.x + 1) * innerWidth * 0.5, (1 - q.y) * innerHeight * 0.5];
  }
  portrait(h) {
    const k = h.color + '-' + h.blaze;
    if (!this.portraits.has(k)) this.portraits.set(k, this.portraitCanvas(h, 176).toDataURL());
    return this.portraits.get(k);
  }
  portraitCanvas(h, size) {
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(22, 1, 0.025, 30),
      a = makeHorse(appearance(h));
    const sun = new T.DirectionalLight(0xffeccc, 2.3),
      edge = new T.DirectionalLight(0xffd498, 3.2);
    sun.position.set(-3, 4, -4);
    edge.position.set(4, 2, 2);
    scene.add(new T.HemisphereLight(0xe8f6ff, 0xffe6ce, 1.8), sun, edge, a.root);
    a.update(0.1, 0, 0, 0);
    cam.position.set(-2.3, 1.76, -2.45);
    cam.lookAt(0, 1.73, -1.02);
    const r = this.renderer, rt = new T.WebGLRenderTarget(size, size, { samples: 4 });
    const stride = size * 4, data = new Uint8Array(size * stride);
    rt.texture.colorSpace = T.SRGBColorSpace;
    try {
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.render(scene, cam);
      r.readRenderTargetPixels(rt, 0, 0, size, size, data);
    } finally {
      r.setRenderTarget(null);
      r.setClearColor(0, 1);
      rt.dispose();
      dispose(scene);
    }
    const el = document.createElement('canvas');
    el.width = el.height = size;
    const ctx = el.getContext('2d'), im = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const offset = (size - 1 - y) * stride;
      im.data.set(data.subarray(offset, offset + stride), y * stride);
    }
    ctx.putImageData(im, 0, 0);
    return el;
  }
  exhibit(h, style, silk, tier, record) {
    this.stable(h, style, silk);
    this.horse.root.visible = false;
    this.statue = monument(this.scene, h, tier, record);
    this.showcase = true;
    this.face = this.angle = -0.16;
    this.zoom = this.zoomTo = 1.06;
  }
  stable(h, design = 0, silk = 0) {
    if (this.statue) {
      dispose(this.statue);
      this.statue = null;
    }
    if (this.horse) this.horse.root.visible = true;
    if (this.mode !== 'stable' || this.design !== design) {
      this.design = design;
      const scheme = designs[design];
      this.clear();
      this.mode = 'stable';
      const scene = (this.scene = new T.Scene());
      this.land = createLand(scene, { mode: 'stable', seed: 4, light: scheme.sky });
      this.props = buildPaddock(scene, design ? scheme.colors : null);
      this.hid = null;
      this.focus.set(0, 0, 0);
      this.reset();
    }
    if (this.hid !== h.id || this.silk !== silk) {
      this.silk = silk;
      if (this.horse) dispose(this.horse.root);
      this.horse = makeHorse(appearance({ ...h, design }, silk));
      this.hid = h.id;
      this.horse.root.position.y = -0.035;
      this.scene.add(this.horse.root);
      this.face = -0.37;
      this.zoomTo = 1;
      this.angle = -0.37;
      this.zoom = 1;
    }
  }
  reset() {
    this.showcase = false;
    this.nuzzle = 0;
    this.grooming = false;
    this.face = -0.37;
    this.zoomTo = 1;
  }
  gallery(s, records) {
    const { facts } = records ?? familyRecords(s);
    return archiveRoom(s, (h) => this.portraitCanvas(h, 512), facts, dispose);
  }
  previewArchive(s, entry, records) {
    this.clear();
    this.mode = 'estate';
    this.face = this.angle = 0;
    this.zoom = this.zoomTo = 1;
    const interior = this.gallery(s, records);
    this.scene = interior.scene;
    interior.show(entry);
    const stop = { type: 'archive', preview: true, name: 'Archive', icon: 'BookOpen', items: [entry] };
    this.tour = {
      stops: [stop], current: { stop, index: 0, item: entry }, interior,
      turn: (a) => clamp(a, -0.29, 0.29),
      visit() {},
    };
  }
  estate(s, records) {
    this.clear();
    this.mode = 'estate';
    this.cam.clearViewOffset();
    this.focus.set(0, 0, -2);
    this.face = this.angle = 0;
    this.zoom = this.zoomTo = 1;
    this.scene = new T.Scene();
    this.land = createLand(this.scene, {
      mode: 'estate', light: designs[s.book.style].sky, season: Math.floor(s.week / 6) % 4,
    });
    this.tour = buildEstate(this.scene, s, this.land.maps, {
      contact, monument, dispose, createArchive: () => this.gallery(s, records),
    });
  }
  race(c, runners) {
    this.clear();
    this.rushEase = 0;
    this.side = 0;
    this.mode = 'race';
    const scene = (this.scene = new T.Scene());
    this.land = createLand(scene, { mode: 'race', seed: c.seed, light: c.light });
    this.props = createTrack(scene, c);
    this.course = c;
    this.group = runners.map((r, i) => {
      const h = makeHorse({ ...appearance(r, r.silk, i + 1, true), lite: !r.player });
      h.root.add(contact());
      scene.add(h.root);
      return h;
    });
    this.debris = kickup(scene, c.surface === 'Dirt');
    const ring = (this.ring = new T.Mesh(
      new T.RingGeometry(0.91, 0.955, 64),
      new T.MeshBasicMaterial({
        color: 0xffdc79,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    ));
    ring.rotation.x = -PI / 2;
    ring.scale.set(0.8, 1.55, 1);
    scene.add(ring);
  }
  draw(dt, state) {
    this.t += dt;
    let {
        cam,
        renderer: r,
        scene,
        t,
        shader: { uniforms: u },
      } = this,
      w = innerWidth,
      h = innerHeight;
    if (!scene) return;
    u.late.value = 0;
    u.rush.value = 0;
    if (this.mode === 'stable' || this.tour) {
      this.angle += (this.face - this.angle) * (1 - exp(-dt * 9));
      this.zoom += (this.zoomTo - this.zoom) * (1 - exp(-dt * 8));
    }
    if (this.tour?.interior) {
      const head = document.querySelector('.tour:not(.hidden) .tourhead');
      const foot = document.querySelector('.tour:not(.hidden) .tourfoot');
      const top = head?.getBoundingClientRect().bottom ?? 0;
      const bottom = foot?.getBoundingClientRect().top ?? h;
      const controls = foot?.querySelector(':scope > .row')?.getBoundingClientRect();
      const side = controls && controls.top < bottom ? w - controls.left : 0;
      const room = this.tour.interior;
      scene = room.scene;
      u.focal.value = room.update(cam, this.angle, this.zoom, w, h, top, bottom, side);
      u.strength.value = 0;
    } else if (this.tour) {
      if (cam.view?.enabled) cam.clearViewOffset();
      u.focal.value = this.tour.update(t, dt, cam, this.angle, this.zoom);
      u.strength.value = 0.6 + 0.65 * clamp((14 - u.focal.value) / 6, 0, 1);
    } else if (this.mode === 'stable') {
      const narrow = this.narrow,
        full = this.showcase,
        aspect = w / h;
      const framing =
          Math.max(full ? 4.95 : 5.18, (full ? 5.6 : narrow ? 5.9 : 8.25) / aspect) * this.zoom,
        d = Math.min(framing, 5.85);
      cam.fov = (2 * Math.atan((Math.tan((37 * PI) / 360) * framing) / d) * 180) / PI;
      const p = this.angle + sin(t * 0.19) * 0.015;
      cam.position.set(-cos(p) * d, 1.34 + Math.cos(t * 0.32) * 0.032, sin(p) * d);
      cam.lookAt(0, 1.097 + (1 - this.zoom) * 1.16, (this.zoom - 1) * 1.44);
      cam.setViewOffset(
        w,
        h,
        full ? 0 : narrow ? 0 : -w * 0.144,
        this.statue ? h * 0.038 : full ? 0 : narrow ? h * 0.18 : h * 0.027,
        w,
        h,
      );
      this.horse.update(t, 0, 0, 0, this.nuzzle || 0);
      this.nuzzle = Math.max(0, (this.nuzzle || 0) - dt);
      this.props.update(t);
      u.focal.value = d;
      u.strength.value = 1.07;
    } else {
      let { horses, time, camIndex, playerIndex, clock, ending, replay } = state;
      const { distance } = this.course,
        pl = horses[playerIndex];
      for (let i = 0; i < horses.length; i++) {
        const a = horses[i],
          b = this.group[i],
          p = pose(a.d - distance, a.lane);
        a.position = p;
        b.root.position.set(p.x, 0.01, p.z);
        b.root.rotation.set(
          0,
          p.yaw - Math.atan2(a.vx || 0, Math.max(6, a.speed)) * 0.65,
          0.014 * (a.vx || 0) + 0.035 * (a.turn || 0),
          'YXZ',
        );
        b.update(time, a.speed, a.effort, i * 0.278);
        b.root.visible = true;
      }
      const p = pl.position;
      this.props.update(t, pl.d, clock);
      this.focus.set(p.x, 0, p.z);
      this.ring.position.set(p.x, 0.047, p.z);
      this.ring.rotation.set(-PI / 2, p.yaw, 0, 'YXZ');
      this.debris(horses, dt);
      let aim = vec(),
        position = vec(),
        mode = camIndex;
      this.rushEase =
        (this.rushEase || 0) + ((pl.surge > 0 ? 1 : 0) - (this.rushEase || 0)) * (1 - exp(-dt * 7));
      function local(x, y, z) {
        return vec(p.x + cos(p.yaw) * x + sin(p.yaw) * z, y, p.z - sin(p.yaw) * x + cos(p.yaw) * z);
      }
      const gone = clock < 0 ? 0 : clamp(pl.d / 28, 0, 1);
      if (ending) mode = 3;
      if (clock < 0 || (pl.d < 5 && mode === 3)) mode = 0;
      if (mode !== 3) this.side = 0;
      cam.clearViewOffset();
      if (mode === 0 || mode === 1) {
        const wide = mode === 1,
          raw = wide ? 8.7 : 6.05,
          dist = raw + this.rushEase * 0.38 + (h < 560 ? 0.48 : 0);
        const bob = Math.sin(t * 13) * 0.023 * pl.effort,
          raise = wide ? 2.36 : 0.1;
        position = local(0.15 + 0.38 * gone, 2.86 + raise + bob + 1.2 * (1 - gone), dist);
        const near = pose(pl.d - distance + 3.55, pl.lane);
        aim.set(
          near.x,
          1.14 + raise * 0.28 + 0.08 * (1 - gone) - (w < h ? 0.37 : h < 560 ? 0.31 : 0),
          near.z,
        );
        cam.fov = (wide ? 50 : 49) + (narrowCam() ? 10 : 0) + this.rushEase * 3;
        for (let a of horses) {
          if (
            a !== pl &&
            a.d < pl.d - 1.55 &&
            a.d > pl.d - dist - 1.65 &&
            Math.abs(a.lane - pl.lane) < 0.98 &&
            (!wide || a.d < pl.d - 4)
          )
            this.group[a.index].root.visible = false;
        }
      } else if (mode === 2) {
        // Follow the poll through each stride. Mount the camera just ahead of the helmet.
        const mount = this.group[playerIndex].root;
        const head = mount.getObjectByName('Thoroughbred')?.skeleton?.bones[2];
        const poll = head ? vec(1.056, 2.044, 0).applyMatrix4(head.matrix).y : 1.84;
        const eye = 2.166 + clamp((poll - 1.84) * 0.51, -0.068, 0.145);
        position = vec(0, eye, -0.685).applyQuaternion(mount.quaternion).add(mount.position);
        aim = local(0, eye - 1.05, -8.7);
        cam.fov = 69;
      } else if (mode === 4) {
        position = local(-9.2 - pl.lane * 0.85, 13.4 + sin(time * 0.3) * 1.9, 12.6);
        const ahead = pose(pl.d - distance + 6.5, pl.lane * 0.55);
        aim.set(ahead.x, 0.65, ahead.z);
        cam.fov = w < h ? 61 : 40;
      } else if (mode === 5) {
        position = local(-10.1 - pl.lane * 0.8, 8.2 + 1.3 * sin(time * 0.52), -15.5);
        aim = local(-pl.lane * 0.42, 1.68, 1.05);
        cam.fov = w < h ? 55 : 36;
      } else {
        if (!this.side) this.side = pl.lane < -2 ? 1 : -1;
        if (pl.lane < -4.4) this.side = 1;
        else if (pl.lane > 4.4) this.side = -1;
        const side = this.side,
          far = replay ? 9.1 : 7.25;
        position = local(
          side * far,
          2.29 + 0.94 * (1 + sin(time * 0.6)) + clamp((-pl.lane - 2) * 0.23, 0, 1.35),
          sin(time * 0.5) * 2.5 - 1.45,
        );
        aim = local(0, 1.22, -0.45);
        cam.fov = (replay ? 32 : 34) * Math.max(1, 0.86 / Math.max(0.42, w / h));
      }
      function narrowCam() {
        return w < h;
      }
      cam.position.copy(position);
      cam.lookAt(aim);
      cam.updateProjectionMatrix();
      this.ring.visible = !replay && (mode === 1 || mode === 3 || mode === 4 || clock < 1);
      u.focal.value = position.distanceTo(this.focus);
      u.strength.value = mode === 3 ? 0.74 : 0.17;
      u.rush.value = this.rushEase * 0.9;
      u.late.value = this.course.light === 'sunset' ? 1 : 0;
    }
    if (!this.tour?.interior) this.land.update(t, cam, this.focus);
    if (this.quality === 'Low') {
      r.setRenderTarget(null);
      r.render(scene, cam);
      return;
    }
    r.setRenderTarget(this.rt);
    r.render(scene, cam);
    r.setRenderTarget(null);
    r.render(this.post, this.quadCam);
  }
}

// A metal casting uses the horse's own rig and markings, frozen mid-stride.
function monument(scene, h, tier, record) {
  const group = new T.Group();
  scene.add(group);
  const env = document.createElement('canvas');
  env.width = 768;
  env.height = 384;
  const ctx = env.getContext('2d'),
    g = ctx.createLinearGradient(0, 0, 0, 384);
  for (const [d, c] of [
    [0, '#fff8df'],
    [0.26, '#86a3bb'],
    [0.4, '#fff7dd'],
    [0.49, '#f9f5e9'],
    [0.51, '#132023'],
    [0.64, '#28322e'],
    [0.7, '#cbb798'],
    [0.9, '#191b23'],
    [1, '#4e5148'],
  ])
    g.addColorStop(d, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 384);
  ctx.fillStyle = '#fffffe';
  for (let i of [60, 212, 420, 657]) ctx.fillRect(i, 55, 38, 146);
  const reflection = new T.CanvasTexture(env);
  reflection.colorSpace = T.SRGBColorSpace;
  reflection.mapping = T.EquirectangularReflectionMapping;
  const metal = new T.MeshStandardMaterial({
      color: metals[tier][3],
      metalness: 0.88,
      roughness: 0.24,
      envMap: reflection,
      envMapIntensity: 1.15,
    }),
    stone = new T.MeshStandardMaterial({ color: 0x14252a, roughness: 0.45, metalness: 0.2 }),
    accent = new T.MeshStandardMaterial({
      color: 0xe1bc7f,
      roughness: 0.32,
      metalness: 0.6,
      envMap: reflection,
    });
  const a = makeHorse(appearance(h));
  a.update(0.28, 18, 0.8, [0.04, 0.36, 0.69][tier]);
  const mesh = a.root.getObjectByName('Thoroughbred');
  const tint = mesh.geometry.getAttribute('color');
  for (let i = 0; i < tint.count; i++) {
    const k = 0.66 + 0.3 * Math.sqrt(Math.max(0, tint.getX(i)));
    tint.setXYZ(i, k, k, k);
  }
  mesh.material.dispose();
  mesh.material = metal.clone();
  mesh.material.vertexColors = true;
  a.root.scale.setScalar(0.84);
  a.root.position.set(0, 0.55, 0.04);
  group.add(a.root);
  function part(geo, mat, x, y, z) {
    const o = new T.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  }
  function base(w, d, y, height, mat) {
    const b = part(new T.CylinderGeometry(1, 1.015, height, 8, 1, false, Math.PI / 8), mat, 0, y, 0);
    b.scale.set(w, 1, d);
    return b;
  }
  base(0.66, 1.68, 0.02, 0.1, stone);
  base(0.64, 1.65, 0.093, 0.042, accent);
  base(0.59, 1.54, 0.25, 0.29, stone);
  base(0.61, 1.57, 0.409, 0.036, accent);
  base(0.64, 1.64, 0.456, 0.07, stone);
  base(0.6, 1.59, 0.502, 0.025, metal);
  for (const z of [-0.32, 0.36]) {
    const arm = part(new T.CylinderGeometry(0.041, 0.063, 1.075, 12), metal, 0, 1.001, z);
    arm.rotation.x = z * 0.85;
  }
  const plaque = document.createElement('canvas');
  plaque.width = 1024;
  plaque.height = 158;
  const c = plaque.getContext('2d');
  c.fillStyle = '#132522';
  c.fillRect(0, 0, 1024, 158);
  c.strokeStyle = '#eccf8b';
  c.lineWidth = 5;
  c.strokeRect(4, 4, 1016, 150);
  c.lineWidth = 1;
  c.strokeRect(13, 13, 998, 132);
  c.fillStyle = '#ffe0a4';
  c.textAlign = 'center';
  c.font = '700 78px CG,Georgia,serif';
  c.fillText((record?.name || h.name).toUpperCase(), 512, 86, 840);
  c.font = '600 29px DM,sans-serif';
  c.fillText(
    (record?.wins ?? h.wins) +
      ' WINS    •    ' +
      (record?.starts ?? h.starts) +
      ' STARTS    •    GEN ' +
      h.generation,
    512,
    129,
  );
  const map = new T.CanvasTexture(plaque);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  for (const sign of [-1, 1]) {
    const face = part(
      new T.PlaneGeometry(1.48, 0.229),
      new T.MeshBasicMaterial({ map }),
      sign * 0.562,
      0.25,
      0,
    );
    face.rotation.y = (sign * Math.PI) / 2;
  }
  return group;
}
