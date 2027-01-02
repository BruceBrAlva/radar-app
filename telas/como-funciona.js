// "Como funciona": conta das buscas, avisos, link secreto, instalação e notificações.

import { MAX_ACTIVE_ROUTES, computePlan, describeInterval } from '../lib/plano.js';
import { formatNumber, monthName, plural } from '../formato.js';
import { budgetNow } from '../situacao.js';
import { el, externalLink, icon, link } from '../ui.js';
import { hasDoor } from '../porteiro.js';
import { PRIVACY, backLink, copyLink, globalBanners, lastCheck, pageTitle, signInHelp } from './comum.js';

const NTFY_ANDROID = 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';
const NTFY_IPHONE = 'https://apps.apple.com/us/app/ntfy/id1625396347';

const section = (title, ...children) => el('section', { class: 'panel prose' }, el('h2', {}, title), children);
const list = (tag, items) => el(tag, {}, items.map((item) => el('li', {}, item)));

function meter(used, limit) {
  const bar = el('div', { class: 'meter', 'aria-hidden': 'true' }, el('div', { class: 'meter-fill' }));
  bar.firstChild.style.width = `${Math.min(100, (used / limit) * 100)}%`;
  return bar;
}

/** O que a conta dá para as rotas desta pessoa. */
function ownMath({ data, summary, now }) {
  const { plan } = summary;
  const budget = budgetNow(data.status, now);
  return [
    el(
      'dl',
      { class: 'fact-list' },
      el('div', {}, el('dt', {}, 'Suas rotas ativas'), el('dd', {}, String(plan.activeRoutes))),
      el('div', {}, el('dt', {}, 'Cada rota é verificada'), el('dd', {}, describeInterval(plan.intervalHours))),
      el('div', {}, el('dt', {}, 'Previsão por mês'), el('dd', {}, plan.activeRoutes ? `até ${formatNumber(plan.monthlyEstimate)} buscas` : 'nenhuma busca')),
      el('div', {}, el('dt', {}, `Já usadas em ${monthName(budget.month)}`), el('dd', {}, `${formatNumber(budget.used)} de ${formatNumber(budget.limit)}`)),
    ),
    meter(budget.used, budget.limit),
  ];
}

function searchMath(ctx) {
  const plan = computePlan(0);
  const examples = [1, 3, 7, 14].map((count) => {
    const example = computePlan(count);
    return el(
      'tr',
      {},
      el('td', {}, plural(count, 'rota', 'rotas')),
      el('td', {}, describeInterval(example.intervalHours)),
      el('td', { class: 'number' }, `até ${formatNumber(example.monthlyEstimate)}`),
    );
  });
  return section(
    'A conta das buscas',
    el('p', {}, 'Cada vez que o Radar olha uma rota, ele gasta 1 busca. O plano gratuito é limitado, então ele divide as buscas para durarem o mês todo:'),
    el('p', { class: 'equation' }, `${plan.monthlyLimit} por mês ÷ ${plan.monthDays} dias = ${plan.searchesPerDay} por dia`),
    ownMath(ctx),
    el('p', {}, 'Quanto mais rotas ativas, mais espaçadas ficam as verificações. Rotas pausadas e viagens que já passaram não gastam nada.'),
    el(
      'table',
      { class: 'prices' },
      el('caption', {}, 'Exemplos'),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Rotas ativas'), el('th', { scope: 'col' }, 'Verificação'), el('th', { scope: 'col', class: 'number' }, 'Por mês'))),
      el('tbody', {}, examples),
    ),
    el('p', { class: 'hint' }, `O máximo é de ${MAX_ACTIVE_ROUTES} rotas ativas ao mesmo tempo.`),
  );
}

function otherDevice() {
  return section(
    'Abrir em outro aparelho',
    hasDoor
      ? el('p', {}, 'Abra este mesmo endereço no outro celular ou computador e digite sua senha. Se preferir, copie o link secreto, que abre sem senha.')
      : el('p', {}, 'Copie seu link secreto e abra no outro celular ou computador. Guarde uma cópia: às vezes o navegador esquece o link e pede de novo.'),
    copyLink(),
    el('p', {}, el('strong', {}, 'Quem tiver esse link vê suas rotas.'), ' Só mande para quem você confia.'),
    el('p', {}, 'Vai emprestar ou vender este aparelho?'),
    el('p', {}, link('#/trancar', { class: 'button button-secondary', 'data-foco': 'trancar' }, icon('lock'), 'Trancar neste aparelho')),
  );
}

let installEvent = null;
addEventListener('beforeinstallprompt', (event) => {
  installEvent = event;
});

function install() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const button = installEvent && el(
    'button',
    {
      type: 'button',
      class: 'button button-secondary',
      onclick: async () => {
        await installEvent.prompt();
        installEvent = null;
        button.remove();
      },
    },
    'Instalar agora',
  );
  return section(
    'Pôr o Radar na tela inicial',
    standalone && el('p', {}, el('strong', {}, 'Pronto: você já está usando o Radar instalado.')),
    button && el('p', {}, button),
    el('h3', {}, 'No Android, pelo Chrome'),
    list('ol', [
      'Toque nos três pontinhos, no alto da tela.',
      'Toque em “Adicionar à tela inicial” ou “Instalar app”.',
      'Confirme em “Instalar”.',
    ]),
    el('h3', {}, 'No iPhone, pelo Safari'),
    list('ol', [
      ...(hasDoor ? [] : ['Copie seu link secreto, no botão “Copiar link secreto” desta página. O Radar instalado vai pedir.']),
      'Toque em Compartilhar, o quadrado com uma seta para cima. Se não aparecer, toque antes nos três pontinhos.',
      'Role e toque em “Adicionar à Tela de Início”.',
      'Toque em “Adicionar”.',
      `Abra o Radar pela tela inicial e ${hasDoor ? 'digite sua senha' : 'cole o link'}.`,
    ]),
  );
}

export function howScreen(ctx) {
  const { data } = ctx;
  return {
    title: 'Como funciona · Radar de Passagens',
    nodes: [
      backLink(ctx),
      globalBanners(ctx),
      pageTitle('Como funciona'),
      el('p', { class: 'lead' }, 'Você escolhe a viagem e o preço máximo. O Radar olha os preços no Google sozinho e avisa no seu celular. É de graça.'),
      section(
        'Quando você recebe um aviso',
        list('ul', [
          'O preço chegou ao seu limite ou ficou abaixo dele.',
          'O preço é o menor já visto e está abaixo do que o Google considera típico para a viagem.',
          'Uma rota falhou 3 vezes seguidas.',
          'As buscas gratuitas do mês acabaram.',
        ]),
        el('p', {}, 'Para não incomodar, o Radar não repete o aviso da mesma rota por 24 horas, a não ser que o preço caia mais 5%.'),
      ),
      section(
        'Receber os avisos no celular',
        el('p', {}, 'Os avisos chegam por um app gratuito chamado ntfy. Faça uma vez só:'),
        list('ol', [
          ['Instale o ntfy: ', externalLink(NTFY_ANDROID, { class: 'text-link' }, 'no Android', icon('external')), ' ou ', externalLink(NTFY_IPHONE, { class: 'text-link' }, 'no iPhone', icon('external')), '.'],
          'Abra o ntfy e permita as notificações.',
          'Toque no sinal de + e digite o nome do canal que foi entregue a você em particular.',
          'Confirme. Os próximos avisos chegam ali.',
        ]),
        el('p', {}, el('strong', {}, 'Não conte esse nome a ninguém.'), ' Quem souber o nome do canal consegue ler os seus avisos. Por isso ele não aparece neste site.'),
      ),
      searchMath(ctx),
      otherDevice(),
      install(),
      section(
        'Mudar suas rotas',
        el('p', {}, 'Este site só mostra os dados. Para adicionar, editar, pausar ou remover, ele abre um pedido já escrito no GitHub, e você confirma tocando em ', el('strong', { lang: 'en' }, 'Create'), '. Só funciona com a conta dona deste radar.'),
        signInHelp(' e tente de novo.'),
        el('p', {}, PRIVACY, ' Os pedidos ficam guardados no seu projeto no GitHub, que é particular.'),
        data.repoUrl && el('p', {}, externalLink(data.repoUrl, { class: 'text-link text-link-long', 'data-foco': 'projeto' }, 'Ver o projeto no GitHub', icon('external'))),
      ),
      section(
        'Sobre os preços',
        list('ul', [
          'Valem para 1 adulto em classe econômica, em reais.',
          data.status.roundTripTotalConfirmed === true
            ? 'Em ida e volta, o valor é o total da viagem.'
            : 'Em ida e volta, ainda estamos confirmando se o valor é o total da viagem. Confira no Google antes de comprar.',
          'Companhia, escalas e horários são do voo de ida. A volta você escolhe no Google.',
          'O preço pode mudar entre a verificação e a compra.',
        ]),
      ),
      lastCheck(ctx),
    ],
  };
}
