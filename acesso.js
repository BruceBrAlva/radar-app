// A chave que abre os dados. Ela fica só neste aparelho: nunca vai para o console, para mensagens
// de erro ou para um endereço enviado a servidor (o que vem depois de "#" não sai do navegador).

import { read, write } from './armazem.js';
import { isKey } from './lib/cofre.js';

const KEY = 'chave';
const UNCHECKED = 'chave-a-conferir'; // chegou quando não dava para testar

let offered = null; // acabou de chegar: só é guardada depois de abrir os dados

function stored(name) {
  const key = read(name);
  return isKey(key) ? key : null;
}

/** O navegador só sabe abrir os dados em https ou no próprio computador. */
export const canOpen = () => Boolean(globalThis.crypto?.subtle);

export const hasNewKey = () => Boolean(offered ?? stored(UNCHECKED));

/** Da mais nova para a mais antiga. */
export const keysToTry = () => [...new Set([offered, stored(UNCHECKED), stored(KEY)])].filter(Boolean);

export function offerKey(key) {
  offered = key;
}

/** Esta chave abriu os dados. Se é a que já estava guardada, não há o que gravar. */
export function acceptKey(key) {
  if (key === offered || key === stored(UNCHECKED)) write(KEY, key);
}

/** Não deu para testar agora: a chave nova espera guardada. Devolve se ela acabou de chegar. */
export function keepNewKey() {
  const isNew = offered !== null;
  if (isNew) write(UNCHECKED, offered);
  offered = null;
  return isNew;
}

export function dropNewKey() {
  offered = null;
  write(UNCHECKED, null);
}

/** Encontra a chave no link inteiro, só no código ou no meio de uma mensagem. null se não houver. */
export function keyFromText(text) {
  const compact = text.replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, ''); // o link pode vir quebrado em linhas
  const inLink = /\/abrir\/([\w-]{43})/.exec(compact)?.[1];
  return [inLink, compact, ...text.split(/[^\w-]+/)].find(isKey) ?? null;
}

const linkTo = (key) => `${new URL('./', location.href).href}#/abrir/${key}`;

/** null se o navegador apagou a chave enquanto a página estava aberta. */
export function secretLink() {
  const key = stored(KEY);
  return key && linkTo(key);
}

/** O mesmo endereço em https, levando junto o link que a pessoa abriu. */
export function secureAddress() {
  const [key] = keysToTry();
  return (key ? linkTo(key) : location.href).replace(/^http:/, 'https:');
}
