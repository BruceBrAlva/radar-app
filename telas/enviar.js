// Última conferência antes de abrir o GitHub com o pedido pronto.

import { buildIssueUrl } from '../lib/comando.js';
import { sameTrip, validateRoute } from '../lib/validar.js';
import { airportLabel, findAirport } from '../aeroportos.js';
import { formatDateLong, formatPrice } from '../formato.js';
import { clearDraft, previewPlan, readPrepared, rememberSent, savePrepared } from '../pedidos.js';
import { STOPS_LABEL } from '../situacao.js';
import { announce, banner, el, externalLink, icon } from '../ui.js';
import { backLink, globalBanners, pageTitle, planPreview, privacyNote, signInHelp, signs } from './comum.js';

const TEXTS = {
  add: { title: 'Confira e envie', open: 'Abrir o GitHub' },
  edit: { title: 'Confira a mudança', open: 'Abrir o GitHub' },
  pause: { title: 'Pausar esta rota?', open: 'Sim, abrir o GitHub e pausar', keep: 'Não, deixar ativa', note: 'O Radar para de olhar esta rota. O histórico fica guardado e você pode reativar quando quiser.' },
  resume: { title: 'Reativar esta rota?', open: 'Sim, abrir o GitHub e reativar', keep: 'Não, deixar pausada', note: 'O Radar volta a olhar os preços desta viagem.' },
  remove: { title: 'Remover esta rota?', open: 'Sim, abrir o GitHub e remover', keep: 'Não, manter a rota', note: 'A rota sai do app e o histórico de preços dela é apagado. Não dá para desfazer.' },
};

const TRIP_ROWS = [
  ['De', (route) => airportLabel(route.origin)],
  ['Para', (route) => airportLabel(route.destination)],
  ['Ida', (route) => formatDateLong(route.departDate)],
  ['Volta', (route) => (route.returnDate ? formatDateLong(route.returnDate) : 'Só ida')],
];
const WISH_ROWS = [
  ['Preço máximo', (route) => formatPrice(route.maxPrice)],
  ['Escalas', (route) => STOPS_LABEL[route.stops]],
  ['Apelido', (route) => route.nickname || 'Sem apelido'],
];

/** No meio de "de X para Y", frases como "Só ida" perdem a maiúscula; nomes e apelidos, não. */
function inSentence(name, text, route) {
  const isPhrase = name === 'Volta' || name === 'Escalas' || (name === 'Apelido' && !route.nickname);
  return isPhrase ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

/** before = a rota como está hoje: o que mudou aparece como "de X para Y". */
function summary(route, { full, before = null }) {
  const rows = [...TRIP_ROWS, ...(full ? WISH_ROWS : [])]
    .filter(([name]) => name !== 'Apelido' || route.nickname || before?.nickname)
    .map(([name, read]) => {
      const value = read(route);
      const old = before ? read(before) : value;
      if (old === value) return [name, value];
      return [name, [el('span', { class: 'was' }, `de ${inSentence(name, old, before)} para `), inSentence(name, value, route)]];
    });
  return el(
    'section',
    { class: 'panel' },
    signs(route),
    el('dl', { class: 'fact-list' }, rows.map(([name, value]) => el('div', {}, el('dt', {}, name), el('dd', {}, value)))),
  );
}

/** Motivo que impede o envio agora, se houver. */
function blockedReason({ command, label }, { routes, repoUrl }) {
  if (!repoUrl) return 'Não consegui descobrir o endereço do seu projeto no GitHub. Confira a internet e toque em Tentar de novo.';
  if (command.action === 'add') return null;
  if (!routes.some((route) => route.id === command.id)) return 'Esta rota não existe mais.';
  if (command.action !== 'resume') return null;
  const awake = routes.map((route) => (route.id === command.id ? { ...route, paused: false } : route));
  const { errors } = validateRoute(label, { routes: awake, ignoreId: command.id });
  return Object.values(errors)[0] ?? null;
}

export function sendScreen(ctx) {
  const { data, goBack, goHome, refresh } = ctx;
  const request = readPrepared();
  if (!request?.command || !request.label) return null;
  const { command, label } = request;
  const text = TEXTS[command.action];
  const blocked = blockedReason(request, data);
  const original = data.routes.find((route) => route.id === command.id);
  const hasRoute = command.action === 'add' || command.action === 'edit';
  const unknownCodes = hasRoute ? [label.origin, label.destination].filter((code) => !findAirport(code)) : [];
  const restarts = command.action === 'edit' && original && !sameTrip(original, command.route);
  let opened = false;

  const open = !blocked && externalLink(
    buildIssueUrl(data.repoUrl, command, label),
    {
      class: `button button-large ${command.action === 'remove' ? 'button-danger' : 'button-primary'}`,
      'data-foco': 'abrir-github',
      onclick: (event) => {
        // O primeiro toque segue o link; os seguintes não abrem outra aba.
        if (opened) {
          event.preventDefault();
          return;
        }
        opened = true;
        rememberSent(request);
        if (request.draft) clearDraft(request.draft);
        savePrepared(null);
        open.setAttribute('aria-disabled', 'true');
        open.classList.add('is-busy');
        announce('Abrindo o GitHub em outra aba.');
        setTimeout(goHome, 900);
      },
    },
    text.open,
    icon('external'),
  );

  const steps = [
    ['O GitHub abre em outra aba', 'O pedido já vai escrito. Se ele pedir, entre com a conta dona deste radar.'],
    [['Toque no botão verde ', el('span', { class: 'create', lang: 'en' }, 'Create')], 'Fica no fim da página, em inglês. Não precisa mudar nada.'],
    ['Volte para cá', 'A mudança aparece sozinha em 1 ou 2 minutos.'],
  ];

  return {
    title: `${text.title} · Radar de Passagens`,
    live: Boolean(blocked),
    nodes: [
      backLink(ctx, hasRoute ? 'Voltar e corrigir' : 'Voltar'),
      globalBanners(ctx).filter((node) => node.dataset.banner === 'offline'),
      pageTitle(text.title),
      text.note && el('p', { class: 'lead' }, text.note),
      restarts && banner({
        tone: 'warn',
        title: 'O histórico desta rota vai recomeçar',
        body: 'Você mudou aeroporto, data ou escalas, então é outra viagem. Os preços já vistos serão apagados.',
      }),
      unknownCodes.map((code) => banner({
        key: 'codigo',
        tone: 'warn',
        title: `${code} não está na nossa lista`,
        body: 'Se o código estiver errado, o Radar não vai achar voos.',
      })),
      summary(label, { full: hasRoute, before: command.action === 'edit' ? original : null }),
      !blocked && el('section', { class: 'plan', id: 'conta' }, el('h2', {}, 'Depois desta mudança'), planPreview(previewPlan(data.routes, command))),
      blocked
        ? banner({
          tone: 'bad',
          title: 'Não dá para enviar agora',
          body: blocked,
          action: !data.repoUrl && el('button', { type: 'button', class: 'button button-secondary', onclick: refresh }, icon('refresh'), 'Tentar de novo'),
        })
        : [
          el('h2', {}, 'O que vai acontecer'),
          el('ol', { class: 'steps' }, steps.map(([title, body]) => el('li', {}, el('strong', {}, title), el('span', {}, body)))),
          signInHelp(', volte aqui e toque em “Abrir de novo”.'),
          privacyNote(),
          el(
            'p',
            { class: 'actions' },
            open,
            text.keep && el('button', { type: 'button', class: 'button button-secondary button-large', onclick: goBack }, text.keep),
          ),
        ],
    ],
  };
}
