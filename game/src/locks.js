// The six lock interfaces, drawn as rich close-up panels over the room.
// Each draw function returns its clickable buttons; main.js owns the rules.
import { W, H, panel, roundRect, text, wrapText, shade } from './art.js';
import { SYMBOLS, SYMBOL_NAMES, FUSE_COLORS, ITEMS } from './themes.js';
import { solutionText } from './generator.js';

export const LOCK_PANEL = { x: 672, y: 96, w: 548, h: 512 };
function button(ctx, buttons, id, x, y, w, h, label, opts = {}) {
  const hover = opts.hoverId === id;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = hover ? 14 : 7; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, opts.r ?? 12);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.fill) { g.addColorStop(0, opts.fill); g.addColorStop(1, shade(opts.fill.startsWith('#') ? opts.fill : '#44598c', -34)); }
  else if (opts.active) { g.addColorStop(0, '#8a6a2f'); g.addColorStop(1, '#6e5326'); }
  else { g.addColorStop(0, hover ? '#3d4470' : '#2c3150'); g.addColorStop(1, hover ? '#2c3150' : '#1d2138'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.active || hover ? '#ffd98a' : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = opts.active || hover ? 2.4 : 1.4; ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size ?? 19,
    opts.color ?? '#f4ecd8', 'center', 800);
  buttons.push({ id, x, y, w, h });
}
function lockHeader(ctx, buttons, state, lock) {
  const p = LOCK_PANEL;
  ctx.fillStyle = 'rgba(5,7,16,0.45)'; ctx.fillRect(0, 62, W, 572);
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(18,21,40,0.97)', 'rgba(255,217,138,0.55)');
  text(ctx, `LOCK ${lock.index + 1} OF 3`, p.x + 34, p.y + 36, 13, '#c9a45c', 'left', 800);
  text(ctx, lock.opened ? `${lock.name} — OPEN ✓` : lock.name, p.x + 34, p.y + 70, 31, '#f4ecd8', 'left', 800);
  text(ctx, lock.blurb, p.x + 34, p.y + 102, 15.5, 'rgba(244,236,216,0.78)', 'left', 500);
  button(ctx, buttons, 'close', p.x + p.w - 58, p.y + 22, 40, 40, '✕', { hoverId: state.hoverId, size: 17 });
  // clue strip: the hidden-in-plain-sight hint travels with the lock
  roundRect(ctx, p.x + 34, p.y + 122, p.w - 68, 54, 10);
  ctx.fillStyle = 'rgba(255,217,138,0.10)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.4)'; ctx.lineWidth = 1.3; ctx.stroke();
  text(ctx, '✦ CLUE', p.x + 50, p.y + 140, 12, '#ffd98a', 'left', 800);
  wrapText(ctx, state.clueRevealed ? lock.clueText
    : `Hidden in plain sight on ${lock.clueId === 'mirror' ? 'the tall mirror' : 'something in this room'}. Click it, or press H.`,
    p.x + 50, p.y + 160, p.w - 100, 14.5, '#f7efda', 19);
  if (state.lockMessage)
    text(ctx, state.lockMessage, p.x + p.w / 2, p.y + p.h - 28, 16,
      state.lockMessageBad ? '#ff9a9a' : '#8fe3ae', 'center', 700);
}

export function drawKeypadLock(ctx, state, lock) {
  const buttons = []; lockHeader(ctx, buttons, state, lock);
  const p = LOCK_PANEL, input = state.attempt.input;
  // display
  roundRect(ctx, p.x + 124, p.y + 196, 300, 62, 12);
  const dg = ctx.createLinearGradient(p.x, p.y + 196, p.x, p.y + 258);
  dg.addColorStop(0, '#0a2e22'); dg.addColorStop(1, '#061a13');
  ctx.fillStyle = dg; ctx.fill();
  ctx.strokeStyle = '#2ec4b6'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const cx = p.x + 124 + 42 + i * 72;
    text(ctx, input[i] !== undefined ? String(input[i]) : '·', cx, p.y + 228, 40,
      '#7dffd4', 'center', 800, 'ui-monospace, Menlo, monospace');
  }
  const keys = ['1','2','3','4','5','6','7','8','9','C','0','⏎'];
  keys.forEach((k, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    button(ctx, buttons, 'key-' + k, p.x + 140 + col * 92, p.y + 272 + row * 54, 80, 47, k,
      { hoverId: state.hoverId, size: 22, fill: k === '⏎' ? '#2e7d4f' : k === 'C' ? '#7d2c42' : undefined });
  });
  return buttons;
}

export function drawDialLock(ctx, state, lock, t) {
  const buttons = []; lockHeader(ctx, buttons, state, lock);
  const p = LOCK_PANEL, cx = p.x + 196, cy = p.y + 330, rad = 104;
  const value = state.attempt.dial[state.attempt.dialSel];
  // safe body + dial
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  roundRect(ctx, cx - 138, cy - 138, 276, 276, 22); ctx.fillStyle = '#2c3444'; ctx.fill(); ctx.restore();
  roundRect(ctx, cx - 138, cy - 138, 276, 276, 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
  [[-118,-118],[118,-118],[-118,118],[118,118]].forEach(([dx,dy]) => {
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#8a93a6'; ctx.fill();
    ctx.strokeStyle = '#454c5c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + dx - 5, cy + dy); ctx.lineTo(cx + dx + 5, cy + dy); ctx.stroke();
  });
  const dg = ctx.createRadialGradient(cx - 30, cy - 34, 10, cx, cy, rad);
  dg.addColorStop(0, '#e8ecf4'); dg.addColorStop(0.7, '#9aa4b8'); dg.addColorStop(1, '#646e82');
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fillStyle = dg; ctx.fill();
  ctx.strokeStyle = '#454c5c'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 - (value / 40) * Math.PI * 2;
    const big = i % 5 === 0;
    ctx.strokeStyle = '#2c3444'; ctx.lineWidth = big ? 3.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (rad - (big ? 20 : 13)), cy - Math.cos(a) * (rad - (big ? 20 : 13)));
    ctx.lineTo(cx + Math.sin(a) * (rad - 6), cy - Math.cos(a) * (rad - 6));
    ctx.stroke();
    if (big) text(ctx, String(i), cx + Math.sin(a) * (rad - 36), cy - Math.cos(a) * (rad - 36),
      15, '#2c3444', 'center', 800);
  }
  // pointer + hub
  ctx.fillStyle = '#e5484d';
  ctx.beginPath(); ctx.moveTo(cx - 9, cy - rad - 16); ctx.lineTo(cx + 9, cy - rad - 16);
  ctx.lineTo(cx, cy - rad + 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  const hg = ctx.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, 36);
  hg.addColorStop(0, '#f2f5fa'); hg.addColorStop(1, '#7a8496');
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = '#454c5c'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, String(value), cx, cy + 1, 30, '#1d2432', 'center', 800);
  // three stop slots + controls on the right
  const rx = p.x + 372;
  text(ctx, 'THREE STOPS', rx + 62, p.y + 206, 12.5, '#c9a45c', 'center', 800);
  state.attempt.dial.forEach((v, i) => {
    button(ctx, buttons, 'dial-slot-' + i, rx, p.y + 222 + i * 62, 124, 52,
      `${['1st','2nd','3rd'][i]}  ${String(v).padStart(2, '0')}`,
      { hoverId: state.hoverId, active: state.attempt.dialSel === i, size: 19 });
  });
  button(ctx, buttons, 'dial-minus', rx, p.y + 416, 58, 48, '−', { hoverId: state.hoverId, size: 26 });
  button(ctx, buttons, 'dial-plus', rx + 66, p.y + 416, 58, 48, '+', { hoverId: state.hoverId, size: 24 });
  text(ctx, '← → turn · Tab stop', rx + 62, p.y + 486, 12.5, 'rgba(244,236,216,0.6)', 'center', 500);
  return buttons;
}

export function drawSymbolLock(ctx, state, lock) {
  const buttons = []; lockHeader(ctx, buttons, state, lock);
  const p = LOCK_PANEL, input = state.attempt.input;
  // progress slots
  for (let i = 0; i < 4; i++) {
    const x = p.x + 104 + i * 92;
    roundRect(ctx, x, p.y + 196, 76, 76, 14);
    ctx.fillStyle = input[i] ? 'rgba(255,217,138,0.20)' : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = input[i] ? '#ffd98a' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, input[i] || '·', x + 38, p.y + 236, 42, '#ffe9b0', 'center', 700);
  }
  SYMBOLS.forEach((sym, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = p.x + 62 + col * 112, y = p.y + 296 + row * 92;
    button(ctx, buttons, 'sym-' + sym, x, y, 96, 80, sym,
      { hoverId: state.hoverId, size: 40, active: input.includes(sym) });
    text(ctx, SYMBOL_NAMES[sym], x + 48, y + 68, 11.5, 'rgba(244,236,216,0.75)', 'center', 600);
  });
  button(ctx, buttons, 'sym-clear', p.x + p.w / 2 - 70, p.y + p.h - 92, 140, 42, 'Clear',
    { hoverId: state.hoverId, size: 16 });
  return buttons;
}

export function drawLeverLock(ctx, state, lock) {
  const buttons = []; lockHeader(ctx, buttons, state, lock);
  const p = LOCK_PANEL, pulled = state.attempt.input;
  // brass plate
  roundRect(ctx, p.x + 54, p.y + 196, p.w - 108, 216, 18);
  const pg = ctx.createLinearGradient(p.x, p.y + 196, p.x, p.y + 412);
  pg.addColorStop(0, '#6e5a34'); pg.addColorStop(1, '#4a3c22');
  ctx.fillStyle = pg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,180,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const cx = p.x + 118 + i * 82, top = p.y + 232, bot = p.y + 368;
    const isPulled = pulled.includes(i);
    const order = pulled.indexOf(i);
    // slot
    roundRect(ctx, cx - 11, top, 22, bot - top, 11);
    ctx.fillStyle = '#241a0e'; ctx.fill();
    // lever arm + knob (up = resting, down = pulled)
    const knobY = isPulled ? bot - 8 : top + 8;
    ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, (top + bot) / 2); ctx.lineTo(cx, knobY); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, knobY, 21, 0, Math.PI * 2);
    const kg = ctx.createRadialGradient(cx - 7, knobY - 8, 3, cx, knobY, 22);
    kg.addColorStop(0, isPulled ? '#8fe3ae' : '#ff9a9a');
    kg.addColorStop(1, isPulled ? '#2e7d4f' : '#a63d40');
    ctx.fillStyle = kg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(i + 1), cx, knobY + 1, 17, '#fff', 'center', 800);
    if (isPulled) text(ctx, `${['1st','2nd','3rd','4th','5th'][order]}`, cx, bot + 24, 13, '#8fe3ae', 'center', 800);
    buttons.push({ id: 'lever-' + i, x: cx - 34, y: top - 16, w: 68, h: bot - top + 32 });
  }
  text(ctx, pulled.length ? `Pulled: ${pulled.map(n => n + 1).join(' → ')}` : 'Pull the five levers in the song order',
    p.x + p.w / 2, p.y + 442, 16, '#f7efda', 'center', 600);
  button(ctx, buttons, 'lever-reset', p.x + p.w / 2 - 70, p.y + p.h - 92, 140, 42, 'Reset levers',
    { hoverId: state.hoverId, size: 15 });
  return buttons;
}

export function drawWireLock(ctx, state, lock) {
  const buttons = []; lockHeader(ctx, buttons, state, lock);
  const p = LOCK_PANEL, slots = state.attempt.fuses;
  roundRect(ctx, p.x + 74, p.y + 200, p.w - 148, 196, 18);
  ctx.fillStyle = '#232838'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '⚡ FUSE PANEL — click a slot to cycle its fuse', p.x + p.w / 2, p.y + 228, 14.5,
    '#c9d4e8', 'center', 700);
  slots.forEach((colorId, i) => {
    const cx = p.x + 140 + i * 96, cy = p.y + 316;
    const color = FUSE_COLORS.find(f => f.id === colorId);
    // wires in and out
    ctx.strokeStyle = color.hex; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy - 66); ctx.quadraticCurveTo(cx + 14, cy - 40, cx, cy - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + 30); ctx.quadraticCurveTo(cx - 14, cy + 44, cx, cy + 66); ctx.stroke();
    // fuse body: glass tube with coloured caps
    ctx.save(); ctx.shadowColor = color.hex; ctx.shadowBlur = 16;
    roundRect(ctx, cx - 17, cy - 32, 34, 64, 9);
    ctx.fillStyle = 'rgba(220,240,255,0.28)'; ctx.fill(); ctx.restore();
    ctx.fillStyle = color.hex;
    roundRect(ctx, cx - 17, cy - 32, 34, 15, 7); ctx.fill();
    roundRect(ctx, cx - 17, cy + 17, 34, 15, 7); ctx.fill();
    ctx.strokeStyle = color.hex; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - 17);
    ctx.lineTo(cx - 6, cy - 4); ctx.lineTo(cx + 6, cy + 6); ctx.lineTo(cx, cy + 17); ctx.stroke();
    text(ctx, colorId.toUpperCase(), cx, cy + 52, 12.5, color.hex, 'center', 800);
    text(ctx, String(i + 1), cx, cy - 52, 13, 'rgba(255,255,255,0.7)', 'center', 800);
    buttons.push({ id: 'fuse-' + i, x: cx - 40, y: cy - 72, w: 80, h: 144 });
  });
  button(ctx, buttons, 'wire-try', p.x + p.w / 2 - 110, p.y + 424, 220, 52, '⚡ Throw the switch',
    { hoverId: state.hoverId, size: 18, fill: '#2e7d4f' });
  return buttons;
}

export function drawKeyLock(ctx, state, lock, t) {
  const buttons = []; lockHeader(ctx, buttons, state, lock);
  const p = LOCK_PANEL, cx = p.x + p.w / 2, cy = p.y + 316;
  const hasKey = state.inventory.includes('brassKey');
  // giant padlock
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
  roundRect(ctx, cx - 96, cy - 58, 192, 158, 24);
  const bg = ctx.createLinearGradient(cx - 96, cy, cx + 96, cy);
  bg.addColorStop(0, '#8a6a2f'); bg.addColorStop(0.45, '#e8c877'); bg.addColorStop(1, '#a87f3a');
  ctx.fillStyle = bg; ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#6e5326'; ctx.lineWidth = 3;
  roundRect(ctx, cx - 96, cy - 58, 192, 158, 24); ctx.stroke();
  // shackle
  ctx.strokeStyle = '#9aa4b8'; ctx.lineWidth = 24; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy - 58, 62, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy - 58, 70, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  // keyhole
  ctx.fillStyle = '#2c1e10';
  ctx.beginPath(); ctx.arc(cx, cy + 4, 19, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 9, cy + 12); ctx.lineTo(cx + 9, cy + 12);
  ctx.lineTo(cx + 14, cy + 58); ctx.lineTo(cx - 14, cy + 58); ctx.closePath(); ctx.fill();
  if (hasKey) {
    const bob = Math.sin(t * 2.4) * 4;
    text(ctx, ITEMS.brassKey.icon, cx + 128, cy + 26 + bob, 54, '#fff', 'center', 400);
  }
  text(ctx, hasKey ? 'The brass key is warm in your hand.'
    : `No key yet. It is hiding in the ${lock.keySpot} — search the room.`,
    cx, cy + 138, 16.5, '#f7efda', 'center', 600);
  button(ctx, buttons, 'key-use', cx - 130, p.y + p.h - 92, 260, 52,
    hasKey ? '🗝 Turn the brass key' : '🔒 Locked fast',
    { hoverId: state.hoverId, size: 18, fill: hasKey ? '#2e7d4f' : '#555b73' });
  return buttons;
}

export function drawLockOverlay(ctx, state, lock, t) {
  switch (lock.id) {
    case 'keypad': return drawKeypadLock(ctx, state, lock);
    case 'dial': return drawDialLock(ctx, state, lock, t);
    case 'symbol': return drawSymbolLock(ctx, state, lock);
    case 'lever': return drawLeverLock(ctx, state, lock);
    case 'wire': return drawWireLock(ctx, state, lock);
    case 'key': return drawKeyLock(ctx, state, lock, t);
    default: return [];
  }
}

// Clue close-up: the carrier fills the panel, code readable at last.
export function drawClueOverlay(ctx, state, lock) {
  const buttons = [], p = LOCK_PANEL;
  ctx.fillStyle = 'rgba(5,7,16,0.45)'; ctx.fillRect(0, 62, W, 572);
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(18,21,40,0.97)', 'rgba(255,217,138,0.55)');
  text(ctx, 'CLUE IN PLAIN SIGHT', p.x + 34, p.y + 38, 13, '#c9a45c', 'left', 800);
  text(ctx, 'You look closer…', p.x + 34, p.y + 74, 30, '#f4ecd8', 'left', 800);
  button(ctx, buttons, 'close', p.x + p.w - 58, p.y + 22, 40, 40, '✕', { hoverId: state.hoverId, size: 17 });
  roundRect(ctx, p.x + 54, p.y + 120, p.w - 108, 190, 16);
  const g = ctx.createLinearGradient(p.x, p.y + 120, p.x, p.y + 310);
  g.addColorStop(0, '#31456e'); g.addColorStop(1, '#141f38');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.shadowColor = '#9fd8ff'; ctx.shadowBlur = 18;
  text(ctx, solutionText(lock), p.x + p.w / 2, p.y + 208, 44, '#eaf6ff', 'center', 800,
    '"Comic Sans MS", "Segoe Print", cursive');
  ctx.restore();
  text(ctx, `for the ${lock.name}`, p.x + p.w / 2, p.y + 262, 16, 'rgba(244,236,216,0.8)', 'center', 600);
  wrapText(ctx, lock.clueText, p.x + 54, p.y + 348, p.w - 108, 17.5, '#f7efda', 26);
  button(ctx, buttons, 'clue-to-lock', p.x + p.w / 2 - 140, p.y + p.h - 84, 280, 52,
    `Go to the ${lock.name} →`, { hoverId: state.hoverId, size: 18, fill: '#2e7d4f' });
  return buttons;
}
