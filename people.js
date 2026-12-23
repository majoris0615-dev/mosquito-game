// 직원 모델. 얼굴과 옷은 캔버스에 직접 그려서 입힌다
import * as T from './vendor/three.module.min.js';
import { HEAD, PARTS, toLocal, STAFF } from './sim.js';

const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), tmp = V(0, 0, 0);
const ramp = new T.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const toon = (c, o) => new T.MeshToonMaterial({ color: c, gradientMap: ramp, ...o });

// 생김새. top 옷 종류, base 옷 색, hair 머리 모양, eye 눈 크기, tilt 눈꼬리
const LOOKS = [
  { age: 54, skin: '#e6b48c', hair: 'comb', hc: '#3a3634', top: 'tie', base: '#eef2f6', tie: '#6d2636', glasses: 'metal', eye: 0.78, tilt: -5, brow: 13, jaw: 0.15, wide: 1.08, belly: 0.55, pants: '#3b3f4a' },
  { age: 43, skin: '#e9bb95', hair: 'side', hc: '#1d1a1a', top: 'vest', base: '#dfe8f2', over: '#28344c', glasses: 'horn', eye: 0.85, tilt: 2, brow: 13, jaw: 0.2, wide: 1.04, belly: 0.25, pants: '#4b4a48', stubble: 0.16 },
  { age: 34, skin: '#efc3a0', hair: 'down', hc: '#17151a', top: 'hood', base: '#8d929b', eye: 0.8, tilt: 3, brow: 12, jaw: 0.27, wide: 1, belly: 0.1, pants: '#2d3a55', dark: 0.34, stubble: 0.1, glasses: 'horn' },
  { age: 35, f: 1, skin: '#f4cfb0', hair: 'pony', hc: '#2c1d18', top: 'cardi', base: '#c9b79d', eye: 1, tilt: 4, brow: 7, jaw: 0.36, wide: 0.95, belly: 0, pants: '#33343c', lip: '#c4584f' },
  { age: 28, skin: '#f1c8a6', hair: 'part', hc: '#231815', top: 'knit', base: '#46634f', eye: 0.92, tilt: 1, brow: 12, jaw: 0.32, wide: 0.97, belly: 0, pants: '#b9a67f' },
  { age: 46, f: 1, skin: '#edc19c', hair: 'perm', hc: '#35211b', top: 'cardi', base: '#7d4256', eye: 0.86, tilt: -3, brow: 8, jaw: 0.2, wide: 1.05, belly: 0.25, pants: '#2f3038', lip: '#b8433f', glasses: 'metal' },
  { age: 31, f: 1, skin: '#f5d1b4', hair: 'bob', hc: '#1c181b', top: 'shirt', base: '#a9c4de', eye: 1.02, tilt: 5, brow: 7, jaw: 0.34, wide: 0.96, belly: 0, pants: '#3a3d48', lip: '#cf6a60' },
  { age: 27, skin: '#eabd97', hair: 'crop', hc: '#1a1818', top: 'check', base: '#e9e4da', eye: 0.76, tilt: 6, brow: 14, jaw: 0.14, wide: 1.07, belly: 0.4, pants: '#333b4b' },
  { age: 24, f: 1, skin: '#f6d3b6', hair: 'bun', hc: '#3b261d', top: 'hood', base: '#ece5d6', eye: 1.08, tilt: 1, brow: 8, jaw: 0.3, wide: 0.98, belly: 0, pants: '#8ea3bd', lip: '#d8776b' },
];

// 구를 사람 머리 모양으로 다듬는다: 좁은 턱, 납작한 얼굴, 낮은 코
function skull(x, y, z, L, nose = true) {
  const j = y < 0 ? 1 - L.jaw * (-y) ** 1.6 : 1, cheek = 1 + 0.05 * Math.exp(-(((y + 0.25) / 0.25) ** 2));
  let px = x * j * cheek * L.wide * 0.96, pz = z * (z > 0 ? 0.9 : 0.98) * (y < 0 ? 1 - 0.1 * y * y : 1), py = y * 1.16;
  if (nose && z > 0) pz += 0.17 * Math.exp(-((x / 0.12) ** 2) - ((y + 0.2) / 0.1) ** 2) + 0.07 * Math.exp(-((x / 0.09) ** 2) - ((y + 0.05) / 0.16) ** 2) + 0.05 * Math.exp(-((x / 0.24) ** 2) - ((y + 0.52) / 0.1) ** 2);
  return [px, py, pz];
}
function warp(geo, f) {
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals(); return geo;
}
const S = 1.38;
const headGeo = L => warp(new T.SphereGeometry(1, 48, 40), (x, y, z) => skull(x, y, z, L).map(v => v * S));
function faceGeo(L) {
  const g = new T.SphereGeometry(1, 56, 48, Math.PI / 2 - 1.3, 2.6, 0.5, 2.3), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 2 + 0.5);
  return warp(g, (x, y, z) => skull(x, y, z, L).map((v, i) => v * S * 1.004 + (i === 2 ? 0.008 : 0)));
}

// 머리카락: 방향별로 어디까지 내려오는지(각도)를 정해 한 장의 껍질로 만든다
const HAIRS = {
  comb: { end: [[0, 0.72], [0.5, 0.62], [0.95, 1.05], [1.35, 1.62], [1.6, 1.4], [2, 1.95], [3.15, 2.15]], thick: 0.05, jag: 0.02, n: 26 },
  side: { end: [[0, 0.88], [0.55, 0.84], [1, 1.12], [1.35, 1.72], [1.6, 1.42], [2, 2], [3.15, 2.2]], thick: 0.11, jag: 0.03, n: 20, sweep: 0.12 },
  down: { end: [[0, 1.26], [0.6, 1.24], [1, 1.3], [1.35, 1.72], [1.6, 1.45], [2, 2.05], [3.15, 2.25]], thick: 0.15, jag: 0.1, n: 15 },
  part: { end: [[0, 0.8], [0.35, 0.95], [0.85, 1.28], [1.3, 1.6], [1.6, 1.44], [2, 2.05], [3.15, 2.2]], thick: 0.17, jag: 0.05, n: 13, sweep: 0.1 },
  crop: { end: [[0, 0.98], [0.7, 0.96], [1, 1.12], [1.35, 1.55], [1.6, 1.35], [2, 1.85], [3.15, 2.05]], thick: 0.07, jag: 0.015, n: 40 },
  pony: { end: [[0, 0.82], [0.6, 0.98], [1.1, 1.3], [1.45, 1.6], [1.7, 1.45], [2.1, 1.9], [3.15, 2]], thick: 0.07, jag: 0.02, n: 24, tail: 1 },
  bun: { end: [[0, 1.2], [0.5, 1.18], [0.9, 1.3], [1.35, 1.78], [1.65, 1.45], [2.1, 1.85], [3.15, 1.95]], thick: 0.08, jag: 0.08, n: 17, bun: 1 },
  bob: { end: [[0, 1.22], [0.6, 1.22], [0.78, 1.35], [0.92, 2.3], [1.6, 2.36], [3.15, 2.36]], thick: 0.13, jag: 0.05, n: 19, hang: 1 },
  perm: { end: [[0, 0.95], [0.5, 1.02], [0.85, 1.4], [1.05, 2.1], [1.8, 2.25], [3.15, 2.3]], thick: 0.2, jag: 0.05, n: 14, hang: 1, curl: 0.07 },
};
function hairGeo(L) {
  const H = HAIRS[L.hair], A = 120, B = 34, pos = [], idx = [];
  const end = f => { const e = H.end; let i = 1; while (i < e.length - 1 && f > e[i][0]) i++; const [a, b] = [e[i - 1], e[i]], u = Math.max(0, Math.min(1, (f - a[0]) / (b[0] - a[0]))), k = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * k; };
  for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2 - Math.PI, sh = H.sweep || 0, f = Math.abs(a - sh * Math.exp(-a * a)), saw = Math.abs((a * H.n / 6.2832 % 1 + 1) % 1 - 0.5) * 2, top = end(f) - H.jag * (f < 1.1 ? saw : saw * 0.4);
    for (let j = 0; j <= B; j++) {
      const t = j / B, th = t * top, hang = H.hang && th > Math.PI / 2, y = hang ? -(th - Math.PI / 2) : Math.cos(th), r = hang ? 1 + (y < -0.55 ? (y + 0.55) * 0.18 : 0) : Math.sin(th);
      const edge = H.hang && f > 0.85 ? 1 : Math.min(1, (1 - t) / 0.1), strand = Math.sin(a * H.n * 2.1 + th * 2) * 0.012 + (H.curl ? H.curl * Math.sin(a * 11 + th * 3) * Math.sin(th * 9 + a * 2) : 0);
      const k = 1.012 + (H.thick * (0.55 + 0.45 * Math.sin(Math.min(th, 1.57) * 1.3 + 0.4)) + strand * Math.min(1, th * 2)) * Math.sqrt(edge);
      const q = skull(Math.sin(a) * r, y, Math.cos(a) * r, hang ? { ...L, jaw: 0 } : L, false); pos.push(q[0] * k * S, q[1] * k * S, q[2] * k * S);
      if (i < A && j < B) { const c = i * (B + 1) + j; idx.push(c, c + 1, c + B + 1, c + 1, c + B + 2, c + B + 1); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function tex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const shade = (hex, k) => { const c = new T.Color(hex); k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new T.Color('#fff'), k); return '#' + c.getHexString(); };

function drawFace(g, L, ex) {
  g.clearRect(0, 0, 512, 512); g.lineCap = g.lineJoin = 'round';
  const line = (w, c, ...p) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); p.length === 4 ? g.lineTo(p[2], p[3]) : g.quadraticCurveTo(...p.slice(2)); g.stroke(); };
  const blob = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const dk = shade(L.skin, -0.42), md = shade(L.skin, -0.2), ink = '#241815', hurt = ex === 'hurt', alert = ex === 'alert';
  for (const s of [-1, 1]) blob(256 + s * 118, 330, 62, '#e0705a', hurt ? 0.6 : L.f ? 0.3 : 0.16);
  if (L.stubble) { blob(256, 425, 95, '#50565c', L.stubble); blob(256, 372, 46, '#50565c', L.stubble); }
  for (const s of [-1, 1]) {
    const x = 256 + s * 91, y = 252, w = 41 * (0.85 + 0.15 * L.eye), h = 17 * L.eye * (alert ? 1.5 : 1), tl = L.tilt, I = x - s * w, O = x + s * w, oy = y - tl;
    if (L.dark) blob(x, y + 28, 42, '#6b4a5a', L.dark);
    if (ex === 'doze') { line(8, ink, I, y + 6, x, y + 17, O, oy + 6); }
    else if (hurt) { line(10, ink, O, y - 19, I + s * 8, y + 2); line(10, ink, I + s * 8, y + 2, O, y + 21); }
    else {
      const lid = () => { g.beginPath(); g.moveTo(I, y + 6); g.bezierCurveTo(I + s * w * 0.45, y - h * 1.35, O - s * w * 0.5, oy - h * 1.35, O, oy + 1); };
      lid(); g.bezierCurveTo(O - s * w * 0.4, oy + h * 0.9, I + s * w * 0.5, y + h * 1.05, I, y + 6); g.save(); g.fillStyle = '#fbf7f1'; g.fill(); g.clip();
      const r = alert ? 11 : 16.5; g.fillStyle = '#3a241a'; g.beginPath(); g.arc(x, y - 1, r, 0, 7); g.fill(); g.fillStyle = '#120b09'; g.beginPath(); g.arc(x, y - 1, r * 0.55, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5, y - 7, 3.6, 0, 7); g.fill(); g.fillStyle = 'rgba(60,30,30,.22)'; g.fillRect(x - 60, y - 40, 120, 34 - h * 0.2); g.restore();
      lid(); g.lineWidth = L.f ? 8 : 7; g.strokeStyle = ink; g.stroke();
      if (L.f) line(6, ink, O - s * 3, oy, O + s * 9, oy - 7);
      if (L.eye > 0.95) line(2.5, dk, I + s * 10, y - h * 1.15, x, y - h * 2, O - s * 2, oy - h * 0.8);
      line(2, md, I + s * 14, y + h * 0.85, x, y + h * 1.2, O - s * 8, oy + h * 0.7);
    }
    const by = y - 47 - (hurt ? 14 : 0), a = alert ? 13 : hurt ? -13 : ex === 'doze' ? -3 : 0;
    g.fillStyle = shade(L.hc, L.f ? 0.12 : 0); g.beginPath(); g.moveTo(I - s * 4, by + a - L.brow * 0.4); g.quadraticCurveTo(x, by - L.brow * 0.75, O + s * 8, by - a * 0.5 + 5); g.quadraticCurveTo(x, by + L.brow * 0.35, I - s * 4, by + a + L.brow * 0.55); g.fill();
    line(4, dk, 256 + s * 9, 325, 256 + s * 15, 328, 256 + s * 21, 321);
    if (L.age > 42) { line(3, md, 256 + s * 38, 330, 256 + s * 62, 352, 256 + s * 64, 384); line(2.5, md, O + s * 12, y - 3, O + s * 24, y - 9); line(2.5, md, O + s * 12, y + 6, O + s * 24, y + 9); }
    if (L.age > 42) line(3, md, I + s * 4, y + 29, x, y + 38, O - s * 6, y + 27);
  }
  if (L.age > 50) for (const y of [150, 168]) line(3, md, 186, y, 256, y - 8, 326, y);
  if (alert) { line(4, dk, 248, 196, 246, 214); line(4, dk, 265, 196, 267, 214); }
  const my = 384, lip = L.lip || shade(L.skin, -0.3);
  if (hurt || ex === 'talk') {
    const w = hurt ? 42 : 20, h = hurt ? 36 : 13; g.fillStyle = '#5c1d1c'; g.beginPath(); g.ellipse(256, my + (hurt ? 14 : 4), w, h, 0, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(200, my - 40, 112, hurt ? 30 : 36); g.fillStyle = '#d8655f'; g.beginPath(); g.ellipse(256, my + (hurt ? 46 : 20), w * 0.7, 18, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 5; g.strokeStyle = shade(lip, -0.25); g.beginPath(); g.ellipse(256, my + (hurt ? 14 : 4), w, h, 0, 0, 7); g.stroke();
  } else if (ex === 'doze') { g.fillStyle = '#6b2523'; g.beginPath(); g.ellipse(256, my + 3, 13, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(190,225,245,.9)'; g.beginPath(); g.ellipse(272, my + 22, 5, 17, 0, 0, 7); g.fill(); }
  else {
    if (L.lip) { g.fillStyle = lip; g.beginPath(); g.moveTo(224, my); g.quadraticCurveTo(243, my - 12, 256, my - 6); g.quadraticCurveTo(269, my - 12, 288, my); g.quadraticCurveTo(256, my + 22, 224, my); g.fill(); }
    line(5, shade(lip, -0.4), 256 - (L.f ? 30 : 34), my + (alert ? 6 : 0), 256, my + (alert ? -6 : L.age > 42 ? -2 : 5), 256 + (L.f ? 30 : 34), my + (alert ? 6 : 0)); if (!L.lip) line(4, md, 240, my + 19, 256, my + 23, 272, my + 19);
  }
}

// 옷: 앞 가운데가 x=256, 뒤 가운데가 x=768
function drawTop(L, no) {
  const c = canvas(1024, 512), g = c.getContext('2d'), B = L.base, d = shade(B, -0.16); g.lineCap = 'round';
  const body = L.top === 'vest' ? L.over : B; g.fillStyle = body; g.fillRect(0, 0, 1024, 512);
  const poly = (col, ...p) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const ln = (w, col, ...p) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (L.top === 'check') { for (let i = 0; i < 1024; i += 64) { g.fillStyle = 'rgba(38,66,110,.38)'; g.fillRect(i, 0, 26, 512); g.fillRect(0, i, 1024, 26); g.fillStyle = 'rgba(170,45,45,.55)'; g.fillRect(i + 42, 0, 5, 512); g.fillRect(0, i + 42, 1024, 5); } }
  if (L.top === 'knit') for (let i = 0; i < 1024; i += 16) ln(5, d, i, 0, i, 512);
  if (L.top === 'vest') { for (let y = 60; y < 512; y += 44) { ln(5, shade(body, -0.4), 0, y, 1024, y); ln(4, shade(body, 0.12), 0, y + 7, 1024, y + 7); } poly(B, 176, 0, 336, 0, 256, 250); ln(8, '#c9ced6', 256, 250, 256, 512); ln(9, shade(body, -0.35), 176, 0, 256, 250, 336, 0); }
  if (L.top === 'cardi') { poly('#faf7f1', 160, 0, 352, 0, 262, 330, 250, 330); ln(12, d, 160, 0, 252, 330, 252, 512); ln(12, d, 352, 0, 260, 330); for (const y of [360, 420, 480]) { g.fillStyle = '#f5ead6'; g.beginPath(); g.arc(262, y, 8, 0, 7); g.fill(); } }
  if (/shirt|check|tie|vest/.test(L.top)) { const e = L.top === 'vest' ? 240 : 512; ln(3, shade(B, -0.22), 243, 60, 243, e); ln(3, shade(B, -0.22), 269, 60, 269, e); for (let y = 140; y < e; y += 70) { g.fillStyle = shade(B, -0.3); g.beginPath(); g.arc(256, y, 5, 0, 7); g.fill(); } poly(shade(B, 0.35), 170, 30, 256, 78, 206, 134); poly(shade(B, 0.35), 342, 30, 256, 78, 306, 134); ln(4, shade(B, -0.3), 170, 30, 206, 134, 256, 78, 306, 134, 342, 30); }
  if (L.top === 'tie') { poly(L.tie, 236, 72, 276, 72, 268, 108, 244, 108); poly(L.tie, 244, 108, 268, 108, 288, 400, 256, 436, 224, 400); for (let y = 130; y < 400; y += 44) ln(7, shade(L.tie, 0.3), 232, y + 24, 280, y); }
  if (L.top === 'hood') { ln(5, shade(B, 0.5), 232, 90, 226, 230); ln(5, shade(B, 0.5), 280, 90, 286, 222); ln(6, d, 170, 420, 196, 330, 316, 330, 342, 420); }
  // 사원증
  const lan = ['#1f5fa8', '#1f5fa8', '#2a2a2e', '#1f5fa8'][no % 4]; ln(9, lan, 178, 20, 246, 262); ln(9, lan, 334, 20, 266, 262); g.fillStyle = '#d5d9de'; g.fillRect(250, 256, 12, 18); g.fillStyle = '#fff'; g.fillRect(222, 272, 68, 92); ln(3, '#9aa3ad', 222, 272, 290, 272, 290, 364, 222, 364, 222, 272); g.fillStyle = lan; g.fillRect(222, 272, 68, 16); g.fillStyle = '#b9cbd8'; g.fillRect(242, 294, 28, 34); g.fillStyle = L.skin; g.beginPath(); g.arc(256, 308, 8, 0, 7); g.fill(); g.fillStyle = L.hc; g.beginPath(); g.arc(256, 305, 8, 3.1, 6.3); g.fill(); ln(4, '#4a525b', 236, 338, 276, 338); ln(3, '#a7afb7', 240, 350, 272, 350);
  return tex(c);
}

export function createPerson(i) {
  const L = LOOKS[i], w = STAFF[i], H = new T.Group(); H.position.set(w.x, 0, w.z); H.rotation.y = w.r;
  const add = (geo, m, x = 0, y = 0, z = 0, p = H, sh = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
  const skin = toon(L.skin), sleeve = toon(L.top === 'check' ? '#aab3c2' : L.base), pants = toon(L.pants), hairM = toon(L.hc, { side: T.DoubleSide }), nw = L.f ? 0.88 : 1;
  const ball = (r, m, x, y, z, p, sh) => add(new T.SphereGeometry(r, 18, 14), m, x, y, z, p, sh);
  // 몸통
  const top = add(new T.SphereGeometry(1, 40, 28), toon('#ffffff', { map: drawTop(L, i) }), 0, 7.7, 0);
  warp(top.geometry, (x, y, z) => { const p = (v, e) => Math.sign(v) * Math.abs(v) ** e, b = Math.exp(-(((y + 0.35) / 0.4) ** 2)) * Math.max(0, z) * L.belly; return [p(x, 0.72) * (y > 0 ? 1.85 : 1.85 - 0.3 * (1 - L.belly) * -y) * nw * (1 + L.belly * 0.12), p(y, 0.82) * 3.05, p(z, 0.85) * 1.12 + b]; });
  const nm = add(new T.CylinderGeometry(L.f ? 0.5 : 0.6, L.f ? 0.62 : 0.74, 1.9, 18), skin, 0, 11, 0.02);
  nm.receiveShadow = false;
  if (L.top === 'hood') { const h = add(new T.TorusGeometry(0.95, 0.34, 10, 24), sleeve, 0, 10.5, -0.25); h.rotation.x = Math.PI / 2 + 0.35; h.scale.set(1, 1.15, 1); }
  else if (L.top !== 'cardi') { const h = add(new T.CylinderGeometry(0.7, 0.86, 0.5, 20, 1, true), toon(L.top === 'knit' ? L.base : shade(L.base, 0.3), { side: T.DoubleSide }), 0, 10.62, 0.02); h.rotation.x = 0.12; }
  // 머리
  const head = new T.Group(); head.position.set(...HEAD); head.scale.setScalar(1.12); H.add(head);
  add(headGeo(L), skin, 0, 0, 0, head);
  const fc = canvas(512, 512), fg = fc.getContext('2d'), ft = tex(fc);
  const face = add(faceGeo(L), toon('#ffffff', { map: ft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0, 0, head, false); face.renderOrder = 1;
  for (const s of [-1, 1]) { const e = ball(0.3, skin, s * 1.33 * L.wide, -0.12, -0.05, head); e.scale.set(0.45, 1.15, 0.75); e.rotation.z = -s * 0.12; }
  add(hairGeo(L), hairM, 0, 0, 0, head);
  if (HAIRS[L.hair].tail) { const t = ball(0.42, hairM, 0, -0.35, -1.75, head); t.scale.set(1, 2.7, 0.8); t.rotation.x = 0.22; const b = add(new T.TorusGeometry(0.24, 0.09, 8, 16), toon('#b03a48'), 0, 0.62, -1.42, head); b.rotation.x = 0.5; }
  if (HAIRS[L.hair].bun) { const b = ball(0.62, hairM, 0, 1.75, -0.55, head); b.scale.y = 0.85; const k = add(new T.TorusGeometry(0.42, 0.1, 8, 18), toon('#e3a8a0'), 0, 1.42, -0.45, head); k.rotation.x = 1.25; }
  if (L.glasses) {
    const horn = L.glasses === 'horn', m = toon(horn ? '#1b1716' : '#8f8a80'), r = horn ? 0.05 : 0.028;
    for (const s of [-1, 1]) {
      const sh = new T.Shape(), a = 0.37, b = 0.27, q = 0.15; sh.moveTo(-a + q, -b); sh.lineTo(a - q, -b); sh.quadraticCurveTo(a, -b, a, -b + q); sh.lineTo(a, b - q); sh.quadraticCurveTo(a, b, a - q, b); sh.lineTo(-a + q, b); sh.quadraticCurveTo(-a, b, -a, b - q); sh.lineTo(-a, -b + q); sh.quadraticCurveTo(-a, -b, -a + q, -b);
      const pts = sh.getPoints(5).map(p => V(p.x, p.y, 0)); const rim = add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 40, r, 6, true), m, s * 0.49, -0.02, 1.27, head, false); rim.rotation.y = s * 0.2;
      const arm = add(new T.BoxGeometry(r * 1.6, r * 2, 1.35), m, s * 1.08 * L.wide, 0.08, 0.58, head, false); arm.rotation.y = -s * 0.3;
    }
    add(new T.BoxGeometry(0.28, r * 2, r * 2), m, 0, 0.05, 1.31, head, false);
  }
  const phone = add(new T.BoxGeometry(0.16, 1.7, 0.85), toon('#20242a')); 
  // 팔다리
  const limb = (a, b, m) => { const o = add(new T.CylinderGeometry(a, b, 1, 14), m); return o; };
  const join = (m, a, b) => { tmp.subVectors(b, a); const l = tmp.length() || 0.001; m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); };
  const leg = (h, k, f, bare) => { const m = V(0, 0, 0).lerpVectors(k, f, bare ? 0.55 : 0.85); join(limb(0.62, 0.8, pants), h, k); join(limb(0.5, 0.62, pants), k, m); join(limb(0.3, 0.36, bare ? skin : toon('#e9e9e6')), m, f); ball(0.63, pants, k.x, k.y, k.z); };
  leg(V(0.8, 5, 0), V(1.3, 5.1, 3.6), V(1.4, 0.9, 3.5)); leg(V(-0.8, 5, 0), V(-3, 4.9, 1.7), V(-4.15, 1, 1.5), true);
  // 삼선 슬리퍼
  const shoe = (x, z, r) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = r; H.add(g); const c = toon(['#23262d', '#2b4a86', '#23262d'][i % 3]); add(new T.BoxGeometry(1.05, 0.28, 2.5), c, 0, 0.16, 0.1, g); const ft2 = ball(0.46, i % 2 ? toon('#d9d9d4') : skin, 0, 0.48, 0.2, g); ft2.scale.set(0.95, 0.7, 2.1); const st = add(new T.CylinderGeometry(0.58, 0.58, 1.05, 16, 1, true, 0, Math.PI), c, 0, 0.32, 0.55, g); st.rotation.set(0, -Math.PI / 2, 0); st.rotation.order = 'YXZ'; st.rotation.x = 0; st.scale.set(1, 1, 1); st.rotation.z = Math.PI / 2; c.side = T.DoubleSide; for (let k = -1; k < 2; k++) { const b = add(new T.TorusGeometry(0.6, 0.045, 5, 14, Math.PI), toon('#f4f4f2'), 0, 0.33, 0.55 + k * 0.27, g, false); b.scale.y = 0.98; } };
  shoe(1.4, 3.7, 0); shoe(-4.35, 1.7, -0.5);
  const arms = [1, -1].map(s => {
    const hand = new T.Group(); H.add(hand); const pm = ball(0.46, skin, 0, 0, 0, hand); pm.scale.set(0.92, 0.42, 1.05);
    for (let k = 0; k < 4; k++) { const f = add(new T.CapsuleGeometry(0.1, 0.44, 4, 8), skin, (k - 1.5) * 0.21, 0, 0.56 - Math.abs(k - 1.4) * 0.05, hand); f.rotation.x = Math.PI / 2 + 0.15; }
    const th = add(new T.CapsuleGeometry(0.11, 0.3, 4, 8), skin, -s * 0.46, 0, 0.12, hand); th.rotation.set(Math.PI / 2, 0, s * 0.6);
    const x = s * 1.62 * nw; ball(0.62, sleeve, x, 9.55, 0);
    return { s, hand, sh: V(x, 9.55, 0), up: limb(0.47, 0.6, sleeve), lo: limb(L.top === 'tie' ? 0.32 : 0.4, 0.47, L.top === 'tie' ? skin : sleeve), el: ball(0.475, sleeve, 0, 0, 0), pos: V(s * 2, 7.6, 3.3) };
  });
  const pose = (a, to, k) => { a.pos.lerp(to, k); a.hand.position.copy(a.pos); const e = V(0, 0, 0).lerpVectors(a.sh, a.pos, 0.5), d = a.sh.distanceTo(a.pos), b = Math.sqrt(Math.max(0, 6.2 - d * d / 4)) * 0.8; e.x += a.s * b * 0.7; e.y -= b * 0.6; join(a.up, a.sh, e); join(a.lo, e, tmp2.lerpVectors(e, a.pos, 0.93)); a.el.position.copy(e); };
  const tmp2 = V(0, 0, 0);
  const bumps = {}; for (const k in PARTS) { const b = ball(0.17, toon('#e2492f'), ...PARTS[k].p, H, false); b.scale.setScalar(0.01); bumps[k] = b; } bumps.hand.position.y -= 0.15;

  let ex = '', slapT = 9, last = null; const seed = i * 1.7;
  const setFace = e => { if (e === ex) return; ex = e; drawFace(fg, L, e); ft.needsUpdate = true; };
  setFace('idle');
  function update(s, h, t0, dt) {
    const t = t0 + seed, m = s.m, dead = s.over === 'squash' && h.aim === last && last;
    for (const e of s.ev) if (e.i === i) { if (e.type === 'slap') slapT = 0; if (e.type === 'accident') bumps[h.part].userData.g = 1; }
    slapT += dt; const k8 = Math.min(1, dt * 9), alarm = h.state === 'windup' || h.state === 'air', re = h.state === 'react', doze = h.job === 'doze' && !re && !alarm, job = h.job;
    setFace(re ? 'hurt' : alarm || h.alert > 0.6 ? 'alert' : doze ? 'doze' : job === 'phone' && Math.sin(t * 9) + Math.sin(t * 5.3) > 0.3 ? 'talk' : 'idle');
    let hx = doze ? 0.4 + Math.sin(t * 1.6) * 0.14 : 0.1, hy = job === 'excel' ? Math.sin(t * 0.7) * 0.22 : 0, hz = 0;
    const lm = toLocal(w, [m.x, m.y, m.z]);
    if (!doze && h.alert > 0.35 || h.state === 'air') hy = Math.max(-0.9, Math.min(0.9, Math.atan2(lm[0], lm[2])));
    if (h.state === 'windup' && h.part === 'neck') { hy = -0.35; hz = 0.12; }
    if (re) { hx = -0.18; hy = Math.sin(t * 22) * 0.09; }
    head.rotation.x += (hx - head.rotation.x) * k8; head.rotation.y += (hy - head.rotation.y) * k8; head.rotation.z += (hz - head.rotation.z) * k8;
    const type = Math.abs(Math.cos(t * 13)) * (job === 'mail' || job === 'excel' ? 0.18 : 0);
    let to = job === 'phone' ? V(-1.75, 12.2, 0.75) : V(-1.1, 7.75 + type, 4.1), k = Math.min(1, dt * 8), aim = null;
    if (h.aim) { last = h.aim; aim = V(...toLocal(w, h.aim)); }
    if (alarm && aim) {
      const u = Math.min(1, h.t / h.dur), n = h.state === 'air' ? V(0, 0.4, 1) : V(...PARTS[h.part].n), off = u < 0.75 ? 1.6 + u * 1.6 : 2.8 * (1 - (u - 0.75) / 0.25);
      to = aim.addScaledVector(n.normalize(), off + 0.3); to.y += off * 0.35; k = Math.min(1, dt * (u < 0.75 ? 9 : 40));
    } else if (aim && (slapT < 0.22 || dead && slapT < 99)) { to = aim; k = 1; if (dead) to.y += 0.4; }
    else if (re && h.part) { const p = PARTS[h.part], q = Math.sin(t * 34) * 0.3; to = V(...p.p).addScaledVector(V(...p.n), 0.4); h.part === 'neck' ? to.y += q : to.z += q; k = Math.min(1, dt * 16); }
    pose(arms[1], to, k);
    pose(arms[0], job === 'bank' ? V(2.5 + Math.sin(t * 2) * 0.12, 7.72, 3.45) : V(2.5, 7.62 + type * 0.5, 3.4), Math.min(1, dt * 12));
    arms[1].hand.rotation.set(alarm || re ? -0.5 : 0.1, 0, alarm && h.part === 'neck' ? -1.1 : job === 'phone' ? 1.2 : 0);
    phone.visible = job === 'phone' && !alarm && !re; phone.position.set(arms[1].pos.x + 0.22, arms[1].pos.y + 0.35, arms[1].pos.z - 0.25); phone.rotation.x = 0.25;
    top.rotation.x = doze ? 0.05 + Math.sin(t * 1.6) * 0.02 : 0; top.scale.y = 1 + Math.sin(t * 2.2) * 0.006;
    H.position.x = w.x + (re ? Math.sin(t * 40) * 0.05 * Math.max(0, 1 - h.t / 1.4) : 0);
    for (const b of Object.values(bumps)) { b.userData.g = Math.max(0, (b.userData.g || 0) - dt / 40); b.scale.setScalar(0.01 + Math.min(1, b.userData.g * 3)); }
  }
  const reset = () => { for (const b of Object.values(bumps)) b.userData.g = 0; last = null; slapT = 9; };
  return { group: H, update, reset };
}
