// render.js — sunset sky, pseudo-3D road, karts, items and the race HUD.
import { SEG_LEN, RUMBLE, DRAW_DIST, PLAYER_Z, CAM_H, ROAD_W, project, clamp, fmtTime, TOTAL_LAPS } from './track.js';
import { drawKart, drawItemBox, drawBanana, PLAYER_LOOK } from './karts.js';

export const W = 1280;
export const H = 720;

function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function drawSky(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, '#2b1055');
  grad.addColorStop(0.42, '#7597de');
  grad.addColorStop(0.68, '#ff7e5f');
  grad.addColorStop(1, '#feb47b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // huge low sun
  const sunX = W * 0.5 - state.skyOffset * 0.4;
  const sunY = H * 0.46;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 340);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.35, 'rgba(255,170,80,0.55)');
  glow.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H * 0.7);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 92, 0, Math.PI * 2); ctx.fill();
  // harbor skyline + lighthouse silhouette
  ctx.fillStyle = '#3b1d5e';
  const base = H * 0.585;
  const off = ((-state.hillOffset * 0.6) % 320 + 320) % 320;
  for (let i = -1; i < 6; i++) {
    const x = i * 320 - off;
    ctx.fillRect(x + 20, base - 90, 70, 90);
    ctx.fillRect(x + 105, base - 140, 54, 140);
    ctx.fillRect(x + 175, base - 70, 96, 70);
    // crane
    ctx.fillRect(x + 250, base - 120, 10, 120);
    ctx.fillRect(x + 210, base - 124, 110, 9);
    ctx.fillRect(x + 300, base - 115, 4, 42);
  }
  // lit windows
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 90; i++) {
    const x = ((i * 173 - state.hillOffset * 0.6) % W + W) % W;
    const y = base - 20 - ((i * 37) % 105);
    if ((i * 7) % 3) ctx.fillRect(x, y, 6, 8);
  }
  // sea band
  ctx.fillStyle = '#274b8f';
  ctx.fillRect(0, base, W, H * 0.045);
  ctx.fillStyle = 'rgba(255,190,110,0.65)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 211 - state.time * 30) % W + W) % W;
    ctx.fillRect(x, base + 6 + (i % 4) * 7, 44, 3);
  }
}

function drawPalm(ctx, x, y, s) {
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = Math.max(2, s * 0.05); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 0.12, y - s * 0.55, x + s * 0.28, y - s * 0.92); ctx.stroke();
  ctx.strokeStyle = '#16a34a'; ctx.lineWidth = Math.max(2, s * 0.045);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.08 + i * 0.17);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.28, y - s * 0.92);
    ctx.quadraticCurveTo(x + s * 0.28 + Math.cos(a) * s * 0.42, y - s * 0.92 - Math.sin(a) * s * 0.34,
      x + s * 0.28 + Math.cos(a) * s * 0.62, y - s * 0.92 - Math.sin(a) * s * 0.34 + s * 0.24);
    ctx.stroke();
  }
}

function drawSprite(ctx, spr, seg, scale, destX, destY) {
  const s = seg.p1.screen.w * 0.62;
  if (s < 4) return;
  if (spr.kind === 'palm') drawPalm(ctx, destX, destY, s);
  else if (spr.kind === 'lamp') {
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = Math.max(2, s * 0.035);
    ctx.beginPath(); ctx.moveTo(destX, destY); ctx.lineTo(destX, destY - s * 0.95); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(destX, destY - s * 0.98, Math.max(2.5, s * 0.07), 0, Math.PI * 2); ctx.fill();
  } else if (spr.kind === 'board') {
    const bw = s * 1.15, bh = s * 0.52;
    ctx.fillStyle = '#111827';
    ctx.fillRect(destX - s * 0.03, destY - bh, s * 0.06, bh);
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath(); ctx.roundRect(destX - bw / 2, destY - bh - s * 0.34, bw, bh, 8); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(2, s * 0.03); ctx.stroke();
    ctx.fillStyle = '#fff7cc';
    ctx.font = `900 ${Math.max(9, s * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(spr.label, destX, destY - bh - s * 0.34 + bh / 2);
  }
}

const ROAD_COLORS = [
  { road: '#4b4f5e', grass: '#1c9a5f', rumble: '#f8fafc', lane: '#fde68a' },
  { road: '#434756', grass: '#1a8f57', rumble: '#ef4444', lane: null },
];

export function renderRace(ctx, state) {
  drawSky(ctx, state);
  ctx.fillStyle = '#1a8f57';
  ctx.fillRect(0, H * 0.6, W, H * 0.4);
  const track = state.track;
  const baseSeg = track.segments[Math.floor(state.position / SEG_LEN) % track.segments.length];
  const basePct = (state.position % SEG_LEN) / SEG_LEN;
  const playerSeg = track.segments[Math.floor((state.position + PLAYER_Z) / SEG_LEN) % track.segments.length];
  const playerPct = ((state.position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  let maxY = H;
  let x = 0;
  let dx = -(baseSeg.curve * basePct);

  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.segments.length];
    const looped = seg.index < baseSeg.index;
    const fog = Math.pow(n / DRAW_DIST, 1.6);
    seg.looped = looped;
    seg.fog = fog;
    seg.clip = maxY;
    project(seg.p1, state.playerX * ROAD_W - x, playerY + CAM_H, state.position - (looped ? track.trackLength : 0), W, H);
    project(seg.p2, state.playerX * ROAD_W - x - dx, playerY + CAM_H, state.position - (looped ? track.trackLength : 0), W, H);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAM_H || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawn.push(seg);
    const c = ROAD_COLORS[seg.color];
    const x1 = seg.p1.screen.x, y1 = seg.p1.screen.y, w1 = seg.p1.screen.w;
    const x2 = seg.p2.screen.x, y2 = seg.p2.screen.y, w2 = seg.p2.screen.w;
    // grass
    ctx.fillStyle = c.grass;
    ctx.fillRect(0, y2, W, y1 - y2);
    const r1 = w1 / 7, r2 = w2 / 7;
    poly(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, c.rumble);
    poly(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, c.rumble);
    // checkered start/finish strip on segment 2
    if (seg.index === 2 || seg.index === 3) {
      const cols = 8;
      for (let i = 0; i < cols; i++) {
        const fx1 = x1 - w1 + (2 * w1 * i) / cols, fx2 = x1 - w1 + (2 * w1 * (i + 1)) / cols;
        const gx1 = x2 - w2 + (2 * w2 * i) / cols, gx2 = x2 - w2 + (2 * w2 * (i + 1)) / cols;
        poly(ctx, fx1, y1, fx2, y1, gx2, y2, gx1, y2, (i + seg.index) % 2 ? '#111827' : '#ffffff');
      }
    } else {
      poly(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, c.road);
      if (c.lane) {
        const l1 = w1 / 36, l2 = w2 / 36;
        for (const laneX of [-0.34, 0.34]) {
          poly(ctx, x1 + w1 * laneX - l1, y1, x1 + w1 * laneX + l1, y1,
            x2 + w2 * laneX + l2, y2, x2 + w2 * laneX - l2, y2, c.lane);
        }
      }
    }
    // boost pad
    for (const pad of state.track.boostPads) {
      if (pad.seg === seg.index) {
        const px1 = x1 + w1 * pad.offset, px2 = x2 + w2 * pad.offset;
        poly(ctx, px1 - w1 * 0.2, y1, px1 + w1 * 0.2, y1, px2 + w2 * 0.2, y2, px2 - w2 * 0.2, y2, '#22d3ee');
        poly(ctx, px1 - w1 * 0.1, y1, px1 + w1 * 0.1, y1, px2 + w2 * 0.1, y2, px2 - w2 * 0.1, y2, '#fef08a');
      }
    }
    if (fog > 0.02) {
      ctx.fillStyle = `rgba(255,150,110,${fog * 0.55})`;
      ctx.fillRect(0, y2, W, y1 - y2);
    }
    maxY = y1;
  }

  // sprites, items and rival karts, far to near
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    for (const spr of seg.sprites) {
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * spr.offset * ROAD_W * (W / 2);
      drawSprite(ctx, spr, seg, scale, destX, seg.p1.screen.y);
    }
    for (const box of state.track.itemRows) {
      if (box.seg === seg.index && box.taken <= 0) {
        const scale = seg.p1.screen.scale;
        const destX = seg.p1.screen.x + scale * box.offset * ROAD_W * (W / 2);
        const size = clamp(seg.p1.screen.w * 0.3, 3, 170);
        if (size > 6) drawItemBox(ctx, destX, seg.p1.screen.y - size * 0.75, size, state.time);
      }
    }
    for (const b of state.track.bananaRows) {
      if (b.seg === seg.index && b.taken <= 0) {
        const scale = seg.p1.screen.scale;
        const destX = seg.p1.screen.x + scale * b.offset * ROAD_W * (W / 2);
        const size = clamp(seg.p1.screen.w * 0.22, 3, 100);
        if (size > 7) drawBanana(ctx, destX, seg.p1.screen.y - size * 0.3, size);
      }
    }
    for (const car of seg.cars) {
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * car.offset * ROAD_W * (W / 2);
      const destY = seg.p1.screen.y;
      const kw = clamp(seg.p1.screen.w * 0.52, 4, 380);
      if (kw > 9 && destY > H * 0.3) {
        drawKart(ctx, destX, destY, kw, car.look, { boost: car.boosting, time: state.time, lean: car.lean });
        if (kw > 90) {
          ctx.fillStyle = 'rgba(10,8,30,0.72)';
          ctx.beginPath(); ctx.roundRect(destX - 44, destY - kw * 1.02, 88, 30, 15); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = '900 19px system-ui, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${car.place} ${car.look.name}`, destX, destY - kw * 1.02 + 16);
        }
      }
    }
  }

  // the player's own big kart
  const bounce = state.speed > 0 ? Math.sin(state.time * 26) * (state.speed / state.maxSpeed) * 4 : 0;
  const spin = state.spinT > 0 ? Math.sin(state.spinT * 18) * 0.5 : 0;
  if (state.starT > 0) {
    ctx.fillStyle = `hsla(${(state.time * 360) % 360}, 95%, 65%, 0.35)`;
    ctx.beginPath(); ctx.arc(W / 2, H - 150, 190, 0, Math.PI * 2); ctx.fill();
  }
  drawKart(ctx, W / 2, H - 34 + bounce, 360, PLAYER_LOOK, {
    boost: state.boostT > 0, time: state.time, lean: state.steer + spin,
  });
  if (state.shieldT > 0) {
    ctx.strokeStyle = 'rgba(125,211,252,0.9)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(W / 2, H - 165, 185, 0, Math.PI * 2); ctx.stroke();
  }
  // speed lines while boosting
  if (state.boostT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + state.time * 2;
      const r1 = 300 + ((i * 67 + state.time * 900) % 260);
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(W / 2 + Math.cos(a) * (r1 + 70), H / 2 + Math.sin(a) * (r1 + 70) * 0.62);
      ctx.stroke();
    }
  }
}

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(34, h / 2)); ctx.fill();
}

export function renderHud(ctx, state) {
  ctx.textBaseline = 'middle';
  // position, huge
  pill(ctx, 26, 24, 238, 96, 'rgba(12,8,38,0.78)');
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(26, 24, 238, 96, 48); ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 64px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${state.place}`, 52, 74);
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`/ 8`, 118, 82);
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('POSITION', 166, 52);
  // lap + time
  pill(ctx, W - 330, 24, 304, 96, 'rgba(12,8,38,0.78)');
  ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(W - 330, 24, 304, 96, 48); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(state.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, W - 178, 58);
  ctx.font = '800 26px system-ui, sans-serif'; ctx.fillStyle = '#bae6fd';
  ctx.fillText(fmtTime(state.raceTime), W - 178, 96);
  // item slot
  pill(ctx, W - 196, H - 196, 160, 160, 'rgba(12,8,38,0.8)');
  ctx.strokeStyle = state.item ? '#ffd23f' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(W - 196, H - 196, 160, 160, 34); ctx.stroke();
  ctx.textAlign = 'center';
  if (state.item) {
    ctx.font = '76px system-ui, sans-serif';
    ctx.fillText(state.item.icon, W - 116, H - 128);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(state.item.label, W - 116, H - 62);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '900 62px system-ui, sans-serif';
    ctx.fillText('?', W - 116, H - 122);
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('ITEM BOX', W - 116, H - 62);
  }
  // speed
  pill(ctx, 26, H - 118, 230, 92, 'rgba(12,8,38,0.78)');
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(`${Math.round((state.speed / state.maxSpeed) * 148)}`, 116, H - 74);
  ctx.font = '800 22px system-ui, sans-serif'; ctx.fillStyle = '#bae6fd';
  ctx.fillText('km/h', 204, H - 62);
  // standings mini list
  if (state.mode === 'race' || state.mode === 'countdown') {
    pill(ctx, 26, 140, 196, 34 + state.standings.length * 30, 'rgba(12,8,38,0.62)');
    ctx.textAlign = 'left'; ctx.font = '800 21px system-ui, sans-serif';
    state.standings.forEach((s, i) => {
      ctx.fillStyle = s.you ? '#ffd23f' : '#e0e7ff';
      ctx.fillText(`${i + 1}. ${s.name}`, 48, 168 + i * 30);
    });
  }
  if (state.message && state.time < state.messageUntil) {
    ctx.textAlign = 'center';
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(12,8,38,0.85)';
    ctx.strokeText(state.message, W / 2, 168);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(state.message, W / 2, 168);
  }
  // touch pedals hint on small screens is drawn by main when needed
  if (state.showTouch) {
    ctx.fillStyle = 'rgba(12,8,38,0.55)';
    for (const [x, label] of [[70, '◀'], [250, '▶'], [W - 330, 'GAS']]) {
      ctx.beginPath(); ctx.arc(x, H - 250, 62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, x, H - 248);
      ctx.fillStyle = 'rgba(12,8,38,0.55)';
    }
  }
}

export function renderTitle(ctx, state) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(43,16,85,0.9)';
  ctx.strokeText('SUNSET HARBOR', W / 2, 96);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('SUNSET HARBOR', W / 2, 96);
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.strokeText('KART GRAND PRIX', W / 2, 182);
  ctx.fillStyle = '#fff';
  ctx.fillText('KART GRAND PRIX', W / 2, 182);
  pill(ctx, W / 2 - 330, 238, 660, 54, 'rgba(12,8,38,0.78)');
  ctx.fillStyle = '#bae6fd'; ctx.font = '800 28px system-ui, sans-serif';
  ctx.fillText('3 LAPS · 8 KARTS · ITEM BOXES · CROSS FIRST!', W / 2, 266);
  const pulse = 1 + Math.sin(state.time * 5) * 0.04;
  ctx.save(); ctx.translate(W / 2, H - 108); ctx.scale(pulse, pulse);
  pill(ctx, -250, -42, 500, 84, '#ef4444');
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-250, -42, 500, 84, 42); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('▶  START RACE', 0, 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText('← → steer · ↑ gas · ↓ brake · SPACE use item', W / 2, H - 22);
}

export function renderCountdown(ctx, state) {
  const n = Math.ceil(state.countT);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // start lights
  pill(ctx, W / 2 - 150, 120, 300, 92, 'rgba(12,8,38,0.85)');
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = state.countT > 0 && n <= 3 - i ? '#ef4444' : '#374151';
    if (state.countT <= 0) ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(W / 2 - 88 + i * 88, 166, 34, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = '900 150px system-ui, sans-serif';
  ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(12,8,38,0.9)';
  const label = state.countT > 0 ? `${n}` : 'GO!';
  ctx.strokeText(label, W / 2, 330);
  ctx.fillStyle = state.countT > 0 ? '#fff' : '#4ade80';
  ctx.fillText(label, W / 2, 330);
}

export function renderFinish(ctx, state) {
  // checkered banner
  const cols = 16, cell = W / cols;
  for (let r = 0; r < 2; r++) for (let i = 0; i < cols; i++) {
    ctx.fillStyle = (i + r) % 2 ? '#111827' : '#fff';
    ctx.fillRect(i * cell, r * 34, cell, 34);
  }
  pill(ctx, W / 2 - 420, 110, 840, 430, 'rgba(12,8,38,0.88)');
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(W / 2 - 420, 110, 840, 430, 40); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const place = state.finalPlace;
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillStyle = place === 1 ? '#ffd23f' : '#fff';
  ctx.fillText(place === 1 ? '🏆 YOU WIN!' : `FINISH ${place}${['st', 'nd', 'rd'][place - 1] || 'th'}`, W / 2, 190);
  ctx.font = '800 34px system-ui, sans-serif'; ctx.fillStyle = '#bae6fd';
  ctx.fillText(`TIME ${fmtTime(state.raceTime)}   ·   BEST LAP ${fmtTime(state.bestLap)}`, W / 2, 262);
  ctx.textAlign = 'left'; ctx.font = '800 30px system-ui, sans-serif';
  state.standings.forEach((s, i) => {
    const x = W / 2 - 300 + (i >= 4 ? 330 : 0);
    const y = 322 + (i % 4) * 46;
    ctx.fillStyle = s.you ? '#ffd23f' : '#e0e7ff';
    ctx.fillText(`${i + 1}. ${s.name}`, x, y);
  });
  ctx.textAlign = 'center';
  pill(ctx, W / 2 - 220, 562, 440, 76, '#ef4444');
  ctx.fillStyle = '#fff'; ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('↻  RACE AGAIN', W / 2, 602);
  // confetti
  for (let i = 0; i < 90; i++) {
    const x = (i * 149 + state.time * (40 + (i % 5) * 18)) % W;
    const y = (i * 83 + state.time * (90 + (i % 7) * 22)) % H;
    ctx.fillStyle = ['#ffd23f', '#ff3d7f', '#22d3ee', '#4ade80', '#a855f7'][i % 5];
    ctx.save(); ctx.translate(x, y); ctx.rotate(state.time * 3 + i);
    ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  }
}
