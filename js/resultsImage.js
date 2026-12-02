// Renders the revealed matches to a PNG using a plain <canvas> (no dependencies).

export const MAX_MEMBERS_SHOWN = 3;

/** "Anna, Bob, Cara +2 more" for groups; null for individuals. */
export function memberSummary(p) {
  if (!p || p.members.length < 2) return null;
  const names = p.members.map((m) => m.name);
  const shown = names.slice(0, MAX_MEMBERS_SHOWN).join(', ');
  const more = names.length - MAX_MEMBERS_SHOWN;
  return more > 0 ? `${shown} +${more} more` : shown;
}

function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text + '…';
}

export async function resultsToPng(state) {
  try { await Promise.all([document.fonts.load("700 32px 'Mountains of Christmas'"), document.fonts.load("700 18px 'Nunito'")]); } catch { /* fall back to system fonts */ }
  const byId = new Map(state.participants.map((p) => [p.id, p]));
  const rows = state.result.map((m) => ({ g: byId.get(m.giverId), r: byId.get(m.receiverId) }));
  const ev = state.settings;

  const W = 900, PAD = 40, HEAD = ev.budget || ev.exchangeDate ? 125 : 95, FOOT = 60, S = 2;
  // one uniform row height keeps the list tidy; taller only when any group shows member names
  const anyGroup = rows.some((r) => memberSummary(r.g) || memberSummary(r.r));
  const rowH = () => (anyGroup ? 68 : 50);
  const H = HEAD + rows.reduce((s, r) => s + rowH(r), 0) + FOOT;

  const canvas = document.createElement('canvas');
  canvas.width = W * S; canvas.height = H * S;
  const c = canvas.getContext('2d');
  c.scale(S, S);

  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#a9d4f5'); bg.addColorStop(0.5, '#d6ecfc'); bg.addColorStop(1, '#ffffff');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // a few deterministic snowflakes
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 45; i++) { c.beginPath(); c.arc((i * 211) % W, (i * 97) % H, 1.5 + (i % 4), 0, 7); c.fill(); }

  c.textAlign = 'center';
  c.fillStyle = '#c0392b'; c.font = "700 38px 'Mountains of Christmas', Georgia, serif";
  c.fillText(fit(c, `❄️ ${ev.eventName || 'Secret Santa'} ❄️`, W - 2 * PAD), W / 2, 56);
  const sub = [ev.budget && `Budget: ${ev.budget}`, ev.exchangeDate].filter(Boolean).join('  ·  ');
  c.fillStyle = '#17324d'; c.font = "600 18px 'Nunito', system-ui, sans-serif";
  if (sub) c.fillText(fit(c, sub, W - 2 * PAD), W / 2, 90);

  const colW = 340, leftX = PAD + 24, rightX = W - PAD - 24 - colW;
  let y = HEAD;
  rows.forEach((row, i) => {
    const h = rowH(row);
    // opaque card so snowflakes don't show through the text; accent bar is clipped to the rounded corners
    c.save();
    c.beginPath(); c.roundRect(PAD, y + 3, W - 2 * PAD, h - 6, 12); c.clip();
    c.fillStyle = i % 2 ? '#f1f8ff' : '#ffffff'; c.fillRect(PAD, y + 3, W - 2 * PAD, h - 6);
    c.fillStyle = '#2e7d32'; c.fillRect(PAD, y + 3, 6, h - 6);
    c.restore();
    const draw = (p, x) => {
      c.textAlign = 'left';
      const sum = memberSummary(p);
      c.fillStyle = '#17324d'; c.font = "700 20px 'Nunito', system-ui, sans-serif";
      c.fillText(fit(c, p.name, colW), x, y + (sum ? 31 : h / 2 + 7));
      if (sum) { c.fillStyle = '#5b7690'; c.font = "400 14px 'Nunito', system-ui, sans-serif"; c.fillText(fit(c, sum, colW), x, y + 51); }
    };
    draw(row.g, leftX); draw(row.r, rightX);
    c.textAlign = 'center'; c.fillStyle = '#c0392b'; c.font = "700 20px 'Nunito', system-ui, sans-serif";
    c.fillText('🎁 →', W / 2, y + h / 2 + 7);
    y += h;
  });

  c.textAlign = 'center'; c.fillStyle = '#2e7d32'; c.font = "700 16px 'Nunito', system-ui, sans-serif";
  c.fillText('Shh — keep it a secret! 🤫', W / 2, H - 22);

  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not create image.'))), 'image/png'));
}
