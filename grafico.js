// Gráfico do histórico de preços, em SVG feito à mão.
// Preço no tempo (linha), limite da pessoa (tracejado) e faixa típica (fundo claro).

import { addDays, todaySP } from './lib/validar.js';
import { compareToLimit } from './situacao.js';
import { formatDate, formatDay, formatPrice, formatTime, formatWhen, plural } from './formato.js';
import { el, svg } from './ui.js';

const HEIGHT = 248;
const TOP = 52; // espaço da leitura do toque, para o dedo não cobrir o valor
const BOTTOM = 30;
const RIGHT = 14;
const CHAR = 6.7; // largura média de um caractere a 12 px
const DAY_MS = 86_400_000;
const TABLE_PAGE = 50;
const LIMIT_NAME = 'Seu limite';

const startOfDay = (isoDay) => Date.parse(`${isoDay}T00:00:00-03:00`); // São Paulo

/** Marcas redondas do eixo de preço cobrindo [min, max]. */
export function priceTicks(min, max) {
  const span = Math.max(max - min, max * 0.04, 20);
  const middle = (min + max) / 2;
  const low = Math.max(0, middle - span * 0.6);
  const high = middle + span * 0.6;
  const raw = (high - low) / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw));
  const first = Math.floor(low / step) * step;
  const ticks = [];
  for (let value = first; ticks.length < 2 || ticks.at(-1) < high; value += step) {
    ticks.push(Math.round(value));
  }
  return ticks;
}

function timeTicks(points, plotWidth) {
  const first = Date.parse(points[0].at);
  const last = Date.parse(points.at(-1).at);
  if (last - first < 1.5 * DAY_MS) {
    const label = (instant) => `${formatDate(todaySP(new Date(instant)), { year: false })}, ${formatTime(instant)}`;
    return points.length === 1
      ? [{ at: first, label: label(first) }]
      : [{ at: first, label: label(first) }, { at: last, label: label(last) }];
  }
  const slots = Math.max(2, Math.floor(plotWidth / 68));
  const step = Math.max(1, Math.ceil((last - first) / DAY_MS / slots));
  const ticks = [];
  let day = todaySP(new Date(first));
  if (startOfDay(day) < first) day = addDays(day, 1);
  for (; startOfDay(day) <= last; day = addDays(day, step)) {
    ticks.push({ at: startOfDay(day), label: formatDate(day, { year: false }) });
  }
  return ticks;
}

/** Altura da linha do preço em uma posição horizontal; null fora da linha. */
function lineAt(coords, x) {
  const next = coords.findIndex((point) => point.x >= x);
  if (next < 0 || (next === 0 && coords[0].x > x + 6)) return null;
  if (next === 0) return coords[0].y;
  const [a, b] = [coords[next - 1], coords[next]];
  return b.x === a.x ? b.y : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
}

/** Procura, ao longo do tracejado, onde o nome do limite fica mais longe da linha do preço. */
function placeLimitLabel(coords, limitY, left, right, labelWidth) {
  const options = [];
  const steps = 10;
  for (let i = 0; i <= steps; i += 1) {
    const x = right - ((right - left - labelWidth) * i) / steps;
    for (const y of [limitY - 7, limitY + 16]) {
      if (y - 11 < TOP || y > HEIGHT - BOTTOM - 3) continue;
      let clearance = 26; // mais longe que isso já está bom
      for (let at = x - labelWidth - 6; at <= x + 6; at += 4) {
        const line = lineAt(coords, at);
        if (line !== null) clearance = Math.min(clearance, Math.abs(line - (y - 4)));
      }
      options.push({ x, y, clearance });
    }
  }
  return options.sort((a, b) => b.clearance - a.clearance)[0] ?? { x: right, y: limitY - 7 };
}

function describe(points, limit) {
  const prices = points.map((point) => point.price);
  const lowest = points[prices.indexOf(Math.min(...prices))];
  const last = points.at(-1);
  const start = points.length > 1
    ? `De ${formatDay(points[0].at)} a ${formatDay(last.at)}, o menor preço foi ${formatPrice(lowest.price)}, em ${formatDay(lowest.at)}. `
    : '';
  return `Gráfico de preços. ${start}Último preço: ${formatPrice(last.price)}. Seu limite: ${formatPrice(limit)}.`;
}

/** Desenha o gráfico e devolve um elemento que se ajusta à largura da tela. */
export function priceChart({ points, limit, typicalRange }) {
  const readout = el('div', { class: 'chart-readout', 'aria-hidden': 'true' });
  const canvas = el('div', { class: 'chart-canvas' });
  const last = points.length - 1;
  const slider = el('div', {
    class: 'chart-touch',
    role: 'slider',
    tabindex: '0',
    'aria-label': 'Percorrer os preços',
    'aria-valuemin': '1',
    'aria-valuemax': String(points.length),
  });
  const plot = el('div', { class: 'chart-plot' }, canvas, readout, slider);
  const root = el('figure', { class: 'chart' }, plot);

  let coords = [];
  let cursor = null;
  let selected = null;
  let drawnWidth = 0;

  function draw() {
    const width = Math.round(plot.clientWidth);
    if (!width || width === drawnWidth) return;
    drawnWidth = width;

    const band = typicalRange ?? [];
    const values = [...points.map((point) => point.price), limit, ...band];
    const ticks = priceTicks(Math.min(...values), Math.max(...values));
    const left = Math.ceil(Math.max(...ticks.map((tick) => formatPrice(tick).length)) * CHAR) + 10;
    const right = width - RIGHT;
    const base = HEIGHT - BOTTOM;
    const y = (price) => base - ((price - ticks[0]) / (ticks.at(-1) - ticks[0])) * (base - TOP);
    const first = Date.parse(points[0].at);
    const span = Date.parse(points[last].at) - first;
    const inset = 8;
    const x = (instant) =>
      span ? left + inset + ((instant - first) / span) * (right - left - 2 * inset) : (left + right) / 2;
    coords = points.map((point) => ({ x: x(Date.parse(point.at)), y: y(point.price) }));

    const label = placeLimitLabel(coords, y(limit), left + 2, right, LIMIT_NAME.length * CHAR);
    const path = coords.map((point, i) => `${i ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join('');
    const showDots = points.length <= 14;

    cursor = svg(
      'g',
      { class: 'chart-cursor', visibility: 'hidden' },
      svg('line', { y1: TOP - 6, y2: base }),
      svg('circle', { r: 6 }),
    );
    canvas.replaceChildren(
      svg(
        'svg',
        { viewBox: `0 0 ${width} ${HEIGHT}`, width, height: HEIGHT, role: 'img', 'aria-label': describe(points, limit) },
        typicalRange && svg('rect', {
          class: 'chart-band',
          x: left,
          width: right - left,
          y: y(band[1]),
          height: Math.max(2, y(band[0]) - y(band[1])),
        }),
        ticks.map((tick) => [
          svg('line', { class: 'chart-grid', x1: left, x2: right, y1: y(tick), y2: y(tick) }),
          svg('text', { class: 'chart-tick', x: left - 8, y: y(tick) + 4, 'text-anchor': 'end' }, formatPrice(tick)),
        ]),
        timeTicks(points, right - left).map(({ at, label: text }) => {
          const center = x(at);
          const half = (text.length * CHAR) / 2;
          const anchor = center - half < left ? 'start' : center + half > width ? 'end' : 'middle';
          const position = anchor === 'middle' ? center : anchor === 'end' ? Math.min(center + inset, width) : center - inset;
          return svg('text', { class: 'chart-tick', x: position, y: HEIGHT - 9, 'text-anchor': anchor }, text);
        }),
        svg('line', { class: 'chart-limit', x1: left, x2: right, y1: y(limit), y2: y(limit) }),
        points.length > 1 && svg('path', { class: 'chart-line', d: path }),
        coords.map((point, i) =>
          (showDots || i === last) &&
          svg('circle', { class: 'chart-dot', cx: point.x, cy: point.y, r: i === last ? 5 : 3.5 })),
        svg('text', { class: 'chart-limit-label', x: label.x, y: label.y, 'text-anchor': 'end' }, LIMIT_NAME),
        cursor,
      ),
    );
    if (selected !== null) select(selected);
  }

  function select(index) {
    selected = Math.min(last, Math.max(0, index));
    const point = points[selected];
    const { x, y } = coords[selected];
    cursor.setAttribute('visibility', 'visible');
    cursor.firstChild.setAttribute('x1', x);
    cursor.firstChild.setAttribute('x2', x);
    cursor.lastChild.setAttribute('cx', x);
    cursor.lastChild.setAttribute('cy', y);
    const comparison = compareToLimit(point.price, limit);
    readout.classList.add('is-active');
    readout.replaceChildren(
      el('strong', {}, formatPrice(point.price)),
      el('span', {}, `${formatWhen(point.at)}. ${comparison}`),
    );
    const half = readout.offsetWidth / 2;
    const center = Math.min(drawnWidth - half, Math.max(half, x));
    readout.style.transform = `translateX(${Math.round(center - half)}px)`;
    slider.setAttribute('aria-valuenow', String(selected + 1));
    slider.setAttribute('aria-valuetext', `${formatPrice(point.price)}, ${formatWhen(point.at)}. ${comparison}`);
  }

  function selectNearest(event) {
    if (!coords.length) return;
    const x = event.clientX - plot.getBoundingClientRect().left;
    let nearest = 0;
    coords.forEach((point, i) => {
      if (Math.abs(point.x - x) < Math.abs(coords[nearest].x - x)) nearest = i;
    });
    select(nearest);
  }

  slider.setAttribute('aria-valuenow', String(points.length));
  slider.setAttribute('aria-valuetext', `${formatPrice(points[last].price)}, ${formatWhen(points[last].at)}`);
  slider.addEventListener('pointerdown', selectNearest);
  slider.addEventListener('pointermove', selectNearest);
  slider.addEventListener('focus', () => {
    if (selected === null && slider.matches(':focus-visible')) select(last);
  });
  slider.addEventListener('keydown', (event) => {
    const from = selected ?? last;
    const target = {
      ArrowLeft: from - 1, ArrowDown: from - 1, ArrowRight: from + 1, ArrowUp: from + 1,
      PageDown: from - 10, PageUp: from + 10, Home: 0, End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
  });

  readout.append(el('span', {}, points.length > 1 ? 'Toque ou arraste no gráfico para ver cada preço.' : 'Toque no ponto para ver o preço.'));

  root.append(
    el(
      'figcaption',
      { class: 'chart-legend' },
      el('span', {}, el('i', { class: points.length > 1 ? 'key key-line' : 'key key-dot' }), 'Preço encontrado'),
      el('span', {}, el('i', { class: 'key key-limit' }), `Seu limite: ${formatPrice(limit)}`),
      typicalRange && el(
        'span',
        {},
        el('i', { class: 'key key-band' }),
        `Faixa típica no Google: ${formatPrice(typicalRange[0])} a ${formatPrice(typicalRange[1])}`,
      ),
    ),
  );

  new ResizeObserver(draw).observe(plot);
  return root;
}

/** Os mesmos dados em tabela, do mais novo para o mais antigo. */
export function priceTable({ points, limit }) {
  const rows = [...points].reverse();
  const body = el('tbody');
  const more = el('button', { type: 'button', class: 'button button-quiet' }, 'Mostrar mais');
  const showMore = () => {
    const from = body.children.length;
    body.append(...rows.slice(from, from + TABLE_PAGE).map((point) =>
      el(
        'tr',
        {},
        el('td', {}, formatWhen(point.at)),
        el('td', { class: 'number' }, formatPrice(point.price)),
        el('td', {}, compareToLimit(point.price, limit).replace(' do seu limite', '').replace(' ao seu limite', '')),
      )));
    more.hidden = body.children.length >= rows.length;
  };
  more.addEventListener('click', showMore);
  showMore();
  return el(
    'details',
    { class: 'disclosure', 'data-foco': 'tabela' },
    el('summary', {}, 'Ver os preços em tabela'),
    el(
      'table',
      { class: 'prices' },
      el('caption', {}, `${plural(points.length, 'verificação', 'verificações')} com sucesso. Seu limite: ${formatPrice(limit)}.`),
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          el('th', { scope: 'col' }, 'Quando'),
          el('th', { scope: 'col', class: 'number' }, 'Preço'),
          el('th', { scope: 'col' }, 'Comparado ao limite'),
        ),
      ),
      body,
    ),
    more,
  );
}
