// Partes usadas por mais de uma tela.

import { MAX_ACTIVE_ROUTES, describeInterval } from '../lib/plano.js';
import { cityName } from '../aeroportos.js';
import { secretLink } from '../acesso.js';
import { hasDoor } from '../porteiro.js';
import { formatNumber, formatPrice, formatWhen, plural } from '../formato.js';
import { priceLabel } from '../situacao.js';
import { banner, el, externalLink, hiddenText, icon, link, time, toast } from '../ui.js';

/** "São Paulo para Lisboa" */
export const routeName = (route) => `${cityName(route.origin)} para ${cityName(route.destination)}`;

/** Placas de aeroporto com os códigos de origem e destino. */
export function signs(route, size = '') {
  return el(
    'p',
    { class: `signs ${size}`.trim(), 'aria-hidden': 'true' },
    el('span', { class: 'sign' }, route.origin),
    el('span', { class: 'signs-path' }),
    route.returnDate && el('span', { class: 'signs-return' }),
    el('span', { class: 'sign' }, route.destination),
  );
}

const TONE_ICON = { good: 'check', warn: 'alert', plain: 'up', muted: 'pause' };
const KIND_ICON = { waiting: 'clock', expired: 'clock', old: 'clock' };

/** Preço em destaque com a situação da rota. */
export function priceBlock(route, state, status) {
  const pill = el(
    'p',
    { class: `pill pill-${state.tone}`, 'data-situacao': state.kind },
    icon(KIND_ICON[state.kind] ?? TONE_ICON[state.tone]),
    el('span', {}, state.text),
  );
  if (state.price === null) {
    return el('div', { class: 'price-block' }, pill, state.note && el('p', { class: 'price-note' }, state.note));
  }
  return el(
    'div',
    { class: 'price-block' },
    el(
      'p',
      { class: `price${state.old ? ' price-old' : ''}` },
      hiddenText(`${state.old ? 'Último preço encontrado' : 'Preço visto'} ${state.seen}: `),
      el('strong', {}, formatPrice(state.price)),
      ' ',
      el('span', { class: 'price-kind' }, priceLabel(route, status)),
    ),
    el(
      'p',
      { class: 'price-seen', 'aria-hidden': 'true' }, // já lido junto do preço
      state.old && icon('clock'),
      el('span', {}, state.old ? 'Último preço encontrado: ' : 'Visto ', time(state.seenAt, state.seen)),
    ),
    pill,
    state.note && el('p', { class: 'price-note' }, state.note),
  );
}

export const flightLink = (url, route) =>
  url && externalLink(
    url,
    { class: 'button button-secondary', 'data-foco': `voo-${route.id}` },
    'Ver voo',
    hiddenText(` de ${routeName(route)} no Google, em outra aba`),
    icon('external'),
  );

export const PRIVACY = `Só quem tem ${hasDoor ? 'sua senha ou ' : ''}seu link secreto vê suas rotas.`;

export const privacyNote = () => el('p', { class: 'hint privacy-note' }, icon('lock'), el('span', {}, PRIVACY));

/** Botão que copia o link secreto. O link só entra na página se o navegador não deixar copiar. */
export function copyLink() {
  const box = el('div', { class: 'copy-link' });
  const showLink = (url) => {
    const input = el('input', { id: 'link-secreto', type: 'text', readonly: true, value: url, onfocus: () => input.select() });
    box.replaceChildren(el('div', { class: 'field' }, el('label', { for: input.id }, 'Não consegui copiar sozinho. Copie o link daqui:'), input));
    input.focus();
  };
  const copy = async () => {
    const url = secretLink();
    if (!url) {
      toast(`O navegador esqueceu o acesso. ${hasDoor ? 'Recarregue e digite a senha.' : 'Abra o link secreto de novo.'}`);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copiado. Agora é só colar.');
    } catch {
      showLink(url);
    }
  };
  box.append(el('button', { type: 'button', class: 'button button-secondary', 'data-foco': 'copiar-link', onclick: copy }, icon('copy'), 'Copiar link secreto'));
  return box;
}

/** O projeto no GitHub é particular: para quem não entrou na conta, ele responde "não existe". */
export const signInHelp = (then) => el(
  'p',
  { class: 'hint' },
  'Se aparecer uma página de erro (404), ',
  externalLink('https://github.com/login', { class: 'text-link text-link-long', 'data-foco': 'entrar-github' }, 'entre na sua conta do GitHub', icon('external')),
  then,
);

/** Conta das buscas antes de enviar um pedido. */
export function planPreview({ before, after }) {
  if (!after.activeRoutes) {
    return el('p', {}, 'Nenhuma rota ativa: o Radar para de fazer buscas.');
  }
  if (after.activeRoutes > MAX_ACTIVE_ROUTES) {
    return el('p', {}, `Você já tem ${MAX_ACTIVE_ROUTES} rotas ativas, que é o máximo. Pause ou remova uma antes de adicionar outra.`);
  }
  const perDay = after.perDay;
  const changed = before.activeRoutes > 0 && before.intervalHours !== after.intervalHours;
  return [
    el(
      'p',
      {},
      el('strong', {}, `${Number.isInteger(perDay) ? '' : 'Cerca de '}${plural(perDay, 'verificação', 'verificações')} por dia`),
      ` no total, com ${plural(after.activeRoutes, 'rota ativa', 'rotas ativas')}.`,
    ),
    el(
      'p',
      {},
      after.activeRoutes === 1 ? 'Ela será verificada ' : 'Cada uma será verificada ',
      el('strong', {}, describeInterval(after.intervalHours)),
      changed ? ` (hoje é ${describeInterval(before.intervalHours)}).` : '.',
    ),
    el('p', { class: 'hint' }, `São até ${formatNumber(after.monthlyEstimate)} buscas por mês, dentro do limite de ${after.monthlyLimit}.`),
  ];
}

/** Avisos que valem para o radar inteiro. */
export function globalBanners({ data, summary, now, loadFailed }) {
  const { status, repoUrl, savedAt, unreadable } = data;
  const list = [];
  if (savedAt) {
    list.push(banner({
      key: 'offline',
      tone: 'warn',
      iconName: 'offline',
      title: navigator.onLine ? 'Não consegui atualizar agora' : 'Sem internet',
      body: `Estes são os dados salvos neste aparelho ${formatWhen(savedAt, now)}. Os preços podem ter mudado.`,
    }));
  } else if (loadFailed) {
    list.push(banner({
      key: 'carga',
      tone: 'warn',
      iconName: 'offline',
      title: 'Não consegui atualizar agora',
      body: 'Você está vendo os dados de antes. Confira sua internet e toque em Atualizar.',
    }));
  }

  if (unreadable) {
    list.push(banner({
      key: 'ilegivel',
      tone: 'warn',
      title: `${plural(unreadable, 'rota tem', 'rotas têm')} dados que não consegui ler`,
      body: `${unreadable === 1 ? 'Ela não aparece' : 'Elas não aparecem'} na lista. Toque em Atualizar daqui a alguns minutos. Se continuar assim, adicione de novo.`,
    }));
  }

  if (status.state === 'awaiting_key') {
    list.push(banner({
      key: 'chave',
      tone: 'info',
      iconName: 'clock',
      title: 'Falta a chave para buscar os preços',
      body: [
        el(
          'p',
          {},
          'Os preços começam a aparecer quando você cadastrar no GitHub a chave da SerpApi, o serviço que consulta as passagens. No campo ',
          el('strong', {}, 'Name'),
          ', escreva exatamente ',
          el('code', {}, 'SERPAPI_KEY'),
          '.',
        ),
        repoUrl && signInHelp(' e tente de novo.'),
      ].filter(Boolean),
      action: repoUrl && externalLink(
        `${repoUrl}/settings/secrets/actions/new`,
        { class: 'button button-secondary', 'data-foco': 'chave' },
        'Cadastrar a chave no GitHub',
        icon('external'),
      ),
    }));
  } else if (summary.limitReached) {
    list.push(banner({
      key: 'limite',
      tone: 'warn',
      title: 'As buscas gratuitas deste mês acabaram',
      body: 'O Radar volta a verificar sozinho quando a cota do próximo mês começar. Até lá, os preços são os últimos encontrados.',
    }));
  } else if (summary.failure?.code === 'no_results') {
    list.push(banner({
      key: 'sem-voos',
      tone: 'warn',
      title: 'A última busca não achou voos',
      body: 'Pode ser que ainda não haja passagens à venda nessas datas. O Radar continua procurando sozinho.',
    }));
  } else if (summary.failing) {
    const reason = summary.failure?.message;
    const badKey = summary.failure?.code === 'invalid_key';
    list.push(banner({
      key: 'falha',
      tone: 'bad',
      title: 'As últimas verificações falharam',
      body: [
        reason && `Motivo: ${reason}`,
        badKey ? repoUrl && signInHelp(' e tente de novo.') : 'O Radar continua tentando sozinho. Os preços abaixo são os últimos encontrados.',
      ].filter(Boolean),
      action: badKey && repoUrl && externalLink(
        `${repoUrl}/settings/secrets/actions`,
        { class: 'button button-secondary', 'data-foco': 'chave' },
        'Conferir a chave no GitHub',
        icon('external'),
      ),
    }));
  }

  if (summary.stale && !summary.failing && !summary.limitReached) {
    list.push(banner({
      key: 'velho',
      tone: 'warn',
      iconName: 'clock',
      title: 'Os preços estão desatualizados',
      body: [
        status.lastSuccessAt
          ? `A última verificação que deu certo foi ${formatWhen(status.lastSuccessAt, now)}. O normal seria ${describeInterval(summary.plan.intervalHours)}.`
          : 'Nenhuma verificação deu certo até agora.',
        repoUrl && signInHelp(' e tente de novo.'),
      ].filter(Boolean),
      action: repoUrl && externalLink(
        `${repoUrl}/actions`,
        { class: 'text-link', 'data-foco': 'execucoes' },
        'Ver o que aconteceu no GitHub',
        icon('external'),
      ),
    }));
  }
  return list;
}

/** Linha "última verificação", sempre visível. */
export function lastCheck({ data, now, refreshing, refresh }) {
  const { lastSuccessAt } = data.status;
  return el(
    'div',
    { class: 'last-check' },
    el(
      'p',
      {},
      lastSuccessAt
        ? ['Última verificação com sucesso: ', time(lastSuccessAt, el('strong', {}, formatWhen(lastSuccessAt, now))), ' (horário de São Paulo)']
        : 'Nenhuma verificação feita ainda.',
    ),
    el(
      'button',
      { type: 'button', class: 'button button-quiet', 'data-foco': 'atualizar', 'aria-disabled': refreshing ? 'true' : null, onclick: refresh },
      icon('refresh'),
      refreshing ? 'Atualizando…' : 'Atualizar',
    ),
  );
}

export function backLink({ goBack }, text = 'Voltar') {
  return link('#/', {
    class: 'back',
    'data-foco': 'voltar',
    onclick: (event) => {
      event.preventDefault();
      goBack();
    },
  }, icon('back'), text);
}

export const pageTitle = (...children) => el('h1', { tabindex: '-1' }, ...children);
