// O que fica guardado neste aparelho. O navegador pode bloquear ou limpar tudo a qualquer hora:
// nada pode quebrar por causa disso.

// O endereço github.io é dividido com outros projetos do dono: o nome completo evita confusão.
const PREFIX = 'radar-passagens-'; // o mesmo nome está em sw.js

const memory = new Map(); // o que o navegador não deixou gravar vale enquanto a página estiver aberta

export function read(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key));
  } catch {
    return null;
  }
}

export function write(key, value) {
  memory.delete(key);
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    if (value !== null) memory.set(key, value);
  }
}

/** Apaga a chave, os rascunhos e os pedidos deste aparelho. */
export function clearStorage() {
  memory.clear();
  try {
    for (const name of Object.keys(localStorage)) {
      if (name.startsWith(PREFIX)) localStorage.removeItem(name);
    }
  } catch {
    // Sem acesso ao armazenamento não há o que apagar.
  }
}

/** Apaga as cópias para abrir sem internet e o service worker que as faz. */
export async function clearCopies() {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    // No meio da instalação ele ainda está gravando: apagar antes do fim deixaria cópias para trás.
    const installing = registration?.installing;
    if (installing) await new Promise((resolve) => installing.addEventListener('statechange', resolve, { once: true }));
    await registration?.unregister();
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX)) await caches.delete(name);
    }
  } catch {
    // Sem service worker não há cópias.
  }
}
