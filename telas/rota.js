// Detalhe de uma rota: preço, histórico e ações.

import { loadHistory } from '../dados.js';
import { priceChart, priceTable } from '../grafico.js';
import { formatDateLong, formatDay, formatDuration, formatLocalTime, formatPrice, formatWhen } from '../formato.js';
import { savePrepared } from '../pedidos.js';
import { STOPS_LABEL, describeFlight, describeRoute, safeFlightUrl } from '../situacao.js';
import { el, icon, link, time } from '../ui.js';
import { backLink, flightLink, globalBanners, lastCheck, pageTitle, priceBlock, routeName, signs } from './comum.js';

const LEVELS = { low: 'Baixo', typical: 'Normal', high: 'Alto' };

function facts(rows) {
  return el(
    'dl',
    { class: 'fact-list' },
    rows.filter(([, value]) => value).map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value))),
  );
}

function flightFacts(route, entry, now) {
  const current = entry?.current;
  if (!current) return null;
  const { airlines, stops } = describeFlight(route, current);
  const leaves = formatLocalTime(current.departTime);
  const arrives = formatLocalTime(current.arriveTime);
  const duration = formatDuration(current.durationMinutes);
  const range = entry.typicalRange;
  return el(
    'section',
    { class: 'panel' },
    el('h2', {}, route.returnDate ? 'O voo encontrado, na ida' : 'O voo encontrado'),
    facts([
      ['Companhia', airlines],
      ['Escalas', stops && stops.charAt(0).toUpperCase() + stops.slice(1)],
      ['Duração', duration],
      ['Saída', leaves],
      ['Chegada', arrives],
      ['Nível do preço', LEVELS[entry.priceLevel]],
      ['Faixa típica', range && `${formatPrice(range[0])} a ${formatPrice(range[1])}`],
      ['Visto', time(current.at, formatWhen(current.at, now))],
    ]),
    (leaves || arrives) && el('p', { class: 'hint' }, 'Saída e chegada no horário de cada aeroporto.'),
    route.returnDate && el('p', { class: 'hint' }, 'Você escolhe o voo de volta no Google, depois do de ida.'),
  );
}

function historySection(route, entry, ctx) {
  const box = el('div', { class: 'history', 'aria-live': 'polite' });
  const section = el('section', { class: 'panel' }, el('h2', {}, 'Histórico de preços'), box);
  const hadPrice = Boolean(entry?.current || entry?.lowest || entry?.lastSuccessAt);
  const version = `${route.createdAt} ${entry?.lastSuccessAt}`;

  const show = (points) => {
    if (!points.length) {
      box.replaceChildren(el(
        'div',
        { class: 'history-empty', 'data-historico': '0' },
        el('p', {}, el('strong', {}, 'Ainda não há preços para mostrar.')),
        el('p', {}, 'O gráfico começa depois da primeira verificação que der certo.'),
      ));
      return;
    }
    box.replaceChildren(
      priceChart({ points, limit: route.maxPrice, typicalRange: entry.typicalRange }),
      ...(points.length === 1 ? [el('p', { class: 'hint' }, 'Só uma verificação até agora. A linha aparece a partir da segunda.')] : []),
      priceTable({ points, limit: route.maxPrice }),
    );
    box.dataset.historico = String(points.length);
  };

  const load = async () => {
    box.replaceChildren(el('p', { class: 'hint' }, 'Carregando o histórico…'));
    try {
      const points = await loadHistory(route, entry?.current);
      ctx.historyCache.set(route.id, { version, points });
      show(points);
    } catch {
      box.replaceChildren(el('p', {}, 'Não consegui ler o histórico desta rota. Toque em Atualizar daqui a alguns minutos.'));
    }
  };

  const cached = ctx.historyCache.get(route.id);
  if (!hadPrice) show([]);
  else if (cached?.version === version) show(cached.points);
  else load();
  return section;
}

function actions(route, state, ctx) {
  const ask = (action) => () => {
    savePrepared({ command: { action, id: route.id }, label: route });
    ctx.navigate('#/enviar');
  };
  const button = (iconName, text, onclick, extra = '') =>
    el('button', { type: 'button', class: `row-action ${extra}`.trim(), 'data-foco': `acao-${iconName}`, onclick }, icon(iconName), text);
  const go = (iconName, text, href) =>
    link(href, { class: 'row-action', 'data-foco': `acao-${iconName}` }, icon(iconName), text);
  const expired = state.kind === 'expired';
  return el(
    'section',
    { class: 'panel' },
    el('h2', {}, 'O que você quer fazer?'),
    el(
      'div',
      { class: 'row-actions' },
      go('edit', 'Editar', `#/editar/${route.id}`),
      !expired && (route.paused
        ? button('play', 'Reativar', ask('resume'))
        : button('pause', 'Pausar', ask('pause'))),
      go('copy', 'Duplicar com outras datas', `#/duplicar/${route.id}`),
      button('trash', 'Remover', ask('remove'), 'row-action-danger'),
    ),
  );
}

export function routeScreen(ctx) {
  const { data, summary, now, params } = ctx;
  const route = data.routes.find((item) => item.id === params.id);
  if (!route) return missingRoute(ctx);
  const entry = data.prices[route.id];
  const state = describeRoute(route, entry, summary, now);
  return {
    title: `${routeName(route)} · Radar de Passagens`,
    nodes: [
      backLink(ctx),
      globalBanners(ctx),
      el(
        'header',
        { class: 'route-head' },
        signs(route, 'signs-large'),
        route.nickname && el('p', { class: 'nickname' }, route.nickname),
        pageTitle(routeName(route)),
      ),
      el(
        'section',
        { class: 'panel panel-price', 'aria-label': 'Preço' },
        priceBlock(route, state, data.status),
        state.kind !== 'expired' && flightLink(safeFlightUrl(entry?.current?.url), route),
        facts([
          ['Seu limite', formatPrice(route.maxPrice)],
          ['Menor já visto', entry?.lowest && [formatPrice(entry.lowest.price), ', em ', time(entry.lowest.at, formatDay(entry.lowest.at, now))]],
          ['Ida', formatDateLong(route.departDate)],
          ['Volta', route.returnDate ? formatDateLong(route.returnDate) : 'Só ida'],
          ['Escalas aceitas', STOPS_LABEL[route.stops]],
        ]),
      ),
      historySection(route, entry, ctx),
      flightFacts(route, entry, now),
      actions(route, state, ctx),
      lastCheck(ctx),
    ],
  };
}

export function missingRoute(ctx) {
  return {
    title: 'Rota não encontrada · Radar de Passagens',
    nodes: [
      backLink(ctx),
      pageTitle('Não encontrei esta rota'),
      el('p', { class: 'lead' }, 'Ela pode ter sido removida. Se você acabou de criar, espere 1 ou 2 minutos.'),
      el('p', {}, link('#/', { class: 'button button-primary' }, 'Ver minhas rotas')),
    ],
  };
}
