// Leitura do pacote trancado que vem junto com o site. Nada aqui grava: os dados abertos só
// existem na memória.

import { VaultError, unseal } from './lib/cofre.js';
import { cleanEntry, cleanPoints, cleanRoute, cleanStatus, isObject } from './limpeza.js';

const TIMEOUT_MS = 15_000;
const REPO_URL = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;

/** O service worker marca a resposta guardada com a hora em que ela foi salva. */
export const SAVED_AT_HEADER = 'x-radar-salvo-em';

let histories = {}; // do pacote aberto por último

/** Repositório no GitHub ou, no teste local, o GitHub simulado do próprio servidor. */
function safeRepoUrl(url) {
  if (typeof url !== 'string') return null;
  if (REPO_URL.test(url)) return url;
  return URL.canParse(url) && new URL(url).origin === location.origin ? url : null;
}

async function readJson(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${path}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return { json: await response.json(), savedAt: response.headers.get(SAVED_AT_HEADER) };
  } finally {
    clearTimeout(timer);
  }
}

/** Tenta as chaves em ordem. Devolve { key, bundle } ou null se nenhuma serve. */
async function open(box, keys) {
  for (const key of keys) {
    try {
      return { key, bundle: await unseal(box, key) };
    } catch (error) {
      if (error.code !== 'wrong_key') throw error;
    }
  }
  return null;
}

function entryOf(route, value) {
  const entry = cleanEntry(value);
  // Preço de uma viagem que não é mais esta: o id continua o mesmo quando a viagem muda.
  if (entry && typeof value.tripSince === 'string' && value.tripSince !== route.createdAt) return null;
  return entry;
}

/**
 * Carrega tudo que as telas precisam. Devolve { key, data }: key é a chave que abriu.
 * savedAt = hora da cópia guardada, quando a internet falhou; null quando veio da rede.
 * unreadable = quantas rotas vieram fora do formato e ficaram de fora.
 * Só lança VaultError 'wrong_key' quando os dados são os atuais e nenhuma chave serve.
 */
export async function loadData(keys) {
  const { json: box, savedAt } = await readJson('./data/radar.json');
  const opened = await open(box, keys);
  if (!opened) {
    // Uma cópia antiga pode ser de antes da troca do link: ela não prova que a chave está errada.
    throw savedAt ? new Error('A cópia guardada não abriu') : new VaultError('wrong_key');
  }
  const { key, bundle } = opened;
  if (bundle?.v !== 1 || !Array.isArray(bundle.routes) || !isObject(bundle.prices) || !isObject(bundle.status)) {
    throw new Error('Dados em formato inesperado');
  }
  histories = isObject(bundle.history) ? bundle.history : {};
  const routes = bundle.routes.map(cleanRoute).filter(Boolean);
  return {
    key,
    data: {
      routes,
      unreadable: bundle.routes.length - routes.length,
      prices: Object.fromEntries(routes.map((route) => [route.id, entryOf(route, bundle.prices[route.id])])),
      status: cleanStatus(bundle.status),
      repoUrl: safeRepoUrl(bundle.repoUrl),
      savedAt,
    },
  };
}

/** Tira da memória o que loadData deixou para loadHistory. */
export function forgetData() {
  histories = {};
}

const seconds = (at) => Math.round(Date.parse(at) / 1000); // a mesma conta de quem monta o pacote

/**
 * Histórico de uma rota. Só chame quando a rota já teve algum preço.
 * current = preço atual da rota: entra no fim se o histórico não chegou até ele.
 */
export async function loadHistory(route, current) {
  const pairs = histories[route.id] ?? [];
  if (!Array.isArray(pairs)) throw new Error('Histórico em formato inesperado');
  const points = cleanPoints(pairs);
  const last = points.at(-1);
  if (current && (!last || seconds(current.at) > seconds(last.at))) {
    points.push({ price: current.price, at: current.at });
  }
  return points;
}
