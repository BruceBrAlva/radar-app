// Campo de aeroporto com busca por cidade, estado, país ou código.
// Segue o padrão "combobox com lista" da WAI-ARIA.

import { validateRoute } from '../lib/validar.js';
import { airportLabel, findAirport, isRegion, resolveAirport, searchAirports } from '../aeroportos.js';
import { el } from '../ui.js';

const NOT_FOUND = 'Não encontrei. Confira a escrita ou tente uma cidade maior por perto.';

/** "SAO é uma cidade. Escolha um aeroporto: …", se for o caso. */
const cityCodeError = (text) =>
  (/^[A-Za-z]{3}$/.test(text) ? validateRoute({ origin: text }).errors.origin ?? null : null);

/** Código de 3 letras que não está na lista. Só vale se a pessoa escolher usar assim mesmo. */
function unknownCode(text) {
  const code = text.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code) || findAirport(code) || isRegion(code) || cityCodeError(code)) return null;
  return code;
}

/** Espera terminar o toque que tirou o foco: se a tela andar no meio dele, o toque se perde. */
function afterTap(run) {
  setTimeout(() => (document.querySelector(':active') ? afterTap(run) : run()), 250);
}

/** value = texto do campo; chosen = código já escolhido, que pode não estar na lista. */
export function airportField({ id, value, chosen, describedBy, onChange }) {
  const listId = `${id}-lista`;
  const list = el('ul', { id: listId, role: 'listbox', 'aria-label': 'Aeroportos encontrados' });
  const note = el('p', { class: 'options-note' });
  const popup = el('div', { class: 'options', hidden: true }, list, note);
  const count = el('p', { class: 'sr-only', role: 'status' });
  const input = el('input', {
    id,
    type: 'text',
    role: 'combobox',
    autocomplete: 'off',
    autocapitalize: 'words',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'next',
    placeholder: 'Cidade ou código, como GRU',
    'aria-autocomplete': 'list',
    'aria-expanded': 'false',
    'aria-controls': listId,
    'aria-describedby': describedBy,
  });
  let code = null;
  let options = [];
  let active = -1;

  function setValue(text, known = null) {
    code = resolveAirport(text) ?? (known && known === text ? known : null);
    input.value = code ? airportLabel(code) : text;
  }

  function close() {
    popup.hidden = true;
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function highlight(index) {
    active = index;
    [...list.children].forEach((item, i) => item.setAttribute('aria-selected', String(i === active)));
    const item = list.children[active];
    if (item) {
      input.setAttribute('aria-activedescendant', item.id);
      item.scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }

  function choose(option) {
    code = option.code;
    input.value = airportLabel(code);
    close();
    count.textContent = `${input.value} escolhido.`;
    onChange();
  }

  function noteFor({ items, total, near }) {
    if (!options.length) return cityCodeError(input.value.trim()) ?? NOT_FOUND;
    if (near) return 'Não achei escrito assim. Veja se é um destes.';
    return total > items.length ? `Mostrando ${items.length} de ${total}. Digite mais para filtrar.` : '';
  }

  function open() {
    const text = input.value;
    if (!text.trim()) {
      count.textContent = '';
      close();
      return;
    }
    const found = searchAirports(text);
    const extra = unknownCode(text);
    options = extra ? [...found.items, { code: extra, unknown: true }] : found.items;
    active = -1;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...options.map((option, i) =>
      el(
        'li',
        {
          id: `${listId}-${i}`,
          role: 'option',
          'aria-selected': 'false',
          onclick: () => choose(option),
        },
        el('span', { class: 'option-code' }, option.code),
        option.unknown
          ? el('span', { class: 'option-text' }, el('strong', {}, `Usar o código ${option.code}`), el('small', {}, 'Não está na nossa lista. Confira se é o código certo.'))
          : el('span', { class: 'option-text' }, el('strong', {}, option.city), el('small', {}, `${option.name}, ${option.region}`)),
      )));
    list.scrollTop = 0;
    note.textContent = noteFor(found);
    note.hidden = !note.textContent;
    popup.hidden = false;
    input.setAttribute('aria-expanded', String(options.length > 0));
    count.textContent = options.length
      ? `${options.length} ${options.length === 1 ? 'opção' : 'opções'}. Use as setas para escolher. ${note.textContent}`
      : note.textContent;
  }

  // Segura o foco no campo enquanto a pessoa toca na lista.
  popup.addEventListener('mousedown', (event) => event.preventDefault());

  input.addEventListener('input', () => {
    code = null;
    open();
    onChange();
  });
  input.addEventListener('focus', () => {
    if (input.value) input.select();
    // No celular o teclado cobre metade da tela: sobe o campo para a lista caber.
    if (matchMedia('(pointer: coarse)').matches) {
      setTimeout(() => input.closest('.field')?.scrollIntoView({ block: 'start' }), 300);
    }
  });
  // Tocar num campo que ficou sem aeroporto mostra a lista de novo. Só o foco não basta para abrir:
  // depois de um erro, a lista cobriria a mensagem.
  input.addEventListener('click', () => {
    if (!code && popup.hidden) open();
  });
  input.addEventListener('blur', () => {
    close();
    if (code) return;
    setValue(input.value);
    if (code) onChange();
    else afterTap(() => input.isConnected && onChange()); // vai aparecer um erro, que empurra a tela
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !popup.hidden) {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (popup.hidden) open();
      if (!options.length || popup.hidden) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      highlight(active < 0 && step < 0 ? options.length - 1 : (active + step + options.length) % options.length);
    } else if (event.key === 'Enter' && !popup.hidden && options.length) {
      event.preventDefault();
      // Um código fora da lista pede uma escolha de verdade: o primeiro Enter só destaca.
      if (active < 0 && options[0].unknown) highlight(0);
      else choose(options[Math.max(active, 0)]);
    }
  });

  setValue(value ?? '', chosen);

  const currentCode = () => code ?? resolveAirport(input.value);

  return {
    input,
    node: el('div', { class: 'combo' }, input, popup, count),
    text: () => input.value,
    /** Código escolhido, ou null se o texto ainda não virou um aeroporto. */
    code: currentCode,
    /** O que fazer quando há texto, mas ele não virou um aeroporto. */
    hint() {
      const text = input.value.trim();
      if (!text || currentCode()) return null;
      const unknown = unknownCode(text);
      if (unknown) return `Não conheço o código ${unknown}. Escolha uma cidade ou, se ele estiver certo, toque em “Usar o código ${unknown}” na lista.`;
      return cityCodeError(text) ?? (searchAirports(text).total ? 'Escolha um aeroporto da lista.' : NOT_FOUND);
    },
  };
}
