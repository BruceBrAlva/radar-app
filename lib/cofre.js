// O cofre: o site é público, mas os dados vão embaralhados (AES-256-GCM) com uma chave aleatória
// de 256 bits. Quem não tem a chave não lê nada, e não há como adivinhar.
// Código puro, sobre a Web Crypto: roda igual no navegador e no Node.

const VERSION = 1;
const CONTEXT = new TextEncoder().encode('radar-passagens/1'); // amarra o conteúdo a este app e formato
const BLOCK = 4096; // o tamanho do arquivo não pode contar quantas rotas existem

/** 32 bytes em base64url. */
const KEY_PATTERN = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;
export const isKey = (text) => typeof text === 'string' && KEY_PATTERN.test(text);

/** code: 'wrong_key' (chave errada ou conteúdo adulterado) | 'bad_box' (não é um cofre) | 'bad_key'. */
export class VaultError extends Error {
  constructor(code) {
    super(`Cofre: ${code}`);
    this.code = code;
  }
}

function toText(bytes) {
  let binary = '';
  // Em pedaços: passar tudo de uma vez estoura o limite de argumentos em pacotes grandes.
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function toBytes(text) {
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text)) throw new VaultError('bad_box');
  try {
    return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
  } catch {
    throw new VaultError('bad_box');
  }
}

export const createKey = () => toText(crypto.getRandomValues(new Uint8Array(32)));

async function importKey(keyText, usage) {
  if (!isKey(keyText)) throw new VaultError('bad_key');
  return crypto.subtle.importKey('raw', toBytes(keyText), 'AES-GCM', false, [usage]);
}

/** Tranca um valor JSON. Cada chamada usa um iv novo, como o AES-GCM exige. */
export async function seal(value, keyText) {
  const key = await importKey(keyText, 'encrypt');
  const plain = new TextEncoder().encode(JSON.stringify(value));
  const padded = new Uint8Array(Math.ceil(plain.length / BLOCK) * BLOCK).fill(0x20); // espaços: o JSON ignora
  padded.set(plain);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: CONTEXT }, key, padded);
  return { v: VERSION, iv: toText(iv), data: toText(new Uint8Array(data)) };
}

/** Abre o que seal trancou. Lança VaultError. */
export async function unseal(box, keyText) {
  const key = await importKey(keyText, 'decrypt');
  if (box?.v !== VERSION) throw new VaultError('bad_box');
  const [iv, data] = [toBytes(box.iv), toBytes(box.data)];
  if (iv.length !== 12) throw new VaultError('bad_box');
  let plain;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: CONTEXT }, key, data);
  } catch {
    throw new VaultError('wrong_key');
  }
  return JSON.parse(new TextDecoder().decode(plain));
}
