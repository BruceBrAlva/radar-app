// Guarda a casca do app e os últimos dados para abrir sem internet. Os dados ficam guardados
// trancados, como chegam. Só é instalado depois que o aparelho abre os dados (app.js).
// Tudo é "rede primeiro": a cópia guardada só entra quando a rede falha ou demora,
// então uma versão nova do site nunca fica presa.

const PREFIX = 'radar-passagens-';
const CACHE = `${PREFIX}v2`;
const SAVED_AT_HEADER = 'x-radar-salvo-em'; // o mesmo nome está em dados.js
const SHELL_TIMEOUT_MS = 5000;
const DATA_TIMEOUT_MS = 10_000;

const SHELL = [
  './',
  './estilo.css',
  './app.js',
  './acesso.js',
  './aeroportos.js',
  './armazem.js',
  './dados.js',
  './endereco-porteiro.js',
  './formato.js',
  './grafico.js',
  './limpeza.js',
  './pedidos.js',
  './porteiro.js',
  './situacao.js',
  './ui.js',
  './lib/cofre.js',
  './lib/comando.js',
  './lib/plano.js',
  './lib/validar.js',
  './telas/campo-aeroporto.js',
  './telas/como-funciona.js',
  './telas/comum.js',
  './telas/enviar.js',
  './telas/formulario.js',
  './telas/inicio.js',
  './telas/rota.js',
  './telas/trancada.js',
  './telas/trancar.js',
  './manifest.webmanifest',
  './icones/icone.svg',
  './icones/icone-192.png',
];
const DATA = './data/radar.json';

const scopePath = new URL('./', self.location).pathname;
const isData = (path) => path.startsWith('data/');

/** Endereço sem o "?t=", para cada arquivo ter uma cópia só. */
function cacheKey(url) {
  const clean = new URL(url);
  clean.search = '';
  clean.hash = '';
  if (clean.pathname === `${scopePath}index.html`) clean.pathname = scopePath;
  return clean.href;
}

async function save(url, response) {
  const cache = await caches.open(CACHE);
  const headers = new Headers({
    'content-type': response.headers.get('content-type') ?? 'application/octet-stream',
    [SAVED_AT_HEADER]: new Date().toISOString(),
  });
  await cache.put(cacheKey(url), new Response(await response.blob(), { headers }));
}

async function fetchAndSave(url, options) {
  const response = await fetch(url, options);
  if (response.ok && !response.redirected) await save(url, response.clone()).catch(() => {});
  return response;
}

async function networkFirst(event, url, options, timeoutMs) {
  const network = fetchAndSave(url, options);
  event.waitUntil(network.catch(() => {}));
  const saved = async () => (await caches.open(CACHE)).match(cacheKey(url));
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(saved()), timeoutMs);
  });
  try {
    // Se a rede demora e há cópia, usa a cópia; se não há, continua esperando a rede.
    const response = (await Promise.race([network, timeout])) ?? (await network);
    if (response.status < 500) return response;
    return (await saved()) ?? response;
  } catch (error) {
    const copy = await saved();
    if (copy) return copy;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const fresh = { cache: 'reload' };
    await Promise.all(SHELL.map(async (path) => {
      const response = await fetch(path, fresh);
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      await save(new URL(path, self.location).href, response);
    }));
    await fetchAndSave(new URL(DATA, self.location).href, fresh).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    // O endereço github.io é dividido com outros projetos do dono: só apaga o que é nosso.
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) return;
  const path = url.pathname.slice(scopePath.length);
  if (isData(path)) {
    event.respondWith(networkFirst(event, url.href, { cache: 'no-store' }, DATA_TIMEOUT_MS));
  } else {
    event.respondWith(networkFirst(event, url.href, { cache: 'no-cache' }, SHELL_TIMEOUT_MS));
  }
});
