// Interpreta os dados: o que dizer sobre cada rota e sobre o radar inteiro.
// Código puro, sem tela.

import { computePlan } from './lib/plano.js';
import { isActive, isExpired, todaySP } from './lib/validar.js';
import { cityName } from './aeroportos.js';
import { formatPrice, formatWhen, joinList } from './formato.js';

const HOUR_MS = 3_600_000;

/** Só deixa passar link de voo do Google: origem exata e caminho /travel/flights ou abaixo dele. */
export function safeFlightUrl(text) {
  if (typeof text !== 'string' || !URL.canParse(text)) return null;
  const url = new URL(text);
  const isGoogle = url.origin === 'https://www.google.com' && !url.username && !url.password;
  return isGoogle && /^\/travel\/flights(\/|$)/.test(url.pathname) ? url.href : null;
}

/** Plano atual, validade dos dados e estado geral. */
export function summarize({ routes, status }, now = new Date()) {
  const today = todaySP(now);
  const active = routes.filter((route) => isActive(route, today));
  const plan = computePlan(active.length);
  const staleAfterMs = Math.max(24, 2 * (plan.intervalHours ?? 0)) * HOUR_MS;
  const oldPriceAfterMs = ((plan.intervalHours ?? 0) + 24) * HOUR_MS; // de uma rota sozinha
  const hasKey = status.state !== 'awaiting_key';

  // Uma rota recém-criada num radar parado não torna os dados "velhos":
  // o relógio começa na rota ativa mais antiga ou na última verificação, o que vier depois.
  const oldestRoute = Math.min(...active.map((route) => Date.parse(route.createdAt) || 0));
  const lastSuccess = status.lastSuccessAt ? Date.parse(status.lastSuccessAt) : 0;
  const since = Math.max(lastSuccess, active.length ? oldestRoute : 0);
  const stale = hasKey && active.length > 0 && now.getTime() - since > staleAfterMs;

  // O limite vale até o mês virar, mesmo que o Radar ainda não tenha rodado no mês novo.
  const limitReached = status.state === 'limit_reached' && status.budget?.month === today.slice(0, 7);
  const failing = status.state === 'failing';
  const failure = failing ? (status.lastError ?? null) : null;

  return { today, active, plan, oldPriceAfterMs, hasKey, stale, limitReached, failing, failure };
}

/** Uso da cota no mês corrente (se os dados são de outro mês, a conta recomeçou). */
export function budgetNow(status, now = new Date()) {
  const month = todaySP(now).slice(0, 7);
  const budget = status.budget ?? {};
  const current = budget.month === month;
  return {
    month,
    used: current ? Number(budget.used) || 0 : 0,
    limit: Number(budget.limit) || computePlan(0).monthlyLimit,
  };
}

function lastAttemptFailed(entry) {
  if (!entry) return false;
  if (entry.consecutiveFailures > 0) return true;
  if (!entry.lastError) return false;
  return !entry.lastSuccessAt || !entry.lastError.at || Date.parse(entry.lastError.at) > Date.parse(entry.lastSuccessAt);
}

/** "R$ 290 abaixo do seu limite", "R$ 210 acima do seu limite" */
export function compareToLimit(price, maxPrice) {
  if (price === maxPrice) return 'Igual ao seu limite';
  const gap = formatPrice(Math.abs(price - maxPrice));
  return price < maxPrice ? `${gap} abaixo do seu limite` : `${gap} acima do seu limite`;
}

/**
 * Situação de uma rota para mostrar na tela.
 * tone: good | plain | warn | muted. old = o preço não pode ser lido como atual.
 */
export function describeRoute(route, entry, summary, now = new Date()) {
  const current = entry?.current ?? null;
  const seen = current ? formatWhen(current.at, now) : null;
  const base = { price: current?.price ?? null, seenAt: current?.at ?? null, seen, old: false, note: null };
  const comparison = current ? compareToLimit(current.price, route.maxPrice) : null;

  if (isExpired(route, summary.today)) {
    return { ...base, kind: 'expired', tone: 'muted', old: true, text: 'Esta viagem já passou' };
  }
  if (route.paused) {
    return {
      ...base,
      kind: 'paused',
      tone: 'muted',
      old: true,
      text: 'Pausada',
      note: 'O Radar não está olhando esta rota.',
    };
  }
  if (lastAttemptFailed(entry)) {
    const { code, message } = entry.lastError ?? {};
    const noFlights = code === 'no_results';
    const alreadyExplained = Boolean(code) && code === summary.failure?.code; // no aviso geral
    return {
      ...base,
      kind: noFlights ? 'no_results' : 'failed',
      tone: 'warn',
      old: true,
      text: noFlights ? 'Nenhum voo encontrado na última verificação' : 'A última verificação falhou',
      note: alreadyExplained ? null : noFlights ? 'Pode ser que os voos ainda não estejam à venda nessas datas.' : message,
    };
  }
  if (!current) {
    return {
      ...base,
      kind: 'waiting',
      tone: 'plain',
      text: summary.hasKey ? 'Aguardando a primeira verificação' : 'Aguardando a chave de busca',
    };
  }
  const oldAfterMs = summary.stale ? 24 * HOUR_MS : summary.oldPriceAfterMs; // com o radar parado, avisa antes
  if (now.getTime() - Date.parse(current.at) > oldAfterMs) {
    return {
      ...base,
      kind: 'old',
      tone: 'warn',
      old: true,
      text: 'Preço antigo, pode ter mudado',
      note: `Estava ${comparison.replace(/^Igual/, 'igual')}.`,
    };
  }
  const below = current.price <= route.maxPrice;
  return { ...base, kind: below ? 'below' : 'above', tone: below ? 'good' : 'plain', text: comparison };
}

/** Companhia e escalas. Em ida e volta, os dados são só da ida. */
export function describeFlight(route, current) {
  const suffix = route.returnDate ? ' na ida' : '';
  const airlines = Array.isArray(current.airlines) ? current.airlines.filter(Boolean) : [];
  const layovers = (Array.isArray(current.layovers) ? current.layovers : [])
    .map((stop) => (typeof stop === 'string' ? stop : stop?.id || stop?.name))
    .filter(Boolean)
    .map((code) => (/^[A-Z]{3}$/.test(code) ? cityName(code) : code));
  let stops = null;
  if (Number.isInteger(current.stops)) {
    stops = current.stops === 0
      ? `direto${suffix}`
      : `${current.stops} ${current.stops === 1 ? 'escala' : 'escalas'}${suffix}`;
    if (current.stops > 0 && layovers.length) stops += ` (${joinList(layovers)})`;
  }
  return { airlines: airlines.length ? joinList(airlines) : null, stops };
}

/** Rótulo do preço: total da viagem, ou só ida. */
export function priceLabel(route, status) {
  if (!route.returnDate) return 'só ida';
  return status.roundTripTotalConfirmed === true ? 'total ida e volta' : 'ida e volta (total a confirmar)';
}

export const STOPS_LABEL = {
  any: 'Com ou sem escalas',
  0: 'Só voo direto',
  1: 'Até 1 escala',
};
