// Entrada por senha. O site não tem como conferir senha: ele pergunta ao programa do dono no
// Google, que devolve a chave dos dados se ela estiver certa. A senha não é guardada aqui.

import { DOOR_URL } from './endereco-porteiro.js';
import { isKey } from './lib/cofre.js';

const TIMEOUT_MS = 20_000;
const TRY_LATER = 'Não consegui conferir a senha agora. Espere um pouco ou entre com o link secreto.';
const PROBLEMS = {
  senha: 'Senha errada. Confira as maiúsculas e tente de novo.',
  esperar: 'Muitas senhas erradas seguidas. Espere 10 minutos ou entre com o link secreto.',
  configurar: 'A senha ainda não foi cadastrada no Google.',
};

export const hasDoor = Boolean(DOOR_URL);

/** Devolve { key } ou { problem }. */
export async function askDoor(password) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(DOOR_URL, {
      method: 'POST',
      // Com outro tipo, o navegador faria uma consulta antes, que o Google não responde.
      headers: { 'content-type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ senha: password }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: controller.signal,
    });
    const answer = await response.json();
    if (answer?.ok === true && isKey(answer.chave)) return { key: answer.chave };
    return { problem: Object.hasOwn(PROBLEMS, answer?.motivo ?? '') ? PROBLEMS[answer.motivo] : TRY_LATER };
  } catch {
    return {
      problem: navigator.onLine
        ? TRY_LATER
        : 'Você está sem internet. Conecte e tente de novo.',
    };
  } finally {
    clearTimeout(timer);
  }
}
