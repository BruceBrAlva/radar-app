// Ponto de entrada: endereços das telas, a tranca, atualização dos dados e instalação.

import { acceptKey, canOpen, dropNewKey, hasNewKey, keepNewKey, keyFromText, keysToTry, offerKey } from './acesso.js';
import { clearCopies, clearStorage } from './armazem.js';
import { forgetData, loadData } from './dados.js';
import { forgetSent, isApplied, isWatching, readSent } from './pedidos.js';
import { hasDoor } from './porteiro.js';
import { summarize } from './situacao.js';
import { announce, el, hideToast, toast } from './ui.js';
import { pageTitle, routeName } from './telas/comum.js';
import { homeScreen } from './telas/inicio.js';
import { routeScreen } from './telas/rota.js';
import { formScreen } from './telas/formulario.js';
import { sendScreen } from './telas/enviar.js';
import { howScreen } from './telas/como-funciona.js';
import { lockDeviceScreen } from './telas/trancar.js';
import { loadErrorScreen, loadingScreen, lockScreen } from './telas/trancada.js';

const POLL_MS = 15_000;
const REFRESH_AFTER_MS = 60_000; // ao voltar para o app
const RESTART_AFTER_MS = 12 * 3_600_000; // app aberto há muito tempo pega a versão nova do site

const main = document.getElementById('conteudo');
const demoRibbon = document.getElementById('demo');
const menu = document.getElementById('menu');
const howLink = document.getElementById('link-como');
const startedAt = Date.now();
const historyCache = new Map();

const SCREENS = [
  [/^#\/nova$/, formScreen, () => ({ mode: 'add' })],
  [/^#\/editar\/(r\d+)$/, formScreen, (id) => ({ mode: 'edit', id })],
  [/^#\/duplicar\/(r\d+)$/, formScreen, (id) => ({ mode: 'duplicate', id })],
  [/^#\/rota\/(r\d+)$/, routeScreen, (id) => ({ id })],
  [/^#\/enviar$/, sendScreen, () => ({})],
  [/^#\/como-funciona$/, howScreen, () => ({})],
  [/^#\/trancar$/, lockDeviceScreen, () => ({})],
];
const SECRET_LINK = /^#\/abrir(\/|$)/;

let locked = !canOpen() || !keysToTry().length; // trancado, só a tela trancada aparece
let lockProblem = null; // por que o último link não serviu
let session = 0; // muda ao trancar: o que ainda estiver chegando é ignorado
let data = null;
let loadFailed = false;
let loadedAt = 0;
let loading = null;
let showRefreshing = false;
let screenIsLive = true;
let lastSignature = '';

// --- Endereços e botão voltar ----------------------------------------------
// Cada entrada do histórico guarda sua posição e onde está a tela inicial mais próxima.

let position = -1;
let homePosition = null;
const places = new Map(); // posição => { scroll, focus }

const isHow = () => location.hash === '#/como-funciona';
const isHome = () => !SCREENS.some(([pattern]) => pattern.test(location.hash));

function trackEntry() {
  const state = history.state;
  if (state && Number.isInteger(state.radar)) {
    position = state.radar;
    homePosition = state.home;
    return false;
  }
  position += 1;
  if (isHome()) homePosition = position;
  history.replaceState({ radar: position, home: homePosition }, '');
  return true;
}

function rememberPlace() {
  places.set(position, { scroll: scrollY, focus: document.activeElement?.dataset?.foco ?? null });
}

function navigate(hash) {
  location.hash = hash;
}

function goHome() {
  if (isHome()) return;
  if (homePosition !== null && homePosition < position) {
    history.go(homePosition - position);
    return;
  }
  homePosition = position;
  history.replaceState({ radar: position, home: position }, '', '#/');
  places.delete(position);
  render({ focusTitle: true });
}

function goBack() {
  if (position > 0) history.back();
  else goHome();
}

function focusTitle() {
  main.querySelector('h1')?.focus({ preventScroll: true });
}

const byFocusKey = (key) => (key ? main.querySelector(`[data-foco="${CSS.escape(key)}"]`) : null);

addEventListener('hashchange', (event) => {
  rememberPlace();
  hideToast();
  // Quem parou na tela trancada de uma rota e então abriu o link secreto volta para a rota.
  takeSecretLink(locked ? new URL(event.oldURL).hash : '');
  const isNew = trackEntry();
  render();
  const place = isNew ? null : places.get(position);
  scrollTo(0, place?.scroll ?? 0);
  const target = byFocusKey(place?.focus);
  if (target) target.focus({ preventScroll: true });
  else focusTitle();
});

// --- Desenho ----------------------------------------------------------------

function brokenScreen() {
  return {
    title: 'Radar de Passagens',
    nodes: [
      pageTitle('Algo deu errado nesta tela'),
      el('p', { class: 'lead' }, 'Suas rotas não foram afetadas. Recarregue a página para tentar de novo.'),
      el('p', {}, el('button', { type: 'button', class: 'button button-primary', onclick: () => location.reload() }, 'Recarregar')),
    ],
  };
}

function currentScreen() {
  const askRefresh = () => refresh({ asked: true });
  if (locked) return lockScreen({ problem: lockProblem, tryKey });
  if (!data) return loadFailed ? loadErrorScreen({ refresh: askRefresh }) : loadingScreen();
  const now = new Date();
  const match = SCREENS.map(([pattern, screen, read]) => {
    const found = pattern.exec(location.hash);
    return found && { screen, params: read(found[1]) };
  }).find(Boolean) ?? { screen: homeScreen, params: {} };
  const ctx = {
    data,
    now,
    params: match.params,
    summary: summarize(data, now),
    loadFailed,
    refreshing: showRefreshing,
    historyCache,
    navigate,
    goHome,
    goBack,
    refresh: askRefresh,
    rerender: render,
    lockDevice,
  };
  return match.screen(ctx);
}

function signature() {
  const sent = readSent();
  return JSON.stringify([
    data, loadFailed, showRefreshing, sent, sent.map((item) => isWatching(item)),
    Math.floor(Date.now() / 300_000), // os textos "hoje", "ontem" e "antigo" mudam com a hora
  ]);
}

function render({ focusTitle: toTitle = false } = {}) {
  let screen;
  try {
    screen = currentScreen();
  } catch (error) {
    console.error(error);
    screen = brokenScreen();
  }
  if (!screen) {
    goHome();
    return;
  }
  const focused = main.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
  const opened = [...main.querySelectorAll('details[open]')].map((node) => node.dataset.foco);
  main.replaceChildren(...screen.nodes.flat(Infinity).filter(Boolean));
  for (const key of opened) byFocusKey(key)?.setAttribute('open', '');
  document.title = screen.title;
  screenIsLive = screen.live !== false;
  menu.hidden = !data;
  demoRibbon.hidden = data?.status.demo !== true;
  if (isHow()) howLink.setAttribute('aria-current', 'page');
  else howLink.removeAttribute('aria-current');
  lastSignature = signature();
  if (toTitle) {
    scrollTo(0, 0);
    focusTitle();
  } else byFocusKey(focused)?.focus({ preventScroll: true });
}

function renderIfChanged() {
  if (screenIsLive && signature() !== lastSignature) render();
}

// --- A tranca -----------------------------------------------------------------

const KEEPS_OLD = 'Continuo com o que já estava neste aparelho.';

/** Tira a chave do endereço antes de qualquer outra coisa e tenta abrir os dados com ela. */
function takeSecretLink(landing = '') {
  if (!SECRET_LINK.test(location.hash)) return;
  const key = keyFromText(location.hash);
  history.replaceState(null, '', landing || '#/');
  if (!key) {
    if (locked) lockProblem = 'Este link está incompleto. Copie de novo, do começo ao fim, e cole aqui.';
    else toast(`Este link está incompleto. ${KEEPS_OLD}`);
    return;
  }
  if (canOpen()) locked = false; // mostra que está abrindo
  if (!data) loadFailed = false;
  tryKey(key);
}

/** Devolve o que deu errado, ou null. A chave que já funciona só é trocada se a nova abrir. */
async function tryKey(key) {
  const current = session;
  while (loading) await loading;
  if (current !== session) return null; // trancaram enquanto esperava: não pode reabrir sozinho
  offerKey(key);
  await refresh();
  return locked ? lockProblem : null;
}

function closeRadar(problem = null) {
  data = null;
  loadedAt = 0;
  loadFailed = false;
  locked = true;
  lockProblem = problem;
  historyCache.clear();
  forgetData();
}

/** Deixa de esperar os dados que estiverem chegando, para o Radar não reabrir sozinho. */
function stopLoading() {
  session += 1;
  loading = null;
  showRefreshing = false;
}

function lockDevice() {
  const unfinished = loading;
  stopLoading();
  clearStorage();
  dropNewKey();
  closeRadar();
  loading = (async () => {
    await unfinished; // o service worker ainda pode estar guardando o que ela trouxe
    await clearCopies();
    hasWorker = false;
    loading = null;
  })();
  render();
  goHome();
}

// Trancaram ou abriram o Radar em outra aba deste aparelho.
addEventListener('storage', () => {
  if (locked) refresh();
  else if (!keysToTry().length) {
    stopLoading();
    closeRadar();
    render({ focusTitle: true });
  }
});

// --- Dados --------------------------------------------------------------------

const DONE = {
  add: 'Pronto! Rota adicionada: ',
  edit: 'Pronto! Rota atualizada: ',
  pause: 'Pronto! Rota pausada: ',
  resume: 'Pronto! Rota reativada: ',
  remove: 'Pronto! Rota removida: ',
};

function settleSent() {
  for (const item of readSent()) {
    if (!isApplied(item.command, data.routes)) continue;
    forgetSent(item);
    toast(`${DONE[item.command.action]}${routeName(item.label)}.`);
  }
}

/** Não dá para saber agora se a chave nova serve: ela fica guardada, e a tentativa se repete. */
function checkLater() {
  if (!keepNewKey()) return;
  locked = false;
  if (data) toast('Não deu para conferir o link novo agora. Tento de novo quando a internet voltar.');
}

function openRadar({ key, data: fresh }, newestKey) {
  data = fresh;
  loadFailed = false;
  loadedAt = Date.now();
  locked = false;
  lockProblem = null;
  acceptKey(key);
  if (key !== newestKey && data.savedAt) checkLater();
  else {
    if (key !== newestKey) toast(`Este link não abre o Radar. ${KEEPS_OLD}`);
    dropNewKey();
  }
  settleSent();
  startWorker();
}

async function load() {
  const current = session;
  const wasLocked = locked;
  const keys = keysToTry();
  let result = null;
  let failure = null;
  try {
    result = await loadData(keys);
  } catch (error) {
    failure = error;
  }
  if (current !== session) return;

  if (result) openRadar(result, keys[0]);
  else if (failure.code === 'wrong_key') {
    closeRadar(hasNewKey()
      ? 'Este link não abre este radar. Confira se é o mais novo que você recebeu.'
      : `O acesso guardado neste aparelho não vale mais. ${hasDoor ? 'Digite a senha de novo.' : 'Abra ou cole o link novo.'}`);
    dropNewKey();
  } else {
    loadFailed = true;
    checkLater();
  }

  const wasAsked = showRefreshing;
  showRefreshing = false;
  loading = null;
  if (locked === wasLocked) renderIfChanged();
  else {
    render({ focusTitle: true });
    if (lockProblem) announce(lockProblem);
  }
  if (wasAsked) announce(loadFailed || data?.savedAt ? 'Não consegui atualizar agora.' : 'Dados atualizados.');
}

/** asked = a pessoa tocou em Atualizar; mostra o andamento. */
function refresh({ asked = false } = {}) {
  if (!canOpen() || !keysToTry().length) return Promise.resolve();
  if (asked && !showRefreshing) {
    showRefreshing = true;
    renderIfChanged();
  }
  loading ??= load();
  return loading;
}

setInterval(() => {
  if (document.visibilityState !== 'visible' || locked) return;
  if (!data || readSent().some((item) => isWatching(item))) refresh();
  else renderIfChanged();
}, POLL_MS);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (Date.now() - startedAt > RESTART_AFTER_MS && screenIsLive) location.reload();
  else if (Date.now() - loadedAt > REFRESH_AFTER_MS || readSent().length) refresh();
});
addEventListener('online', () => refresh());
addEventListener('offline', () => refresh());

// --- Início ---------------------------------------------------------------------

let hasWorker = false;

/** Só depois de abrir os dados: um aparelho trancado não guarda nada. */
function startWorker() {
  if (hasWorker || !('serviceWorker' in navigator)) return;
  hasWorker = true;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {
    // Sem service worker o site funciona igual, só não abre sem internet.
  });
}

history.scrollRestoration = 'manual';
document.getElementById('pular').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
takeSecretLink();
trackEntry();
render();
refresh();
