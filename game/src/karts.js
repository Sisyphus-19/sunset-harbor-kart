// karts.js — drawing one kart (body, driver, wheels, flames) and item icons.
export const RIVALS = [
  { name: 'MIA', color: '#ff3d7f', suit: '#ffd23f' },
  { name: 'LEO', color: '#22c55e', suit: '#0ea5e9' },
  { name: 'ZOE', color: '#a855f7', suit: '#f8fafc' },
  { name: 'KAI', color: '#f97316', suit: '#1e3a8a' },
  { name: 'IVY', color: '#06b6d4', suit: '#be123c' },
  { name: 'MAX', color: '#eab308', suit: '#111827' },
  { name: 'NIA', color: '#ec4899', suit: '#14532d' },
];
export const PLAYER_LOOK = { name: 'YOU', color: '#2563eb', suit: '#ef4444' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

export function drawKart(ctx, cx, cy, w, look, opts = {}) {
  const h = w * 0.78;
  const lean = opts.lean || 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(lean * 0.06);
  // shadow
  ctx.fillStyle = 'rgba(10,6,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, h * 0.06, w * 0.52, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  // boost flames
  if (opts.boost) {
    for (const s of [-1, 1]) {
      const fl = w * (0.34 + 0.1 * Math.sin((opts.time || 0) * 40 + s));
      const grad = ctx.createLinearGradient(s * w * 0.22, 0, s * w * 0.22, fl);
      grad.addColorStop(0, '#fff7cc'); grad.addColorStop(0.45, '#ffb020'); grad.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s * w * 0.22 - w * 0.09, -h * 0.02);
      ctx.lineTo(s * w * 0.22 + w * 0.09, -h * 0.02);
      ctx.lineTo(s * w * 0.22, fl);
      ctx.closePath(); ctx.fill();
    }
  }
  // rear wheels
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#14141c';
    rr(ctx, s * w * 0.5 - w * 0.11, -h * 0.34, w * 0.22, h * 0.4, w * 0.06); ctx.fill();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath(); ctx.arc(s * w * 0.5, -h * 0.14, w * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14141c';
    rr(ctx, s * w * 0.34 - w * 0.07, -h * 0.52, w * 0.14, h * 0.26, w * 0.04); ctx.fill();
  }
  // body
  ctx.fillStyle = look.color;
  rr(ctx, -w * 0.42, -h * 0.52, w * 0.84, h * 0.5, w * 0.14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  rr(ctx, -w * 0.42, -h * 0.52, w * 0.84, h * 0.16, w * 0.08); ctx.fill();
  // rear wing
  ctx.fillStyle = '#111827';
  rr(ctx, -w * 0.46, -h * 0.78, w * 0.92, h * 0.13, w * 0.04); ctx.fill();
  ctx.fillRect(-w * 0.05, -h * 0.68, w * 0.1, h * 0.2);
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${Math.max(8, w * 0.11)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(look.name, 0, -h * 0.71);
  // exhausts
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#374151';
    ctx.beginPath(); ctx.arc(s * w * 0.22, -h * 0.1, w * 0.075, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b0b12';
    ctx.beginPath(); ctx.arc(s * w * 0.22, -h * 0.1, w * 0.045, 0, Math.PI * 2); ctx.fill();
  }
  // seat + driver
  ctx.fillStyle = '#1f2937';
  rr(ctx, -w * 0.24, -h * 0.72, w * 0.48, h * 0.34, w * 0.1); ctx.fill();
  ctx.fillStyle = look.suit;
  rr(ctx, -w * 0.19, -h * 0.86, w * 0.38, h * 0.34, w * 0.12); ctx.fill();
  // arms to wheel
  ctx.strokeStyle = look.suit; ctx.lineWidth = w * 0.09; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * w * 0.17, -h * 0.78); ctx.lineTo(s * w * 0.24, -h * 0.6); ctx.stroke();
  }
  // helmet
  ctx.fillStyle = look.color;
  ctx.beginPath(); ctx.arc(0, -h * 0.98, w * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, -h * 0.98, w * 0.21, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
  ctx.fillStyle = '#0f172a';
  rr(ctx, -w * 0.17, -h * 1.04, w * 0.34, h * 0.11, w * 0.05); ctx.fill();
  ctx.restore();
}

export function drawItemBox(ctx, cx, cy, w, time) {
  const bob = Math.sin(time * 3 + cx * 0.01) * w * 0.08;
  ctx.save(); ctx.translate(cx, cy + bob);
  ctx.fillStyle = 'rgba(255,210,63,0.3)';
  ctx.beginPath(); ctx.arc(0, 0, w * 0.85, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
  grad.addColorStop(0, '#7dd3fc'); grad.addColorStop(0.5, '#e879f9'); grad.addColorStop(1, '#facc15');
  ctx.fillStyle = grad;
  rr(ctx, -w / 2, -w / 2, w, w, w * 0.18); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, w * 0.07); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${w * 0.72}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, w * 0.04);
  ctx.restore();
}

export const ITEMS = [
  { id: 'turbo', icon: '🚀', label: 'TURBO' },
  { id: 'star', icon: '⭐', label: 'STAR' },
  { id: 'shield', icon: '🛡', label: 'SHIELD' },
  { id: 'banana', icon: '🍌', label: 'BANANA' },
];

export function drawBanana(ctx, cx, cy, w) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.font = `${w}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🍌', 0, 0);
  ctx.restore();
}
