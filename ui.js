// Peças pequenas de tela. Todo texto entra como nó de texto, nunca como HTML.

const SVG_NS = 'http://www.w3.org/2000/svg';

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function setAttributes(node, attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? '' : String(value));
  }
  return node;
}

/** el('p', { class: 'x', onclick: fn }, 'texto', outroNo) */
export const el = (tag, attributes = {}, ...children) =>
  append(setAttributes(document.createElement(tag), attributes), children);

export const svg = (tag, attributes = {}, ...children) =>
  append(setAttributes(document.createElementNS(SVG_NS, tag), attributes), children);

const ICONS = {
  plus: ['M12 5v14', 'M5 12h14'],
  back: ['M15 5l-7 7 7 7'],
  next: ['M9 5l7 7-7 7'],
  external: ['M8 6h10v10', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  alert: ['M12 4L2.8 19.5h18.4z', 'M12 10v4.2', 'M12 16.9v.1'],
  clock: ['M12 4a8 8 0 100 16 8 8 0 000-16z', 'M12 8v4.4l2.8 1.8'],
  pause: ['M9 6v12', 'M15 6v12'],
  play: ['M8 5.5v13l10-6.5z'],
  edit: ['M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z', 'M13.5 7l3.5 3.5'],
  copy: ['M9 9h10v10H9z', 'M15 9V5H5v10h4'],
  trash: ['M5 7h14', 'M9.5 7V4.5h5V7', 'M7 7l.8 12.5h8.4L17 7', 'M10.5 11v5', 'M13.5 11v5'],
  offline: ['M4 9.5a12 12 0 014-2.4', 'M12 6a12 12 0 018 3.5', 'M7.5 13a7 7 0 013-1.7', 'M14.5 11.8a7 7 0 012 1.2', 'M12 17.5v.1', 'M4 4l16 16'],
  refresh: ['M19 12a7 7 0 11-2-4.9', 'M19 4v4h-4'],
  up: ['M12 19V6', 'M6 11.5L12 5.5l6 6'],
  lock: ['M6 11h12v8.5H6z', 'M8.5 11V8a3.5 3.5 0 017 0v3'],
};

/** Ícone de linha, sempre ao lado de um texto (por isso escondido do leitor de tela). */
export function icon(name) {
  return svg(
    'svg',
    { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
    ICONS[name].map((d) => svg('path', { d })),
  );
}

export const link = (href, attributes, ...children) => el('a', { href, ...attributes }, ...children);

/**
 * Link que sai do site, em outra aba. Sem "noreferrer": o Safari passa essa regra para a página
 * aberta e o envio do formulário de lá sai sem origem, o que faz o servidor recusar.
 */
export const externalLink = (href, attributes, ...children) =>
  el('a', { href, target: '_blank', rel: 'noopener', ...attributes }, ...children);

export const hiddenText = (text) => el('span', { class: 'sr-only' }, text);

export const time = (instant, text) => el('time', { datetime: instant }, text);

/** Faixa de aviso. tone: info | warn | bad | good */
export function banner({ tone = 'info', iconName = 'alert', title, body, action, key }) {
  return el(
    'section',
    { class: `banner banner-${tone}`, 'data-banner': key, 'aria-label': title },
    icon(iconName),
    el(
      'div',
      { class: 'banner-text' },
      el('p', { class: 'banner-title' }, title),
      body && [body].flat().map((line) => (line instanceof Node ? line : el('p', {}, line))),
      action && el('p', { class: 'banner-action' }, action),
    ),
  );
}

/** Lê em voz alta para quem usa leitor de tela, sem mexer no foco. */
export function announce(message) {
  const region = document.getElementById('voz');
  region.textContent = '';
  setTimeout(() => {
    region.textContent = message;
  }, 60);
}

let toastTimer;

export function hideToast() {
  clearTimeout(toastTimer);
  document.getElementById('recado').hidden = true;
}

/** Recado curto que some sozinho. */
export function toast(message) {
  const box = document.getElementById('recado');
  box.textContent = message;
  box.hidden = false;
  announce(message);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 7000);
}
