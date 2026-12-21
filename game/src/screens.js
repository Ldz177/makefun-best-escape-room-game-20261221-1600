// Title, escape, time-out and pause screens. The title sells the hook in one
// breath: the mirror is both window and key, and every code reads backwards.
import { W, H, panel, roundRect, text, wrapText } from './art.js';
import { COMBINATIONS, THEMES, LOCK_TYPES, CLUE_TYPES } from './themes.js';

function bigButton(ctx, buttons, id, x, y, w, h, label, hoverId, primary = true) {
  const hover = hoverId === id;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = hover ? 20 : 10; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 14);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) { g.addColorStop(0, hover ? '#3fae6d' : '#2e7d4f'); g.addColorStop(1, '#1f5c39'); }
  else { g.addColorStop(0, hover ? '#3d4470' : '#2c3150'); g.addColorStop(1, '#1d2138'); }
  ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.strokeStyle = hover ? '#ffd98a' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 20, '#fff', 'center', 800);
  buttons.push({ id, x, y, w, h });
}

export function drawTitleScreen(ctx, state, t) {
  const buttons = [];
  ctx.fillStyle = 'rgba(6,8,18,0.55)'; ctx.fillRect(0, 0, W, H);
  const p = { x: 292, y: 66, w: 696, h: 588 };
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(15,18,36,0.96)', 'rgba(255,217,138,0.6)');
  text(ctx, '✦ ☾ ✦', p.x + p.w / 2, p.y + 66, 40, '#ffd98a', 'center', 700);
  text(ctx, 'MIRRORLIGHT', p.x + p.w / 2, p.y + 128, 58, '#f4ecd8', 'center', 800);
  text(ctx, 'The mirror is both window and key —', p.x + p.w / 2, p.y + 176, 23, '#ffd98a', 'center', 700);
  text(ctx, 'read every code backwards.', p.x + p.w / 2, p.y + 206, 23, '#ffd98a', 'center', 700);
  text(ctx, `${THEMES.length} room themes × ${LOCK_TYPES.length} lock types × ${CLUE_TYPES.length} hiding places`,
    p.x + p.w / 2, p.y + 248, 18, '#cfe0ff', 'center', 700);
  text(ctx, `= ${COMBINATIONS} procedurally generated escape rooms, every one verified solvable`,
    p.x + p.w / 2, p.y + 276, 16.5, 'rgba(244,236,216,0.85)', 'center', 600);
  const lines = [
    '🔍  Click the room: search the desk, shelf, plant and rug for tools.',
    '✦  Codes hide in plain sight — on the mirror, clock, painting, books…',
    '🔒  Three chained locks per room: keypad · safe dial · symbols ·',
    '      levers · fuses · brass key. Opening one arms the next.',
    '⏳  Beat the clock. Hints cost points. Tab cycles hotspots, H hints.',
  ];
  lines.forEach((l, i) => text(ctx, l, p.x + 86, p.y + 322 + i * 30, 16.5, '#e9e2cf', 'left', 550));
  bigButton(ctx, buttons, 'start', p.x + p.w / 2 - 170, p.y + 486, 340, 60,
    `▶  Enter Room ${state.level}`, state.hoverId);
  text(ctx, `seed ${state.seed} · best score ${state.best} · every room self-checked before you play`,
    p.x + p.w / 2, p.y + 568, 13.5, 'rgba(244,236,216,0.6)', 'center', 500);
  return buttons;
}

export function drawEscapeScreen(ctx, state, t) {
  const buttons = [];
  const p = { x: 306, y: 96, w: 620, h: 500 };
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(15,26,22,0.96)', 'rgba(143,227,174,0.65)');
  text(ctx, '🌅', p.x + p.w / 2, p.y + 70, 56, '#fff', 'center', 400);
  text(ctx, 'YOU ESCAPED!', p.x + p.w / 2, p.y + 140, 50, '#eafff0', 'center', 800);
  text(ctx, `${state.room.title} — read backwards, opened forwards.`,
    p.x + p.w / 2, p.y + 186, 17.5, '#bfe8cc', 'center', 600);
  const stars = state.stars;
  for (let i = 0; i < 3; i++)
    text(ctx, i < stars ? '★' : '☆', p.x + p.w / 2 - 56 + i * 56, p.y + 240, 48,
      i < stars ? '#ffd98a' : 'rgba(255,255,255,0.35)', 'center', 800);
  const rows = [
    ['Time remaining', state.clockText],
    ['Hints used', String(state.hintsUsed)],
    ['Locks opened', '3 / 3'],
    ['Room score', String(state.roomScore)],
    ['Total score', String(state.score)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, p.x + 150, p.y + 288 + i * 29, 16.5, 'rgba(244,236,216,0.8)', 'left', 600);
    text(ctx, v, p.x + p.w - 150, p.y + 288 + i * 29, 16.5, '#f4ecd8', 'right', 800);
  });
  bigButton(ctx, buttons, 'next-room', p.x + 70, p.y + 452 - 24, 220, 56,
    `Room ${state.level + 1} →`, state.hoverId);
  bigButton(ctx, buttons, 'replay', p.x + p.w - 290, p.y + 452 - 24, 220, 56,
    '↻ Replay room', state.hoverId, false);
  return buttons;
}

export function drawTimeOutScreen(ctx, state) {
  const buttons = [];
  ctx.fillStyle = 'rgba(10,6,14,0.6)'; ctx.fillRect(0, 0, W, H);
  const p = { x: 350, y: 150, w: 580, h: 400 };
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(26,16,24,0.97)', 'rgba(255,154,154,0.55)');
  text(ctx, '🕯', p.x + p.w / 2, p.y + 72, 52, '#fff', 'center', 400);
  text(ctx, 'THE CANDLE DIED', p.x + p.w / 2, p.y + 142, 42, '#ffe4e4', 'center', 800);
  wrapText(ctx, `Time ran out in ${state.room.title}. The mirror keeps your ` +
    `reflection a little longer — but the room is verified solvable, so it can be beaten.`,
    p.x + 70, p.y + 196, p.w - 140, 17, '#f0dede', 26);
  text(ctx, `Locks opened: ${state.room.locks.filter(l => l.opened).length} / 3 · Score ${state.score}`,
    p.x + p.w / 2, p.y + 286, 16.5, '#ffd98a', 'center', 700);
  bigButton(ctx, buttons, 'retry', p.x + 60, p.y + 318, 210, 56, '↻ Try again', state.hoverId);
  bigButton(ctx, buttons, 'skip-room', p.x + p.w - 270, p.y + 318, 210, 56, 'Next room →', state.hoverId, false);
  return buttons;
}

export function drawPauseScreen(ctx, state) {
  const buttons = [];
  ctx.fillStyle = 'rgba(6,8,18,0.62)'; ctx.fillRect(0, 0, W, H);
  const p = { x: 420, y: 180, w: 440, h: 340 };
  panel(ctx, p.x, p.y, p.w, p.h, 'rgba(15,18,36,0.97)', 'rgba(255,217,138,0.55)');
  text(ctx, '⏸ PAUSED', p.x + p.w / 2, p.y + 62, 38, '#f4ecd8', 'center', 800);
  text(ctx, 'The clock politely waits.', p.x + p.w / 2, p.y + 104, 16, 'rgba(244,236,216,0.8)', 'center', 550);
  bigButton(ctx, buttons, 'resume', p.x + 80, p.y + 140, 280, 54, '▶ Resume', state.hoverId);
  bigButton(ctx, buttons, 'restart-room', p.x + 80, p.y + 208, 280, 54, '↻ Restart room', state.hoverId, false);
  bigButton(ctx, buttons, 'to-title', p.x + 80, p.y + 276 - 14, 280, 54, 'Title screen', state.hoverId, false);
  return buttons;
}
