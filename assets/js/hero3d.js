/* =========================================================
   Vondeberi: the hero scene (three.js)
   Cranberries whose skin opens to show the PAC molecule inside.
   Loaded on demand by home.js; if it can't run, the photo stays.
   ========================================================= */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;

/* ---------- light: a small studio, rendered once into a reflection map ---------- */
function studio(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#12060f');
  const box = (color, power, w, h, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  box('#fff4f0', 13, 4.2, 2.6, [-4.5, 5.5, 4]);   // key softbox
  box('#ffd9e6', 5, .7, 7, [6.5, 1, 1.5]);        // strip on the right edge
  box('#c58bd0', 3.2, 6, 1.4, [0, -6, 1]);        // lilac bounce
  box('#ff9ab8', 3, 3, 5, [-6.5, -1, -3.5]);      // rim behind
  const p = new THREE.PMREMGenerator(renderer);
  const t = p.fromScene(s, .035).texture;
  p.dispose();
  return t;
}

/* ---------- the cranberry ---------- */
function berryGeometry(detail) {
  const g = new THREE.SphereGeometry(1, detail, Math.round(detail * .75));
  const a = g.attributes.position, v = V();
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i).normalize();
    const pole = Math.acos(clamp(v.y, -1, 1)), foot = Math.PI - pole;
    // slightly long, a puckered blossom end on top and a shallow stem end below
    let r = 1 + .012 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) + .014 * Math.exp(-((pole - .4) ** 2) / .03);
    r -= .1 * Math.exp(-(pole * pole) / .045) + .06 * Math.exp(-(foot * foot) / .02);
    a.setXYZ(i, v.x * r, v.y * r * 1.05, v.z * r);
  }
  g.computeVertexNormals();
  return g;
}

function calyxGeometry() {
  // five short dried petals around the blossom end
  const pos = [], idx = [];
  for (let p = 0; p < 5; p++) {
    const a = p / 5 * Math.PI * 2, base = pos.length / 3, w = .5;
    [[.03, .955, 0], [.09, .972, -w], [.09, .972, w], [.15, 1.0, -w * .6], [.15, 1.0, w * .6], [.2, 1.045, 0]].forEach(([r, y, o]) => pos.push(Math.cos(a + o) * r, y, Math.sin(a + o) * r));
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4, base + 3, base + 5, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const NOISE = /* glsl */`
  float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return vn(p)*.5 + vn(p*2.1+7.)*.27 + vn(p*4.3+3.)*.15 + vn(p*8.7)*.08; }`;

// one material per berry: every berry opens on its own
function skin(kind, seed) {
  const u = { uDir: { value: V(0, 0, 1) }, uOpen: { value: 0 }, uSeed: { value: seed } };
  const m = new THREE.MeshPhysicalMaterial(kind === 'skin'
    ? { color: '#ffffff', roughness: .34, clearcoat: 1, clearcoatRoughness: .13, side: THREE.DoubleSide, envMapIntensity: 1 }
    : { color: '#8a4a3c', roughness: .8, side: THREE.DoubleSide, envMapIntensity: .7 });
  m.alphaToCoverage = true; // smooth edge around the opening
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform vec3 uDir; uniform float uOpen; uniform float uSeed; float gEdge;\n${NOISE}`)
      // the opening: everything within uOpen radians of uDir is gone
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 dirP = normalize(vP);
        float ang = acos(clamp(dot(dirP, uDir), -1., 1.));
        gEdge = ang - uOpen - (vn(dirP * 1.5 + uSeed) - .5) * .26 * smoothstep(0., .25, uOpen);
        float cover = uOpen > .002 ? smoothstep(0., max(fwidth(gEdge) * 1.6, .0001), gEdge) : 1.;
        if (cover <= 0.) discard;`)
      .replace('#include <opaque_fragment>', 'diffuseColor.a = cover;\n#include <opaque_fragment>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uOpen > .002) totalEmissiveRadiance += vec3(1., .42, .56) * (exp(-gEdge * 120.) * 1.1 + exp(-gEdge * 11.) * .09);`);
    if (kind !== 'skin') return;
    s.fragmentShader = s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float big = fbm(dirP * 1.7 + uSeed), fine = fbm(dirP * 11. + uSeed);
        vec3 col = mix(vec3(.115, .003, .016), vec3(.43, .010, .035), smoothstep(.28, .68, big));
        col = mix(col, vec3(.62, .07, .055), smoothstep(.55, .9, big + dirP.x * .18) * .55);
        col *= .82 + .36 * fine;
        // pale freckles, darker towards the blossom end
        col += vec3(.30, .10, .08) * smoothstep(.76, .86, vn(dirP * 58. + uSeed)) * .3;
        col = mix(col, vec3(.05, .004, .010), smoothstep(.965, .998, dirP.y) * .7);
        // inside of the skin
        if (!gl_FrontFacing) col = mix(vec3(.10, .012, .045), vec3(.23, .035, .085), smoothstep(.3, .7, big));
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = gl_FrontFacing ? .30 + .22 * fine : .8;`)
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n if (!gl_FrontFacing) discardCoat = 0.;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= discardCoat;')
      .replace('void main() {', 'float discardCoat = 1.;\nvoid main() {')
      // a soft bloom on the silhouette, like light through thin skin
      .replace('#include <opaque_fragment>', `
        if (gl_FrontFacing) { float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2); outgoingLight += vec3(.62, .09, .19) * fr * .5; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'vb-' + kind;
  return { m, u };
}

/* ---------- the molecule: same structure as the #mol drawing, given depth ---------- */
const PATHS = [
  [[210, 200], [230, 165.4], [270, 165.4], [290, 200], [270, 234.6], [230, 234.6], [210, 200]],
  [[290, 200], [310, 165.4], [350, 165.4], [370, 200], [350, 234.6], [310, 234.6], [290, 200]],
  [[370, 200], [405, 180], [440, 200], [480, 200], [500, 234.6], [480, 269.2], [440, 269.2], [420, 234.6], [440, 200]],
  [[250, 234.6], [240, 290]],
  [[200, 324], [220, 289.4], [260, 289.4], [280, 324], [260, 358.6], [220, 358.6], [200, 324]],
  [[280, 324], [300, 289.4], [340, 289.4], [360, 324], [340, 358.6], [300, 358.6], [280, 324]],
  [[360, 324], [395, 304], [430, 324], [470, 324], [490, 358.6], [470, 393.2], [430, 393.2], [410, 358.6], [430, 324]],
];
const ENDS = [[230, 165.4], [480, 200], [500, 234.6], [220, 358.6], [490, 358.6], [470, 393.2]];
const at = ([x, y]) => V((x - 350) / 205, (280 - y) / 205, .1 * Math.sin((x - 350) / 70) + (y < 260 ? .16 : -.16));

function moleculeParts() {
  const bonds = [], atoms = new Map(), key = (p) => p.join();
  PATHS.forEach((path) => path.forEach((p, i) => {
    if (!(p[0] === 250 && p[1] === 234.6) && !(p[0] === 240)) atoms.set(key(p), at(p));
    if (i) bonds.push([at(path[i - 1]), at(p)]);
  }));
  return { bonds, atoms: [...atoms.entries()].map(([k, v]) => [v, ENDS.some((e) => key(e) === k)]) };
}

function molecule(parts, geo, mats) {
  const g = new THREE.Group(), o = new THREE.Object3D();
  const b = new THREE.InstancedMesh(geo.bond, mats.bond, parts.bonds.length);
  parts.bonds.forEach(([p, q], i) => {
    o.position.copy(p).add(q).multiplyScalar(.5); o.scale.set(1, p.distanceTo(q), 1);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); o.updateMatrix(); b.setMatrixAt(i, o.matrix);
  });
  o.quaternion.identity();
  [false, true].forEach((end) => {
    const list = parts.atoms.filter((a) => a[1] === end), n = new THREE.InstancedMesh(geo.atom, end ? mats.end : mats.atom, list.length);
    list.forEach(([p], i) => { o.position.copy(p); o.scale.setScalar(end ? 1.75 : 1); o.updateMatrix(); n.setMatrixAt(i, o.matrix); });
    g.add(n);
  });
  g.add(b);
  g.traverse((n) => { n.frustumCulled = false; });
  return g;
}

/* ---------- the scene ---------- */
export default function hero3d(canvas, isCompact = () => false) {
  let compact = isCompact();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 60);
  cam.position.z = 10;
  scene.environment = studio(renderer);
  scene.fog = new THREE.Fog('#22101f', 9.5, 17);
  const key = new THREE.DirectionalLight('#fff0ea', 1.5); key.position.set(-4, 6, 6); scene.add(key);

  const geo = { bond: new THREE.CylinderGeometry(.0135, .0135, 1, 10), atom: new THREE.SphereGeometry(.03, 20, 14) };
  const mats = {
    bond: new THREE.MeshStandardMaterial({ color: '#f6cfdc', roughness: .3, emissive: '#f2b5c9', emissiveIntensity: .22 }),
    atom: new THREE.MeshStandardMaterial({ color: '#f2b5c9', roughness: .2, emissive: '#f2b5c9', emissiveIntensity: .2 }),
    end: new THREE.MeshStandardMaterial({ color: '#c62a58', roughness: .18, emissive: '#b3234c', emissiveIntensity: .35 }),
  };
  const parts = moleculeParts(), calyx = calyxGeometry(), big = berryGeometry(compact ? 110 : 170), small = berryGeometry(64);

  // x and y are fractions of the half screen, z is depth, r the radius
  const LAYOUTS = {
    small: [[.18, .44, 0, 1.12], [-.86, .84, -2.6, .5], [.98, -.08, -1.4, .42], [-.72, .14, -3.6, .4], [.62, 1.0, -4.4, .5]],
    wide: [[.51, .1, 0, 1.6], [.03, .74, -3.2, .52], [.97, .74, -1.6, .56], [1.04, -.5, 1.0, .46], [-.4, .92, -5.4, .6], [.1, -.2, -4.6, .44], [.75, -1.04, -3.4, .6]],
  };
  const berries = LAYOUTS[compact ? 'small' : 'wide'].map(([x, y, z, r], i) => {
    const g = new THREE.Group(), body = new THREE.Group(), a = skin('skin', i * 5.3 + 1), c = skin('calyx', i * 5.3 + 1);
    c.u.uDir = a.u.uDir; c.u.uOpen = a.u.uOpen; c.u.uSeed = a.u.uSeed;
    body.add(new THREE.Mesh(i ? small : big, a.m), new THREE.Mesh(calyx, c.m));
    body.rotation.set(i ? i * 1.3 : .62, i * 2.1, i ? i * .9 : -.62);
    const mol = molecule(parts, geo, mats); mol.scale.setScalar(.76);
    g.add(body, mol); scene.add(g);
    return { g, body, mol, u: a.u, x, y, z, r, i, seed: i * 1.7, px: 0, py: 0, dir: V(0, 0, 1), own: V(Math.sin(i * 2.4) * .6, Math.cos(i * 1.9) * .6, .75).normalize(), size: 0 };
  });
  const main = berries[0];

  // what home.js animates: rise = entrance, peel = the window, scroll = 0..1 story
  const st = { rise: 0, peel: 0, close: 0, open: 0, travel: 0, lift: 0 };
  const mouse = { x: 0, y: 0, on: false, sx: 0, sy: 0 };
  const view = { w: 1, h: 1, hx: 1, hy: 1 };
  const out = { x: 0, y: 0, r: 0 };
  const q = new THREE.Quaternion(), t3 = V(), want = V();

  const fit = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    compact = isCompact();
    berries.forEach((b) => {
      const l = LAYOUTS[compact ? 'small' : 'wide'][b.i];
      b.g.visible = !!l;
      if (l) [b.x, b.y, b.z, b.r] = l;
    });
    view.w = canvas.clientWidth; view.h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, compact ? 1.6 : 1.75));
    renderer.setSize(view.w, view.h, false);
    cam.aspect = view.w / view.h; cam.updateProjectionMatrix();
    view.hy = Math.tan(cam.fov * Math.PI / 360) * cam.position.z; view.hx = view.hy * cam.aspect;
  };

  function frame(t, k) {
    const e = 1 - Math.pow(.93, k);
    mouse.sx += (mouse.x - mouse.sx) * e; mouse.sy += (mouse.y - mouse.sy) * e;
    const fitR = compact ? Math.min(1, view.hx / 1.35) : clamp(view.hx / 4.2, .62, 1.12);
    berries.forEach((b) => {
      const hero = b === main, depth = (cam.position.z - b.z) / cam.position.z;
      const rise = clamp(st.rise * 1.5 - b.i * .07, 0, 1), ease = 1 - Math.pow(1 - rise, 3);
      // place
      let x = b.x * view.hx * depth, y = b.y * view.hy * depth;
      if (hero) y += view.hy * (st.lift + (compact && view.h < 720 ? .16 : 0));
      if (hero) { x = mix(x, (compact ? 0 : .42) * view.hx, st.travel); y = mix(y, (compact ? .36 : .02) * view.hy, st.travel); } else y += st.travel * (1.1 + b.i * .16) * (b.i % 2 ? 1 : -.5) * .8;
      y += Math.sin(t * .5 + b.seed) * (hero ? .05 : .11) - (1 - ease) * (3.2 + b.i * .5);
      x += Math.cos(t * .38 + b.seed) * (hero ? .03 : .08);
      // near things follow the cursor more; small berries keep out of its way
      const par = hero ? .1 : .16 + (b.z + 5) * .035;
      x += mouse.sx * par; y += mouse.sy * par * .7;
      if (!hero && mouse.on) {
        const dx = x - mouse.sx * view.hx * depth, dy = y - mouse.sy * view.hy * depth, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 2) * .75;
        b.px += (dx / d * f - b.px) * e; b.py += (dy / d * f - b.py) * e;
      } else { b.px *= 1 - e; b.py *= 1 - e; }
      b.g.position.set(x + b.px, y + b.py, b.z);
      const r = b.r * fitR * (hero ? 1 + st.travel * .16 : 1) * mix(.6, 1, ease);
      b.g.scale.setScalar(r); b.size = r;
      // turn
      const spin = (hero ? .09 : .16 + b.i * .02) * k * .016;
      b.body.rotateY(spin); if (!hero) b.body.rotateX(spin * .6);
      b.mol.rotation.set(-.12 + Math.sin(t * .3 + b.seed) * .16 - mouse.sy * .22, Math.sin(t * .24 + b.seed) * .42 + mouse.sx * .4 + st.travel * .5, .1 + b.i * .8);
      // open
      let open;
      if (hero) {
        // the window faces the cursor; left alone it wanders over the near side
        if (mouse.on) { want.set((mouse.x * view.hx - b.g.position.x) / r, (mouse.y * view.hy - b.g.position.y) / r, 0); const l = want.length(); if (l > .62) want.multiplyScalar(.62 / l); } else want.set(-.26 + Math.sin(t * .33) * .3, .02 + Math.cos(t * .27) * .26, 0);
        want.z = Math.sqrt(1 - want.x ** 2 - want.y ** 2);
        b.dir.lerp(want, 1 - Math.pow(.94, k)).normalize();
        open = mix(st.peel * (1 - st.close) * (.68 + Math.sin(t * .7) * .025), 3.7, st.open);
      } else { b.dir.copy(b.own); open = 3.7 * clamp(st.open * 1.6 - .1 * b.i, 0, 1); }
      b.u.uDir.value.copy(b.dir).applyQuaternion(q.copy(b.body.quaternion).invert());
      b.u.uOpen.value = open; b.body.visible = open < 3.5;
      b.mol.visible = open > .01;
      b.mol.scale.setScalar(.76 * (1 + st.open * (hero ? .34 : .2)));
    });
    // where the ring goes, in pixels
    cam.updateMatrixWorld();
    t3.copy(main.g.position).project(cam);
    out.x = (t3.x * .5 + .5) * view.w; out.y = (.5 - t3.y * .5) * view.h; out.r = main.size / view.hy * view.h * .5;
    renderer.render(scene, cam);
    return out;
  }

  fit();
  renderer.compile(scene, cam);
  return { st, mouse, fit, frame };
}
