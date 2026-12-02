import { h } from '../dom.js';
import { pairKey, setKnows } from '../state.js';

export function renderKnows(root, ctx) {
  const { state } = ctx;
  const ps = state.participants;
  if (ps.length < 2) { root.append(h('div', { class: 'card' }, h('h2', {}, '2 · Who knows whom?'), h('p', { class: 'muted' }, 'Add at least two participants first.'))); return; }

  const knows = new Set(state.knows);
  const count = (id) => ps.filter((o) => o.id !== id && knows.has(pairKey(id, o.id))).length;

  const table = h('table', { class: 'grid' });
  table.append(h('thead', {}, h('tr', {}, h('th', { class: 'corner' }, ''),
    ps.map((p) => h('th', { class: 'colhead' }, h('span', {}, p.name))), h('th', {}, '#'))));
  const tbody = h('tbody');
  ps.forEach((r) => {
    tbody.append(h('tr', {}, h('th', { class: 'rowhead' }, r.name),
      ps.map((c) => {
        if (r.id === c.id) return h('td', { class: 'self' }, '—');
        return h('td', {}, h('input', { type: 'checkbox', 'aria-label': `${r.name} knows ${c.name}`, checked: knows.has(pairKey(r.id, c.id)),
          onchange: (e) => {
            setKnows(state, r.id, c.id, e.target.checked);
            ctx.commit(); ctx.rerender();
          } }));
      }),
      h('td', { class: 'count' }, count(r.id))));
  });
  table.append(tbody);

  const fillAll = (on) => {
    state.knows = [];
    if (on) for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) state.knows.push(pairKey(ps[i].id, ps[j].id));
    state.result = null; ctx.commit(); ctx.rerender();
  };

  // quick-fill circle
  const picks = new Set();
  const circle = h('div', { class: 'chips' }, ps.map((p) =>
    h('label', { class: 'chip' }, h('input', { type: 'checkbox', onchange: (e) => (e.target.checked ? picks.add(p.id) : picks.delete(p.id)) }), p.name)));

  root.append(
    h('div', { class: 'card' },
      h('h2', {}, '2 · Who knows whom?'),
      h('p', { class: 'muted' }, 'A checked box means two people know each other, so they may be matched. Ticking a box ticks its mirror too. Matches only happen between people who know each other.'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'ghost', onclick: () => fillAll(true) }, 'Everyone knows everyone'),
        h('button', { class: 'ghost', onclick: () => fillAll(false) }, 'Clear all')),
      h('div', { class: 'grid-wrap' }, table)),
    h('div', { class: 'card inner' },
      h('h3', {}, 'Quick-fill a circle'),
      h('p', { class: 'muted' }, 'Pick everyone in a circle (e.g. “Mom’s side”) and tick every pair among them. A partner who only knows part of the family joins just the circles they belong to — then fix any single exception in the grid.'),
      circle,
      h('div', { class: 'btn-row' },
        h('button', { class: 'primary', onclick: () => {
          const ids = [...picks];
          if (ids.length < 2) return ctx.toast('Pick at least two people.');
          for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) setKnows(state, ids[i], ids[j], true);
          state.result = null; ctx.commit(); ctx.rerender();
        } }, 'Mark these people as knowing each other'))));
}
