// Hand-drawn canvas art: one rich room in a single frame. Layered gradients,
// lamplight, shadows and themed props — no image files, everything painted.
// Layout constants are shared with input handling so hotspots match pixels.
import { clamp, lerp } from './rng.js';
import { ITEMS } from './themes.js';
import { solutionText } from './generator.js';

export const W = 1280, H = 720;
export const LAYOUT = {
  hud: { x: 0, y: 0, w: W, h: 62 },
  inventory: { x: 0, y: 634, w: W, h: 86 },
  mirror:   { x: 118, y: 128, w: 168, h: 330 },
  painting: { x: 322, y: 118, w: 212, h: 158 },
  clock:    { x: 552, y: 112, w: 118, h: 118 }, // right edge clears the lock overlay (x=672)
  shelf:    { x: 716, y: 118, w: 196, h: 252 },
  door:     { x: 1012, y: 122, w: 168, h: 386 },
  lockPanel:{ x: 930, y: 196, w: 66, h: 190 },
  desk:     { x: 392, y: 438, w: 330, h: 118 },
  plant:    { x: 742, y: 404, w: 128, h: 152 },
  rug:      { x: 300, y: 548, w: 520, h: 74 },
  window:   { x: 322, y: 300, w: 150, h: 150 },
};
export function inRect(px, py, r) { return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h; }

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(16,18,34,0.92)', stroke = 'rgba(255,255,255,0.16)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
export function text(ctx, str, x, y, size = 16, color = '#f4ecd8', align = 'left', weight = 600, font = 'Georgia, serif') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}
export function wrapText(ctx, str, x, y, maxW, size = 16, color = '#e9e2cf', lineH = 23, align = 'left') {
  ctx.save();
  ctx.font = `500 ${size}px Georgia, serif`;
  const words = String(str).split(/\s+/); const lines = []; let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, 500));
  ctx.restore();
  return lines.length;
}
function vGrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function glow(ctx, x, y, r, color, alpha = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function shadowEllipse(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// ---------------------------------------------------------------- room shell
export function drawRoomShell(ctx, theme, t) {
  // back wall with wallpaper stripes
  vGrad(ctx, 0, 62, W, 440, [[0, theme.wallHi], [0.55, theme.wall], [1, shade(theme.wall, -18)]]);
  ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#fff';
  for (let x = 30; x < W; x += 64) ctx.fillRect(x, 62, 22, 440);
  ctx.restore();
  // wainscot + skirting
  ctx.fillStyle = shade(theme.wall, -26); ctx.fillRect(0, 428, W, 74);
  ctx.fillStyle = theme.trim; ctx.globalAlpha = 0.55; ctx.fillRect(0, 426, W, 3); ctx.globalAlpha = 1;
  for (let x = 46; x < W - 60; x += 118) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
    ctx.strokeRect(x, 442, 92, 46);
  }
  // floorboards in perspective
  const floorY = 502;
  vGrad(ctx, 0, floorY, W, 634 - floorY, [[0, theme.floorHi], [1, shade(theme.floor, -22)]]);
  ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const xTop = 140 + i * 100, xBot = -160 + i * 160;
    ctx.beginPath(); ctx.moveTo(xTop, floorY); ctx.lineTo(xBot, 634); ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const y = floorY + i * i * 11;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();
  // ceiling beam + hanging lamp
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 62, W, 14);
  drawHangingLamp(ctx, 640, 76, theme, t);
  glow(ctx, 640, 190, 460, theme.glow, 0.20);
  glow(ctx, 202, 290, 260, theme.glow, 0.12);
  // vignette
  const v = ctx.createRadialGradient(640, 340, 320, 640, 340, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 62, W, 572);
}
function drawHangingLamp(ctx, x, y, theme, t) {
  const sway = Math.sin(t * 0.7) * 4;
  ctx.save(); ctx.translate(x + sway, y);
  ctx.strokeStyle = '#1c1c22'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 52); ctx.stroke();
  const g = ctx.createLinearGradient(-46, 52, 46, 52);
  g.addColorStop(0, shade(theme.trim, -30)); g.addColorStop(0.5, theme.trim); g.addColorStop(1, shade(theme.trim, -40));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-14, 52); ctx.lineTo(14, 52); ctx.lineTo(48, 92); ctx.lineTo(-48, 92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(0, 94, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  glow(ctx, 0, 104, 150, theme.glow, 0.5);
  ctx.restore();
}
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// ------------------------------------------------------------------- mirror
// The hero prop: a tall gilt mirror. The first lock's code is scrawled on it
// BACKWARDS; only its reflection (and a UV torch) makes it readable.
export function drawMirror(ctx, theme, room, t, uvOn) {
  const r = LAYOUT.mirror;
  shadowEllipse(ctx, r.x + r.w / 2, r.y + r.h + 16, 96, 14, 0.4);
  // gilt frame with corner ornaments
  const fg = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  fg.addColorStop(0, '#8a6a2f'); fg.addColorStop(0.35, '#e8c877');
  fg.addColorStop(0.6, '#a87f3a'); fg.addColorStop(1, '#d9b45c');
  roundRect(ctx, r.x, r.y, r.w, r.h, 78); ctx.fillStyle = fg; ctx.fill();
  roundRect(ctx, r.x + 10, r.y + 10, r.w - 20, r.h - 20, 70);
  ctx.fillStyle = '#6e5326'; ctx.fill();
  // glass: a reflected room, cooler and dimmer
  ctx.save();
  roundRect(ctx, r.x + 16, r.y + 16, r.w - 32, r.h - 32, 64); ctx.clip();
  vGrad(ctx, r.x, r.y, r.w, r.h, [[0, '#31456e'], [0.5, '#1d2c4c'], [1, '#101a30']]);
  // reflected door + lamp, mirrored
  ctx.globalAlpha = 0.34; ctx.fillStyle = '#0d1526';
  ctx.fillRect(r.x + 26, r.y + 90, 52, 190);
  ctx.strokeStyle = theme.trim; ctx.lineWidth = 2; ctx.strokeRect(r.x + 26, r.y + 90, 52, 190);
  ctx.globalAlpha = 0.4; ctx.fillStyle = '#7a5c28';
  ctx.fillRect(r.x + 92, r.y + 120, 44, 34);
  ctx.fillStyle = '#c97e5a'; ctx.fillRect(r.x + 96, r.y + 124, 36, 26);
  ctx.globalAlpha = 1;
  glow(ctx, r.x + 108, r.y + 86, 66, theme.glow, 0.8);
  ctx.globalAlpha = 0.5; ctx.fillStyle = '#0a1120';
  ctx.fillRect(r.x + 16, r.y + r.h - 92, r.w - 32, 76); // reflected floor
  ctx.globalAlpha = 1;
  // diagonal sheen
  const sheen = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  sheen.addColorStop(0.18, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.34, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.46, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.72, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.84, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(r.x, r.y, r.w, r.h);
  // Backwards scrawl: the current lock's code as TRUE mirror writing. The
  // solution itself is drawn through scale(-1, 1), so every glyph is flipped
  // and the visual order runs right-to-left — it can only be read by holding
  // it up to a mirror (or reading it backwards, glyph by glyph). The escape
  // word works the same way: 'free' mirrored reads as reversed 'free'.
  const lock = room.locks.find(l => !l.opened);
  const scrawl = lock ? solutionText(lock) : 'free';
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + 196);
  ctx.rotate(-0.045);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = uvOn ? '#b388ff' : 'rgba(160,220,255,0.9)';
  ctx.shadowBlur = uvOn ? 22 : 12;
  ctx.fillStyle = uvOn ? '#e6d5ff' : 'rgba(205,235,255,0.92)';
  // Fit inside the glass (inner width ~136): shrink first, then wrap long
  // wordy scrawls (fuse colours, the brass-key sentence) onto extra lines
  // instead of letting the mirror frame clip them.
  const maxW = r.w - 44;
  let size = scrawl.length > 12 ? 20 : scrawl.length > 8 ? 25 : 30;
  const setFont = () => { ctx.font = `700 ${size}px "Comic Sans MS", "Segoe Print", cursive`; };
  setFont();
  while (ctx.measureText(scrawl).width > maxW && size > 17) { size -= 1; setFont(); }
  let lines = [scrawl];
  if (ctx.measureText(scrawl).width > maxW) {
    lines = []; let line = '';
    for (const word of scrawl.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; }
      else line = test;
    }
    if (line) lines.push(line);
  }
  const lineH = size + 7;
  ctx.save();
  ctx.scale(-1, 1); // the mirror flip: glyphs and order both reverse
  lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * lineH));
  ctx.restore();
  // caption stays normal, unmirrored
  ctx.font = '600 13px Georgia, serif'; ctx.shadowBlur = 8;
  ctx.fillText(lock ? 'read me backwards' : 'you are free', 0,
    ((lines.length - 1) / 2) * lineH + 34);
  ctx.restore();
  if (uvOn) { ctx.fillStyle = 'rgba(120,70,255,0.16)'; ctx.fillRect(r.x, r.y, r.w, r.h); }
  ctx.restore();
  // crest ornament
  ctx.fillStyle = '#e8c877';
  ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 2, 13, 0, Math.PI * 2); ctx.fill();
  text(ctx, '✦', r.x + r.w / 2, r.y + 3, 15, '#6e5326', 'center', 700);
  // little feet
  ctx.fillStyle = '#7a5c28';
  ctx.fillRect(r.x + 22, r.y + r.h - 4, 14, 18); ctx.fillRect(r.x + r.w - 36, r.y + r.h - 4, 14, 18);
}

// ----------------------------------------------------------------- painting
export function drawPainting(ctx, theme, room, uvOn) {
  const r = LAYOUT.painting;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  roundRect(ctx, r.x, r.y, r.w, r.h, 6); ctx.fillStyle = '#7a5c28'; ctx.fill(); ctx.restore();
  roundRect(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 4); ctx.fillStyle = '#c9a45c'; ctx.fill();
  const ix = r.x + 14, iy = r.y + 14, iw = r.w - 28, ih = r.h - 28;
  ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  vGrad(ctx, ix, iy, iw, ih, [[0, '#f2c98a'], [0.55, '#c97e5a'], [1, '#5c3a4e']]);
  // sun + hills + a tiny house with lit windows (countable!)
  glow(ctx, ix + iw * 0.72, iy + ih * 0.34, 54, '#ffe9b0', 0.9);
  ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(ix + iw * 0.72, iy + ih * 0.34, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4a63';
  ctx.beginPath(); ctx.moveTo(ix, iy + ih * 0.72);
  ctx.quadraticCurveTo(ix + iw * 0.3, iy + ih * 0.42, ix + iw * 0.58, iy + ih * 0.7);
  ctx.quadraticCurveTo(ix + iw * 0.82, iy + ih * 0.5, ix + iw, iy + ih * 0.74);
  ctx.lineTo(ix + iw, iy + ih); ctx.lineTo(ix, iy + ih); ctx.fill();
  ctx.fillStyle = '#3d2c44';
  ctx.beginPath(); ctx.moveTo(ix, iy + ih * 0.86);
  ctx.quadraticCurveTo(ix + iw * 0.45, iy + ih * 0.62, ix + iw, iy + ih * 0.88);
  ctx.lineTo(ix + iw, iy + ih); ctx.lineTo(ix, iy + ih); ctx.fill();
  // house
  const hx = ix + iw * 0.30, hy = iy + ih * 0.58;
  ctx.fillStyle = '#2c2038'; ctx.fillRect(hx, hy, 44, 34);
  ctx.beginPath(); ctx.moveTo(hx - 5, hy); ctx.lineTo(hx + 22, hy - 18); ctx.lineTo(hx + 49, hy); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  [[6,8],[26,8],[16,20]].forEach(([dx,dy]) => ctx.fillRect(hx + dx, hy + dy, 8, 9));
  // birds
  ctx.strokeStyle = 'rgba(40,26,50,0.8)'; ctx.lineWidth = 2;
  [[0.18,0.22],[0.30,0.15],[0.42,0.26]].forEach(([fx,fy]) => {
    const bx = ix + iw * fx, by = iy + ih * fy;
    ctx.beginPath(); ctx.moveTo(bx - 7, by); ctx.quadraticCurveTo(bx - 2, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 2, by - 5, bx + 7, by); ctx.stroke();
  });
  if (uvOn) {
    ctx.fillStyle = 'rgba(110,60,255,0.20)'; ctx.fillRect(ix, iy, iw, ih);
    const lock = room.locks.find(l => !l.opened) || room.locks[2];
    ctx.save(); ctx.shadowColor = '#b388ff'; ctx.shadowBlur = 16;
    text(ctx, solutionText(lock), ix + iw / 2, iy + ih - 20, 24, '#efe4ff', 'center', 700,
      '"Comic Sans MS", cursive');
    ctx.restore();
  }
  ctx.restore();

}

// -------------------------------------------------------------------- clock
export function drawClock(ctx, theme, room, t) {
  const r = LAYOUT.clock, cx = r.x + r.w / 2, cy = r.y + r.h / 2, rad = r.w / 2 - 4;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = '#5c4020'; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, rad - 7, 0, Math.PI * 2);
  const face = ctx.createRadialGradient(cx - 14, cy - 16, 6, cx, cy, rad);
  face.addColorStop(0, '#fdf6e0'); face.addColorStop(1, '#e3d3a8');
  ctx.fillStyle = face; ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, big = i % 3 === 0;
    ctx.strokeStyle = '#4a3a22'; ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (rad - 16), cy - Math.cos(a) * (rad - 16));
    ctx.lineTo(cx + Math.sin(a) * (rad - 10), cy - Math.cos(a) * (rad - 10));
    ctx.stroke();
  }
  text(ctx, 'XII', cx, cy - rad + 30, 13, '#4a3a22', 'center', 700);
  // hands frozen on the first lock's digits when it is a keypad/dial
  const lock = room.locks[0];
  const hAng = ((lock.solution[0] % 12) / 12) * Math.PI * 2;
  const mAng = (((lock.solution[1] ?? 0) % 60) / 60) * Math.PI * 2;
  hand(ctx, cx, cy, hAng, rad - 34, 6, '#33270f');
  hand(ctx, cx, cy, mAng, rad - 22, 4, '#33270f');
  const sAng = (t % 60) / 60 * Math.PI * 2;
  hand(ctx, cx, cy, sAng, rad - 18, 1.6, '#b03a3a');
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fillStyle = '#33270f'; ctx.fill();
  // pendulum
  const px = cx + Math.sin(t * 1.8) * 16;
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy + rad - 2); ctx.lineTo(px, cy + rad + 40); ctx.stroke();
  ctx.beginPath(); ctx.arc(px, cy + rad + 46, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#e8c877'; ctx.fill();
}
function hand(ctx, cx, cy, ang, len, w, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(ang) * len, cy - Math.cos(ang) * len); ctx.stroke(); ctx.restore();
}

// --------------------------------------------------------------- bookshelf
const BOOK_COLORS = ['#a63d40','#2e6e6a','#c9862b','#44598c','#6e4470','#7a8c3a','#8c5a2b','#3a6ea6'];
export function drawBookshelf(ctx, theme, seed, searched) {
  const r = LAYOUT.shelf;
  shadowEllipse(ctx, r.x + r.w / 2, r.y + r.h + 10, r.w / 2, 12, 0.4);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fillStyle = '#4a3120'; ctx.fill(); ctx.restore();
  roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 5); ctx.fillStyle = '#2e1f14'; ctx.fill();
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = r.y + 18 + shelf * 78, base = sy + 58;
    let x = r.x + 16;
    while (x < r.x + r.w - 30) {
      const bw = 12 + rnd() * 12, bh = 40 + rnd() * 16;
      const lean = rnd() < 0.08;
      ctx.save(); ctx.translate(x + bw / 2, base); if (lean) ctx.rotate(0.13);
      ctx.fillStyle = BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)];
      roundRect(ctx, -bw / 2, -bh, bw, bh, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,235,190,0.75)';
      ctx.fillRect(-bw / 2 + 2, -bh + 6, bw - 4, 2.4);
      ctx.fillRect(-bw / 2 + 2, -12, bw - 4, 2.4);
      ctx.restore();
      x += bw + 2.5;
      if (rnd() < 0.10) { // gap with a trinket
        if (shelf === 1) drawTinyGlobe(ctx, x + 12, base);
        x += 26;
      }
    }
    ctx.fillStyle = '#5c4028'; ctx.fillRect(r.x + 10, base, r.w - 20, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(r.x + 10, base, r.w - 20, 2);
  }
  if (searched) text(ctx, 'searched ✓', r.x + r.w / 2, r.y + r.h - 12, 12, 'rgba(255,240,200,0.8)', 'center', 600);
}
function drawTinyGlobe(ctx, x, base) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, base - 20, 15, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - 5, base - 26, 3, x, base - 20, 16);
  g.addColorStop(0, '#9fd0e8'); g.addColorStop(1, '#2e6e9e');
  ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = '#7ab648';
  ctx.beginPath(); ctx.ellipse(x - 4, base - 24, 7, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 6, base - 14, 5, 4, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a2f'; ctx.fillRect(x - 2, base - 6, 4, 6);
  ctx.beginPath(); ctx.ellipse(x, base - 1, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// --------------------------------------------------------------------- desk
export function drawDesk(ctx, theme, t, searched) {
  const r = LAYOUT.desk;
  shadowEllipse(ctx, r.x + r.w / 2, r.y + r.h + 8, r.w / 2 + 16, 15, 0.42);
  // legs + body
  ctx.fillStyle = '#3a2818';
  ctx.fillRect(r.x + 16, r.y + 52, 16, r.h - 52); ctx.fillRect(r.x + r.w - 32, r.y + 52, 16, r.h - 52);
  const body = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  body.addColorStop(0, '#6b4630'); body.addColorStop(1, '#4a2f22');
  roundRect(ctx, r.x, r.y + 26, r.w, 62, 8); ctx.fillStyle = body; ctx.fill();
  // drawers
  for (let i = 0; i < 3; i++) {
    const dx = r.x + 18 + i * ((r.w - 36) / 3);
    roundRect(ctx, dx, r.y + 36, (r.w - 52) / 3, 42, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,180,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(dx + (r.w - 52) / 6, r.y + 57, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c877'; ctx.fill();
  }
  // desktop slab
  roundRect(ctx, r.x - 10, r.y + 14, r.w + 20, 18, 6);
  const slab = ctx.createLinearGradient(r.x, r.y, r.x, r.y + 34);
  slab.addColorStop(0, '#8a5f3d'); slab.addColorStop(1, '#5c3d26');
  ctx.fillStyle = slab; ctx.fill();
  // banker's lamp (green shade, warm pool)
  const lx = r.x + 52;
  glow(ctx, lx + 8, r.y - 6, 120, theme.glow, 0.45);
  ctx.strokeStyle = '#2c2c30'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lx, r.y + 16); ctx.quadraticCurveTo(lx, r.y - 34, lx + 20, r.y - 40); ctx.stroke();
  const shadeG = ctx.createLinearGradient(lx, r.y - 56, lx + 62, r.y - 30);
  shadeG.addColorStop(0, '#2e9e66'); shadeG.addColorStop(1, '#14532d');
  ctx.fillStyle = shadeG;
  ctx.beginPath(); ctx.moveTo(lx + 8, r.y - 54); ctx.lineTo(lx + 52, r.y - 54);
  ctx.lineTo(lx + 64, r.y - 30); ctx.lineTo(lx - 4, r.y - 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.ellipse(lx + 30, r.y - 29, 32, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(lx, r.y + 17, 20, 5, 0, 0, Math.PI * 2); ctx.fillStyle = '#2c2c30'; ctx.fill();
  // open book, teacup with steam, scattered papers, magnifier
  drawOpenBook(ctx, r.x + 150, r.y + 2);
  drawTeacup(ctx, r.x + 262, r.y + 8, t);
  ctx.save(); ctx.translate(r.x + 292, r.y + 6); ctx.rotate(-0.12);
  ctx.fillStyle = '#f2ecd8'; ctx.fillRect(-22, -8, 44, 26);
  ctx.strokeStyle = 'rgba(90,70,50,0.55)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-16, -1 + i * 7); ctx.lineTo(15, -1 + i * 7); ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.translate(r.x + 108, r.y + 12); ctx.rotate(0.5);
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190,225,255,0.30)'; ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = '#5c3d26'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(9, 9); ctx.lineTo(24, 24); ctx.stroke(); ctx.restore();
  if (searched) text(ctx, 'searched ✓', r.x + r.w / 2, r.y + r.h - 6, 12, 'rgba(255,240,200,0.85)', 'center', 600);
}
function drawOpenBook(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#7a2e35'; roundRect(ctx, -46, -6, 92, 24, 3); ctx.fill();
  ctx.fillStyle = '#f7efda';
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(-24, -12, -42, -6);
  ctx.lineTo(-42, 13); ctx.quadraticCurveTo(-22, 7, 0, 14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(24, -12, 42, -6);
  ctx.lineTo(42, 13); ctx.quadraticCurveTo(22, 7, 0, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.6)'; ctx.lineWidth = 1.3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-36, 0 + i * 5); ctx.quadraticCurveTo(-18, -4 + i * 5, -5, 1 + i * 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, 1 + i * 5); ctx.quadraticCurveTo(18, -4 + i * 5, 36, 0 + i * 5); ctx.stroke();
  }
  ctx.restore();
}
function drawTeacup(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, 13, 20, 4.5, 0, 0, Math.PI * 2); ctx.fillStyle = '#e8e0cc'; ctx.fill();
  ctx.fillStyle = '#fdf8ec';
  ctx.beginPath(); ctx.moveTo(-15, -4); ctx.quadraticCurveTo(-13, 12, 0, 12);
  ctx.quadraticCurveTo(13, 12, 15, -4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -4, 15, 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#8a5a2b'; ctx.fill();
  ctx.strokeStyle = '#fdf8ec'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(17, 3, 6, -1.1, 1.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const wob = Math.sin(t * 2.2 + i * 2) * 3;
    ctx.beginPath(); ctx.moveTo(i * 7, -10);
    ctx.quadraticCurveTo(i * 7 + wob, -20, i * 7 - wob, -30); ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------- plant, rug, window
export function drawPlant(ctx, theme, t, searched) {
  const r = LAYOUT.plant, cx = r.x + r.w / 2, potY = r.y + r.h - 46;
  shadowEllipse(ctx, cx, r.y + r.h + 6, 56, 10, 0.4);
  // leaves: layered arcs swaying gently
  for (let layer = 0; layer < 3; layer++) {
    const n = 7 - layer, len = 96 - layer * 20;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.9 + Math.sin(t * 0.9 + i) * 0.03;
      const ex = cx + Math.cos(a) * len, ey = potY - 6 + Math.sin(a) * len;
      ctx.save();
      ctx.strokeStyle = layer === 0 ? '#2d6a4c' : layer === 1 ? '#3a8c5c' : '#57b06e';
      ctx.lineWidth = 9 - layer * 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, potY - 4);
      ctx.quadraticCurveTo(cx + Math.cos(a) * len * 0.55, potY - 6 + Math.sin(a) * len * 0.8, ex, ey);
      ctx.stroke(); ctx.restore();
    }
  }
  // terracotta pot
  const pot = ctx.createLinearGradient(cx - 40, potY, cx + 40, potY);
  pot.addColorStop(0, '#9e5535'); pot.addColorStop(0.5, '#c4744a'); pot.addColorStop(1, '#8a4830');
  ctx.fillStyle = pot;
  ctx.beginPath(); ctx.moveTo(cx - 38, potY); ctx.lineTo(cx + 38, potY);
  ctx.lineTo(cx + 29, potY + 46); ctx.lineTo(cx - 29, potY + 46); ctx.closePath(); ctx.fill();
  roundRect(ctx, cx - 43, potY - 12, 86, 15, 5); ctx.fillStyle = '#b0603c'; ctx.fill();
  ctx.fillStyle = '#3a2818'; ctx.beginPath();
  ctx.ellipse(cx, potY - 11, 38, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (searched) text(ctx, 'searched ✓', cx, potY + 62, 12, 'rgba(255,240,200,0.85)', 'center', 600);
}
export function drawRug(ctx, theme, room) {
  const r = LAYOUT.rug;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r.x + 46, r.y); ctx.lineTo(r.x + r.w - 46, r.y);
  ctx.lineTo(r.x + r.w, r.y + r.h); ctx.lineTo(r.x, r.y + r.h); ctx.closePath();
  ctx.clip();
  vGrad(ctx, r.x, r.y, r.w, r.h, [[0, '#7d2c42'], [1, '#571f2e']]);
  ctx.strokeStyle = 'rgba(232,200,119,0.8)'; ctx.lineWidth = 3;
  ctx.strokeRect(r.x + 26, r.y + 8, r.w - 52, r.h - 16);
  ctx.strokeStyle = 'rgba(232,200,119,0.45)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(r.x + 40, r.y + 15, r.w - 80, r.h - 30);
  // diamond medallions
  for (let i = 0; i < 5; i++) {
    const cx = r.x + 86 + i * ((r.w - 172) / 4), cy = r.y + r.h / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = i % 2 ? 'rgba(127,209,192,0.85)' : 'rgba(232,200,119,0.9)';
    ctx.lineWidth = 2.4; ctx.strokeRect(-15, -15, 30, 30);
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#f2ecd8'; ctx.fill();
  }
  ctx.restore();
}
export function drawWindow(ctx, theme, t) {
  const r = LAYOUT.window;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fillStyle = '#43301f'; ctx.restore();
  roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fillStyle = '#43301f'; ctx.fill();
  const ix = r.x + 10, iy = r.y + 10, iw = r.w - 20, ih = r.h - 20;
  ctx.save(); roundRect(ctx, ix, iy, iw, ih, 6); ctx.clip();
  vGrad(ctx, ix, iy, iw, ih, [[0, theme.sky], [1, shade(theme.sky.startsWith('#') ? theme.sky : '#16264a', 26)]]);
  // moon + stars
  glow(ctx, ix + iw - 34, iy + 34, 44, '#fdf3cf', 0.85);
  ctx.fillStyle = '#fdf3cf'; ctx.beginPath(); ctx.arc(ix + iw - 34, iy + 34, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = theme.sky; ctx.beginPath(); ctx.arc(ix + iw - 26, iy + 29, 13, 0, Math.PI * 2); ctx.fill();
  let s = 424243;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 46; i++) {
    const sx = ix + rnd() * iw, sy = iy + rnd() * ih * 0.82;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 1.7));
    ctx.globalAlpha = tw; ctx.fillStyle = '#fffbe8';
    ctx.beginPath(); ctx.arc(sx, sy, rnd() < 0.14 ? 2.1 : 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // rooftops silhouette
  ctx.fillStyle = 'rgba(6,10,22,0.92)';
  ctx.beginPath(); ctx.moveTo(ix, iy + ih);
  ctx.lineTo(ix, iy + ih - 26); ctx.lineTo(ix + 34, iy + ih - 40); ctx.lineTo(ix + 62, iy + ih - 24);
  ctx.lineTo(ix + 96, iy + ih - 44); ctx.lineTo(ix + iw, iy + ih - 28); ctx.lineTo(ix + iw, iy + ih);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  [[18,-18],[76,-24],[112,-16]].forEach(([dx,dy]) => ctx.fillRect(ix + dx, iy + ih + dy, 6, 8));
  ctx.restore();
  // mullions + curtains
  ctx.fillStyle = '#43301f';
  ctx.fillRect(r.x + r.w / 2 - 3, r.y + 8, 6, r.h - 16);
  ctx.fillRect(r.x + 8, r.y + r.h / 2 - 3, r.w - 16, 6);
  ctx.fillStyle = 'rgba(125,44,66,0.92)';
  ctx.beginPath(); ctx.moveTo(r.x - 4, r.y - 4); ctx.quadraticCurveTo(r.x + 30, r.y + 60, r.x + 14, r.y + r.h + 8);
  ctx.lineTo(r.x - 8, r.y + r.h + 8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(r.x + r.w + 4, r.y - 4); ctx.quadraticCurveTo(r.x + r.w - 30, r.y + 60, r.x + r.w - 14, r.y + r.h + 8);
  ctx.lineTo(r.x + r.w + 8, r.y + r.h + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(r.x - 10, r.y - 8, r.w + 20, 6);
}

// --------------------------------------------------------------------- door
export function drawDoor(ctx, theme, room, openAmount, t, showLabel = true) {
  const r = LAYOUT.door;
  // frame + light spilling from the gap when open
  roundRect(ctx, r.x - 12, r.y - 12, r.w + 24, r.h + 18, 10);
  ctx.fillStyle = '#3a2a1a'; ctx.fill();
  if (openAmount > 0.02) {
    const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
    g.addColorStop(0, '#fff3cf'); g.addColorStop(1, '#f2b04e');
    ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
    glow(ctx, r.x + r.w / 2, r.y + r.h / 2, 300, '#ffdf9e', 0.55 * openAmount);
    // sunrise + birds beyond
    ctx.fillStyle = '#fff8e0'; ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h - 70, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 2.4;
    [[-38,-150],[6,-178],[44,-142]].forEach(([dx,dy]) => {
      const bx = r.x + r.w / 2 + dx, by = r.y + r.h + dy + Math.sin(t * 2 + dx) * 3;
      ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by); ctx.stroke();
    });
  }
  // the door leaf itself, swinging on its left hinge
  const leafW = r.w * (1 - openAmount * 0.86);
  ctx.save();
  const leaf = ctx.createLinearGradient(r.x, r.y, r.x + leafW, r.y);
  leaf.addColorStop(0, '#5c3d26'); leaf.addColorStop(0.7, '#6e4a2e'); leaf.addColorStop(1, '#4a2f1e');
  ctx.fillStyle = leaf; ctx.fillRect(r.x, r.y, leafW, r.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(r.x + leafW * i / 4, r.y + 6);
    ctx.lineTo(r.x + leafW * i / 4, r.y + r.h - 6); ctx.stroke();
  }
  // recessed panels
  [[26, 30, leafW - 52, 128], [26, 186, leafW - 52, 128]].forEach(([dx, dy, pw, ph]) => {
    if (pw < 18) return;
    roundRect(ctx, r.x + dx, r.y + dy, pw, ph, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,180,0.28)'; ctx.lineWidth = 2; ctx.stroke();
    roundRect(ctx, r.x + dx + 9, r.y + dy + 9, pw - 18, ph - 18, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.stroke();
  });
  // knob + keyhole
  if (openAmount < 0.7) {
    const kx = r.x + leafW - 24, ky = r.y + r.h / 2 + 6;
    ctx.beginPath(); ctx.arc(kx, ky, 11, 0, Math.PI * 2);
    const kg = ctx.createRadialGradient(kx - 4, ky - 4, 2, kx, ky, 12);
    kg.addColorStop(0, '#ffe9b0'); kg.addColorStop(1, '#a87f3a');
    ctx.fillStyle = kg; ctx.fill();
    ctx.fillStyle = '#2c1e10';
    ctx.beginPath(); ctx.arc(kx, ky + 30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(kx - 2.5, ky + 30, 5, 11);
  }
  ctx.restore();
  // No lock badges down the door edge: they sat exactly under the lock-panel
  // prop beside the door and peeked out half-covered. The panel's three
  // glowing slots (and the HUD pips) already show lock progress.
  // The door label hides while a lock/clue overlay is open — the overlay's
  // top edge used to slice straight through the text, leaving it half-read.
  if (showLabel)
    text(ctx, openAmount > 0.5 ? 'FREE!' : 'THE WAY OUT', r.x + r.w / 2, r.y - 26, 15,
      theme.accent, 'center', 700);
}

// ------------------------------------------------------------ HUD + inventory
export function drawHud(ctx, state) {
  const { room, theme } = state;
  vGrad(ctx, 0, 0, W, 62, [[0, '#141830'], [1, '#0d1022']]);
  ctx.fillStyle = theme.trim; ctx.globalAlpha = 0.7; ctx.fillRect(0, 60, W, 2); ctx.globalAlpha = 1;
  text(ctx, '✦ MIRRORLIGHT', 22, 31, 21, '#f4ecd8', 'left', 800);
  text(ctx, `Room ${state.level} · ${room.title}`, 232, 31, 16, 'rgba(244,236,216,0.85)', 'left', 600);
  // lock pips
  room.locks.forEach((lock, i) => {
    const x = 700 + i * 44;
    ctx.beginPath(); ctx.arc(x, 31, 15, 0, Math.PI * 2);
    ctx.fillStyle = lock.opened ? '#2e7d4f' : '#2c3150'; ctx.fill();
    ctx.strokeStyle = lock.opened ? '#8fe3ae' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, lock.opened ? '✓' : String(i + 1), x, 32, 14, '#fff', 'center', 700);
  });
  const urgent = state.timeLeft < 60 && state.screen === 'play';
  text(ctx, `⏳ ${state.clockText}`, 866, 31, 20, urgent ? '#ff8a8a' : '#f4ecd8', 'center', 800);
  text(ctx, `★ ${state.score}`, 972, 31, 18, '#ffd98a', 'center', 800);
  drawHudButton(ctx, 1036, 13, 72, 36, '💡 Hint', state.hoverId === 'hint');
  drawHudButton(ctx, 1116, 13, 64, 36, state.muted ? 'Muted' : 'Sound', state.hoverId === 'mute');
  drawHudButton(ctx, 1188, 13, 72, 36, state.paused ? '▶ Play' : '⏸ Pause', state.hoverId === 'pause');
}
export function drawHudButton(ctx, x, y, w, h, label, hover) {
  roundRect(ctx, x, y, w, h, 9);
  ctx.fillStyle = hover ? 'rgba(255,217,138,0.28)' : 'rgba(255,255,255,0.09)'; ctx.fill();
  ctx.strokeStyle = hover ? '#ffd98a' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 14, '#f4ecd8', 'center', 700);
}
export const HUD_BUTTONS = {
  hint: { x: 1036, y: 13, w: 72, h: 36 },
  mute: { x: 1116, y: 13, w: 64, h: 36 },
  pause: { x: 1188, y: 13, w: 72, h: 36 },
};

export function drawInventory(ctx, state) {
  const r = LAYOUT.inventory;
  vGrad(ctx, 0, r.y, W, r.h, [[0, '#171b33'], [1, '#0c0f20']]);
  ctx.fillStyle = state.theme.trim; ctx.globalAlpha = 0.7; ctx.fillRect(0, r.y, W, 2); ctx.globalAlpha = 1;
  text(ctx, 'INVENTORY', 22, r.y + 24, 13, 'rgba(244,236,216,0.65)', 'left', 800);
  text(ctx, state.message || 'Click things. Read the mirror backwards.', 22, r.y + 52, 15,
    '#f4ecd8', 'left', 600);
  const slots = 6, sw = 76, gap = 10, x0 = W - 22 - slots * sw - (slots - 1) * gap;
  state.inventorySlots = [];
  for (let i = 0; i < slots; i++) {
    const x = x0 + i * (sw + gap), y = r.y + 10, h = 66;
    state.inventorySlots.push({ x, y, w: sw, h });
    const itemId = state.inventory[i];
    const selected = itemId && state.selectedItem === itemId;
    roundRect(ctx, x, y, sw, h, 11);
    ctx.fillStyle = selected ? 'rgba(255,217,138,0.30)' : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = selected ? '#ffd98a' : 'rgba(255,255,255,0.20)';
    ctx.lineWidth = selected ? 2.6 : 1.4; ctx.stroke();
    if (itemId) {
      const item = ITEMS[itemId];
      text(ctx, item.icon, x + sw / 2, y + 24, 27, '#fff', 'center', 400);
      text(ctx, item.name, x + sw / 2, y + 52, 11.5, '#f4ecd8', 'center', 700);
    } else {
      text(ctx, '·', x + sw / 2, y + h / 2, 22, 'rgba(255,255,255,0.22)', 'center', 700);
    }
  }
}

// Pulsing outline + label for the hovered / keyboard-focused hotspot.
export function drawHotspotHighlight(ctx, rect, label, t, focused) {
  ctx.save();
  const pulse = 0.55 + 0.35 * Math.sin(t * 5);
  ctx.strokeStyle = focused ? `rgba(255,217,138,${pulse + 0.3})` : `rgba(255,217,138,${pulse})`;
  ctx.lineWidth = focused ? 3.4 : 2.6;
  ctx.setLineDash([9, 6]); ctx.lineDashOffset = -t * 26;
  roundRect(ctx, rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10, 14); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '700 14px Georgia, serif';
  const tw = ctx.measureText(label).width + 22;
  const lx = clamp(rect.x + rect.w / 2 - tw / 2, 8, W - tw - 8);
  const ly = rect.y > 150 ? rect.y - 40 : rect.y + rect.h + 14;
  panel(ctx, lx, ly, tw, 30, 'rgba(13,16,34,0.94)', 'rgba(255,217,138,0.7)');
  text(ctx, label, lx + tw / 2, ly + 16, 14, '#ffe9b0', 'center', 700);
  ctx.restore();
}

// Sparkle burst particles (pickups, lock opens).
export function spawnBurst(particles, x, y, color = '#ffd98a', n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 170;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.9 + Math.random() * 0.5, age: 0, color, size: 2 + Math.random() * 3.4 });
  }
}
export function drawParticles(ctx, particles, dt) {
  for (const p of particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= 0.985;
    const a = clamp(1 - p.age / p.life, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.color;
    ctx.shadowColor = p.color; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return particles.filter(p => p.age < p.life);
}

// ------------------------------------------- armchair, sleeping cat, books
export function drawArmchair(ctx, theme, t) {
  const x = 64, y = 470;
  shadowEllipse(ctx, x + 92, y + 138, 104, 15, 0.42);
  const fabric = ctx.createLinearGradient(x, y, x + 184, y);
  fabric.addColorStop(0, shade(theme.wall.startsWith('#') ? theme.wall : '#3d2c4e', 26));
  fabric.addColorStop(0.55, shade(theme.wall.startsWith('#') ? theme.wall : '#3d2c4e', 48));
  fabric.addColorStop(1, shade(theme.wall.startsWith('#') ? theme.wall : '#3d2c4e', 10));
  // high back with tuft buttons
  roundRect(ctx, x + 22, y, 140, 104, 30); ctx.fillStyle = fabric; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 4; cI++) {
    ctx.beginPath(); ctx.arc(x + 48 + cI * 30, y + 26 + rI * 28, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // seat cushion + rolled arms
  roundRect(ctx, x + 30, y + 88, 124, 34, 14);
  ctx.fillStyle = shade(theme.wall.startsWith('#') ? theme.wall : '#3d2c4e', 62); ctx.fill();
  roundRect(ctx, x, y + 62, 42, 74, 19); ctx.fillStyle = fabric; ctx.fill(); ctx.stroke();
  roundRect(ctx, x + 142, y + 62, 42, 74, 19); ctx.fillStyle = fabric; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 21, y + 66, 19, 0, Math.PI * 2); ctx.fillStyle = fabric; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 163, y + 66, 19, 0, Math.PI * 2); ctx.fillStyle = fabric; ctx.fill(); ctx.stroke();
  // cushion pillow
  ctx.save(); ctx.translate(x + 62, y + 84); ctx.rotate(-0.14);
  roundRect(ctx, -24, -20, 48, 40, 10); ctx.fillStyle = '#c9862b'; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke(); ctx.restore();
  // wooden feet
  ctx.fillStyle = '#3a2818';
  ctx.fillRect(x + 18, y + 132, 12, 14); ctx.fillRect(x + 154, y + 132, 12, 14);
  // sleeping cat on the seat, breathing
  const breathe = Math.sin(t * 1.6) * 1.6;
  ctx.save(); ctx.translate(x + 118, y + 92 + breathe * 0.3);
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 13 + breathe, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-24, -4, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-32, -12); ctx.lineTo(-30, -22); ctx.lineTo(-24, -14); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -13); ctx.lineTo(-15, -22); ctx.lineTo(-12, -12); ctx.fill();
  ctx.strokeStyle = '#2c2c34'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(26, 4); ctx.quadraticCurveTo(42, 8, 40, -6 + Math.sin(t * 0.8) * 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-29, -4); ctx.quadraticCurveTo(-25, -1, -21, -4); ctx.stroke();
  ctx.restore();
  text(ctx, 'z', x + 82, y + 62 + Math.sin(t * 1.6) * 3, 15, 'rgba(220,232,255,0.8)', 'center', 700);
  text(ctx, 'z', x + 94, y + 46 + Math.sin(t * 1.6 + 1) * 3, 19, 'rgba(220,232,255,0.6)', 'center', 700);
}
export function drawBookStack(ctx, x, y) {
  const cols = ['#a63d40', '#2e6e6a', '#c9862b'];
  cols.forEach((c, i) => {
    ctx.save(); ctx.translate(x, y - i * 17); ctx.rotate((i - 1) * 0.05);
    roundRect(ctx, -42 + i * 4, -15, 84 - i * 8, 16, 3); ctx.fillStyle = c; ctx.fill();
    ctx.fillStyle = '#f2ecd8'; ctx.fillRect(-38 + i * 4, -12, 72 - i * 8, 9);
    ctx.fillStyle = c; ctx.fillRect(-42 + i * 4, -15, 9, 16);
    ctx.restore();
  });
  // candle on top
  glow(ctx, x + 6, y - 74, 52, '#ffd98a', 0.55);
  ctx.fillStyle = '#f7efda'; roundRect(ctx, x, y - 66, 13, 24, 3); ctx.fill();
  ctx.fillStyle = '#ffb84e';
  ctx.beginPath(); ctx.ellipse(x + 6.5, y - 72, 4.4, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(x + 6.5, y - 70, 2, 4.4, 0, 0, Math.PI * 2); ctx.fill();
}
