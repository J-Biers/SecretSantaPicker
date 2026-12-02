import { pairKey } from './matcher.js';
export { pairKey };

const KEY = 'secret-santa-picker-v1';

export const uid = () => Math.random().toString(36).slice(2, 10);

export function defaultState() {
  return {
    participants: [],
    knows: [],
    exclusions: [],
    lastYear: [],
    options: { noReciprocal: true, singleChain: false, avoidLastYear: true },
    result: null,
    settings: { scriptUrl: '', secret: '', eventName: 'Family Secret Santa', budget: '', exchangeDate: '' },
  };
}

function normalize(raw) {
  const d = defaultState();
  const s = { ...d, ...raw };
  s.options = { ...d.options, ...(raw?.options || {}) };
  s.settings = { ...d.settings, ...(raw?.settings || {}) };
  for (const k of ['participants', 'knows', 'exclusions', 'lastYear']) if (!Array.isArray(s[k])) s[k] = d[k];
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalize(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full/disabled */ }
}

/** Drop knows/exclusion/result entries that reference removed participants. */
export function prune(state) {
  const ids = new Set(state.participants.map((p) => p.id));
  const ok = (k) => k.split('|').every((i) => ids.has(i));
  state.knows = state.knows.filter(ok);
  state.exclusions = state.exclusions.filter(ok);
  if (state.result && !(state.result.length === ids.size && state.result.every((m) => ids.has(m.giverId) && ids.has(m.receiverId)))) {
    state.result = null;
  }
}

export function setKnows(state, a, b, on) {
  const k = pairKey(a, b);
  const has = state.knows.includes(k);
  if (on && !has) state.knows.push(k);
  if (!on && has) state.knows = state.knows.filter((x) => x !== k);
}

export function exportSetup(state) {
  const { settings, ...rest } = state;
  const { scriptUrl, secret, ...safe } = settings; // never export credentials
  return JSON.stringify({ app: 'secret-santa-picker', version: 1, ...rest, settings: safe }, null, 2);
}

export function exportResults(state) {
  const name = new Map(state.participants.map((p) => [p.id, p.name]));
  return JSON.stringify(
    { app: 'secret-santa-picker', kind: 'results', date: new Date().toISOString().slice(0, 10),
      matches: (state.result || []).map((m) => ({ giver: name.get(m.giverId), receiver: name.get(m.receiverId) })) },
    null, 2);
}

/** Accepts a setup file (replaces state, keeping local credentials) */
export function importSetup(state, text) {
  const data = JSON.parse(text);
  if (data.kind === 'results') throw new Error('That is a results file — import it under Rules → last year\'s results.');
  const next = normalize(data);
  next.settings.scriptUrl = state.settings.scriptUrl;
  next.settings.secret = state.settings.secret;
  return next;
}

export function parseResultsFile(text) {
  const data = JSON.parse(text);
  const list = data.matches || data.lastYear;
  if (!Array.isArray(list)) throw new Error('No matches found in that file.');
  return list.filter((m) => m.giver && m.receiver).map((m) => ({ giver: m.giver, receiver: m.receiver }));
}
