import { h, pickFile } from '../dom.js';
import { pairKey, parseResultsFile } from '../state.js';

export function renderRules(root, ctx) {
  const { state } = ctx;
  const ps = state.participants;
  const name = (id) => ps.find((p) => p.id === id)?.name ?? '?';
  const opt = (key, label, help) => h('label', { class: 'toggle' },
    h('input', { type: 'checkbox', checked: state.options[key], onchange: (e) => { state.options[key] = e.target.checked; ctx.commit(); ctx.rerender(); } }),
    h('span', {}, h('strong', {}, label), h('div', { class: 'muted small' }, help)));

  const a = h('select', {}, h('option', { value: '' }, 'Person A…'), ps.map((p) => h('option', { value: p.id }, p.name)));
  const b = h('select', {}, h('option', { value: '' }, 'Person B…'), ps.map((p) => h('option', { value: p.id }, p.name)));

  const setting = (key, label, type = 'text', ph = '') => h('label', { class: 'field' }, label,
    h('input', { type, placeholder: ph, value: state.settings[key], oninput: (e) => { state.settings[key] = e.target.value; ctx.commit(); } }));

  root.append(
    h('div', { class: 'card' },
      h('h2', {}, '3 · Rules'),
      h('p', { class: 'muted' }, 'The “who knows whom” grid is always enforced. Add more rules here.'),
      opt('noReciprocal', 'No reciprocal pairs', 'If A buys for B, B won’t buy for A.'),
      opt('singleChain', 'Single gift chain', 'Everyone is in one big loop (A→B→C→…→A) instead of possible small cycles.'),
      opt('avoidLastYear', 'Avoid last year’s matches', 'Nobody gets the same giftee as last year (needs last year’s results below).')),
    h('div', { class: 'card inner' },
      h('h3', {}, 'Custom exclusions'),
      h('p', { class: 'muted' }, 'Two people who should never be matched with each other (either direction).'),
      h('div', { class: 'btn-row' }, a, b, h('button', { class: 'primary', onclick: () => {
        if (!a.value || !b.value || a.value === b.value) return ctx.toast('Pick two different people.');
        const k = pairKey(a.value, b.value);
        if (!state.exclusions.includes(k)) state.exclusions.push(k);
        state.result = null; ctx.commit(); ctx.rerender();
      } }, 'Add exclusion')),
      h('div', { class: 'chips' }, state.exclusions.length ? state.exclusions.map((k) => {
        const [x, y] = k.split('|');
        return h('span', { class: 'chip removable' }, `${name(x)} ✕ ${name(y)}`,
          h('button', { class: 'icon', title: 'Remove', onclick: () => { state.exclusions = state.exclusions.filter((e) => e !== k); state.result = null; ctx.commit(); ctx.rerender(); } }, '×'));
      }) : h('span', { class: 'muted small' }, 'None.'))),
    h('div', { class: 'card inner' },
      h('h3', {}, 'Last year’s results'),
      h('p', { class: 'muted' }, `Import the results file you downloaded last year. ${state.lastYear.length ? `Loaded ${state.lastYear.length} matches.` : 'Nothing loaded.'}`),
      h('div', { class: 'btn-row' },
        h('button', { class: 'ghost', onclick: async () => {
          const text = await pickFile(); if (!text) return;
          try { state.lastYear = parseResultsFile(text); ctx.commit(); ctx.rerender(); ctx.toast('Last year’s results loaded.'); } catch (e) { ctx.toast(e.message); }
        } }, 'Import results file…'),
        state.lastYear.length ? h('button', { class: 'ghost', onclick: () => { state.lastYear = []; ctx.commit(); ctx.rerender(); } }, 'Clear') : null)),
    h('div', { class: 'card inner' },
      h('h3', {}, 'Event details (used in emails)'),
      setting('eventName', 'Event name'), setting('budget', 'Budget', 'text', 'e.g. $30'), setting('exchangeDate', 'Exchange date', 'text', 'e.g. Dec 24 at Grandma’s')));
}
