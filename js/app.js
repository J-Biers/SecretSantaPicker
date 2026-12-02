import { h, download, pickFile, confirmDialog } from './dom.js';
import { load, save, prune, exportSetup, importSetup } from './state.js';
import { renderParticipants } from './ui/participants.js';
import { renderKnows } from './ui/knows.js';
import { renderRules } from './ui/rules.js';
import { renderDraw } from './ui/draw.js';

let state = load();
let tab = 0;

const TABS = [
  ['Participants', renderParticipants],
  ['Who knows whom', renderKnows],
  ['Rules', renderRules],
  ['Draw', renderDraw],
];

const ctx = {
  get state() { return state; },
  commit() { prune(state); save(state); },
  rerender: () => render(),
  toast(msg, bad) {
    const t = h('div', { class: `toast ${bad ? 'bad' : ''}`, role: 'alert' }, msg);
    document.getElementById('toasts').append(t);
    setTimeout(() => t.remove(), bad ? 7000 : 3500);
  },
};

function render() {
  const nav = document.getElementById('tabs');
  nav.replaceChildren(...TABS.map(([label], i) =>
    h('button', { class: `tab ${i === tab ? 'active' : ''}`, 'aria-current': i === tab ? 'page' : null, onclick: () => { tab = i; render(); } }, `${i + 1}. ${label}`)));
  const main = document.getElementById('view');
  const y = window.scrollY;
  main.replaceChildren();
  TABS[tab][1](main, ctx);
  window.scrollTo(0, y);
  const nxt = h('div', { class: 'btn-row footer-nav' },
    tab > 0 ? h('button', { class: 'ghost', onclick: () => { tab--; render(); window.scrollTo(0, 0); } }, '← Back') : null,
    tab < TABS.length - 1 ? h('button', { class: 'primary', onclick: () => { tab++; render(); window.scrollTo(0, 0); } }, 'Next →') : null);
  main.append(nxt);
}

function openSettings() {
  const s = state.settings;
  const dlg = h('dialog', { class: 'modal' },
    h('h3', {}, 'Email settings'),
    h('p', { class: 'muted small' }, 'Stored only in this browser. See apps-script/README.md for setup.'),
    h('label', { class: 'field' }, 'Apps Script web app URL', h('input', { value: s.scriptUrl, placeholder: 'https://script.google.com/macros/s/…/exec', oninput: (e) => { s.scriptUrl = e.target.value.trim(); } })),
    h('label', { class: 'field' }, 'Shared secret', h('input', { type: 'password', value: s.secret, autocomplete: 'off', oninput: (e) => { s.secret = e.target.value; } })),
    h('div', { class: 'btn-row' }, h('button', { class: 'primary', onclick: () => { save(state); dlg.close(); dlg.remove(); } }, 'Save')));
  document.body.append(dlg); dlg.showModal();
}

document.getElementById('btn-settings').addEventListener('click', openSettings);
document.getElementById('btn-export').addEventListener('click', () => download('secret-santa-setup.json', exportSetup(state)));
document.getElementById('btn-import').addEventListener('click', async () => {
  const text = await pickFile(); if (!text) return;
  try { state = importSetup(state, text); prune(state); save(state); render(); ctx.toast('Setup imported.'); } catch (e) { ctx.toast(`Import failed: ${e.message}`, true); }
});
document.getElementById('btn-reset').addEventListener('click', async () => {
  if (!(await confirmDialog('This clears all participants, rules and results. Your email settings are kept.', { title: 'Start over?', okLabel: 'Clear everything', danger: true }))) return;
  const { scriptUrl, secret } = state.settings;
  localStorage.removeItem('secret-santa-picker-v1');
  state = load(); state.settings.scriptUrl = scriptUrl; state.settings.secret = secret; save(state); tab = 0; render();
});

// snowflakes
const snow = document.getElementById('snow');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (let i = 0; i < 40; i++) {
    const f = h('span', { class: 'flake' }, '❄');
    f.style.cssText = `left:${Math.random() * 100}%;font-size:${8 + Math.random() * 16}px;animation-duration:${8 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;opacity:${0.4 + Math.random() * 0.5}`;
    snow.append(f);
  }
}

render();
