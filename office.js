// 사무실. 움직이지 않는 가구는 전부 한 덩어리로 합쳐 폰에서도 가볍게 그린다
import * as T from './vendor/three.module.min.js';
import { ROOM, STAFF, WALL, GOAL } from './sim.js';

const FONT = 'Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.draw = f => { f(g); t.needsUpdate = true; }; return t;
}
class Bake {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.base = new T.Matrix4(); }
  at(x, y, z, r = 0) { this.base.makeRotationY(r).setPosition(x, y, z); return this; }
  add(geo, col, x, y, z, rx = 0, ry = 0, rz = 0, uv) {
    const g = geo.index ? geo.toNonIndexed() : geo, m = this.base.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)); g.applyMatrix4(m);
    const c = new T.Color(col), P = g.attributes.position, U = g.attributes.uv; for (const v of P.array) this.p.push(v); for (const v of g.attributes.normal.array) this.n.push(v);
    for (let i = 0; i < P.count; i++) { this.c.push(c.r, c.g, c.b); if (uv) this.u.push(uv[0] + U.getX(i) * uv[2], uv[1] + U.getY(i) * uv[3]); else this.u.push(0, 0); }
  }
  box(w, h, d, c, x, y, z, rx, ry, rz) { this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  cyl(a, b, h, c, x, y, z, rx, ry, rz) { this.add(new T.CylinderGeometry(a, b, h, 16), c, x, y, z, rx, ry, rz); }
  ball(r, c, x, y, z, sx = 1, sy = 1, sz = 1, rx, ry, rz) { this.add(new T.SphereGeometry(r, 12, 9).scale(sx, sy, sz), c, x, y, z, rx, ry, rz); }
  mesh(m) { const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); return new T.Mesh(g, m); }
}

// 화면, 안내판, 종이 그림을 모은 한 장
const CELL = {}; 
function atlas() {
  const N = 1024; let cx = 0, cy = 0, row = 0;
  return canvasTex(N, N, g => {
    const cell = (k, w, h, f) => { if (cx + w > N) { cx = 0; cy += row + 4; row = 0; } g.save(); g.translate(cx, cy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); f(w, h); g.restore(); CELL[k] = [cx / N, 1 - (cy + h) / N, w / N, h / N]; cx += w + 4; row = Math.max(row, h); };
    const bg = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); }, txt = (s, x, y, z, c = '#222', al = 'left', w = 700) => { g.font = `${w} ${z}px ${FONT}`; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); }, r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    cell('excel', 300, 172, (w, h) => { bg('#fff', w, h); r('#1e7145', 0, 0, w, 16); r('#eef1ee', 0, 16, w, 20); for (let y = 36; y < h; y += 11) r('#cfd6d2', 0, y, w, 1); for (let x = 22; x < w; x += 40) r('#cfd6d2', x, 36, 1, h); r('#ffe89a', 63, 48, 39, 10); r('#bfe3c8', 143, 81, 79, 43); for (let y = 0; y < 11; y++) for (let x = 0; x < 6; x++) if ((x * 7 + y * 5) % 4) r(x === 0 ? '#39424a' : '#7b858d', 28 + x * 40, 40 + y * 11, 14 + (x * 11 + y * 7) % 18, 4); });
    cell('mail', 300, 172, (w, h) => { bg('#fff', w, h); r('#2563b8', 0, 0, w, 18); r('#eef2f7', 0, 18, 62, h); for (let i = 0; i < 7; i++) r('#9aa9ba', 8, 30 + i * 16, 36, 5); for (let i = 0; i < 9; i++) { r(i === 1 ? '#dbe8fb' : '#fff', 62, 20 + i * 17, w, 16); r('#3a4653', 72, 26 + i * 17, 34, 5); r('#8693a0', 116, 26 + i * 17, 90 + (i * 37) % 70, 5); r('#dde3ea', 62, 36 + i * 17, w, 1); } });
    cell('doc', 300, 172, (w, h) => { bg('#c9ced6', w, h); r('#3a5ea8', 0, 0, w, 14); r('#f3f5f8', 0, 14, w, 18); r('#fff', 74, 40, 152, 140); txt('주간 업무 보고', 150, 60, 13, '#222', 'center'); for (let i = 0; i < 9; i++) r('#8b929b', 88, 72 + i * 11, 80 + (i * 29) % 46, 3); });
    cell('chat', 300, 172, (w, h) => { bg('#b2c7da', w, h); r('#8fb0cc', 0, 0, w, 18); [[10, 28, 110, 0], [10, 52, 74, 0], [190, 78, 98, 1], [214, 102, 74, 1], [10, 128, 130, 0]].forEach(([x, y, q, m]) => { r(m ? '#fbe54d' : '#fff', x, y, q, 18); r('#59626b', x + 7, y + 7, q - 24, 4); }); });
    cell('key', 200, 70, (w, h) => { bg('#2b2f36', w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 15; x++) r('#4b515b', 4 + x * 13, 4 + y * 13, 11, 11); r('#4b515b', 56, 56, 76, 11); });
    cell('s1', 320, 90, (w, h) => { bg('#24466f', w, h); txt('영업1팀', w / 2, 62, 50, '#fff', 'center', 800); });
    cell('s2', 320, 90, (w, h) => { bg('#24466f', w, h); txt('경영지원팀', w / 2, 62, 50, '#fff', 'center', 800); });
    cell('exit', 170, 70, (w, h) => { bg('#0b8a4b', w, h); txt('비상구', w / 2, 48, 38, '#fff', 'center', 800); });
    cell('nosmoke', 120, 120, (w, h) => { bg('#fff', w, h); g.lineWidth = 9; g.strokeStyle = '#d6342b'; g.beginPath(); g.arc(60, 46, 32, 0, 7); g.moveTo(38, 24); g.lineTo(82, 68); g.stroke(); r('#333', 40, 42, 40, 8); txt('금연', 60, 110, 24, '#d6342b', 'center', 800); });
    cell('motto', 340, 110, (w, h) => { bg('#6b4a2a', w, h); r('#f7f1e1', 9, 9, w - 18, h - 18); txt('하면 된다', w / 2, 73, 48, '#1d1a17', 'center', 800); });
    cell('cal', 130, 150, (w, h) => { bg('#fff', w, h); r('#2563b8', 0, 0, w, 34); txt('12월', w / 2, 26, 22, '#fff', 'center'); for (let i = 0; i < 31; i++) { const d = i + 2, x = d % 7, y = Math.floor(d / 7); txt(i + 1, 12 + x * 18, 56 + y * 20, 11, x === 0 ? '#d6342b' : x === 6 ? '#2563b8' : '#444', 'center', 600); } g.lineWidth = 3; g.strokeStyle = '#d6342b'; g.beginPath(); g.arc(84, 132, 10, 0, 7); g.stroke(); });
    cell('clock', 128, 128, () => { g.fillStyle = '#222'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.fill(); g.strokeStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.lineWidth = i % 3 ? 2 : 5; g.beginPath(); g.moveTo(64 + Math.sin(a) * 45, 64 - Math.cos(a) * 45); g.lineTo(64 + Math.sin(a) * 52, 64 - Math.cos(a) * 52); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(88, 82); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 22); g.stroke(); });
    cell('note', 90, 120, (w, h) => { bg('#fff', w, h); r('#39424a', 10, 10, 44, 7); for (let i = 0; i < 8; i++) r('#aab1b8', 10, 28 + i * 11, 50 + (i * 17) % 22, 3); });
    cell('name', 260, 60, (w, h) => { bg('#1c1d20', w, h); txt('영업부장', w / 2, 42, 34, '#e7c989', 'center', 800); });
    cell('wifi', 150, 110, (w, h) => { bg('#fffbe8', w, h); txt('종이컵은', 75, 38, 24, '#333', 'center'); txt('1인 1개', 75, 70, 26, '#d6342b', 'center', 800); r('#999', 30, 88, 90, 3); });
    cell('box', 200, 120, (w, h) => { bg('#c79a62', w, h); r('#e0be8d', 0, 50, w, 14); txt('A4 복사용지', w / 2, 36, 22, '#5a3d1c', 'center'); r('#fff', 20, 74, 60, 32); });
    cell('mix', 160, 100, (w, h) => { bg('#f0b429', w, h); r('#7a3318', 0, 58, w, 42); txt('커피믹스', w / 2, 42, 30, '#7a3318', 'center', 800); txt('100T', w / 2, 88, 22, '#fff', 'center'); });
  });
}

export function createOffice(sc) {
  const W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0, xc = (ROOM.x0 + ROOM.x1) / 2, A = atlas(), b = new Bake(), a = new Bake();
  const sign = (k, w, h, x, y, z, rx, ry, rz) => a.add(new T.PlaneGeometry(w, h), '#fff', x, y, z, rx, ry, rz, CELL[k]);
  const plane = (w, h, m, x, y, z, rx, ry) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; sc.add(p); return p; };
  const rep = (t, x, y) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };
  // 카펫 타일과 텍스 천장
  const carpet = canvasTex(256, 256, g => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#7d848c' : '#868d95'; g.fillRect(x * 128, y * 128, 128, 128); } for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(40,48,58,.16)' : 'rgba(230,235,240,.13)'; const x = i * 97.31 % 256, y = i * 53.77 % 256; g.fillRect(x, y, 3, 1.5); } });
  plane(W, D, new T.MeshLambertMaterial({ map: rep(carpet, W / 10, D / 10) }), xc, 0, 0, -Math.PI / 2, 0);
  const tile = canvasTex(128, 128, g => { g.fillStyle = '#f3f3ef'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 420; i++) { g.fillStyle = 'rgba(120,120,112,.28)'; g.fillRect(i * 37.7 % 128, i * 71.3 % 128, 2.4, 1.6); } g.strokeStyle = '#cfd0cc'; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128); });
  plane(W, D, new T.MeshBasicMaterial({ map: rep(tile, Math.round(W / 6), Math.round(D / 6)), color: '#e9ebea' }), xc, ROOM.h, 0, Math.PI / 2, 0);
  const wall = new T.MeshLambertMaterial({ color: '#f1efe8', emissive: '#34332f' });
  plane(W, ROOM.h, wall, xc, ROOM.h / 2, ROOM.z0, 0, 0); plane(W, ROOM.h, wall, xc, ROOM.h / 2, ROOM.z1, 0, Math.PI); plane(D, ROOM.h, wall, ROOM.x0, ROOM.h / 2, 0, 0, Math.PI / 2); plane(D, ROOM.h, wall, ROOM.x1, ROOM.h / 2, 0, 0, -Math.PI / 2);
  b.at(0, 0, 0);
  for (const z of [ROOM.z0 + 0.12, ROOM.z1 - 0.12]) b.box(W, 1, 0.2, '#5a6068', xc, 0.5, z);
  for (const x of [ROOM.x0 + 0.12, ROOM.x1 - 0.12]) b.box(0.2, 1, D, '#5a6068', x, 0.5, 0);
  const led = new Bake().at(0, 0, 0); for (const x of [-11, 3, 19, 33]) for (const z of [-28, -10, 10, 28]) { led.box(3, 0.12, 11.6, '#fff', x, ROOM.h - 0.08, z); b.box(3.4, 0.1, 12, '#d9dbd9', x, ROOM.h - 0.04, z); }
  sc.add(led.mesh(new T.MeshBasicMaterial({ color: '#ffffff' })));

  // 창밖 아파트와 블라인드
  const city = canvasTex(512, 256, g => { const s = g.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, '#8fc0e2'); s.addColorStop(1, '#e8eff0'); g.fillStyle = s; g.fillRect(0, 0, 512, 256); g.fillStyle = '#8ea69a'; g.beginPath(); g.moveTo(0, 170); g.quadraticCurveTo(140, 90, 270, 160); g.quadraticCurveTo(400, 110, 512, 165); g.lineTo(512, 256); g.lineTo(0, 256); g.fill(); [[8, 74, 78, 101], [100, 50, 84, 102], [200, 86, 74, 103], [292, 40, 88, 104], [396, 70, 92, 105]].forEach(([x, y, w, n], i) => { g.fillStyle = i % 2 ? '#ece6da' : '#f4f1ea'; g.fillRect(x, y, w, 220); g.fillStyle = ['#c58d6b', '#7f9fb5'][i % 2]; g.fillRect(x, y, w, 26); g.fillStyle = '#fff'; g.font = `800 19px ${FONT}`; g.textAlign = 'center'; g.fillText(n + '동', x + w / 2, y + 20); g.fillStyle = '#90a3b0'; for (let q = y + 34; q < 256; q += 13) for (let u = 6; u < w - 12; u += 18) g.fillRect(x + u, q, 13, 7); }); });
  const glass = new T.MeshBasicMaterial({ map: city });
  for (const z of [-19, 0, 19]) {
    plane(16, 13, glass, ROOM.x1 - 0.1, 15, z, 0, -Math.PI / 2).receiveShadow = false; b.at(ROOM.x1 - 0.2, 15, z);
    for (const q of [-8, 0, 8]) b.box(0.4, 13.4, 0.4, '#dfe2e4', 0, 0, q); for (const y of [-6.6, 6.6]) b.box(0.4, 0.4, 16.4, '#dfe2e4', 0, y, 0); b.box(1.4, 0.4, 17, '#e9e7e0', -0.5, -6.9, 0);
    const low = z === 0 ? 2 : 4.5; for (let y = 0; y < low * 2; y++) b.box(0.55, 0.06, 15.8, '#f7f6f1', -0.4, 6.4 - y * 0.5, 0, 0, 0, 0.6); b.box(0.6, 0.3, 16, '#dcdad2', -0.4, 6.5, 0);
  }
  b.at(0, 0, 0); for (const z of [-9.5, 9.5]) b.box(2, ROOM.h, 2.4, '#e9e6dd', ROOM.x1 - 1, ROOM.h / 2, z);

  // 파티션 자리
  const FAB = '#8d9db0', FR = '#cdd2d7', TOP = '#e6dccb';
  const panel = (w, x, z, r) => { b.at(x, 0, z, r); b.box(w, WALL - 0.7, 0.34, FAB, 0, WALL / 2 + 0.1, 0); b.box(w, 0.28, 0.46, FR, 0, WALL - 0.14, 0); b.box(w, 0.4, 0.46, FR, 0, 0.25, 0); for (const s of [-1, 1]) b.box(0.3, WALL, 0.46, FR, s * w / 2, WALL / 2, 0); };
  for (const z of [-19, 19]) { for (const x of [-11, 3]) panel(14, x, z, 0); for (const x of [-18, -4, 10]) panel(13.6, x, z, Math.PI / 2); }
  const screens = ['mail', 'excel', 'doc', 'chat'], notes = ['#fff176', '#ff9fb2', '#a5e3b0', '#9fd3ff'];
  STAFF.forEach((w, i) => {
    b.at(w.x, 0, w.z, w.r); a.at(w.x, 0, w.z, w.r); const boss = i === 0, c = boss ? '#6d452b' : TOP, bw = boss ? 16 : 13.6;
    b.box(bw, 0.36, 6.9, c, 0, 7.02, 6.1); b.box(bw, 0.1, 6.95, boss ? '#4a2d1b' : '#a99c88', 0, 6.8, 6.1);
    if (boss) { b.box(bw, 6, 0.3, '#5d3a23', 0, 3.7, 9.3); b.box(0.4, 6.8, 6.6, '#5d3a23', 7.8, 3.4, 6.1); b.box(0.4, 6.8, 6.6, '#5d3a23', -7.8, 3.4, 6.1); }
    b.box(3.2, 5.4, 5.2, '#d7dade', 4.9, 3.1, 6.4); for (const y of [1.6, 3.5, 5]) { b.box(2.9, y > 4 ? 1 : 1.6, 0.08, '#e7eaec', 4.9, y, 3.78); b.box(1, 0.12, 0.14, '#9aa1a8', 4.9, y + 0.35, 3.7); }
    // 듀얼 모니터, 키보드, 마우스
    for (const s of [-1, 1]) { b.box(5.3, 3.2, 0.26, '#17191d', s * 2.72, 10, 8.1, 0, -s * -0.16, 0); a.add(new T.PlaneGeometry(4.95, 2.85), '#fff', s * 2.72 - s * 0.022, 10, 7.95, 0, Math.PI + s * 0.16, 0, CELL[screens[(i + (s > 0 ? 1 : 0)) % 4]]); b.box(0.5, 1.8, 0.3, '#2b2f35', s * 2.6, 8, 8.4); b.box(2, 0.12, 1.3, '#2b2f35', s * 2.6, 7.27, 8.3); }
    b.box(4.3, 0.2, 1.5, '#24272d', -0.7, 7.32, 4.9); a.add(new T.PlaneGeometry(4.2, 1.4), '#fff', -0.7, 7.44, 4.9, -Math.PI / 2, 0, Math.PI, CELL.key);
    b.box(2.2, 0.05, 2.4, ['#3c4654', '#c96f6f', '#4a6e8c'][i % 3], 2.6, 7.23, 3.9); b.ball(0.36, '#1f2226', 2.5, 7.38, 3.6, 0.8, 0.55, 1.3);
    // 책상 위 물건
    if (i % 3 === 0) { b.cyl(0.5, 0.42, 2.1, ['#2f6f5e', '#e8e2d5', '#c64f4a'][i / 3], -4.4, 8.25, 5.2); b.cyl(0.53, 0.53, 0.22, '#26282c', -4.4, 9.35, 5.2); }
    else { b.cyl(0.48, 0.34, 1.1, '#fbfbf7', -4.4, 7.75, 5.1); b.cyl(0.42, 0.42, 0.05, '#7b4a26', -4.4, 8.24, 5.1); }
    if (i % 2) { b.cyl(0.55, 0.55, 1.2, '#30343a', -6, 7.8, 7.6); ['#2563b8', '#d6342b', '#222'].forEach((q, k) => b.cyl(0.07, 0.07, 1.9, q, -6.2 + k * 0.2, 8.6, 7.6, 0, 0, 0.12 - k * 0.12)); }
    else { b.box(2, 0.75, 1.1, '#f3e7ea', -5.6, 7.58, 7.8); b.box(0.9, 0.35, 0.4, '#fff', -5.6, 8.05, 7.8, 0.2, 0.2, 0); }
    if (i === 6 || i === 8) { b.cyl(0.1, 0.1, 1.2, '#f2b8c0', 5.8, 7.8, 5); b.cyl(0.85, 0.85, 0.3, '#f7d6da', 5.8, 8.9, 5, Math.PI / 2); b.cyl(0.6, 0.55, 0.12, '#f2b8c0', 5.8, 7.26, 5); }
    if (i === 3 || i === 5) { b.cyl(0.55, 0.42, 0.9, '#d98058', 5.9, 7.65, 5.2); for (let k = 0; k < 6; k++) b.ball(0.45, k % 2 ? '#5c9a5a' : '#76b06a', 5.9 + Math.cos(k) * 0.4, 8.4 + k * 0.1, 5.2 + Math.sin(k) * 0.4, 0.6, 1.1, 0.6); }
    if (i === 1 || i === 7 || i === 4) for (let k = 0; k < 6; k++) b.box(2.1, 0.24, 2.9, ['#2d5b8f', '#fbfaf5', '#d9d4c5'][k % 3], 5.4, 7.34 + k * 0.25, 5.3, 0, Math.sin(k * 4) * 0.08, 0);
    // 파티션에 붙인 것
    if (!boss) { sign('cal', 1.5, 1.75, -6, 10.4, 9.4, 0, Math.PI, 0); sign('note', 1.2, 1.6, 6.1, 10.2, 9.4, 0, Math.PI, 0.05); for (let k = 0; k < 4; k++) b.box(0.05, 0.75, 0.75, notes[(k + i) % 4], (w.r ? 6.78 : -6.78), 10.7 - (k % 2) * 0.95, 4.4 + Math.floor(k / 2) * 1 + (k % 2) * 0.1); }
    else { b.box(4, 1.1, 0.5, '#1c1d20', 0, 7.75, 9.1); sign('name', 3.9, 0.95, 0, 7.76, 9.38, 0, 0, 0); }
    // 사무용 의자: 등판, 팔걸이, 바퀴
    const ch = boss ? '#2a1d18' : '#31363e'; b.box(3.9, 0.55, 3.7, ch, 0, 4.25, 0.1); b.box(3.5, 5.2, 0.45, ch, 0, 7.6, -1.75, -0.08, 0, 0); if (boss || i === 1 || i === 5) b.box(2.2, 1.5, 0.45, ch, 0, 11.2, -1.95, -0.05, 0, 0); b.cyl(0.24, 0.24, 2.6, '#8d949c', 0, 2.6, 0);
    for (const s of [-1, 1]) { b.box(0.45, 0.25, 2.4, '#23272d', s * 2.35, 6.4, 0); b.box(0.25, 2, 0.35, '#23272d', s * 2.3, 5.3, -0.3); }
    for (let k = 0; k < 5; k++) { const q = k * 1.2566; b.box(0.35, 0.28, 1.9, '#50565e', Math.sin(q) * 0.95, 0.85, Math.cos(q) * 0.95, 0, q, 0); b.ball(0.32, '#1d2024', Math.sin(q) * 1.85, 0.34, Math.cos(q) * 1.85); }
    if (i === 2 || i === 7) b.box(3.8, 3.6, 0.35, i === 2 ? '#3f5a48' : '#1f2733', 0, 8, -2.15, -0.08, 0, 0);
    if (i === 3 || i === 6) b.box(3.6, 0.5, 2.6, i === 3 ? '#d9b8ac' : '#a9bfd0', 0, 5.5, 1.7, 0.1, 0, 0);
    // 책상 밑 상자
    if (i === 2 || i === 5) { b.box(3.2, 2.2, 2.4, '#c79a62', -1.6, 1.1, 8); sign('box', 3.1, 2, -1.6, 1.1, 6.78, 0, Math.PI, 0); }
  });
  // 팀 이름표
  a.at(0, 0, 0); b.at(0, 0, 0);
  [['s1', -19], ['s2', 19]].forEach(([k, z]) => { for (const r of [0, Math.PI]) sign(k, 9, 2.5, -4, 21.5, z + (r ? -0.17 : 0.17), 0, r, 0); b.box(9.2, 2.7, 0.3, '#24466f', -4, 21.5, z); for (const s of [-1, 1]) b.cyl(0.04, 0.04, 4.2, '#9aa1a8', -4 + s * 3.8, 24.9, z); });

  // 복합기
  b.at(-21.6, 0, -2); b.box(4.6, 7.4, 6.6, '#e4e6e8', 0, 3.9, 0); for (const y of [1.6, 3.4, 5.2]) { b.box(0.12, 1.5, 5.8, '#cfd3d6', 2.32, y, 0); b.box(0.2, 0.2, 1.8, '#7d848b', 2.42, y + 0.4, 0); } b.box(4.4, 1.6, 6.4, '#40464e', 0, 8.6, 0); b.box(4.4, 0.8, 6.4, '#e4e6e8', 0, 9.9, 0); b.box(1.2, 0.2, 2.4, '#7fc4e8', 2.2, 9.7, 1.6, 0, 0, -0.5); b.box(2.6, 0.15, 2.2, '#fff', 0.6, 8, 0);
  // 정수기와 커피믹스
  b.at(-22.3, 0, 12.7); b.box(3, 11.6, 3.2, '#f6f7f7', 0, 5.8, 0); b.box(0.12, 3, 2.4, '#3a4048', 1.5, 8, 0); b.box(0.5, 0.5, 0.4, '#d6342b', 1.6, 8.8, 0.6); b.box(0.5, 0.5, 0.4, '#2563b8', 1.6, 8.8, -0.6); b.box(0.8, 0.15, 2, '#aab1b8', 1.7, 6.6, 0); b.cyl(0.42, 0.42, 3.6, '#e3e6e8', 1.9, 10, -2); for (let k = 0; k < 4; k++) b.cyl(0.4, 0.32, 0.9, '#fff', 1.9, 8 - k * 0.12, -2);
  // 캐비닛, 상자, 커피
  b.at(-22, 0, 28.5); for (let k = 0; k < 4; k++) { const z = -6.2 + k * 4.15; b.box(3.8, 9, 4.05, '#c9ced3', 0, 4.6, z); b.box(0.1, 8.6, 1.9, '#d8dcdf', 1.92, 4.6, z - 1); b.box(0.1, 8.6, 1.9, '#d8dcdf', 1.92, 4.6, z + 1); for (const s of [-0.3, 0.3]) b.box(0.16, 0.9, 0.14, '#6e757c', 2, 5, z + s); }
  for (const [z, h] of [[-5.5, 2.4], [-1.5, 3]]) { b.box(3, h, 3.6, '#c79a62', 0, 9.1 + h / 2, z); b.box(3.04, 0.05, 0.6, '#e0be8d', 0, 9.13 + h, z); } a.at(-22, 0, 28.5); sign('box', 3.3, 2, 1.53, 10.3, -5.5, 0, Math.PI / 2, 0);
  b.box(2.2, 1.4, 2.6, '#f0b429', 0, 9.8, 2.6); sign('mix', 2.5, 1.35, 1.12, 9.8, 2.6, 0, Math.PI / 2, 0); for (let k = 0; k < 3; k++) b.cyl(0.42, 0.33, 1, '#fff', 0.4, 9.6 + k * 0.14, 5.2);
  // 스탠드 에어컨, 화분
  b.at(36.5, 0, -34.5); b.box(4.4, 18, 3.4, '#f7f7f5', 0, 9, 0); for (let k = 0; k < 7; k++) b.box(3.6, 0.12, 0.1, '#b9bec3', 0, 15.6 - k * 0.32, 1.72); b.box(1.4, 0.7, 0.1, '#2c3239', 0, 12.4, 1.72);
  const pot = (x, z, h, tall) => { b.at(x, 0, z); b.cyl(1.5, 1.2, 2.8, '#f3f2ee', 0, 1.4, 0); b.cyl(1.35, 1.35, 0.1, '#5b4232', 0, 2.8, 0); if (tall) for (let k = 0; k < 12; k++) b.box(0.5, h * (0.7 + k % 4 * 0.12), 0.12, k % 2 ? '#4d7f4f' : '#6c9a55', Math.sin(k * 2.4) * 0.8, 2.6 + h * 0.4, Math.cos(k * 2.4) * 0.8, Math.cos(k * 2.4) * 0.16, k, -Math.sin(k * 2.4) * 0.16); else { b.cyl(0.35, 0.42, h, '#9a7b57', 0, 2.7 + h / 2, 0); for (let k = 0; k < 16; k++) b.ball(1.4, k % 3 ? '#4c8a50' : '#69a45c', Math.sin(k * 2.4) * 1.7, 2.4 + h + k * 0.2, Math.cos(k * 2.4) * 1.7, 0.42, 0.13, 1.4, 0.5, k * 2.4, 0); } b.box(0.5, 2.6, 0.08, '#e58ca0', 1, 2.6, 1.05); b.box(1.6, 0.5, 0.1, '#e58ca0', 0.7, 3.7, 1.1); };
  pot(37, 34.5, 6); pot(37, -26, 5, 1); pot(-21.5, -34.5, 6); pot(37.4, 12.5, 4, 1);
  // 문, 시계, 액자
  b.at(24, 0, ROOM.z1 - 0.2); b.box(9.6, 20.4, 0.3, '#7d858d', 0, 10.2, 0); b.box(4.3, 19.4, 0.4, '#bcd6dc', -2.25, 9.8, 0); b.box(4.3, 19.4, 0.4, '#bcd6dc', 2.25, 9.8, 0); for (const s of [-1, 1]) b.box(0.25, 5, 0.6, '#eceff1', s * 0.6, 10, -0.3);
  a.at(0, 0, 0); b.at(0, 0, 0); sign('exit', 4.4, 1.8, 24, 21.8, ROOM.z1 - 0.3, 0, Math.PI, 0); sign('nosmoke', 2.4, 2.4, 32, 14, ROOM.z1 - 0.1, 0, Math.PI, 0); sign('motto', 9.5, 3.1, 1, 19.5, ROOM.z1 - 0.15, 0, Math.PI, 0); sign('clock', 3.6, 3.6, ROOM.x0 + 0.2, 20, 0, 0, Math.PI / 2, 0); sign('wifi', 2.6, 1.9, ROOM.x0 + 0.15, 15, 12.7, 0, Math.PI / 2, 0); sign('cal', 4, 4.6, ROOM.x0 + 0.15, 15.5, 28, 0, Math.PI / 2, 0);

  const st = b.mesh(new T.MeshLambertMaterial({ vertexColors: true })); st.castShadow = st.receiveShadow = true; sc.add(st);
  sc.add(a.mesh(new T.MeshBasicMaterial({ map: A, alphaTest: 0.5 })));

  // 매출 화이트보드
  let shown = -1; const board = canvasTex(1024, 512, () => {});
  const fr = new Bake().at(4, 14.5, ROOM.z0 + 0.15); fr.box(20.8, 10.8, 0.3, '#b9bfc5', 0, 0, 0); fr.box(8, 0.3, 0.9, '#b9bfc5', 0, -5.4, 0.4); ['#d6342b', '#2563b8', '#222'].forEach((c, i) => fr.cyl(0.14, 0.14, 1.5, c, -2 + i * 1.8, -5.1, 0.5, 0, 0, Math.PI / 2)); sc.add(fr.mesh(new T.MeshLambertMaterial({ vertexColors: true })));
  plane(20.2, 10.1, new T.MeshBasicMaterial({ map: board }), 4, 14.5, ROOM.z0 + 0.36, 0, 0);
  return v => {
    if (v === shown) return; shown = v; const k = v / GOAL;
    board.draw(g => {
      g.fillStyle = '#fbfcfc'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'left'; g.font = `800 58px ${FONT}`; g.fillStyle = '#1f2d3a'; g.fillText('12월 매출 현황', 40, 80); g.textAlign = 'right'; g.fillStyle = '#d6342b'; g.fillText(v.toLocaleString() + '만원', 984, 80);
      g.lineCap = g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1f2d3a'; g.beginPath(); g.moveTo(60, 120); g.lineTo(60, 460); g.lineTo(984, 460); g.stroke(); g.lineWidth = 13; g.strokeStyle = '#d6342b'; g.beginPath(); for (let i = 0; i < 8; i++) { const u = i / 7; g.lineTo(80 + u * 860, 170 + (1 - k) * 265 * u * u + (i % 2 ? 22 : 0) * (1 - u)); } g.stroke();
      g.textAlign = 'left'; g.font = `700 38px ${FONT}`; g.fillStyle = '#2563b8'; g.fillText(k > 0.66 ? '목표 달성 가자!!' : k > 0.33 ? '대책 회의 3시' : '전원 야근', 90, 430);
    });
  };
}
