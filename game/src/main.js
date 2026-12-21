// MIRRORLIGHT — the mirror is both window and key: read every code backwards.
// 12 themes × 6 locks × 9 clue carriers = 648 procedural escape rooms.
// This module owns game state, input, lock rules and the render loop; art,
// lock panels, screens, generation and sound live in their own modules.
import { W, H, LAYOUT, inRect, drawRoomShell, drawMirror, drawPainting, drawClock,
  drawBookshelf, drawDesk, drawPlant, drawRug, drawWindow, drawDoor, drawHud,
  drawInventory, drawHotspotHighlight, drawArmchair, drawBookStack, spawnBurst, drawParticles, HUD_BUTTONS } from './art.js';
import { drawLockOverlay, drawClueOverlay } from './locks.js';
import { drawTitleScreen, drawEscapeScreen, drawTimeOutScreen, drawPauseScreen } from './screens.js';
import { generateRoom, verifySolvable, selfCheckRooms, solutionText } from './generator.js';
import { ITEMS, FUSE_COLORS, COMBINATIONS } from './themes.js';
import { SoundBank } from './audio.js';
import { formatClock, clamp } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const sound = new SoundBank();

const state = {
  screen: 'title', seed: Number(params.get('seed') || 7), level: 1,
  room: null, theme: null, inventory: [], inventorySlots: [], selectedItem: null,
  overlay: null,            // {kind:'lock'|'clue', lockIndex}
  attempt: null, clueRevealed: false, lockMessage: '', lockMessageBad: false,
  message: '', score: 0, roomScore: 0, stars: 0, hintsUsed: 0,
  timeLeft: 0, clockText: '00:00', paused: false, muted: false,
  hoverId: null, focusIndex: -1, mouse: { x: -99, y: -99 },
  uvOn: false, doorOpen: 0, particles: [], buttons: [], best: 0,
  searchedSpots: new Set(), foundKey: false, tickAcc: 0, selfCheck: null,
};
try { state.best = Number(localStorage.getItem('mirrorlight-best') || 0); } catch { /* private mode */ }

export function currentLock() { return state.room.locks.find(l => !l.opened) || null; }

function newAttempt(lock) {
  return { input: [], dial: [0, 0, 0], dialSel: 0,
    fuses: FUSE_COLORS.map(f => f.id).reverse() };
}

export function startRoom(level, seed) {
  state.level = level; state.seed = seed;
  state.room = generateRoom(seed, level);
  state.theme = state.room.theme;
  state.inventory = []; state.selectedItem = null; state.overlay = null;
  state.attempt = null; state.clueRevealed = false; state.lockMessage = '';
  state.hintsUsed = 0; state.uvOn = false; state.doorOpen = 0;
  state.searchedSpots = new Set(); state.foundKey = false;
  state.timeLeft = state.room.timeLimit;
  state.message = state.room.intro;
  state.screen = 'play'; state.paused = false;
  console.info(`[mirrorlight] room ${level} seed ${seed}: ${state.room.title}, ` +
    `locks ${state.room.locks.map(l => l.id).join('>')}, solvable=${state.room.solvable}`);
}

// ------------------------------------------------------------- hotspot map
function hotspots() {
  const lock = currentLock();
  return [
    { id: 'mirror', rect: LAYOUT.mirror, label: '🪞 Tall mirror — read backwards' },
    { id: 'painting', rect: LAYOUT.painting, label: '🖼 Painting — look closer' },
    { id: 'clock', rect: LAYOUT.clock, label: '🕰 Wall clock — frozen hands' },
    { id: 'shelf', rect: LAYOUT.shelf, label: '📚 Bookshelf — search' },
    { id: 'window', rect: LAYOUT.window, label: '🌙 Window — stars outside' },
    { id: 'desk', rect: LAYOUT.desk, label: '🗄 Desk — search drawers' },
    { id: 'plant', rect: LAYOUT.plant, label: '🪴 Plant — search the pot' },
    { id: 'rug', rect: LAYOUT.rug, label: '🧶 Rug — lift a corner' },
    { id: 'lockpanel', rect: LAYOUT.lockPanel,
      label: lock ? `🔒 ${lock.name} (lock ${lock.index + 1}/3)` : '🔓 All locks open' },
    { id: 'door', rect: LAYOUT.door, label: lock ? '🚪 Door — still locked' : '🚪 Door — ESCAPE!' },
  ];
}
const SEARCHABLE = { shelf: 'bookshelf', desk: 'desk', plant: 'plant', rug: 'rug' };
const FLAVOUR = [
  'Nothing but dust and a button that is not yours.',
  'A shopping list: candles, string, one (1) alibi.',
  'Old ticket stubs. The keeper loved the theatre.',
  'A marble. You put it back. It was load-bearing, probably.',
];

function say(msg) { state.message = msg; }
function giveItem(itemId, x = 640, y = 360) {
  if (!itemId || state.inventory.includes(itemId)) return;
  state.inventory.push(itemId);
  spawnBurst(state.particles, x, y, '#ffd98a', 22);
  sound.pickup();
  say(`Found: ${ITEMS[itemId].icon} ${ITEMS[itemId].name} — ${ITEMS[itemId].desc}`);
}

function searchSpot(spotId, rect) {
  const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
  if (state.searchedSpots.has(spotId)) { say('Already searched. The dust has resettled, smugly.'); return; }
  state.searchedSpots.add(spotId);
  sound.noise(0.12, 0.1, 900);
  const lock = currentLock();
  // The brass key hides in a named spot; searching the right kind of place
  // (or the third place, so nobody can soft-lock) turns it up.
  const keyLock = state.room.locks.find(l => l.id === 'key');
  if (keyLock && !state.foundKey &&
      (keyLock.keySpot.includes(spotId) || state.searchedSpots.size >= 3)) {
    state.foundKey = true;
    giveItem('brassKey', cx, cy);
    return;
  }
  const nextItem = state.room.props.find(p => p.item && !state.inventory.includes(p.item));
  if (nextItem && state.searchedSpots.size <= 2) { giveItem(nextItem.item, cx, cy); return; }
  say(FLAVOUR[state.searchedSpots.size % FLAVOUR.length]);
  spawnBurst(state.particles, cx, cy, '#cfe0ff', 8);
}

function revealClue(sourceId) {
  const lock = currentLock();
  if (!lock) { say('All locks open. The door is right there. Go!'); return; }
  state.clueRevealed = true;
  state.overlay = { kind: 'clue', lockIndex: lock.index };
  sound.clueFound();
  say(`Clue for the ${lock.name}: ${lock.clueText}`);
}

function openLock(lock) {
  state.overlay = { kind: 'lock', lockIndex: lock.index };
  state.attempt = newAttempt(lock);
  state.lockMessage = lock.opened ? 'Already open. Beautiful work.' : '';
  state.lockMessageBad = false;
  sound.click();
}

function lockSolved(lock) {
  lock.opened = true;
  sound.lockClunk();
  spawnBurst(state.particles, 946, 300, '#8fe3ae', 40);
  state.score += 300;
  const next = currentLock();
  if (lock.reward) giveItem(lock.reward, 946, 300);
  if (!next) {
    state.lockMessage = 'That was the last lock — the door swings open!';
    state.lockMessageBad = false;
    setTimeout(escapeRoom, 650);
  } else {
    state.lockMessage = `Open! Next: the ${next.name}. Its clue hides on ${next.clueId}.`;
    state.lockMessageBad = false;
    state.clueRevealed = false;
    say(`Lock ${lock.index + 1} open ✓ — now the ${next.name}.`);
  }
}
function lockDenied(why) {
  state.lockMessage = why; state.lockMessageBad = true;
  sound.denied();
  state.score = Math.max(0, state.score - 15);
}

function escapeRoom() {
  if (state.screen !== 'play') return;
  state.overlay = null;
  state.roomScore = 900 + Math.round(state.timeLeft) * 2 - state.hintsUsed * 120;
  state.score += Math.max(0, Math.round(state.timeLeft) * 2 - state.hintsUsed * 120);
  state.stars = state.hintsUsed === 0 && state.timeLeft > state.room.timeLimit * 0.35 ? 3
    : state.hintsUsed <= 2 ? 2 : 1;
  state.screen = 'escape';
  sound.doorCreak(); sound.escapeFanfare();
  spawnBurst(state.particles, 1096, 300, '#ffe9b0', 70);
  spawnBurst(state.particles, 640, 220, '#8fe3ae', 50);
  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('mirrorlight-best', String(state.best)); } catch { /* ignore */ }
  }
}
function useHint() {
  const lock = currentLock();
  if (!lock || state.screen !== 'play') return;
  state.hintsUsed++;
  state.score = Math.max(0, state.score - 60);
  state.clueRevealed = true;
  say(`💡 Hint (−60): ${lock.clueText}`);
  sound.clueFound();
}

// ------------------------------------------------------------ lock actions
function handleLockButton(id) {
  const lock = state.room.locks[state.overlay.lockIndex];
  const a = state.attempt;
  if (id === 'close') { state.overlay = null; sound.click(); return; }
  if (id === 'clue-to-lock') { openLock(lock); return; }
  if (lock.opened) return;
  if (lock.id === 'keypad' && id.startsWith('key-')) {
    const k = id.slice(4);
    if (k === 'C') { a.input = []; sound.click(); }
    else if (k === '⏎') checkKeypad(lock);
    else if (a.input.length < 4) {
      a.input.push(Number(k)); sound.keyBeep(Number(k));
      if (a.input.length === 4) checkKeypad(lock);
    }
  } else if (lock.id === 'dial') {
    if (id.startsWith('dial-slot-')) { a.dialSel = Number(id.slice(-1)); sound.click(); }
    else if (id === 'dial-minus' || id === 'dial-plus') {
      const d = id === 'dial-plus' ? 1 : -1;
      a.dial[a.dialSel] = (a.dial[a.dialSel] + d + 40) % 40;
      sound.dialTick();
      if (a.dial.every((v, i) => v === lock.solution[i])) lockSolved(lock);
    }
  } else if (lock.id === 'symbol') {
    if (id === 'sym-clear') { a.input = []; sound.click(); }
    else if (id.startsWith('sym-')) {
      const sym = id.slice(4);
      if (!a.input.includes(sym) && a.input.length < 4) {
        a.input.push(sym); sound.keyBeep(a.input.length * 2);
        if (a.input.length === 4) {
          if (a.input.every((s, i) => s === lock.solution[i])) lockSolved(lock);
          else { lockDenied('The symbols dim. Wrong order — clear and retry.'); a.input = []; }
        }
      }
    }
  } else if (lock.id === 'lever') {
    if (id === 'lever-reset') { a.input = []; sound.click(); }
    else if (id.startsWith('lever-')) {
      const n = Number(id.slice(6));
      if (!a.input.includes(n)) {
        a.input.push(n); sound.leverPull();
        if (a.input.length === 5) {
          if (a.input.every((v, i) => v === lock.solution[i])) lockSolved(lock);
          else { lockDenied('A sad clank. Wrong song — levers reset.'); a.input = []; }
        }
      }
    }
  } else if (lock.id === 'wire') {
    if (id.startsWith('fuse-')) {
      const i = Number(id.slice(5));
      const order = FUSE_COLORS.map(f => f.id);
      a.fuses[i] = order[(order.indexOf(a.fuses[i]) + 1) % order.length];
      sound.fuseSeat();
    } else if (id === 'wire-try') {
      if (a.fuses.every((c, i) => c === lock.solution[i])) lockSolved(lock);
      else lockDenied('Bzzt! Wrong fuses. The panel smells of toast.');
    }
  } else if (lock.id === 'key' && id === 'key-use') {
    if (state.inventory.includes('brassKey')) lockSolved(lock);
    else lockDenied(`No key. Search the room — it hides in the ${lock.keySpot}.`);
  }
}
function checkKeypad(lock) {
  const a = state.attempt;
  if (a.input.length < 4) { lockDenied('Four digits. The mirror knows them.'); return; }
  if (a.input.every((d, i) => d === lock.solution[i])) lockSolved(lock);
  else { lockDenied('Red light. Wrong code — read the mirror backwards.'); a.input = []; }
}

function handleHotspot(id, rect) {
  sound.ensure();
  const lock = currentLock();
  if (state.selectedItem === 'uv' && (id === 'mirror' || id === 'painting')) {
    state.uvOn = !state.uvOn; sound.uvBuzz();
    say(state.uvOn ? 'UV torch on: hidden writing glows violet.' : 'UV torch off.');
    if (state.uvOn) revealClue(id);
    return;
  }
  if (SEARCHABLE[id]) { searchSpot(id, rect); return; }
  if (id === 'mirror' || id === 'painting' || id === 'clock' || id === 'window') {
    revealClue(id); return;
  }
  if (id === 'lockpanel') { if (lock) openLock(lock); else say('All three locks open ✓'); return; }
  if (id === 'door') {
    if (!lock) escapeRoom();
    else if (lock.id === 'key') openLock(lock);
    else say(`Locked by the ${lock.name}. Its clue is hidden in plain sight…`);
  }
}

function handleInventoryClick(index) {
  const itemId = state.inventory[index];
  if (!itemId) return;
  sound.ensure(); sound.click();
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  if (itemId === 'uv') {
    state.uvOn = !state.uvOn; sound.uvBuzz();
    say(state.uvOn ? '🔦 UV torch on — point it at the mirror or painting.'
      : 'UV torch off.');
  } else if (itemId === 'lens') {
    state.clueRevealed = true;
    const lock = currentLock();
    say(lock ? `🪞 Through the mirror lens: ${lock.clueText}` : 'Nothing left to read.');
    sound.clueFound();
  } else if (itemId === 'brassKey') {
    const lock = currentLock();
    if (lock && lock.id === 'key') openLock(lock);
    else say('🗝 The brass key. Save it for the brass lock.');
  } else {
    say(`${ITEMS[itemId].icon} ${ITEMS[itemId].name} — ${ITEMS[itemId].desc}`);
  }
}

// ------------------------------------------------------------------- input
function canvasPos(evt) {
  const r = canvas.getBoundingClientRect();
  return { x: (evt.clientX - r.left) * W / r.width, y: (evt.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (evt) => {
  state.mouse = canvasPos(evt);
  state.hoverId = pickHover(state.mouse.x, state.mouse.y);
  canvas.style.cursor = state.hoverId ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (evt) => {
  canvas.focus(); sound.ensure();
  const { x, y } = canvasPos(evt);
  // overlay / screen buttons first
  for (const b of state.buttons) if (inRect(x, y, b)) { handleButton(b.id); return; }
  if (state.screen !== 'play' || state.paused || state.overlay) return;
  for (const [id, rect] of Object.entries(HUD_BUTTONS))
    if (inRect(x, y, rect)) { handleButton(id); return; }
  for (let i = 0; i < state.inventorySlots.length; i++)
    if (inRect(x, y, state.inventorySlots[i])) { handleInventoryClick(i); return; }
  for (const h of hotspots()) if (inRect(x, y, h.rect)) { handleHotspot(h.id, h.rect); return; }
});
function pickHover(x, y) {
  for (const b of state.buttons) if (inRect(x, y, b)) return b.id;
  if (state.screen === 'play' && !state.overlay) {
    for (const [id, rect] of Object.entries(HUD_BUTTONS)) if (inRect(x, y, rect)) return id;
    const spots = hotspots();
    for (const h of spots) if (inRect(x, y, h.rect)) return 'hot-' + h.id;
  }
  return null;
}
function handleButton(id) {
  sound.ensure();
  if (id === 'hint') { useHint(); return; }
  if (id === 'mute') { state.muted = !state.muted; sound.setMuted(state.muted); return; }
  if (id === 'pause') { state.paused = !state.paused; sound.click(); return; }
  if (id === 'start') { sound.click(); startRoom(state.level, state.seed); return; }
  if (id === 'next-room' || id === 'skip-room') {
    sound.click(); startRoom(state.level + 1, state.seed + 101); return;
  }
  if (id === 'replay' || id === 'retry' || id === 'restart-room') {
    sound.click(); startRoom(state.level, state.seed); return;
  }
  if (id === 'resume') { state.paused = false; sound.click(); return; }
  if (id === 'to-title') { state.paused = false; state.screen = 'title'; sound.click(); return; }
  if (state.overlay) handleLockButton(id);
}
window.addEventListener('keydown', (evt) => {
  const key = evt.key;
  if (key === 'Tab') {
    evt.preventDefault();
    if (state.screen === 'play' && !state.overlay) {
      const spots = hotspots();
      state.focusIndex = (state.focusIndex + (evt.shiftKey ? -1 : 1) + spots.length) % spots.length;
      sound.hover();
    } else if (state.overlay && state.room.locks[state.overlay.lockIndex].id === 'dial') {
      state.attempt.dialSel = (state.attempt.dialSel + 1) % 3;
    }
    return;
  }
  sound.ensure();
  if (key === 'Escape') {
    if (state.overlay) state.overlay = null;
    else if (state.screen === 'play') state.paused = !state.paused;
    return;
  }
  if (state.screen === 'title' && (key === 'Enter' || key === ' ')) { startRoom(state.level, state.seed); return; }
  if (state.screen !== 'play' || state.paused) return;
  if (key === 'h' || key === 'H') { useHint(); return; }
  if (key === 'm' || key === 'M') { handleButton('mute'); return; }
  if (key === 'p' || key === 'P') { state.paused = !state.paused; return; }
  if (state.overlay) {
    const lock = state.room.locks[state.overlay.lockIndex];
    if (lock.id === 'keypad' && /^[0-9]$/.test(key)) handleLockButton('key-' + key);
    else if (lock.id === 'keypad' && key === 'Enter') handleLockButton('key-⏎');
    else if (lock.id === 'keypad' && key === 'Backspace') handleLockButton('key-C');
    else if (lock.id === 'dial' && key === 'ArrowLeft') handleLockButton('dial-minus');
    else if (lock.id === 'dial' && key === 'ArrowRight') handleLockButton('dial-plus');
    else if (lock.id === 'lever' && /^[1-5]$/.test(key)) handleLockButton('lever-' + (Number(key) - 1));
    return;
  }
  if (key === 'Enter' || key === ' ') {
    const spots = hotspots();
    if (state.focusIndex >= 0) handleHotspot(spots[state.focusIndex].id, spots[state.focusIndex].rect);
  } else if (key === 'ArrowRight' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowUp') {
    const spots = hotspots(), d = (key === 'ArrowRight' || key === 'ArrowDown') ? 1 : -1;
    state.focusIndex = (state.focusIndex + d + spots.length) % spots.length;
    sound.hover();
  } else if (/^[1-6]$/.test(key)) handleInventoryClick(Number(key) - 1);
});

// ------------------------------------------------------------------ render
function searchedProp(id) { return state.searchedSpots.has(id); }
function render(t, dt) {
  const room = state.room, theme = state.theme;
  state.clockText = formatClock(state.timeLeft);
  drawRoomShell(ctx, theme, t);
  drawRug(ctx, theme, room);
  drawMirror(ctx, theme, room, t, state.uvOn);
  drawPainting(ctx, theme, room, state.uvOn);
  drawClock(ctx, theme, room, t);
  drawBookshelf(ctx, theme, state.seed, searchedProp('shelf'));
  drawWindow(ctx, theme, t);
  drawDesk(ctx, theme, t, searchedProp('desk'));
  drawPlant(ctx, theme, t, searchedProp('plant'));
  drawArmchair(ctx, theme, t);
  drawBookStack(ctx, 318, 612);
  // hide the door label while a lock/clue overlay would slice through it
  drawDoor(ctx, theme, room, state.doorOpen, t, !state.overlay);
  // lock panel prop beside the door: three glowing lock slots
  drawLockPanelProp(t);
  if (state.uvOn) {
    ctx.fillStyle = 'rgba(90,50,200,0.13)'; ctx.fillRect(0, 62, W, 572);
  }
  // hotspot highlight (hover or keyboard focus)
  if (state.screen === 'play' && !state.overlay && !state.paused) {
    const spots = hotspots();
    const hovered = spots.find(h => state.hoverId === 'hot-' + h.id);
    const focused = state.focusIndex >= 0 ? spots[state.focusIndex] : null;
    const shown = hovered || focused;
    if (shown) drawHotspotHighlight(ctx, shown.rect, shown.label, t, shown === focused && !hovered);
  }
  state.particles = drawParticles(ctx, state.particles, dt);
  drawHud(ctx, state);
  drawInventory(ctx, state);
  state.buttons = [];
  if (state.overlay && state.screen === 'play') {
    const lock = room.locks[state.overlay.lockIndex];
    state.buttons = state.overlay.kind === 'lock'
      ? drawLockOverlay(ctx, state, lock, t)
      : drawClueOverlay(ctx, state, lock);
  } else if (state.screen === 'title') state.buttons = drawTitleScreen(ctx, state, t);
  else if (state.screen === 'escape') state.buttons = drawEscapeScreen(ctx, state, t);
  else if (state.screen === 'timeout') state.buttons = drawTimeOutScreen(ctx, state);
  if (state.paused && state.screen === 'play') state.buttons = drawPauseScreen(ctx, state);
}
function drawLockPanelProp(t) {
  const r = LAYOUT.lockPanel, lock = currentLock();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
  g.addColorStop(0, '#2c3150'); g.addColorStop(1, '#1a1e33');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke();
  state.room.locks.forEach((l, i) => {
    const cy = r.y + 36 + i * 60;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = l.opened ? '#2e7d4f' : (lock === l ? '#57431e' : '#232838'); ctx.fill();
    ctx.strokeStyle = l.opened ? '#8fe3ae' : (lock === l ? '#ffd98a' : 'rgba(255,255,255,0.3)');
    ctx.lineWidth = 2.2; ctx.stroke();
    if (lock === l && !l.opened) {
      ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 4);
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, cy, 25, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(l.opened ? '✓' : '🔒', r.x + r.w / 2, cy + 1);
  });
}

let lastTs = 0;
function frame(ts) {
  const t = ts / 1000;
  const dt = Math.min(0.05, lastTs ? t - lastTs : 0.016);
  lastTs = t;
  if (state.screen === 'play' && !state.paused) {
    state.timeLeft -= dt;
    state.tickAcc += dt;
    if (state.timeLeft < 30 && state.tickAcc > 1) { state.tickAcc = 0; sound.tick(); }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0; state.screen = 'timeout'; state.overlay = null;
      sound.timeOut();
    }
  }
  const targetDoor = state.screen === 'escape' ? 1 : 0;
  state.doorOpen += clamp(targetDoor - state.doorOpen, -dt * 0.8, dt * 0.8);
  render(t, dt);
  requestAnimationFrame(frame);
}

// ------------------------------------------------- staged screenshot states
// ?shot=cover|keypad|clue|escape stages a real mid-game state (real room,
// real locks, real inventory) so screenshots are honest renders.
function forceLock(index, id, solution, clueId) {
  const lock = state.room.locks[index];
  lock.id = id; lock.solution = solution; lock.clueId = clueId;
  lock.name = { keypad: 'Keypad Lock', dial: 'Safe Dial', symbol: 'Symbol Lock',
    lever: 'Lever Sequence', wire: 'Fuse Panel', key: 'Brass Key Lock' }[id];
  lock.blurb = { keypad: 'Four digits. The mirror knows them.',
    dial: 'Three numbers, turned in order.', symbol: 'Press the signs in the right order.',
    lever: 'Five levers. Only one song opens it.', wire: 'Seat the coloured fuses correctly.',
    key: 'Find the key. It is hiding somewhere rude.' }[id];
  if (id === 'key') lock.keySpot = 'desk drawer';
  const { describeClue } = window.__mirrorlightGen || {};
  lock.clueText = describeClue ? describeClue(clueId, lock, state.theme) : lock.clueText;
  return lock;
}
async function stageShot(shot) {
  const gen = await import('./generator.js');
  window.__mirrorlightGen = gen;
  if (shot === 'cover') {
    startRoom(1, 6); // The Locked Library
    forceLock(0, 'keypad', [4, 7, 2, 9], 'mirror');
    forceLock(1, 'dial', [12, 27, 7], 'clock');
    forceLock(2, 'key', ['brassKey'], 'painting');
    state.inventory = ['uv', 'lens', 'screwdriver'];
    state.searchedSpots = new Set(['desk']);
    state.score = 1250; state.timeLeft = 272; state.clueRevealed = true;
    openLock(state.room.locks[0]);
    state.attempt.input = [4, 7];
    say('The mirror scrawl reads 9274 — backwards, that is the code.');
  } else if (shot === 'keypad') {
    startRoom(2, 2); // The Star Observatory, safe-dial close-up
    forceLock(0, 'keypad', [8, 1, 6, 3], 'stars');
    forceLock(1, 'dial', [12, 27, 7], 'clock');
    forceLock(2, 'symbol', ['☾', '★', '☀', '⚓'], 'mirror');
    state.room.locks[0].opened = true;
    state.inventory = ['uv', 'crank', 'lens'];
    state.score = 2100; state.timeLeft = 341; state.clueRevealed = true;
    openLock(state.room.locks[1]);
    state.attempt.dial = [12, 27, 19]; state.attempt.dialSel = 2;
    say('Two stops set. The clock stopped at 12:27 and 7.');
  } else if (shot === 'clue') {
    startRoom(4, 1); // The Midnight Greenhouse, UV clue discovery
    forceLock(0, 'symbol', ['☾', '★', '☀', '⚓'], 'painting');
    forceLock(1, 'lever', [2, 0, 4, 1, 3], 'plant');
    forceLock(2, 'key', ['brassKey'], 'mirror');
    state.inventory = ['uv', 'fuse'];
    state.uvOn = true; state.selectedItem = 'uv';
    state.score = 860; state.timeLeft = 398;
    revealClue('painting');
    say('UV light: the painting was keeping the symbol order all along.');
  } else if (shot === 'escape') {
    startRoom(5, 30); // The Lighthouse Keeper, escaped at sunrise
    state.room.locks.forEach(l => { l.opened = true; });
    state.inventory = ['uv', 'lens', 'brassKey', 'crank'];
    state.score = 3480; state.roomScore = 1740; state.stars = 3;
    state.hintsUsed = 0; state.timeLeft = 187; state.doorOpen = 1;
    state.screen = 'escape';
    say('Read backwards. Opened forwards. Free.');
  }
}

// -------------------------------------------------------------------- boot
state.selfCheck = selfCheckRooms(300);
console.info(`[mirrorlight] self-check: ${state.selfCheck.passed}/${state.selfCheck.tested} ` +
  `procedural rooms verified solvable · ${COMBINATIONS} combinations`);
startRoom(1, state.seed);
state.screen = 'title';
const shot = params.get('shot');
if (shot) stageShot(shot);
window.__mirrorlight = { state, startRoom, currentLock, verifySolvable, generateRoom };
canvas.focus();
requestAnimationFrame(frame);

// ---------------------------------------------------------- auto play-test
// ?autotest=1 plays whole rooms through the real input handlers: search the
// room, read each clue, feed each lock its solution, and assert the escape
// screen arrives. Result lands in document.title for headless verification.
export async function runAutoTest(seeds = [11, 23, 37, 41, 53]) {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const results = [];
  for (const seed of seeds) {
    startRoom(1 + (seed % 6), seed);
    for (const spot of ['desk', 'shelf', 'plant', 'rug'])
      handleHotspot(spot, LAYOUT[spot]);
    let guard = 0;
    while (currentLock() && guard++ < 6) {
      const lock = currentLock();
      revealClue('mirror');           // clue overlay, as a player would
      handleLockButton('clue-to-lock');
      if (lock.id === 'keypad') lock.solution.forEach(d => handleLockButton('key-' + d));
      else if (lock.id === 'dial') lock.solution.forEach((v, i) => {
        handleLockButton('dial-slot-' + i);
        let steps = (v - state.attempt.dial[i] + 40) % 40;
        while (steps-- > 0) handleLockButton('dial-plus');
      });
      else if (lock.id === 'symbol') lock.solution.forEach(s => handleLockButton('sym-' + s));
      else if (lock.id === 'lever') lock.solution.forEach(n => handleLockButton('lever-' + n));
      else if (lock.id === 'wire') {
        lock.solution.forEach((color, i) => {
          let guard2 = 0;
          while (state.attempt.fuses[i] !== color && guard2++ < 5) handleLockButton('fuse-' + i);
        });
        handleLockButton('wire-try');
      } else if (lock.id === 'key') handleLockButton('key-use');
      state.overlay = null;
    }
    await sleep(800); // last lock schedules the escape
    results.push({ seed, theme: state.room.theme.id,
      locks: state.room.locks.map(l => l.id).join('>'),
      escaped: state.screen === 'escape', score: state.score });
  }
  const passed = results.filter(r => r.escaped).length;
  document.title = `AUTOTEST ${passed}/${results.length} escaped`;
  console.info('[mirrorlight] autotest', JSON.stringify(results));
  return results;
}
if (params.get('autotest')) runAutoTest();
