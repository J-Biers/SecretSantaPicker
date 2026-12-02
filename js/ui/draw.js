import { h, download, downloadBlob, confirmDialog, promptDialog } from '../dom.js';
import { memberSummary, resultsToPng } from '../resultsImage.js';
import { generate } from '../matcher.js';
import { exportResults } from '../state.js';
import { buildAssignments, send } from '../email.js';

let revealed = false;
let armed = false; // first click on Reveal arms the button; second click confirms
let armTimer = null;

function disarm() { armed = false; clearTimeout(armTimer); }

export function renderDraw(root, ctx) {
  const { state } = ctx;
  const name = (id) => state.participants.find((p) => p.id === id)?.name ?? '?';
  const has = !!state.result;

  const run = () => {
    disarm();
    const r = generate(state);
    if (!r.ok) { state.result = null; revealed = false; ctx.commit(); ctx.rerender(); return ctx.toast(r.error, true); }
    state.result = r.result; revealed = false; ctx.commit(); ctx.rerender();
  };

  const status = h('div', { class: 'status', role: 'status' });
  const setStatus = (msg, kind = '') => { status.className = `status ${kind}`; status.textContent = msg; };

  const doSend = async () => {
    const { assignments, skipped } = buildAssignments(state);
    if (!assignments.length) return setStatus('Nobody has an email address.', 'bad');
    const n = assignments.reduce((s, a) => s + a.to.length, 0);
    if (!(await confirmDialog(`Send ${n} email(s)? This tells each person who they are buying for.`, { title: 'Send emails?', okLabel: 'Send' }))) return;
    setStatus('Sending…');
    try {
      const res = await send(state, { assignments });
      let msg = `Sent ${res.sent.length} email(s).`;
      if (res.failed.length) msg += ` Failed: ${res.failed.map((f) => f.to).join(', ')}.`;
      if (skipped.length) msg += ` No email on file for: ${[...new Set(skipped)].join(', ')} — tell them in person!`;
      setStatus(msg, res.failed.length ? 'bad' : 'good');
    } catch (e) { setStatus(e.message, 'bad'); }
  };

  const preview = () => {
    const ev = state.settings;
    const dlg = h('dialog', { class: 'modal' },
      h('h3', {}, 'Email preview'),
      h('div', { class: 'email-preview' },
        h('h4', {}, `❄️ ${ev.eventName || 'Secret Santa'} ❄️`),
        h('p', {}, 'Hi Alex!'), h('p', {}, 'You are buying a gift for:'),
        h('p', { class: 'big' }, '🎁 Sample Giftee 🎁'),
        h('p', {}, 'Wish list: ', h('a', { href: '#' }, 'Sample Giftee’s wish list')),
        ev.budget ? h('p', {}, `Budget: ${ev.budget}`) : null,
        ev.exchangeDate ? h('p', {}, `Exchange date: ${ev.exchangeDate}`) : null,
        h('p', {}, 'Shh — keep it a secret! 🤫')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'ghost', onclick: async () => {
          const to = await promptDialog('Send a sample email to which address?', { title: 'Test email', type: 'email', okLabel: 'Send test', placeholder: 'you@example.com' }); if (!to) return;
          try { await send(state, { assignments: [{ giver: 'Sample Giver', isGroup: false, to: [{ name: 'You', email: to }], receiver: 'Sample Giftee', receiverIsGroup: false, wishlists: [{ name: 'Sample Giftee', url: 'https://example.com' }] }] }); ctx.toast('Test email sent.'); }
          catch (e) { ctx.toast(e.message, true); }
        } }, 'Send test to me'),
        h('button', { class: 'primary', onclick: () => { dlg.close(); dlg.remove(); } }, 'Close')));
    document.body.append(dlg); dlg.showModal();
  };

  const results = h('div', { class: 'card inner' });
  if (has) {
    if (!revealed) {
      results.append(h('p', { class: 'ready' }, `✓ Matches ready for ${state.result.length} participants — hidden so you don’t spoil your own surprise.`));
    } else {
      const cell = (id) => {
        const p = state.participants.find((x) => x.id === id);
        const sum = memberSummary(p);
        return h('td', {}, h('div', {}, p?.name ?? '?'), sum ? h('div', { class: 'muted small' }, sum) : null);
      };
      results.append(
        h('table', { class: 'results' }, h('tbody', {}, state.result.map((m) =>
          h('tr', {}, cell(m.giverId), h('td', { class: 'arrow' }, '🎁 →'), cell(m.receiverId))))),
        h('div', { class: 'btn-row' }, h('button', { class: 'ghost', onclick: async () => {
          try { downloadBlob(`secret-santa-${new Date().getFullYear()}-matches.png`, await resultsToPng(state)); }
          catch (e) { ctx.toast(e.message, true); }
        } }, '🖼 Download as image')));
    }
  }

  root.append(
    h('div', { class: 'card' },
      h('h2', {}, '4 · Draw'),
      h('p', { class: 'muted' }, `${state.participants.length} participants. Rules: knows grid${state.options.noReciprocal ? ', no reciprocal' : ''}${state.options.singleChain ? ', single chain' : ''}${state.options.avoidLastYear && state.lastYear.length ? ', avoid last year' : ''}${state.exclusions.length ? `, ${state.exclusions.length} exclusion(s)` : ''}.`),
      h('div', { class: 'btn-row' },
        h('button', { class: 'primary big', onclick: run }, has ? '🔄 Regenerate' : '🎲 Generate matches'),
        has ? h('button', { class: armed ? 'primary' : 'ghost', onclick: () => {
          if (revealed) { revealed = false; return ctx.rerender(); }
          if (!armed) {
            armed = true;
            armTimer = setTimeout(() => { armed = false; ctx.rerender(); }, 5000);
            return ctx.rerender();
          }
          disarm(); revealed = true; ctx.rerender();
        } }, revealed ? 'Hide results' : armed ? '⚠ Click again — you’ll see your own match!' : '👀 Reveal all') : null)),
    results,
    has ? h('div', { class: 'card inner' },
      h('h3', {}, 'Share the results'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'ghost', onclick: preview }, 'Preview email'),
        h('button', { class: 'primary', onclick: doSend }, '✉ Send emails'),
        h('button', { class: 'ghost', onclick: () => download(`secret-santa-${new Date().getFullYear()}-results.json`, exportResults(state)) }, 'Download results (for next year)')),
      status) : null);
}
