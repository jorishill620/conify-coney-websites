import * as THREE from './lib/three.module.js';
import { EffectComposer } from './lib/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from './lib/jsm/environments/RoomEnvironment.js';

/* ------------------------------------------------------------------ *
 *  processmining.nu — 3D hero intro
 *  Everything is a pure function of time t (seconds), so the same file
 *  drives the live preview and the frame-by-frame render (render.py).
 * ------------------------------------------------------------------ */

const W = 1920, H = 1080;
const DURATION = 7.5;
const PURPLE = 0x8b3dff;
const PARAMS = new URLSearchParams(location.search);
const RENDER_MODE = PARAMS.has('render');

/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
const easeOutExpo = x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeInOutSine = x => -(Math.cos(Math.PI * x) - 1) / 2;
const easeOutBack = (x, s = 1.9) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
const smooth = (a, b, x) => { const t = prog(x, a, b); return t * t * (3 - 2 * t); };
const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/* ---------- renderer ---------- */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 1);
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 400);

/* ---------- lights ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 0.15));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(3, 6, 12);
scene.add(key);
const rim = new THREE.DirectionalLight(0x9a5cff, 3.2);
rim.position.set(-8, 3, -6);
scene.add(rim);
const sweep = new THREE.PointLight(0xe6d8ff, 0, 40, 1.4);
scene.add(sweep);

/* ---------- materials ---------- */
const purpleMat = new THREE.MeshPhysicalMaterial({
  color: PURPLE, roughness: 0.32, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12,
  envMapIntensity: 0.7, emissive: 0x2a0a66, emissiveIntensity: 0.25,
});
const whiteMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 0.28, metalness: 0.0, clearcoat: 0.8, clearcoatRoughness: 0.2,
  envMapIntensity: 0.55, emissive: 0x000000, emissiveIntensity: 0,
});
const textPurpleMat = purpleMat.clone();

/* ---------- logo geometry ---------- */
// Source art: icon 175 px wide inside the 2000 px wordmark image. 1 unit = icon width / 2.
const K = 2 / 175;
const ICON_CX = 187.5, ICON_CY = 169.5;       // icon centre in image px
const wx = px => (px - ICON_CX) * K;
const wy = py => (ICON_CY - py) * K;

const iconGroup = new THREE.Group();
scene.add(iconGroup);

// tile: rounded square (radius 290/1024 of the side)
function roundedRect(sz, r) {
  const h = sz / 2, pts = [], N = 24;
  [[h - r, h - r, 0], [-h + r, h - r, Math.PI / 2], [-h + r, -h + r, Math.PI], [h - r, -h + r, Math.PI * 1.5]].forEach(([cx, cy, a0]) => {
    for (let i = 0; i <= N; i++) { const a = a0 + (i / N) * Math.PI / 2; pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
  });
  return new THREE.Shape(pts);
}
const TILE_D = 0.3;
const tileGeo = new THREE.ExtrudeGeometry(roundedRect(2, 0.566), {
  depth: TILE_D, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 6, curveSegments: 48,
});
tileGeo.translate(0, 0, -TILE_D / 2);
const tile = new THREE.Mesh(tileGeo, purpleMat);
iconGroup.add(tile);

// nodes + edges (coordinates from the 1024 px icon master)
const NODE_R = 0.1875;
const nodeFinal = [
  new THREE.Vector3(-0.4375, 0, 0),
  new THREE.Vector3(0.4375, 0.4375, 0),
  new THREE.Vector3(0.4375, -0.4375, 0),
];
const NODE_Z = TILE_D / 2 + 0.05 + 0.07;
const circle = new THREE.Shape(); circle.absarc(0, 0, NODE_R - 0.03, 0, Math.PI * 2, false);
const nodeGeo = new THREE.ExtrudeGeometry(circle, {
  depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 5, curveSegments: 48,
});
nodeGeo.translate(0, 0, -0.05);
const nodes = nodeFinal.map(() => { const m = new THREE.Mesh(nodeGeo, whiteMat); iconGroup.add(m); return m; });

const edgeShape = new THREE.Shape();
edgeShape.moveTo(0, -0.025); edgeShape.lineTo(1, -0.025); edgeShape.lineTo(1, 0.025); edgeShape.lineTo(0, 0.025); edgeShape.closePath();
const edgeGeo = new THREE.ExtrudeGeometry(edgeShape, {
  depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3,
});
edgeGeo.translate(0, 0, -0.04);
const edges = [1, 2].map(i => {
  const m = new THREE.Mesh(edgeGeo, whiteMat);
  const a = nodeFinal[0], b = nodeFinal[i];
  m.position.set(a.x, a.y, NODE_Z - 0.02);
  m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  m.userData.len = a.distanceTo(b);
  iconGroup.add(m);
  return m;
});

/* ---------- glow, shockwave, particles ---------- */
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = glowTexture();
function makeGlow(color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
  }));
  scene.add(s); return s;
}
const glowIcon = makeGlow(PURPLE);
const glowNu = makeGlow(PURPLE);

const ringMat = new THREE.MeshBasicMaterial({
  color: 0xb98bff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide,
});
const ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 160), ringMat);
const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.985, 1.0, 160), ringMat.clone());
ring.position.z = ring2.position.z = TILE_D / 2 + 0.2;
iconGroup.add(ring, ring2);

// light trails behind the three event-nodes
const TRAIL_N = 80;
const trailMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
trailMat.color.setRGB(1.2, 0.55, 2.4);
const trails = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), trailMat, TRAIL_N * 3);
trails.frustumCulled = false;
scene.add(trails);

// drifting dust for depth
const DUST_N = 420;
const dustBase = new Float32Array(DUST_N * 3);
for (let i = 0; i < DUST_N; i++) {
  dustBase[i * 3] = lerp(-22, 42, rand());
  dustBase[i * 3 + 1] = lerp(-13, 13, rand());
  dustBase[i * 3 + 2] = lerp(-45, 12, rand());
}
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST_N * 3);
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xc9a8ff, size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0.55,
  depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex,
}));
dust.frustumCulled = false;
scene.add(dust);

/* ---------- wordmark (Montserrat, built from the font outlines) ---------- */
const letters = [];             // { mesh, final:Vector3, i, purple }
const TEXT = 'processmining.nu';
let lockupCenterX = 0;

async function buildWordmark() {
  const buf = await (await fetch('lib/mont800.woff')).arrayBuffer();
  const font = opentype.parse(buf);
  const upm = font.unitsPerEm;
  const xh = font.tables.os2.sxHeight || upm * 0.517;
  const fontPx = 97 * upm / xh;                 // x-height of the reference art = 97 px
  const s = fontPx / upm;                       // font unit -> image px
  const glyphs = [...TEXT].map(ch => font.charToGlyph(ch));

  // pen positions, then tune tracking so ink spans 325 -> 1895 px like the reference
  const inkOf = (g, pen) => { const b = g.getBoundingBox(); return [pen + b.x1 * s, pen + b.x2 * s]; };
  let pens = [], pen = 0;
  glyphs.forEach(g => { pens.push(pen); pen += g.advanceWidth * s; });
  const firstL = inkOf(glyphs[0], 0)[0];
  const lastR = inkOf(glyphs[glyphs.length - 1], pens[pens.length - 1])[1];
  const track = ((1895 - 325) - (lastR - firstL)) / (glyphs.length - 1);
  pens = pens.map((p, i) => p + track * i);
  const offset = 325 - firstL;                  // ink of 'p' starts at 325 px
  const BASE_Y = 231.5;

  const DEPTH = 0.34;
  glyphs.forEach((g, i) => {
    const path = g.getPath(0, 0, fontPx);       // y-down, px
    const sp = new THREE.ShapePath();
    path.commands.forEach(c => {
      if (c.type === 'M') sp.moveTo(c.x, -c.y);
      else if (c.type === 'L') sp.lineTo(c.x, -c.y);
      else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
      else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
    });
    let shapes = sp.toShapes(false);
    if (g.name === 'o' && shapes[0] && shapes[0].holes.length === 0) shapes = sp.toShapes(true);
    if (!shapes.length) return;
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth: DEPTH / K, bevelEnabled: true, bevelThickness: 0.035 / K, bevelSize: 0.03 / K, bevelSegments: 4, curveSegments: 14,
    });
    geo.scale(K, K, K);
    geo.translate(0, 0, -DEPTH / 2);
    geo.computeBoundingBox();
    const c = new THREE.Vector3(); geo.boundingBox.getCenter(c);
    geo.translate(-c.x, -c.y, 0);
    const purple = i >= 13;
    const mesh = new THREE.Mesh(geo, purple ? textPurpleMat : whiteMat);
    const pxX = offset + pens[i];
    const final = new THREE.Vector3(wx(pxX) + c.x, wy(BASE_Y) + c.y, 0);
    mesh.position.copy(final); mesh.visible = false;
    scene.add(mesh);
    letters.push({ mesh, final, i, purple });
  });
  // visual centre of the full lockup (icon left edge .. last letter right edge)
  lockupCenterX = (wx(100) + wx(1895)) / 2;
}

/* ---------- timeline ---------- */
const T = {
  nodeStart: i => 0.0 + 0.16 * i, nodeEnd: i => 1.55 + 0.2 * i,
  edge: [1.75, 2.35],
  tileStart: 1.45, impact: 2.75,
  panStart: 2.55, panEnd: 7.0,
  lettersStart: 2.95, stagger: 0.075, letterDur: 1.05,
  sweep: [4.7, 6.4],
};

const NODE_SPIN = [0.8, 2.6, 4.4];
function nodePath(i, tt, out) {
  const t0 = T.nodeStart(i), t1 = T.nodeEnd(i);
  const u = prog(tt, t0, t1);
  const e = 1 - Math.pow(1 - u, 3.4);
  const r = (1 - e) * (7.5 + i * 1.5);
  const a = NODE_SPIN[i] + (1 - e) * Math.PI * 2.4 * (i % 2 ? -1 : 1);
  const z = (1 - e) * -34 + NODE_Z;
  out.set(nodeFinal[i].x + Math.cos(a) * r, nodeFinal[i].y + Math.sin(a) * r, z);
  return u;
}

const tmpV = new THREE.Vector3(), tmpO = new THREE.Object3D(), tmpC = new THREE.Color();

function update(t) {
  /* --- event nodes --- */
  const bounce = Math.exp(-(t - T.impact) * 5) * Math.sin(clamp(t - T.impact, 0, 99) * 14) * (t > T.impact ? 1 : 0);
  nodes.forEach((n, i) => {
    const u = nodePath(i, t, tmpV);
    n.visible = u > 0.001;
    n.position.copy(tmpV); n.position.z += 0.08 * bounce;
    const e = 1 - Math.pow(1 - u, 3.4);
    n.rotation.set((1 - e) * 5 * (i + 1) * 0.4, (1 - e) * Math.PI * 4, 0);
    n.scale.setScalar(lerp(0.35, 1, easeOutCubic(prog(u, 0, 0.7))));
  });

  /* --- trails --- */
  let k = 0;
  nodes.forEach((n, i) => {
    for (let j = 0; j < TRAIL_N; j++) {
      const tt = t - j * 0.012;
      const u = nodePath(i, tt, tmpV);
      const live = tt >= T.nodeStart(i) && t < T.nodeEnd(i) + 0.35 && u < 0.999;
      const fade = 1 - j / TRAIL_N;
      tmpO.position.copy(tmpV);
      tmpO.scale.setScalar(live ? 0.06 * fade * fade * (0.4 + 0.6 * (1 - prog(t, T.nodeEnd(i) - 0.2, T.nodeEnd(i) + 0.35))) : 0);
      tmpO.updateMatrix();
      trails.setMatrixAt(k++, tmpO.matrix);
    }
  });
  trails.instanceMatrix.needsUpdate = true;

  /* --- edges draw from the left node outward --- */
  const eg = easeOutCubic(prog(t, T.edge[0], T.edge[1]));
  edges.forEach((m, i) => {
    m.visible = eg > 0.001;
    m.scale.set(Math.max(1e-4, m.userData.len * eg), 1, 1);
    m.position.z = NODE_Z - 0.02 + 0.08 * bounce;
  });

  /* --- tile arrives from deep behind, spinning --- */
  const tu = prog(t, T.tileStart, T.impact);
  const te = easeOutExpo(tu), tr = easeOutCubic(tu);
  tile.visible = tu > 0;
  tile.position.z = lerp(-60, 0, te);
  tile.position.x = lerp(5, 0, tr);
  tile.position.y = lerp(-2.5, 0, tr);
  tile.rotation.set(lerp(0.9, 0, tr), lerp(Math.PI * 3, 0, tr), lerp(-1.6, 0, tr));
  tile.scale.setScalar(lerp(1.0, 1, te));

  /* --- idle sway of the whole icon, damped to zero for a clean final frame --- */
  const damp = 1 - smooth(5.6, 7.1, t);
  const since = Math.max(0, t - T.impact);
  iconGroup.rotation.y = damp * 0.38 * Math.sin(since * 1.15) * smooth(T.impact, T.impact + 0.5, t);
  iconGroup.rotation.x = damp * 0.1 * Math.sin(since * 0.9 + 1);

  /* --- impact: shockwave rings + glow --- */
  const ru = prog(t, T.impact, T.impact + 1.1);
  ring.visible = ru > 0 && ru < 1;
  ring.scale.setScalar(lerp(1.05, 13, easeOutExpo(ru)));
  ring.material.opacity = (1 - ru) * 0.95;
  const ru2 = prog(t, T.impact + 0.12, T.impact + 1.4);
  ring2.visible = ru2 > 0 && ru2 < 1;
  ring2.scale.setScalar(lerp(1.05, 9, easeOutExpo(ru2)));
  ring2.material.opacity = (1 - ru2) * 0.6;

  const pulse = t < T.impact ? 0.18 * smooth(1.0, T.impact, t) : 0.22 + 0.8 * Math.exp(-(t - T.impact) * 3.2);
  glowIcon.material.opacity = pulse * (1 - smooth(5.0, 7.2, t) * 0.7);
  glowIcon.position.set(0, 0, -1.2);
  glowIcon.scale.setScalar(lerp(7, 11, smooth(T.impact, T.impact + 0.6, t)));

  /* --- letters shoot out of the icon along arcs --- */
  let nuLand = 0;
  letters.forEach(L => {
    const t0 = T.lettersStart + T.stagger * L.i + (L.purple ? 0.12 : 0);
    const u = prog(t, t0, t0 + T.letterDur);
    const m = L.mesh;
    m.visible = u > 0;
    const e = easeOutCubic(u);
    const arc = Math.sin(Math.PI * e);
    const startX = -0.2 + (L.i % 3) * 0.12, startY = 0;
    m.position.set(
      lerp(startX, L.final.x, e),
      lerp(startY, L.final.y, e) + arc * (1.1 + (L.i % 4) * 0.35) * (L.i % 2 ? 1 : -0.7),
      lerp(-0.6, L.final.z, e) + arc * (3.2 + (L.i % 5) * 0.5),
    );
    const back = 1 - easeOutCubic(prog(u, 0.0, 1.0));
    m.rotation.set(back * Math.PI * 2 * (L.i % 2 ? 1 : -1), back * Math.PI * (L.i % 3 === 0 ? -2 : 1), back * 0.8 * (L.i % 2 ? -1 : 1));
    m.scale.setScalar(Math.max(1e-3, lerp(0.15, 1, clamp(easeOutBack(clamp(u * 1.25), 1.6)))));
    if (L.purple && L.i === 15) nuLand = t0 + T.letterDur;
  });
  // glow flash where ".nu" lands
  const nl = letters[15] ? letters[15].final : new THREE.Vector3();
  const flash = Math.exp(-Math.max(0, t - nuLand) * 3.2) * smooth(nuLand - 0.5, nuLand, t);
  glowNu.position.set(lerp(nl.x - 2.6, nl.x - 1.4, 0.5), nl.y, -1.5);
  glowNu.scale.setScalar(9);
  glowNu.material.opacity = flash * 0.75 + 0.07 * smooth(nuLand, nuLand + 1, t);

  /* --- travelling highlight --- */
  const sw = prog(t, T.sweep[0], T.sweep[1]);
  sweep.position.set(lerp(-6, lockupCenterX * 2 + 4, easeInOutSine(sw)), 1.5, 5);
  sweep.intensity = 35 * Math.sin(Math.PI * sw);

  /* --- dust drifts toward the lens --- */
  for (let i = 0; i < DUST_N; i++) {
    let z = dustBase[i * 3 + 2] + t * (1.4 + (i % 7) * 0.12);
    z = ((z + 45) % 57) - 45;
    dustPos[i * 3] = dustBase[i * 3];
    dustPos[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(t * 0.5 + i) * 0.08;
    dustPos[i * 3 + 2] = z;
  }
  dustGeo.attributes.position.needsUpdate = true;
  dust.material.opacity = 0.55 * (1 - smooth(6.0, 7.5, t) * 0.5);

  /* --- camera: starts tight on the icon, orbits out to reveal the lockup --- */
  const cu = easeInOutSine(prog(t, T.panStart, T.panEnd));
  const targetX = lerp(0, lockupCenterX, cu);
  const dist = Math.exp(lerp(Math.log(8.4), Math.log(27), cu));
  const yaw = lerp(-0.42, 0, easeInOutCubic(prog(t, 2.2, 7.0)));
  const pitch = lerp(0.16, 0, easeInOutCubic(prog(t, 2.2, 7.0)));
  // tiny camera punch on impact
  const punch = 0.22 * Math.exp(-(t - T.impact) * 7) * Math.sin((t - T.impact) * 30) * (t > T.impact ? 1 : 0);
  camera.position.set(
    targetX + dist * Math.sin(yaw) * Math.cos(pitch),
    dist * Math.sin(pitch) + punch * 0.5,
    dist * Math.cos(yaw) * Math.cos(pitch) - punch,
  );
  camera.lookAt(targetX, 0, 0);
  // slow dolly-in through the opening so the void is never static
  if (t < 2.55) camera.position.z -= 0.0;
}

/* ---------- compositing: bloom + temporal supersampling ---------- */
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.35, 0.97);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const acc = document.createElement('canvas'); acc.width = W; acc.height = H;
const actx = acc.getContext('2d');

function drawAt(t, jx = 0, jy = 0) {
  update(t);
  camera.setViewOffset(W, H, jx, jy, W, H);
  composer.render();
}

// returns a PNG data URL of frame `t`, motion-blurred over `shutter` seconds
window.renderFrame = (t, { subframes = 6, shutter = 1 / 60 } = {}) => {
  actx.globalAlpha = 1;
  for (let s = 0; s < subframes; s++) {
    const f = subframes === 1 ? 0 : s / (subframes - 1) - 0.5;
    const jx = (rand() - 0.5), jy = (rand() - 0.5);
    drawAt(t + f * shutter, jx, jy);
    actx.globalAlpha = 1 / (s + 1);
    actx.drawImage(canvas, 0, 0);
  }
  return acc.toDataURL('image/png');
};
window.DURATION = DURATION;

/* ---------- boot ---------- */
await buildWordmark();
window.READY = true;

if (!RENDER_MODE) {
  // live preview: ?t=3.2 freezes a frame, otherwise loops in real time
  const fixed = PARAMS.get('t');
  if (fixed !== null) { drawAt(parseFloat(fixed)); }
  else {
    const t0 = performance.now();
    const loop = now => {
      const t = ((now - t0) / 1000) % (DURATION + 1.5);
      drawAt(Math.min(t, DURATION));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
