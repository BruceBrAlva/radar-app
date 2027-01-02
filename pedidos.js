// Rascunho do formulário, pedido pronto para enviar e pedidos já abertos no GitHub que ainda não
// apareceram nos dados. Ficam guardados só neste aparelho.

import { read, write } from './armazem.js';
import { ACTIONS, ROUTE_ID } from './lib/comando.js';
import { computePlan } from './lib/plano.js';
import { isActive, sameTrip, todaySP } from './lib/validar.js';
import { cleanTrip, isObject } from './limpeza.js';

export const WATCH_MS = 10 * 60_000; // por quanto tempo a tela procura a mudança
const FORGET_MS = 7 * 24 * 3_600_000;

// Rascunho: um por formulário ("nova", "editar-r12", "duplicar-r12"). Só textos.
export function readDraft(name) {
  const draft = read(`rascunho:${name}`);
  if (!isObject(draft)) return null;
  return Object.fromEntries(Object.entries(draft).filter(([, value]) => typeof value === 'string'));
}
export const saveDraft = (name, fields) => write(`rascunho:${name}`, fields);
export const clearDraft = (name) => write(`rascunho:${name}`, null);

/** Só o pedido no formato certo passa: um item estragado travaria a tela até ser esquecido. */
function cleanRequest(value) {
  if (!isObject(value) || !isObject(value.command)) return null;
  const { action, id } = value.command;
  const label = cleanTrip(value.label);
  if (!ACTIONS.includes(action) || !label) return null;
  const command = { action };
  if (action !== 'add') {
    if (typeof id !== 'string' || !ROUTE_ID.test(id)) return null;
    command.id = id;
  }
  if (action === 'add' || action === 'edit') {
    command.route = cleanTrip(value.command.route);
    if (!command.route) return null;
  }
  return { command, label };
}

// Pedido montado, esperando a pessoa abrir o GitHub: { command, label, draft }
export const savePrepared = (request) => write('preparado', request);
export function readPrepared() {
  const saved = read('preparado');
  const request = cleanRequest(saved);
  if (!request) {
    if (saved !== null) savePrepared(null);
    return null;
  }
  return { ...request, draft: typeof saved.draft === 'string' ? saved.draft : null };
}

// Pedidos já abertos no GitHub: [{ command, label, openedAt }]
export function readSent(now = Date.now()) {
  const saved = read('enviados');
  if (saved === null) return [];
  const list = Array.isArray(saved) ? saved : [];
  const valid = list.flatMap((item) => {
    const request = cleanRequest(item);
    const recent = Number.isFinite(item?.openedAt) && Math.abs(now - item.openedAt) < FORGET_MS;
    return request && recent ? [{ ...request, openedAt: item.openedAt }] : [];
  });
  if (!Array.isArray(saved) || valid.length < list.length) write('enviados', valid.length ? valid : null);
  return valid;
}

const sameCommand = (a, b) => JSON.stringify(a.command) === JSON.stringify(b.command);

/** Guarda (ou renova a hora de) um pedido aberto no GitHub. */
export function rememberSent({ command, label }, now = Date.now()) {
  const item = { command, label, openedAt: now };
  write('enviados', [item, ...readSent(now).filter((other) => !sameCommand(other, item))]);
}

export function forgetSent(request) {
  const rest = readSent().filter((other) => !sameCommand(other, request));
  write('enviados', rest.length ? rest : null);
}

export const isWatching = (item, now = Date.now()) => now - item.openedAt < WATCH_MS;

/** Como as rotas ficam depois do pedido. Serve só para a prévia da conta de buscas. */
export function applyCommand(routes, { action, id, route }) {
  if (action === 'add') return [...routes, { ...route, id: 'nova', paused: false }];
  if (action === 'remove') return routes.filter((item) => item.id !== id);
  return routes.map((item) => {
    if (item.id !== id) return item;
    if (action === 'edit') return { ...item, ...route };
    return { ...item, paused: action === 'pause' };
  });
}

/** A mudança pedida já aparece nos dados publicados? */
export function isApplied({ action, id, route }, routes) {
  const current = routes.find((item) => item.id === id);
  const matches = (item) =>
    sameTrip(item, route) &&
    item.maxPrice === route.maxPrice &&
    (item.nickname ?? '') === (route.nickname ?? '');
  if (action === 'add') return routes.some(matches);
  if (action === 'edit') return Boolean(current) && matches(current);
  if (action === 'pause') return Boolean(current?.paused);
  if (action === 'resume') return Boolean(current) && !current.paused;
  return !current;
}

/** Frequência e buscas por dia, antes e depois de um pedido. */
export function previewPlan(routes, command) {
  const today = todaySP();
  const count = (list) => list.filter((route) => isActive(route, today)).length;
  const measure = (active) => {
    const plan = computePlan(active);
    return { ...plan, perDay: active ? (active * 24) / plan.intervalHours : 0 };
  };
  return {
    before: measure(count(routes)),
    after: measure(count(command ? applyCommand(routes, command) : routes)),
  };
}
