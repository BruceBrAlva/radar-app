// O que aparece antes de os dados abrirem: nada aqui pode depender deles.

import { canOpen, hasNewKey, keyFromText, secureAddress } from '../acesso.js';
import { askDoor, hasDoor } from '../porteiro.js';
import { announce, el, icon } from '../ui.js';
import { pageTitle } from './comum.js';

const TITLE = 'Radar de Passagens';

export const loadingScreen = () => ({
  title: TITLE,
  nodes: [el('p', { class: 'loading' }, 'Abrindo o Radar…')],
});

export function loadErrorScreen({ refresh }) {
  const lead = navigator.onLine
    ? 'O site abriu, mas os preços não vieram. Espere um pouco e tente de novo.'
    : 'Você está sem internet, e este aparelho ainda não tem dados salvos.';
  return {
    title: TITLE,
    nodes: [
      pageTitle('Não consegui carregar seus dados'),
      el('p', { class: 'lead' }, hasNewKey()
        ? 'Os dados não vieram, talvez por falta de internet. Seu acesso já está guardado: o Radar abre sozinho assim que der.'
        : lead),
      el('p', {}, el('button', { type: 'button', class: 'button button-primary', 'data-foco': 'tentar', onclick: refresh }, icon('refresh'), 'Tentar de novo')),
    ],
  };
}

function unsupportedScreen() {
  const insecure = location.protocol === 'http:';
  return {
    title: TITLE,
    live: false,
    nodes: [
      pageTitle('Não dá para abrir o Radar por aqui'),
      el('p', { class: 'lead' }, insecure
        ? 'Este endereço não é seguro. Use o que começa com https.'
        : 'Este navegador é antigo demais. Atualize o navegador e tente de novo.'),
      insecure && el('p', {}, el('button', { type: 'button', class: 'button button-primary', onclick: () => location.replace(secureAddress()) }, 'Abrir o endereço seguro')),
    ],
  };
}

/**
 * Um campo e o botão "Abrir". read(texto) devolve { key } ou { problem }, já ou depois de esperar.
 * tryKey(chave) resolve com o novo problema ou, se não houver, com null: a tela já terá mudado.
 */
function entry({ id, label, input: attributes, extra, problem = null, read, tryKey }) {
  const error = el('p', { class: 'error', id: `erro-${id}`, hidden: true });
  const input = el('input', {
    id: `campo-${id}`,
    autocapitalize: 'none',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
    'data-foco': `campo-${id}`,
    'aria-describedby': error.id,
    ...attributes,
  });
  const button = el('button', { type: 'submit', class: 'button button-primary button-large' }, 'Abrir');
  let busy = false;

  function showProblem(message) {
    error.hidden = !message;
    error.replaceChildren(...(message ? [icon('alert'), el('span', {}, message)] : []));
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function setBusy(value) {
    busy = value;
    button.textContent = value ? 'Abrindo…' : 'Abrir';
    if (value) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    showProblem(null);
    const answer = await read(input.value);
    const failure = answer.key ? await tryKey(answer.key, answer) : answer.problem;
    setBusy(false);
    if (!failure) return;
    showProblem(failure);
    input.focus();
    announce(failure);
  }

  showProblem(problem);
  return el(
    'form',
    { class: 'panel', novalidate: true, onsubmit: submit },
    el('div', { class: 'field' }, el('label', { for: input.id }, label), input, error),
    extra?.(input),
    button,
  );
}

const passwordEntry = (tryKey) => entry({
  id: 'senha',
  label: 'Senha',
  input: { type: 'password', autocomplete: 'current-password' },
  extra: (input) => el(
    'label',
    { class: 'show-password' },
    el('input', { type: 'checkbox', onchange: (event) => { input.type = event.target.checked ? 'text' : 'password'; } }),
    el('span', {}, 'Mostrar a senha'),
  ),
  read(text) {
    if (!text.trim()) return { problem: 'Digite sua senha.' };
    const key = keyFromText(text); // colaram o link secreto no campo da senha
    return key ? { key, isLink: true } : askDoor(text);
  },
  async tryKey(key, { isLink }) {
    const failure = await tryKey(key);
    // Senha certa e chave que não abre: trocaram a chave do app e esqueceram a cópia do Google.
    return failure && !isLink
      ? 'A senha está certa, mas a CHAVE guardada no Google está desatualizada. Entre com o link secreto e atualize a CHAVE lá.'
      : failure;
  },
});

const linkEntry = (tryKey, problem) => entry({
  id: 'chave',
  label: 'Link ou código',
  input: { type: 'text', autocomplete: 'off' },
  problem,
  read(text) {
    const key = keyFromText(text);
    if (key) return { key };
    return { problem: text.trim() ? 'Isso não parece o link secreto. Copie de novo, do começo ao fim.' : 'Cole aqui o link ou o código.' };
  },
  tryKey,
});

/** Tela trancada. problem = por que o último link, ou o acesso guardado, não serviu. */
export function lockScreen({ problem, tryKey }) {
  if (!canOpen()) return unsupportedScreen();
  const byLink = linkEntry(tryKey, problem);
  return {
    title: TITLE,
    live: false,
    nodes: [
      el('p', { class: 'signs signs-large', 'aria-hidden': 'true' }, el('span', { class: 'sign sign-icon' }, icon('lock'))),
      pageTitle('Este radar é particular'),
      hasDoor
        ? [
          el('p', { class: 'lead' }, 'Digite sua senha para abrir o Radar neste aparelho.'),
          passwordEntry(tryKey),
          el('p', { class: 'hint' }, 'O aparelho guarda o acesso, e você não digita toda vez. No iPhone, o Radar instalado na tela inicial pede a senha mais uma vez, só na primeira abertura.'),
          el('details', { class: 'disclosure', open: Boolean(problem) }, el('summary', {}, 'Entrar com o link secreto'), byLink),
          el(
            'details',
            { class: 'disclosure' },
            el('summary', {}, 'Esqueci a senha'),
            el('p', {}, 'Em um aparelho que já abre o Radar, toque em “Como funciona” e depois em “Copiar link secreto”. O link abre aqui sem senha.'),
            el('p', {}, 'Se nenhum aparelho abre, a senha está no seu projeto do Radar em script.google.com: Configurações do projeto, Propriedades do script, linha SENHA. Lá também dá para trocar.'),
          ),
        ]
        : [
          el('p', { class: 'lead' }, 'Abra o link secreto que você recebeu. Se preferir, cole aqui o link ou o código.'),
          byLink,
          el('p', { class: 'hint' }, 'No iPhone, o Radar instalado na tela inicial não enxerga o link que você abriu no Safari. Copie o link e cole aqui.'),
          el('p', { class: 'hint' }, 'Não tem mais o link? Em um aparelho que já abre este radar, toque em “Como funciona” e copie de novo.'),
        ],
    ],
  };
}
