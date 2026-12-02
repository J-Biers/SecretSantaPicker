import { h, confirmDialog } from '../dom.js';
import { uid } from '../state.js';

export function renderParticipants(root, ctx) {
  const { state } = ctx;
  const draft = { name: '', members: [{ name: '', email: '', wishlistUrl: '' }], group: false };

  const list = h('div', { class: 'plist' });
  const drawList = () => {
    list.replaceChildren();
    if (!state.participants.length) list.append(h('p', { class: 'muted' }, 'No participants yet — add some below. ❄️'));
    state.participants.forEach((p, i) => {
      list.append(h('div', { class: 'pcard' },
        h('div', { class: 'pmain' },
          h('strong', {}, p.name), ' ',
          p.members.length > 1 ? h('span', { class: 'badge green' }, `group · ${p.members.length}`) : null,
          h('div', { class: 'muted small' },
            p.members.map((m) => [m.name, m.email && `✉ ${m.email}`, m.wishlistUrl && '🎁 list'].filter(Boolean).join(' · ')).join('  |  '))),
        h('div', { class: 'row-actions' },
          h('button', { class: 'icon', title: 'Move up', disabled: i === 0, onclick: () => move(i, -1) }, '↑'),
          h('button', { class: 'icon', title: 'Move down', disabled: i === state.participants.length - 1, onclick: () => move(i, 1) }, '↓'),
          h('button', { class: 'icon', title: 'Edit', onclick: () => edit(p) }, '✎'),
          h('button', { class: 'icon danger', title: 'Remove', onclick: () => remove(p) }, '✕'))));
    });
  };
  const move = (i, d) => {
    const a = state.participants; [a[i], a[i + d]] = [a[i + d], a[i]];
    state.result = null; ctx.commit(); ctx.rerender();
  };
  const remove = async (p) => {
    if (!(await confirmDialog(`Remove ${p.name}? Their connections and any current matches are cleared too.`, { title: 'Remove participant', okLabel: 'Remove', danger: true }))) return;
    state.participants = state.participants.filter((x) => x.id !== p.id);
    ctx.commit(); ctx.rerender();
  };

  // ---- add / edit form
  let editing = null;
  const form = h('form', { class: 'card inner' });
  const memberRows = h('div');
  const drawForm = () => {
    form.replaceChildren();
    memberRows.replaceChildren();
    draft.members.forEach((m, i) => {
      memberRows.append(h('div', { class: 'member-row' },
        h('input', { placeholder: draft.group ? 'Member name' : 'Name', value: m.name, required: !draft.group, oninput: (e) => { m.name = e.target.value; } }),
        h('input', { type: 'email', placeholder: 'Email (optional)', value: m.email, oninput: (e) => { m.email = e.target.value; } }),
        h('input', { type: 'url', placeholder: 'Wish-list link (optional)', value: m.wishlistUrl, oninput: (e) => { m.wishlistUrl = e.target.value; } }),
        draft.group && draft.members.length > 1
          ? h('button', { type: 'button', class: 'icon danger', onclick: () => { draft.members.splice(i, 1); drawForm(); } }, '✕') : null));
    });
    form.append(
      h('h3', {}, editing ? `Editing ${editing.name}` : 'Add a participant'),
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: draft.group, onchange: (e) => {
          draft.group = e.target.checked;
          if (!draft.group) draft.members = draft.members.slice(0, 1);
          drawForm();
        } }), ' This is a group (household / couple — gives and receives one gift together)'),
      draft.group ? h('input', { placeholder: 'Group name (e.g. The Smiths)', value: draft.name, required: true, oninput: (e) => { draft.name = e.target.value; } }) : null,
      memberRows,
      h('div', { class: 'btn-row' },
        draft.group ? h('button', { type: 'button', class: 'ghost', onclick: () => { draft.members.push({ name: '', email: '', wishlistUrl: '' }); drawForm(); } }, '+ Add member') : null,
        h('button', { class: 'primary', type: 'submit' }, editing ? 'Save changes' : 'Add'),
        editing ? h('button', { type: 'button', class: 'ghost', onclick: () => { editing = null; reset(); drawForm(); } }, 'Cancel') : null));
  };
  const reset = () => { draft.name = ''; draft.group = false; draft.members = [{ name: '', email: '', wishlistUrl: '' }]; };
  const edit = (p) => {
    editing = p; draft.group = p.members.length > 1; draft.name = p.name;
    draft.members = p.members.map((m) => ({ ...m })); drawForm(); form.scrollIntoView({ behavior: 'smooth' });
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const members = draft.members.map((m) => ({ name: m.name.trim(), email: m.email.trim(), wishlistUrl: m.wishlistUrl.trim() })).filter((m) => m.name);
    const name = draft.group ? draft.name.trim() : members[0]?.name;
    if (!name || !members.length) return ctx.toast('Please enter a name.');
    if (state.participants.some((p) => p.name.toLowerCase() === name.toLowerCase() && p !== editing))
      return ctx.toast(`There is already a participant named "${name}".`);
    if (editing) { editing.name = name; editing.members = members; }
    else { state.participants.push({ id: uid(), name, members }); }
    state.result = null;
    editing = null; reset(); ctx.commit(); ctx.rerender();
  });

  drawList(); drawForm();
  root.append(
    h('div', { class: 'card' },
      h('h2', {}, '1 · Who’s playing?'),
      h('p', { class: 'muted' }, 'Add each person — or a group that acts as one participant (it gives one gift and receives one gift).'),
      list),
    form);
}
