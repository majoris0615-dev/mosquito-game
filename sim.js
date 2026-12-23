// 게임 규칙만 담은 파일. 화면과 분리해서 node로도 돌려볼 수 있다. 길이 1은 약 10cm.
export const ROOM = { x0: -24, x1: 40, z0: -38, z1: 38, h: 27 };
export const BODY = { r: 2.6, top: 14.6 };
export const HEAD = [0, 12.9, 0.2];
export const DESK = { w: 14, z0: 2.6, z1: 9.6, top: 7.2 };
export const WALL = 11.8;
export const CRUISE = 14.8;
export const GOAL = 2400;

// 직원. x, z 앉은 자리, r 바라보는 방향, gain 피해 배율, keen 예민한 정도
export const STAFF = [
  { name: '박 부장', x: 30, z: 0, r: -Math.PI / 2, gain: 1.7, keen: 1.35 },
  { name: '최 과장', x: -11, z: -28.8, r: 0, gain: 1.25, keen: 1.1 },
  { name: '이 대리', x: 3, z: -28.8, r: 0, gain: 1, keen: 1 },
  { name: '정 대리', x: -11, z: -9.2, r: Math.PI, gain: 1, keen: 1 },
  { name: '오 사원', x: 3, z: -9.2, r: Math.PI, gain: 0.85, keen: 0.85 },
  { name: '한 과장', x: -11, z: 9.2, r: 0, gain: 1.25, keen: 1.15 },
  { name: '윤 주임', x: 3, z: 9.2, r: 0, gain: 0.95, keen: 0.95 },
  { name: '김 사원', x: -11, z: 28.8, r: Math.PI, gain: 0.85, keen: 0.9 },
  { name: '강 인턴', x: 3, z: 28.8, r: Math.PI, gain: 0.7, keen: 0.7 },
];
// 자리 기준 좌표를 사무실 좌표로 바꾼다
export const toWorld = (w, p) => { const c = Math.cos(w.r), s = Math.sin(w.r); return [w.x + p[0] * c + p[2] * s, p[1], w.z - p[0] * s + p[2] * c]; };
export const toLocal = (w, p) => { const c = Math.cos(w.r), s = Math.sin(w.r), x = p[0] - w.x, z = p[2] - w.z; return [x * c - z * s, p[1], x * s + z * c]; };

// 가구 상자. 낮으면 위로 넘어가고 높으면 막힌다
export const BOXES = [];
const solid = (x0, x1, z0, z1, top) => BOXES.push({ x0, x1, z0, z1, top });
for (const w of STAFF) {
  const a = toWorld(w, [-7, 0, DESK.z0]), b = toWorld(w, [7, 0, DESK.z1]);
  solid(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[2], b[2]), DESK.top);
  const c = toWorld(w, [-5.6, 0, 7]), d = toWorld(w, [5.6, 0, 9.9]);
  solid(Math.min(c[0], d[0]), Math.max(c[0], d[0]), Math.min(c[2], d[2]), Math.max(c[2], d[2]), WALL);
}
for (const z of [-19, 19]) for (const x of [-18, -4, 10]) solid(x - 0.2, x + 0.2, z - 7, z + 7, WALL);
solid(-24, -19, -6, 2, 11.5);
solid(-24, -20.5, 11, 14.5, 13);
solid(-24, -20, 20, 37, 10);
solid(33, 40, -38, -31, 20);

// 자리 기준. p 무는 자리, n 바깥 방향, cam 무는 동안 카메라, look 카메라가 볼 곳, exit 도망갈 곳
export const PARTS = {
  neck: { name: '목', p: [0.62, 11.3, 0.3], n: [1, 0.1, 0.3], cam: [4.6, 12.9, 4.6], look: [0.5, 11.9, 0.3], exit: [3, 14.4, 8.5], wait: 1.3, gain: 1.35 },
  hand: { name: '손등', p: [2.5, 7.95, 3.4], n: [0, 1, 0], cam: [6.2, 13.4, 7.4], look: [0.9, 10.1, 1.2], exit: [4.5, 14.4, 8], wait: 1.7, gain: 1 },
  ankle: { name: '발목', p: [-4.45, 1.9, 1.5], n: [-1, 0.15, 0.1], cam: [-9.6, 5.6, -1.8], look: [-3.9, 2.4, 1.4], exit: [-5, 14.4, 7.5], wait: 2.4, gain: 0.75 },
};
export const partAt = (i, k) => toWorld(STAFF[i], PARTS[k].p);

export const JOBS = {
  mail: { name: '메일 쓰는 중', mul: 1, oops: '전체 회신으로 보냈다!' },
  phone: { name: '고객과 통화 중', mul: 1.3, oops: '고객 귀에 비명을 질렀다!' },
  bank: { name: '송금하는 중', mul: 1.8, oops: '0을 하나 더 눌렀다!' },
  excel: { name: '엑셀 만지는 중', mul: 1.4, oops: '저장 안 하고 닫았다!' },
  doze: { name: '조는 중', mul: 0, oops: '잠이 깨서 일을 시작했다' },
};
const ORDER = Object.keys(JOBS);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function create(rnd = Math.random) {
  return {
    t: 0, over: null, sales: GOAL, blood: 60, bites: 0, best: 0,
    m: { x: 17, y: CRUISE, z: 35, yaw: 0.6, phase: 'fly', t: 0, from: null, yaw0: 0, yaw1: 0 },
    who: -1, part: null, drank: 0, limit: 9, armed: true,
    staff: STAFF.map((w, i) => ({ i, state: 'work', job: ORDER[Math.floor(rnd() * 5) % 5], jobT: 4 + rnd() * 8, t: 0, dur: 1, aim: null, part: null, alert: 0, wary: 0 })),
    ev: [],
  };
}

const windup = (s, h) => (0.62 + 0.28 * (s.sales / GOAL)) / (0.7 + 0.3 * STAFF[h.i].keen);

function nextJob(h, rnd) {
  const list = ORDER.filter(j => j !== h.job);
  h.job = list[Math.floor(rnd() * list.length) % list.length];
  h.jobT = 7 + rnd() * 5;
}

// 바라보는 방향에 가장 가까운 직원과 부위를 넉넉하게 골라준다
function pick(s) {
  const m = s.m; let best = null, who = -1, score = 9;
  for (const h of s.staff) {
    if (h.state === 'react' || h.state === 'windup' || Math.hypot(STAFF[h.i].x - m.x, STAFF[h.i].z - m.z) > 13) continue;
    for (const k in PARTS) {
      const p = partAt(h.i, k), dx = p[0] - m.x, dz = p[2] - m.z, d = Math.hypot(dx, dz);
      const a = Math.abs(wrap(Math.atan2(-dx, -dz) - m.yaw));
      if (d > 7.5 || (a > 1.05 && d > 2.5)) continue;
      const v = a + d * 0.03 - (k === s.part && h.i === s.who ? 0.12 : 0);
      if (v < score) { score = v; best = k; who = h.i; }
    }
  }
  s.part = best; s.who = who;
}

function react(s, h, close) {
  const p = PARTS[h.part], job = JOBS[h.job];
  const loss = h.job === 'doze' ? -60 : Math.round(h.drank * 36 * p.gain * job.mul * STAFF[h.i].gain * (close ? 1.5 : 1));
  s.sales = clamp(s.sales - loss, 0, GOAL);
  s.bites++; s.best = Math.max(s.best, loss);
  h.state = 'react'; h.t = 0; h.dur = 2.6; h.alert = 0; h.wary = 1;
  s.ev.push({ type: 'accident', i: h.i, text: job.oops, loss, close });
  if (s.sales <= 0) end(s, 'win');
}

function end(s, why) { if (!s.over) { s.over = why; s.ev.push({ type: 'end', why }); } }

function leave(s) {
  const m = s.m, w = STAFF[s.who];
  m.phase = 'escape'; m.t = 0; m.from = [m.x, m.y, m.z]; m.yaw0 = m.yaw;
  const e = m.to = toWorld(w, PARTS[s.part].exit);
  m.yaw1 = Math.atan2(-(w.x - e[0]), -(w.z - e[2]));
  s.ev.push({ type: 'leave' });
}

export function step(s, inp, dt, rnd = Math.random) {
  s.ev.length = 0;
  if (s.over) return s;
  const m = s.m;
  s.t += dt;
  if (!inp.btn) s.armed = true;

  if (m.phase === 'fly') {
    // 관성 없이 스틱 그대로 움직이고, 옆으로 밀면 시점이 같이 돈다
    m.yaw = wrap(m.yaw - inp.x * 1.9 * dt);
    const f = -inp.y * 9.5, r = inp.x * 4;
    m.x += (-Math.sin(m.yaw) * f + Math.cos(m.yaw) * r) * dt;
    m.z += (-Math.cos(m.yaw) * f - Math.sin(m.yaw) * r) * dt;
    for (const w of STAFF) {
      const dx = m.x - w.x, dz = m.z - w.z, d = Math.hypot(dx, dz) || 1;
      if (d < BODY.r) { m.x = w.x + dx / d * BODY.r; m.z = w.z + dz / d * BODY.r; }
    }
    m.x = clamp(m.x, ROOM.x0 + 1, ROOM.x1 - 1); m.z = clamp(m.z, ROOM.z0 + 1, ROOM.z1 - 1);
    pick(s);
    // 높이는 자동: 노리는 부위 쪽으로 맞추되 가구 근처에서는 가구 위를 유지
    let y = CRUISE;
    if (s.part) {
      const p = partAt(s.who, s.part), near = clamp(1 - (Math.hypot(p[0] - m.x, p[2] - m.z) - 2) / 5, 0, 1);
      y += (p[1] + 0.9 - y) * near;
    }
    for (const b of BOXES) {
      const g = 1.2;
      if (m.x < b.x0 - g || m.x > b.x1 + g || m.z < b.z0 - g || m.z > b.z1 + g) continue;
      if (b.top < 14) { y = Math.max(y, b.top + 1.4); continue; }
      const q = [[b.x0 - g, 0], [b.x1 + g, 0], [b.z0 - g, 1], [b.z1 + g, 1]].filter(e => e[1] ? e[0] > ROOM.z0 + 1 && e[0] < ROOM.z1 - 1 : e[0] > ROOM.x0 + 1 && e[0] < ROOM.x1 - 1)
        .sort((a, c) => Math.abs(a[0] - (a[1] ? m.z : m.x)) - Math.abs(c[0] - (c[1] ? m.z : m.x)))[0];
      if (q[1]) m.z = q[0]; else m.x = q[0];
    }
    m.y += (y - m.y) * Math.min(1, dt * (y > m.y ? 12 : 6));
    if (inp.btn && s.armed && s.part) {
      s.armed = false; m.phase = 'land'; m.t = 0; m.from = [m.x, m.y, m.z]; s.drank = 0;
      s.ev.push({ type: 'land' });
    }
  } else if (m.phase === 'land') {
    m.t = Math.min(1, m.t + dt / 0.4);
    const p = PARTS[s.part], h = s.staff[s.who], a = 1 - (1 - m.t) ** 2, b = m.t ** 3, q = toWorld(STAFF[s.who], p.p.map((v, i) => v + p.n[i] * 0.42));
    m.x = m.from[0] + (q[0] - m.from[0]) * a; m.z = m.from[2] + (q[2] - m.from[2]) * a; m.y = m.from[1] + (q[1] - m.from[1]) * b;
    if (!inp.btn) leave(s);
    else if (m.t >= 1) {
      m.phase = 'bite'; m.t = 0;
      s.limit = p.wait * (0.7 + rnd() * 0.9) * (h.job === 'doze' ? 1.7 : 1) * (1 - 0.45 * h.wary) / STAFF[s.who].keen;
      s.ev.push({ type: 'bite' });
    }
  } else if (m.phase === 'bite') {
    const h = s.staff[s.who];
    m.t += dt; s.drank += dt; h.drank = s.drank; h.part = s.part;
    s.blood = Math.min(100, s.blood + 17 * dt);
    if (!inp.btn) {
      if (h.state !== 'windup' && s.drank >= 0.3) react(s, h, false);
      leave(s);
    } else if (h.state === 'work' && s.drank > s.limit) {
      Object.assign(h, { state: 'windup', t: 0, dur: windup(s, h), aim: partAt(s.who, s.part) });
      s.ev.push({ type: 'windup', i: h.i });
    }
  } else if (m.phase === 'escape') {
    m.t = Math.min(1, m.t + dt / 0.5);
    const e = m.to, a = 1 - (1 - m.t) ** 2;
    m.x = m.from[0] + (e[0] - m.from[0]) * a; m.y = m.from[1] + (e[1] - m.from[1]) * a; m.z = m.from[2] + (e[2] - m.from[2]) * a;
    m.yaw = m.yaw0 + wrap(m.yaw1 - m.yaw0) * a;
    if (m.t >= 1) { m.phase = 'fly'; m.yaw = wrap(m.yaw); s.part = null; s.who = -1; }
  }

  for (const h of s.staff) mind(s, h, dt, rnd);

  if (m.phase !== 'bite') s.blood -= 1.7 * dt;
  if (s.blood <= 0) { s.blood = 0; end(s, 'starve'); }
  return s;
}

function mind(s, h, dt, rnd) {
  const m = s.m, w = STAFF[h.i], mine = s.who === h.i;
  h.t += dt; h.wary = Math.max(0, h.wary - dt / 16);
  if (h.state === 'work') {
    if (!(mine && m.phase !== 'fly')) { h.jobT -= dt; if (h.jobT <= 0) nextJob(h, rnd); }
    const d = Math.hypot(m.x - w.x, m.z - w.z);
    if (m.phase === 'fly' && d < 6) h.alert += dt / 4.5 * w.keen * (1 + s.blood / 150) * (h.job === 'doze' ? 0.35 : 1);
    else if (!(mine && m.phase === 'bite')) h.alert -= dt * 0.28;
    h.alert = clamp(h.alert, 0, 1);
    if (h.alert >= 1 && m.phase === 'fly') {
      Object.assign(h, { state: 'air', t: 0, dur: windup(s, h), aim: [m.x, m.y, m.z], part: null });
      s.ev.push({ type: 'windup', i: h.i });
    }
  } else if (h.state === 'windup' && h.t >= h.dur) {
    s.ev.push({ type: 'slap', i: h.i });
    if (m.phase === 'bite' && mine) end(s, 'squash');
    else react(s, h, true);
  } else if (h.state === 'air' && h.t >= h.dur) {
    s.ev.push({ type: 'slap', i: h.i });
    if (m.phase === 'fly' && Math.hypot(m.x - h.aim[0], m.y - h.aim[1], m.z - h.aim[2]) < 1.5) end(s, 'squash');
    h.state = 'work'; h.t = 0; h.alert = 0.25;
  } else if (h.state === 'react' && h.t >= h.dur) {
    h.state = 'work'; h.t = 0; nextJob(h, rnd);
  }
}

const blocked = (x, y, z) =>
  STAFF.some(w => Math.hypot(x - w.x, z - w.z) < 2.3 && y < BODY.top) ||
  BOXES.some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3 && y < b.top + 0.4);

// 카메라가 사람, 가구, 벽 속으로 들어가지 않게 모기 쪽으로 당긴다
export function camera(s) {
  const m = s.m;
  if (s.part && (m.phase === 'bite' || m.phase === 'land')) { const p = PARTS[s.part], w = STAFF[s.who]; return { pos: toWorld(w, p.cam), look: toWorld(w, p.look) }; }
  // 도망칠 때는 도착할 자리 기준으로 잡아 직원 반응이 바로 보이게 한다
  if (s.part && m.phase === 'escape') return chase({ x: m.to[0], y: m.to[1], z: m.to[2], yaw: m.yaw1 });
  return chase(m);
}

function chase(m) {
  const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw);
  let pos = [m.x, m.y + 0.5, m.z];
  for (let d = 0.2; d <= 5; d += 0.2) {
    const x = m.x - fx * d, y = m.y + 0.5 + d * 0.34, z = m.z - fz * d;
    if (blocked(x, y, z) || x < ROOM.x0 + 0.4 || x > ROOM.x1 - 0.4 || z < ROOM.z0 + 0.4 || z > ROOM.z1 - 0.4) break;
    pos = [x, y, z];
  }
  return { pos, look: [m.x + fx * 5, m.y - 1.3, m.z + fz * 5] };
}
