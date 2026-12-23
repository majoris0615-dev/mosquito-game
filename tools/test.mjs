import * as S from '../sim.js';
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), DT = 1 / 60;
function play(bot, max = 300) {
  const s = S.create(rnd), bad = { inBox: 0, camIn: 0, slowest: 0 }, mem = { i: 0, t0: 0, hit: new Set() };
  while (!s.over && s.t < max) {
    S.step(s, bot(s, mem), DT, rnd);
    for (const e of s.ev) if (e.type === 'accident') { bad.slowest = Math.max(bad.slowest, s.t - mem.t0); mem.t0 = s.t; mem.i++; mem.hit.add(e.i); }
    const c = S.camera(s).pos, m = s.m;
    if ([...c, m.x, m.y, m.z, m.yaw, s.sales, s.blood].some(v => !Number.isFinite(v))) throw Error('NaN');
    if (m.phase === 'fly' && S.BOXES.some(b => m.x > b.x0 && m.x < b.x1 && m.z > b.z0 && m.z < b.z1 && m.y < b.top + 0.1)) bad.inBox++;
    if (S.STAFF.some(w => Math.hypot(c[0] - w.x, c[2] - w.z) < 2.2 && c[1] < S.BODY.top) || S.BOXES.some(b => c[0] > b.x0 && c[0] < b.x1 && c[2] > b.z0 && c[2] < b.z1 && c[1] < b.top)) { if (m.phase === 'bite') bad.biteCam = (bad.biteCam || 0) + 1; else bad.camIn++; }
  }
  return { why: s.over, t: s.t, bites: s.bites, met: mem.hit.size, ...bad };
}
// 직원을 차례로 돌며 물고, 손이 올라오면 delay초 뒤에 뗀다
const biter = (part, delay) => (s, mem) => {
  const m = s.m, i = (mem.i * 4) % 9, h = s.staff[i];
  if (m.phase === 'land') return { x: 0, y: 0, btn: true };
  if (m.phase === 'bite') { const b = s.staff[s.who]; return { x: 0, y: 0, btn: !(b.state === 'windup' && b.t > delay) }; }
  if (s.staff.some(o => o.state === 'air')) return { x: 0.4, y: 1, btn: false };
  const p = S.partAt(i, part), d = Math.hypot(p[0] - m.x, p[2] - m.z);
  if (h.state === 'react' && d < 7) return { x: 0, y: 1, btn: false };
  const a = wrap(Math.atan2(-(p[0] - m.x), -(p[2] - m.z)) - m.yaw);
  return { x: Math.max(-1, Math.min(1, -a * 2)), y: Math.abs(a) > 1.2 ? 0 : d > 3.5 ? -0.85 : 0, btn: s.part === part && s.who === i && d < 6 };
};
function many(name, n, f) {
  const r = {}, z = { t: 0, bites: 0, met: 0, inBox: 0, camIn: 0, biteCam: 0, slowest: 0 };
  for (let i = 0; i < n; i++) { const o = play(f); r[o.why] = (r[o.why] || 0) + 1; for (const k in z) z[k] = k === 'slowest' ? Math.max(z[k], o[k]) : z[k] + (o[k] || 0) / (/t|bites|met/.test(k) && k !== 'biteCam' ? n : 1); }
  for (const k in z) z[k] = +z[k].toFixed(1); console.log(name, JSON.stringify({ ...r, ...z }));
}
for (const k in S.PARTS) for (const d of [0.3, 0.5, 2]) many(k + ' ' + d, 12, biter(k, d));
many('가만히', 3, () => ({ x: 0, y: 0, btn: false }));
many('마구잡이', 40, (s, m) => { if (!(m.n-- > 0)) { m.n = 30; m.x = rnd() * 2 - 1; m.y = rnd() * 1.4 - 1; m.b = rnd() < .5; } return { x: m.x, y: m.y, btn: m.b }; });
