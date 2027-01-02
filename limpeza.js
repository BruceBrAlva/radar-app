// Os dados abertos são tratados como não confiáveis: aqui só passa o que tem o formato
// do contrato. O resto vira null (e a tela já sabe mostrar a falta) ou fica de fora.

import { ROUTE_ID } from './lib/comando.js';
import { STOPS, isRealDate } from './lib/validar.js';

const MAX_TEXT = 200;
const MAX_ITEMS = 8;
const MAX_POINTS = 2000;
const STATES = ['awaiting_key', 'no_routes', 'ok', 'failing', 'limit_reached'];
const LEVELS = ['low', 'typical', 'high'];

export const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const text = (value) => (typeof value === 'string' && value.trim() ? value.slice(0, MAX_TEXT) : null);
const list = (value) => (Array.isArray(value) ? value.slice(0, MAX_ITEMS) : []);
const oneOf = (options, value) => (options.includes(value) ? value : null);
const count = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
const price = (value) => (Number.isFinite(value) && value > 0 ? value : null);
const instant = (value) => (typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null);

/** { price, at } completo ou null. */
function pricePoint(value) {
  if (!isObject(value) || price(value.price) === null || instant(value.at) === null) return null;
  return { price: value.price, at: value.at };
}

function errorInfo(value) {
  if (!isObject(value)) return null;
  return { code: text(value.code), message: text(value.message), at: instant(value.at) };
}

/** O que define uma viagem e o que a pessoa quer dela. */
export function cleanTrip(value) {
  if (!isObject(value)) return null;
  const isAirport = (code) => typeof code === 'string' && /^[A-Z]{3}$/.test(code);
  const returnDate = value.returnDate ?? null;
  const valid =
    isAirport(value.origin) && isAirport(value.destination) &&
    isRealDate(value.departDate) && (returnDate === null || isRealDate(returnDate)) &&
    price(value.maxPrice) !== null && STOPS.includes(value.stops);
  if (!valid) return null;
  return {
    origin: value.origin,
    destination: value.destination,
    departDate: value.departDate,
    returnDate,
    maxPrice: value.maxPrice,
    stops: value.stops,
    nickname: text(value.nickname) ?? '',
  };
}

export function cleanRoute(value) {
  const trip = cleanTrip(value);
  if (!trip || typeof value.id !== 'string' || !ROUTE_ID.test(value.id)) return null;
  return { id: value.id, ...trip, paused: value.paused === true, createdAt: instant(value.createdAt) };
}

function cleanOffer(value) {
  const point = pricePoint(value);
  if (!point) return null;
  return {
    ...point,
    airlines: list(value.airlines).map(text).filter(Boolean),
    stops: Number.isInteger(value.stops) ? count(value.stops) : null,
    layovers: list(value.layovers).filter(isObject).map((stop) => ({ id: text(stop.id), name: text(stop.name) })),
    durationMinutes: count(value.durationMinutes),
    departTime: text(value.departTime),
    arriveTime: text(value.arriveTime),
    url: typeof value.url === 'string' ? value.url : null, // conferido de novo em safeFlightUrl
  };
}

export function cleanEntry(value) {
  if (!isObject(value)) return null;
  const range = Array.isArray(value.typicalRange) ? value.typicalRange : [];
  const validRange = range.length === 2 && range.every((item) => price(item) !== null) && range[0] <= range[1];
  return {
    lastSuccessAt: instant(value.lastSuccessAt),
    current: cleanOffer(value.current),
    lowest: pricePoint(value.lowest),
    typicalRange: validRange ? range : null,
    priceLevel: oneOf(LEVELS, value.priceLevel),
    consecutiveFailures: count(value.consecutiveFailures) ?? 0,
    lastError: errorInfo(value.lastError),
  };
}

export function cleanStatus(value) {
  const budget = isObject(value.budget) ? value.budget : {};
  return {
    demo: value.demo === true,
    state: oneOf(STATES, value.state) ?? 'ok',
    lastSuccessAt: instant(value.lastSuccessAt),
    lastError: errorInfo(value.lastError),
    budget: { month: text(budget.month), used: count(budget.used) ?? 0, limit: price(budget.limit) },
    roundTripTotalConfirmed: value.roundTripTotalConfirmed === true,
  };
}

/** O histórico vem em pares [segundos desde 1970, preço]. */
function historyPoint(value) {
  if (!Array.isArray(value) || !Number.isFinite(value[0])) return null;
  const at = new Date(value[0] * 1000);
  return Number.isNaN(at.getTime()) ? null : pricePoint({ at: at.toISOString(), price: value[1] });
}

export const cleanPoints = (value) => value.map(historyPoint).filter(Boolean).slice(-MAX_POINTS);
