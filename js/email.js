// Builds the payload for the Apps Script endpoint and sends it.

export function buildAssignments(state) {
  const byId = new Map(state.participants.map((p) => [p.id, p]));
  const out = [];
  const skipped = [];
  for (const m of state.result || []) {
    const giver = byId.get(m.giverId);
    const rec = byId.get(m.receiverId);
    const recipients = giver.members.filter((x) => x.email && x.email.trim());
    giver.members.filter((x) => !x.email || !x.email.trim()).forEach((x) => skipped.push(x.name || giver.name));
    if (!recipients.length) continue;
    out.push({
      giver: giver.name,
      isGroup: giver.members.length > 1,
      to: recipients.map((x) => ({ name: x.name, email: x.email.trim() })),
      receiver: rec.name,
      receiverIsGroup: rec.members.length > 1,
      wishlists: rec.members.filter((x) => x.wishlistUrl && x.wishlistUrl.trim())
        .map((x) => ({ name: x.name, url: x.wishlistUrl.trim() })),
    });
  }
  return { assignments: out, skipped };
}

export function samplePayload(state, toEmail) {
  return {
    assignments: [{
      giver: 'Sample Giver', isGroup: false, to: [{ name: 'You', email: toEmail }],
      receiver: 'Sample Giftee', receiverIsGroup: false,
      wishlists: [{ name: 'Sample Giftee', url: 'https://example.com/wishlist' }],
    }],
  };
}

export async function send(state, payload) {
  const { scriptUrl, secret, eventName, budget, exchangeDate } = state.settings;
  if (!scriptUrl || !secret) throw new Error('Set the Apps Script URL and secret in Settings first.');
  // text/plain keeps this a "simple" request, so the browser skips the CORS preflight.
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret, event: { name: eventName, budget, date: exchangeDate }, ...payload }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Email service returned an error.');
  return data; // { ok, sent: [...], failed: [{to, error}] }
}
