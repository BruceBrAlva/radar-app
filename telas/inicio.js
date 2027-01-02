// Tela inicial: o que o radar faz, avisos, pedidos em andamento e as rotas.

import { buildIssueUrl } from '../lib/comando.js';
import { describeInterval } from '../lib/plano.js';
import { formatDay, formatPrice, formatTrip, plural } from '../formato.js';
import { forgetSent, isWatching, readSent, rememberSent } from '../pedidos.js';
import { describeFlight, describeRoute, safeFlightUrl } from '../situacao.js';
import { el, externalLink, hiddenText, icon, link, time } from '../ui.js';
import { flightLink, globalBanners, lastCheck, pageTitle, priceBlock, routeName, signInHelp, signs } from './comum.js';

const REQUEST_NAME = {
  add: 'Adicionar',
  edit: 'Editar',
  pause: 'Pausar',
  resume: 'Reativar',
  remove: 'Remover',
};

function sentCard(item, ctx) {
  const { data, rerender } = ctx;
  const watching = isWatching(item);
  let lastTap = 0;
  const reopen = data.repoUrl && externalLink(
    buildIssueUrl(data.repoUrl, item.command, item.label),
    {
      class: 'button button-secondary',
      'data-foco': 'abrir-de-novo',
      onclick: (event) => {
        if (Date.now() - lastTap < 2000) {
          event.preventDefault();
          return;
        }
        lastTap = Date.now();
        rememberSent(item);
        setTimeout(rerender, 2000);
      },
    },
    'Abrir de novo',
    icon('external'),
  );
  return el(
    'section',
    { class: `sent${watching ? ' is-watching' : ''}`, 'data-pedido': item.command.action, 'aria-label': 'Pedido enviado?' },
    el('h2', {}, 'Pedido enviado?'),
    el('p', {}, el('strong', {}, `${REQUEST_NAME[item.command.action]}: ${routeName(item.label)}, ${formatTrip(item.label)}`)),
    watching
      ? el('p', {}, 'Se você tocou em ', el('strong', { lang: 'en' }, 'Create'), ' no GitHub, a mudança aparece aqui sozinha em 1 ou 2 minutos. Este aviso some junto.')
      : el('p', {}, 'A mudança ainda não apareceu. Você tocou em ', el('strong', { lang: 'en' }, 'Create'), ' no GitHub? Se não, abra de novo. Se sim, veja a resposta que ficou no pedido.'),
    reopen && signInHelp(' e toque em “Abrir de novo”.'),
    watching && el('p', { class: 'watching' }, el('span', { class: 'watching-dot' }), 'Procurando a mudança…'),
    el(
      'p',
      { class: 'actions' },
      reopen,
      !watching && data.repoUrl && externalLink(
        `${data.repoUrl}/issues?q=is%3Aissue`,
        { class: 'button button-secondary', 'data-foco': 'ver-pedidos' },
        'Ver meus pedidos',
        icon('external'),
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'button button-quiet',
          'data-foco': 'descartar',
          onclick: () => {
            forgetSent(item);
            rerender({ focusTitle: true });
          },
        },
        'Descartar',
      ),
    ),
  );
}

function routeCard(route, ctx) {
  const { data, summary, now } = ctx;
  const entry = data.prices[route.id];
  const state = describeRoute(route, entry, summary, now);
  const flight = entry?.current ? describeFlight(route, entry.current) : null;
  const details = flight && [flight.airlines, flight.stops].filter(Boolean).join(' · ');
  return el(
    'li',
    { class: `card card-${state.kind}`, 'data-rota': route.id },
    el(
      'div',
      { class: 'card-head' },
      signs(route),
      el(
        'div',
        {},
        route.nickname && el('p', { class: 'nickname' }, route.nickname),
        el('h2', {}, hiddenText(`${route.origin}, ${route.destination}. `), routeName(route)),
        el('p', { class: 'dates' }, formatTrip(route)),
      ),
    ),
    priceBlock(route, state, data.status),
    el(
      'dl',
      { class: 'facts' },
      el('div', {}, el('dt', {}, 'Seu limite'), el('dd', {}, formatPrice(route.maxPrice))),
      el(
        'div',
        {},
        el('dt', {}, 'Menor já visto'),
        el(
          'dd',
          {},
          entry?.lowest
            ? [formatPrice(entry.lowest.price), ' ', el('small', {}, 'em ', time(entry.lowest.at, formatDay(entry.lowest.at, now)))]
            : 'ainda não há',
        ),
      ),
    ),
    details && el('p', { class: 'flight' }, details),
    el(
      'div',
      { class: 'card-actions' },
      state.kind !== 'expired' && flightLink(safeFlightUrl(entry?.current?.url), route),
      link(
        `#/rota/${route.id}`,
        { class: 'card-link', 'data-foco': `rota-${route.id}` },
        'Histórico e opções',
        hiddenText(` de ${routeName(route)}`),
        icon('next'),
      ),
    ),
  );
}

const ORDER = { below: 0, expired: 9, paused: 8 };

function sortRoutes(routes, ctx) {
  const rank = new Map(routes.map((route) => [
    route.id,
    ORDER[describeRoute(route, ctx.data.prices[route.id], ctx.summary, ctx.now).kind] ?? 1,
  ]));
  return [...routes].sort((a, b) =>
    rank.get(a.id) - rank.get(b.id) || a.departDate.localeCompare(b.departDate));
}

const addButton = () =>
  link('#/nova', { class: 'button button-primary', 'data-foco': 'adicionar' }, icon('plus'), 'Adicionar rota');

function emptyState() {
  const steps = [
    ['Escolha a viagem', 'De onde, para onde, quando e o preço máximo que você quer pagar.'],
    ['O Radar procura por você', 'Ele olha os preços todos os dias, sozinho.'],
    ['Seu celular avisa', 'Quando o preço chega ao seu limite, você recebe uma notificação.'],
  ];
  return [
    pageTitle('Saiba quando a passagem baixar'),
    el('p', { class: 'lead' }, 'Diga para onde você quer ir e quanto quer pagar. O Radar olha os preços e avisa no seu celular.'),
    el('p', {}, link('#/nova', { class: 'button button-primary button-large', 'data-foco': 'adicionar' }, icon('plus'), 'Adicionar minha primeira rota')),
    el('ol', { class: 'steps' }, steps.map(([title, text]) => el('li', {}, el('strong', {}, title), el('span', {}, text)))),
  ];
}

function rhythm({ active, plan, hasKey }) {
  if (!active.length) return 'Nenhuma rota ativa no momento.';
  if (!hasKey) return `${plural(active.length, 'rota pronta', 'rotas prontas')} para começar assim que a chave for cadastrada.`;
  return `${plural(active.length, 'rota ativa, verificada', 'rotas ativas, cada uma verificada')} ${describeInterval(plan.intervalHours)}.`;
}

export function homeScreen(ctx) {
  const { data, summary } = ctx;
  const { routes } = data;
  const sent = readSent().map((item) => sentCard(item, ctx));
  if (!routes.length && !data.unreadable) {
    return {
      title: 'Radar de Passagens',
      nodes: [sent, ...emptyState(), globalBanners(ctx), lastCheck(ctx)],
    };
  }
  return {
    title: 'Radar de Passagens',
    nodes: [
      sent,
      globalBanners(ctx),
      el(
        'div',
        { class: 'home-head' },
        el(
          'div',
          {},
          pageTitle('Suas viagens no radar'),
          el('p', { class: 'lead' }, 'O Radar olha os preços por você e avisa no celular quando algum chega ao seu limite.'),
        ),
        el('div', { class: 'add-bar' }, addButton()),
      ),
      lastCheck(ctx),
      el(
        'p',
        { class: 'rhythm' },
        rhythm(summary),
      ),
      el('ul', { class: 'cards' }, sortRoutes(routes, ctx).map((route) => routeCard(route, ctx))),
      el('p', { class: 'hint footnote' }, 'Preços para 1 adulto em classe econômica. O valor pode mudar até você comprar.'),
    ],
  };
}
