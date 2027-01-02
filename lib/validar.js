// Validação de rotas. Código puro: o site usa para ajudar quem digita,
// e o GitHub Actions usa de novo para decidir (o site nunca é a última palavra).

import { MAX_ACTIVE_ROUTES } from './plano.js';

export const TIME_ZONE = 'America/Sao_Paulo';
export const MIN_PRICE = 50;
export const MAX_PRICE = 200_000;
export const MAX_DAYS_AHEAD = 330;
export const MAX_NICKNAME = 40;
export const STOPS = ['any', '0', '1']; // qualquer | só direto | até 1 escala

// Códigos de cidade não funcionam na busca, que exige aeroporto.
const CITY_CODES = {
  SAO: 'GRU, CGH ou VCP',
  RIO: 'GIG ou SDU',
  BHZ: 'CNF',
  LON: 'LHR, LGW ou STN',
  PAR: 'CDG ou ORY',
  NYC: 'JFK, EWR ou LGA',
  ROM: 'FCO ou CIA',
  MIL: 'MXP, LIN ou BGY',
  BUE: 'EZE ou AEP',
  TYO: 'HND ou NRT',
  WAS: 'IAD, DCA ou BWI',
  CHI: 'ORD ou MDW',
};

/** Data de hoje em São Paulo, no formato AAAA-MM-DD. */
export function todaySP(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isRealDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

export function addDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** "R$ 3.500,00", "3500", "3.500" => 3500. Texto que não é preço => null. */
export function parsePriceBRL(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : null;
  if (typeof value !== 'string') return null;
  const text = value.replace(/^\s*R\$/i, '').replace(/\s/g, '');
  let normalized;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text)) normalized = text.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(,\d{1,2})?$/.test(text)) normalized = text.replace(',', '.');
  else if (/^\d+\.\d{1,2}$/.test(text)) normalized = text;
  else return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? Math.round(number) : null;
}

export function isExpired(route, today = todaySP()) {
  return route.departDate < today;
}

/** Rota que gasta buscas: não pausada e com viagem ainda no futuro. */
export function isActive(route, today = todaySP()) {
  return !route.paused && !isExpired(route, today);
}

/** Mesma viagem (o que define o preço). Limite e apelido não entram. */
export function sameTrip(a, b) {
  return (
    a.origin === b.origin &&
    a.destination === b.destination &&
    a.departDate === b.departDate &&
    (a.returnDate ?? null) === (b.returnDate ?? null) &&
    a.stops === b.stops
  );
}

function checkAirport(value, label) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!code) return { error: `Informe o aeroporto de ${label}.` };
  if (!/^[A-Z]{3}$/.test(code)) {
    return { error: 'Use o código de 3 letras do aeroporto, como GRU ou LIS.' };
  }
  if (Object.hasOwn(CITY_CODES, code)) {
    return { error: `${code} é uma cidade. Escolha um aeroporto: ${CITY_CODES[code]}.` };
  }
  return { code };
}

/**
 * Valida os dados de uma rota.
 * input: { origin, destination, departDate, returnDate|null, maxPrice, stops, nickname }
 * options: { today, routes: rotas existentes, ignoreId: id em edição }
 * Retorna { ok, value, errors } com errors = { campo: mensagem em português }.
 */
export function validateRoute(input, { today = todaySP(), routes = [], ignoreId = null } = {}) {
  const errors = {};
  const data = input && typeof input === 'object' ? input : {};

  const origin = checkAirport(data.origin, 'origem');
  const destination = checkAirport(data.destination, 'destino');
  if (origin.error) errors.origin = origin.error;
  if (destination.error) errors.destination = destination.error;
  if (origin.code && origin.code === destination.code) {
    errors.destination = 'O destino precisa ser diferente da origem.';
  }

  const lastDay = addDays(today, MAX_DAYS_AHEAD);
  const departDate = data.departDate;
  const returnDate = data.returnDate ? data.returnDate : null;
  if (!departDate) errors.departDate = 'Informe a data de ida.';
  else if (!isRealDate(departDate)) errors.departDate = 'Essa data de ida não existe.';
  else if (departDate < today) errors.departDate = 'A data de ida já passou.';
  else if (departDate > lastDay) {
    errors.departDate = `Escolha uma ida nos próximos ${MAX_DAYS_AHEAD} dias.`;
  }
  if (returnDate !== null) {
    if (!isRealDate(returnDate)) errors.returnDate = 'Essa data de volta não existe.';
    else if (isRealDate(departDate) && returnDate < departDate) {
      errors.returnDate = 'A volta não pode ser antes da ida.';
    } else if (returnDate < today) errors.returnDate = 'A data de volta já passou.';
    else if (returnDate > lastDay) {
      errors.returnDate = `Escolha uma volta nos próximos ${MAX_DAYS_AHEAD} dias.`;
    }
  }

  const maxPrice = parsePriceBRL(data.maxPrice);
  if (data.maxPrice === undefined || data.maxPrice === null || String(data.maxPrice).trim() === '') {
    errors.maxPrice = 'Informe o preço máximo que você quer pagar.';
  } else if (maxPrice === null) {
    errors.maxPrice = 'Digite só o valor, como 3500 ou 3.500,00.';
  } else if (maxPrice < MIN_PRICE || maxPrice > MAX_PRICE) {
    errors.maxPrice = 'O preço precisa ficar entre R$ 50 e R$ 200.000.';
  }

  const stops = data.stops === undefined || data.stops === null ? 'any' : String(data.stops);
  if (!STOPS.includes(stops)) errors.stops = 'Escolha uma das opções de escala.';

  const nickname = (typeof data.nickname === 'string' ? data.nickname : '')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if ([...nickname].length > MAX_NICKNAME) {
    errors.nickname = `O apelido pode ter até ${MAX_NICKNAME} letras.`;
  }

  const value = {
    origin: origin.code ?? null,
    destination: destination.code ?? null,
    departDate: departDate ?? null,
    returnDate,
    maxPrice,
    stops,
    nickname,
  };

  if (Object.keys(errors).length === 0) {
    const others = routes.filter((route) => route.id !== ignoreId);
    if (others.some((route) => sameTrip(route, value))) {
      errors.form = 'Você já tem uma rota igual a esta. Edite a que existe.';
    } else {
      const editing = routes.find((route) => route.id === ignoreId);
      const willBeActive = !editing?.paused;
      const activeOthers = others.filter((route) => isActive(route, today)).length;
      if (willBeActive && activeOthers >= MAX_ACTIVE_ROUTES) {
        errors.form = `O limite é de ${MAX_ACTIVE_ROUTES} rotas ativas. Pause ou remova uma antes.`;
      }
    }
  }

  const ok = Object.keys(errors).length === 0;
  return { ok, value: ok ? value : null, errors };
}
