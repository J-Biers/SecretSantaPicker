export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function download(filename, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function pickFile() {
  return new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept: '.json,application/json' });
    inp.addEventListener('change', async () => resolve(inp.files[0] ? await inp.files[0].text() : null));
    inp.click();
  });
}

function modal(title, bodyNodes, buildButtons) {
  return new Promise((resolve) => {
    let result = null;
    const dlg = h('dialog', { class: 'modal' }, h('h3', {}, title), ...bodyNodes);
    const finish = (v) => { result = v; dlg.close(); };
    dlg.append(h('div', { class: 'btn-row' }, ...buildButtons(finish)));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); }); // Esc resolves with null
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** In-app replacement for confirm(). Resolves true/false. */
export function confirmDialog(message, { title = 'Are you sure?', okLabel = 'Yes', danger = false } = {}) {
  return modal(title, [h('p', {}, message)], (finish) => [
    h('button', { class: 'primary', onclick: () => finish(true) }, okLabel),
    h('button', { class: 'ghost', autofocus: true, onclick: () => finish(false) }, 'Cancel'),
  ]).then((v) => v === true);
}

/** In-app replacement for prompt(). Resolves the trimmed string, or null if cancelled/empty. */
export function promptDialog(message, { title = 'Enter a value', type = 'text', okLabel = 'OK', placeholder = '' } = {}) {
  const input = h('input', { type, placeholder, required: true, autofocus: true });
  return modal(title, [h('p', {}, message), input], (finish) => {
    const ok = () => { if (input.checkValidity() && input.value.trim()) finish(input.value.trim()); else input.reportValidity(); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
    return [h('button', { class: 'primary', onclick: ok }, okLabel), h('button', { class: 'ghost', onclick: () => finish(null) }, 'Cancel')];
  });
}

export function downloadBlob(filename, blob) {
  const a = h('a', { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
