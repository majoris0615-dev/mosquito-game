import * as T from './vendor/three.module.min.js';
import { STAFF, HEAD, PARTS, partAt, toWorld, camera } from './sim.js';
import { createPerson } from './people.js';
import { createOffice, canvasTex } from './office.js';

const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), tmp = V(0, 0, 0);

function createMosquito(sc) {
  const M = new T.Group(), Mi = new T.Group(); M.add(Mi); sc.add(M);
  const L = c => new T.MeshLambertMaterial({ color: c }), dark = L('#2a2530');
  const add = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const ball = (r, m, x, y, z, p) => add(new T.SphereGeometry(r, 16, 12), m, x, y, z, p);
  const bar = (r, a, b) => { const m = add(new T.CylinderGeometry(r, r, 1, 6), dark, 0, 0, 0, Mi); tmp.subVectors(b, a); const l = tmp.length(); m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.y = l; m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); };
  ball(0.32, L('#3d3742'), 0, 0.1, 0, Mi); const mh = ball(0.23, dark, 0, 0.08, 0.42, Mi);
  for (const x of [-0.14, 0.14]) ball(0.13, L('#7c2f2a'), x, 0.05, 0.1, mh);
  add(new T.CylinderGeometry(0.014, 0.04, 0.85, 8), dark, 0, -0.06, 0.95, Mi).rotation.x = Math.PI / 2 + 0.12;
  const belly = new T.Group(); belly.position.set(0, 0, -0.22); Mi.add(belly);
  const bm = L('#8a7f86'), bb = ball(0.28, bm, 0, -0.08, -0.5, belly); bb.scale.set(1, 1, 2.1);
  for (let i = 0; i < 4; i++) { const r = add(new T.TorusGeometry(0.265 - Math.abs(i - 1.3) * 0.035, 0.022, 6, 18), L('#efe9e2'), 0, -0.08, -0.2 - i * 0.2, belly); r.castShadow = false; }
  const wm = new T.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false });
  const wings = [-1, 1].map(x => { const w = new T.Group(); w.position.set(x * 0.1, 0.34, -0.05); const f = add(new T.CircleGeometry(0.5, 20), wm, x * 0.6, 0, -0.32, w); f.rotation.set(-Math.PI / 2, 0, -x * 0.55); f.scale.set(1.35, 0.46, 1); f.castShadow = false; Mi.add(w); return w; });
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) { const b = V(x * 0.75, 0.2, 0.42 - i * 0.45); bar(0.022, V(x * 0.18, 0, 0.18 - i * 0.18), b); bar(0.018, b, V(x * 1.02, -0.55, 0.62 - i * 0.65)); }
  return { M, Mi, belly, bm, wings };
}

export function createView(cv) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true });
  let ratio = Math.min(devicePixelRatio || 1, 2), slow = 0; R.setPixelRatio(ratio);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const sc = new T.Scene(); sc.background = new T.Color('#e9ebea');
  const cam = new T.PerspectiveCamera(60, 1, 0.15, 130), look = V(0, 10, 0);
  sc.add(new T.HemisphereLight('#ffffff', '#a9a79f', 2.1));
  const sun = new T.DirectionalLight('#fff3df', 1.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); sc.add(sun, sun.target);
  const drawBoard = createOffice(sc), people = STAFF.map((w, i) => { const p = createPerson(i); sc.add(p.group); return p; });
  const { M, Mi, belly, bm, wings } = createMosquito(sc);

  // 표시: 물 자리 고리, 덮치는 손 그림자, 찰싹
  const glow = draw => { const s = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, draw), transparent: true, depthTest: false })); s.visible = false; s.renderOrder = 5; sc.add(s); return s; };
  const ring = glow(g => { g.lineWidth = 16; g.strokeStyle = '#fff'; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.stroke(); g.lineWidth = 9; g.strokeStyle = '#e2492f'; g.stroke(); });
  const shade = glow(g => { const a = g.createRadialGradient(64, 64, 8, 64, 64, 62); a.addColorStop(0, 'rgba(25,8,20,.95)'); a.addColorStop(0.65, 'rgba(25,8,20,.7)'); a.addColorStop(1, 'rgba(25,8,20,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); });
  const pow = glow(g => { g.translate(64, 64); g.beginPath(); for (let i = 0; i < 20; i++) { const r = i % 2 ? 30 : 60; g.lineTo(Math.cos(i * 0.314) * r, Math.sin(i * 0.314) * r); } g.closePath(); g.fillStyle = '#ffd84d'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#e2492f'; g.stroke(); });
  let powT = 9, shake = 0;

  function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 70 : 52; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  function render(s, dt, tilt, snap) {
    const m = s.m, t = performance.now() / 1000, bite = m.phase === 'bite', dead = s.over === 'squash';
    // 느린 폰에서는 해상도를 낮춰 부드럽게 유지한다
    if (!document.hidden) { slow = dt > 0.028 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 1.5 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; R.setPixelRatio(ratio); resize(); } }
    if (snap) people.forEach(p => p.reset());
    for (const e of s.ev) if (e.type === 'slap') { powT = 0; shake = 0.35; pow.position.set(...s.staff[e.i].aim); }
    drawBoard(s.sales);
    M.position.set(m.x, m.y + (m.phase === 'fly' ? Math.sin(t * 5) * 0.06 : 0), m.z);
    if ((bite || m.phase === 'land') && s.part) M.lookAt(...partAt(s.who, s.part)); else M.rotation.set(0, m.yaw + Math.PI, 0);
    const k8 = Math.min(1, dt * 9); Mi.rotation.z += ((bite ? 0 : tilt.x * 0.4) - Mi.rotation.z) * k8; Mi.rotation.x += ((bite ? 0 : -tilt.y * 0.28) - Mi.rotation.x) * k8;
    const f = s.blood / 100; belly.scale.setScalar(0.65 + f * 1.05 + (bite ? Math.sin(t * 14) * 0.05 : 0)); bm.color.setRGB(0.3 + f * 0.4, 0.24 - f * 0.2, 0.25 - f * 0.21);
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (bite ? 0.5 : Math.sin(t * 95) * 0.7); });
    if (dead) M.scale.set(0.8, 0.06, 0.8); else M.scale.setScalar(0.5);
    people.forEach((p, i) => p.update(s, s.staff[i], t, dt));
    ring.visible = !!s.part && m.phase === 'fly' && !s.over; if (ring.visible) { ring.position.set(...partAt(s.who, s.part)); ring.scale.setScalar(1.25 + Math.sin(t * 7) * 0.16); }
    const h = s.staff.find(q => (q.state === 'windup' || q.state === 'air') && q.aim); shade.visible = !!h;
    if (h) { const u = Math.min(1, h.t / h.dur); shade.position.set(...h.aim); shade.scale.setScalar(1 + u * 5); shade.material.opacity = 0.25 + u * 0.55; }
    powT += dt; pow.visible = powT < 0.3; pow.scale.setScalar(2 + powT * 9); pow.material.opacity = Math.max(0, 1 - powT * 3.2);
    const fix = globalThis.mosquito?.cam, c = fix || camera(s), q = snap || fix ? 1 : 1 - Math.exp(-dt * (m.phase === 'fly' ? 9 : 7));
    cam.position.lerp(tmp.set(...c.pos), q); look.lerp(tmp.set(...c.look), q);
    shake = Math.max(0, shake - dt); cam.lookAt(look); cam.rotation.z += Math.sin(t * 70) * shake * 0.05;
    sun.target.position.set(m.x, 4, m.z); sun.position.set(m.x + 14, 30, m.z + 9);
    R.render(sc, cam);
  }
  // 직원 머리 위 화면 좌표. 등 뒤에 있으면 가장자리로 붙인다
  function headAt(i) {
    const p = V(...toWorld(STAFF[i], [HEAD[0], HEAD[1] + 2.4, HEAD[2]])).project(cam), b = p.z > 1; let x = b ? -p.x : p.x; if (b) x = Math.sign(x || 1) * 1.2;
    return { x: (x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, seen: !b && Math.abs(p.x) < 1 };
  }
  return { render, headAt };
}
