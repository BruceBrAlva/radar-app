// Datas, horas e valores em português. Horas sempre no fuso de São Paulo.

import { TIME_ZONE, addDays, todaySP } from './lib/validar.js';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const LONG_MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const money = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const clock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export const formatPrice = (value) => money.format(value);
export const formatNumber = (value) => decimal.format(value);

export function plural(count, one, many) {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

function parts(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return { year, month: month - 1, day };
}

/** "27 mar 2027" */
export function formatDate(isoDate, { year = true } = {}) {
  const date = parts(isoDate);
  return `${date.day} ${MONTHS[date.month]}${year ? ` ${date.year}` : ''}`;
}

/** "sáb, 27 mar 2027" */
export function formatDateLong(isoDate) {
  const weekday = WEEKDAYS[new Date(`${isoDate}T12:00:00Z`).getUTCDay()];
  return `${weekday}, ${formatDate(isoDate)}`;
}

/** "27 mar a 10 abr 2027" ou "27 mar 2027, só ida" */
export function formatTrip(route) {
  if (!route.returnDate) return `${formatDate(route.departDate)}, só ida`;
  const sameYear = route.departDate.slice(0, 4) === route.returnDate.slice(0, 4);
  return `${formatDate(route.departDate, { year: !sameYear })} a ${formatDate(route.returnDate)}`;
}

export const formatTime = (instant) => clock.format(new Date(instant));

/** Dia do instante em São Paulo: "24 dez" (com o ano se não for o atual). */
export function formatDay(instant, now = new Date()) {
  const day = todaySP(new Date(instant));
  return formatDate(day, { year: day.slice(0, 4) !== todaySP(now).slice(0, 4) });
}

/** "hoje às 14:23", "ontem às 06:23", "24 dez às 18:23" */
export function formatWhen(instant, now = new Date()) {
  const day = todaySP(new Date(instant));
  const today = todaySP(now);
  const time = formatTime(instant);
  if (day === today) return `hoje às ${time}`;
  if (day === addDays(today, -1)) return `ontem às ${time}`;
  return `${formatDay(instant, now)} às ${time}`;
}

/** Horário local do aeroporto, como vem do provedor: "2027-03-27 17:40" => "27 mar às 17:40" */
export function formatLocalTime(text) {
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(text ?? '');
  return match ? `${formatDate(match[1], { year: false })} às ${match[2]}` : null;
}

/** 610 => "10h10" */
export function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest} min`;
  return rest ? `${hours}h${String(rest).padStart(2, '0')}` : `${hours}h`;
}

/** "2026-12" => "dezembro" */
export function monthName(yearMonth) {
  return LONG_MONTHS[Number(String(yearMonth).slice(5, 7)) - 1] ?? '';
}

/** "TAP, LATAM e Azul" */
export function joinList(items) {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
}
