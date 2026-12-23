import { create, step, PARTS, JOBS, GOAL, STAFF } from './sim.js';
import { createView } from './view.js';

const $ = id => document.getElementById(id);
const joy = { id: null, x: 0, y: 0 }, keys = {};
let s = create(), run = false, btnId = null, view = null, last = 0, snap = true, endT = 0, muted = false, msgT = 0;

// 소리: 파일 없이 코드로 만든다
let ac = null, buzz = null, buzzG = null, suck = null;
function audio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    buzz = ac.createOscillator(); buzz.type = 'sawtooth'; buzzG = ac.createGain(); buzzG.gain.value = 0;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
    buzz.connect(f).connect(buzzG).connect(ac.destination); buzz.start();
    suck = ac.createOscillator(); suck.type = 'sine'; const g = ac.createGain(); g.gain.value = 0; suck.g = g; suck.connect(g).connect(ac.destination); suck.start();
  } catch { ac = null; }
}
function noise(len, vol, freq) {
  if (!ac || muted) return;
  const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; n.connect(f).connect(g).connect(ac.destination); n.start();
}
function beep(a, b, len, vol, type = 'triangle') {
  if (!ac || muted) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ac.destination); o.start(); o.stop(t + len);
}
function sound() {
  if (!ac) return;
  const t = ac.currentTime, m = s.m, live = run && !muted && !s.over, d = Math.min(...STAFF.map(w => Math.hypot(m.x - w.x, m.z - w.z))), air = m.phase !== 'bite';
  buzzG.gain.setTargetAtTime(live && air ? 0.035 + 0.05 * Math.max(0, 1 - d / 12) : 0, t, 0.04);
  buzz.frequency.setTargetAtTime(430 + Math.hypot(joy.x, joy.y) * 90 + Math.sin(t * 17) * 12 - s.blood * 0.9, t, 0.05);
  suck.g.gain.setTargetAtTime(live && !air ? 0.07 : 0, t, 0.03);
  suck.frequency.setTargetAtTime(170 + s.drank * 75 + Math.sin(t * 42) * 35, t, 0.02);
}

// 입력
const J = $('joy'), knob = J.firstElementChild, B = $('bite'), RAD = 48;
const release = () => { joy.id = btnId = null; joy.x = joy.y = 0; knob.style.transform = ''; for (const k in keys) keys[k] = false; };
function stick(e) {
  const a = J.getBoundingClientRect(); let x = e.clientX - a.left - a.width / 2, y = e.clientY - a.top - a.height / 2;
  const l = Math.hypot(x, y) || 1, u = Math.min(1, l / RAD), g = u < 0.14 ? 0 : (u - 0.14) / 0.86; x /= l; y /= l;
  joy.x = x * g; joy.y = y * g; knob.style.transform = `translate(${x * u * RAD}px,${y * u * RAD}px)`;
}
B.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (btnId === null) btnId = e.pointerId; });
addEventListener('pointerdown', e => {
  if (!run || e.target.closest('button')) return;
  const a = J.getBoundingClientRect();
  if (joy.id === null && Math.hypot(e.clientX - a.left - a.width / 2, e.clientY - a.top - a.height / 2) < a.width / 2 + 44) { joy.id = e.pointerId; stick(e); }
});
addEventListener('pointermove', e => { if (e.pointerId === joy.id) stick(e); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => {
  if (e.pointerId === btnId) btnId = null;
  if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; }
});
addEventListener('keydown', e => { if (!run) return; keys[e.code] = true; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', release);
document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); ac?.suspend?.(); } else if (run) ac?.resume?.(); });
for (const n of ['contextmenu', 'gesturestart', 'touchmove']) addEventListener(n, e => { if (run || n !== 'touchmove') e.preventDefault(); }, { passive: false });
function input() {
  let x = joy.x, y = joy.y;
  if (keys.ArrowLeft || keys.KeyA) x -= 1; if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) y -= 1; if (keys.ArrowDown || keys.KeyS) y += 1;
  const l = Math.max(1, Math.hypot(x, y)); return { x: x / l, y: y / l, btn: btnId !== null || !!keys.Space };
}

function message(text, big, sec) {
  const el = $('msg'); el.textContent = text;
  if (big) { const b = document.createElement('small'); b.textContent = big; el.append(b); }
  el.classList.add('on'); msgT = sec;
}
function begin() {
  audio(); release(); s = create(); run = snap = true; endT = 0; msgT = 0; $('msg').classList.remove('on');
  $('start').hidden = $('end').hidden = true; $('hud').hidden = false;
  message('아무 직원에게나 날아가 보세요', '', 2.5);
}
const ENDS = {
  win: ['회사 부도!', '오늘 매출이 0이 됐어요. 전부 모기 한 마리 때문입니다.'],
  squash: ['찰싹!', '조금만 더 빨려다 납작해졌어요.'],
  starve: ['굶었어요', '숨어만 있으면 배가 고파요. 조금이라도 물어야 삽니다.'],
};
function finish() {
  run = false; release(); $('hud').hidden = true; $('end').hidden = false;
  $('end').querySelector('h2').textContent = ENDS[s.over][0]; $('end').querySelector('p').textContent = ENDS[s.over][1];
  $('r1').textContent = s.sales.toLocaleString() + '만원'; $('r2').textContent = s.bites + '번'; $('r3').textContent = s.best + '만원'; $('r4').textContent = Math.floor(s.t) + '초';
}
$('go').onclick = $('again').onclick = begin;
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '소리 켬' : '소리 끔'; };

const [sb, sv] = [$('sales').querySelector('b'), $('sales').lastElementChild], [bb, bv] = [$('blood').querySelector('b'), $('blood').lastElementChild];
const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
// 말풍선을 띄울 직원: 손을 올린 사람, 노리는 사람, 화면에 보이는 가까운 사람 순
let near = 0;
function focus() {
  const hot = s.staff.find(h => h.state === 'windup' || h.state === 'air'); if (hot) return hot;
  if (s.who >= 0) return s.staff[near = s.who];
  let best = 1e9; for (const h of s.staff) { const w = STAFF[h.i], d = Math.hypot(w.x - s.m.x, w.z - s.m.z) + (view.headAt(h.i).seen ? 0 : 40) - (h.i === near ? 2 : 0); if (d < best) { best = d; near = h.i; } }
  return s.staff[near];
}
function hud(dt) {
  const m = s.m, h = focus(), danger = h.state === 'windup' || h.state === 'air';
  sb.style.transform = `scaleX(${s.sales / GOAL})`; set(sv, s.sales + '만원'); bb.style.transform = `scaleX(${s.blood / 100})`; set(bv, Math.ceil(s.blood) + '%'); $('blood').classList.toggle('low', s.blood < 25);
  $('dark').style.opacity = danger ? Math.min(1, 0.3 + h.t / h.dur) : 0;
  const biting = m.phase === 'bite' || m.phase === 'land', now = h.state === 'windup' && m.phase === 'bite';
  B.className = (now ? 'now ' : s.part ? 'on ' : '') + (btnId !== null ? 'hold' : '');
  set(B, now ? '떼!' : biting ? '빠는 중' : s.part ? PARTS[s.part].name + ' 물기' : '물기');
  const p = view.headAt(h.i), el = $('say'), w = el.offsetWidth / 2 + 8;
  set(el.firstElementChild, STAFF[h.i].name + ', ' + (h.state === 'react' ? '벅벅 긁는 중' : h.state === 'air' ? '모기다! 피하세요' : h.state === 'windup' ? '어딜!' : JOBS[h.job].name + (h.wary > 0.3 ? ' (예민함)' : '')));
  el.lastElementChild.style.transform = `scaleX(${danger ? 1 : h.alert})`;
  el.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w - (innerWidth < 700 && p.y < 190 ? 74 : 0), p.x)) - w + 8}px,${Math.max(innerHeight < 521 ? 60 : 118, Math.min(innerHeight * 0.55, p.y - 30))}px)`;
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on');
}
function events() {
  for (const e of s.ev) {
    if (e.type === 'land') { msgT = 0; $('msg').classList.remove('on'); }
    if (e.type === 'slap') { noise(0.22, 0.9, 2600); navigator.vibrate?.(60); }
    if (e.type === 'windup') beep(240, 700, 0.3, 0.12, 'square');
    if (e.type === 'accident') { message(STAFF[e.i].name + (e.close ? ', 아슬아슬! ' : ', ') + e.text, e.loss > 0 ? '-' + e.loss + '만원' : '매출이 올랐다', 2.4); beep(e.loss > 0 ? 620 : 330, e.loss > 0 ? 130 : 660, 0.5, 0.16); }
    if (e.type === 'end') { endT = 1.3; if (e.why === 'win') beep(300, 1200, 0.8, 0.18); }
  }
}
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  const inp = run && !s.over ? input() : { x: 0, y: 0, btn: false };
  // 시작 전과 끝난 뒤에는 규칙을 멈추고 그림만 그린다
  if (run && !s.over) { step(s, inp, dt); events(); } else s.ev.length = 0;
  view.render(s, dt, inp, snap); snap = false;
  if (run) { hud(dt); if (s.over && (endT -= dt) <= 0) finish(); }
  sound();
}
try { view = createView($('cv')); globalThis.mosquito = { get state() { return s; } }; requestAnimationFrame(frame); }
catch (e) { console.error(e); $('start').hidden = true; $('fail').hidden = false; }
