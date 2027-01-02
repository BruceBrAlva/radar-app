// Formulário de rota: adicionar, editar e duplicar. Não grava nada: monta um pedido.

import { MAX_DAYS_AHEAD, addDays, parsePriceBRL, sameTrip, todaySP, validateRoute } from '../lib/validar.js';
import { clearDraft, previewPlan, readDraft, saveDraft, savePrepared } from '../pedidos.js';
import { formatPrice, plural } from '../formato.js';
import { announce, el, icon } from '../ui.js';
import { backLink, globalBanners, pageTitle, planPreview, privacyNote, routeName } from './comum.js';
import { airportField } from './campo-aeroporto.js';
import { missingRoute } from './rota.js';

const FIELD_ORDER = ['origin', 'destination', 'departDate', 'returnDate', 'maxPrice', 'stops', 'nickname'];

const MODES = {
  add: { draft: () => 'nova', title: () => 'Adicionar rota', lead: 'Escolha a viagem e quanto você quer pagar.', submit: 'Continuar' },
  edit: { draft: (id) => `editar-${id}`, title: () => 'Editar rota', lead: null, submit: 'Continuar' },
  duplicate: { draft: (id) => `duplicar-${id}`, title: () => 'Duplicar com outras datas', lead: 'A viagem é a mesma. Escolha as novas datas.', submit: 'Continuar' },
};

function startingFields(mode, route) {
  const blank = { origin: '', originCode: '', destination: '', destinationCode: '', trip: 'round', departDate: '', returnDate: '', maxPrice: '', stops: 'any', nickname: '' };
  if (mode === 'add') return blank;
  const fields = {
    ...blank,
    origin: route.origin,
    originCode: route.origin,
    destination: route.destination,
    destinationCode: route.destination,
    trip: route.returnDate ? 'round' : 'one-way',
    maxPrice: String(route.maxPrice),
    stops: route.stops,
    nickname: route.nickname ?? '',
  };
  return mode === 'edit'
    ? { ...fields, departDate: route.departDate, returnDate: route.returnDate ?? '' }
    : fields;
}

export function formScreen(ctx) {
  const { data, params, navigate } = ctx;
  const mode = MODES[params.mode];
  const original = params.id ? data.routes.find((route) => route.id === params.id) : null;
  if (params.id && !original) return missingRoute(ctx);

  const draftName = mode.draft(params.id);
  const initial = startingFields(params.mode, original);
  const draft = readDraft(draftName);
  const start = { ...initial, ...draft };
  const today = todaySP();
  const lastDay = addDays(today, MAX_DAYS_AHEAD);
  const editId = params.mode === 'edit' ? params.id : null;
  let submitted = false;

  // --- Peças do formulário -------------------------------------------------
  const errorBox = Object.fromEntries(
    [...FIELD_ORDER, 'form'].map((name) => [name, el('p', { class: 'error', id: `erro-${name}`, hidden: true })]),
  );
  const controls = {};

  const field = (name, labelText, control, { hint, wrapper = control, extra } = {}) => {
    controls[name] = control;
    return el(
      'div',
      { class: 'field', 'data-campo': name },
      el('label', { for: control.id }, labelText),
      wrapper,
      hint && el('p', { class: 'hint', id: `dica-${name}` }, hint),
      extra,
      errorBox[name],
    );
  };

  const radios = (name, legend, options, value, onchange) => {
    const group = el(
      'fieldset',
      { class: 'field choice', 'data-campo': name, 'aria-describedby': `erro-${name}` },
      el('legend', {}, legend),
      el(
        'div',
        { class: 'choice-row' },
        options.map(([key, text]) =>
          el(
            'label',
            {},
            el('input', { type: 'radio', name, value: key, checked: key === value, onchange }),
            el('span', {}, text),
          )),
      ),
      errorBox[name],
    );
    return { group, value: () => group.querySelector('input:checked')?.value ?? null };
  };

  const airport = (name) =>
    airportField({ id: `campo-${name}`, value: start[name], chosen: start[`${name}Code`], describedBy: `erro-${name}`, onChange: changed });
  const origin = airport('origin');
  const destination = airport('destination');

  const dateInput = (name) =>
    el('input', {
      id: `campo-${name}`,
      type: 'date',
      min: today,
      max: lastDay,
      value: start[name],
      'aria-describedby': `erro-${name}`,
      oninput: changed,
    });
  const departDate = dateInput('departDate');
  const returnDate = dateInput('returnDate');

  const maxPrice = el('input', {
    id: 'campo-maxPrice',
    type: 'text',
    inputmode: 'decimal',
    autocomplete: 'off',
    placeholder: '3.500',
    value: start.maxPrice,
    'aria-describedby': 'dica-maxPrice lido-maxPrice erro-maxPrice',
    oninput: changed,
  });
  const priceRead = el('p', { class: 'hint price-read', id: 'lido-maxPrice' });
  const roundTripNote = data.status.roundTripTotalConfirmed === true
    ? null
    : el('span', {}, ' Ainda estamos confirmando se o preço do Google já inclui a volta.');

  const nickname = el('input', {
    id: 'campo-nickname',
    type: 'text',
    autocomplete: 'off',
    placeholder: 'Férias em família',
    value: start.nickname,
    'aria-describedby': 'dica-nickname erro-nickname',
    oninput: changed,
  });

  const trip = radios('trip-type', 'Tipo de viagem', [['round', 'Ida e volta'], ['one-way', 'Só ida']], start.trip, changed);
  const stops = radios('stops', 'Escalas', [['any', 'Tanto faz'], ['1', 'Até 1'], ['0', 'Só direto']], start.stops, changed);

  // O iPhone mostra a data vazia como uma caixa em branco (o CSS só exibe esta dica nele).
  const dateField = (name, label, control) =>
    field(name, label, control, { extra: el('p', { class: 'hint date-hint' }, 'Toque para escolher a data.') });
  const departField = dateField('departDate', 'Ida', departDate);
  const returnField = dateField('returnDate', 'Volta', returnDate);
  const planBox = el('div', { class: 'plan', id: 'conta' });

  const draftNote = draft && el(
    'div',
    { class: 'draft-note' },
    el('p', {}, 'Continuamos de onde você parou.'),
    el(
      'button',
      {
        type: 'button',
        class: 'button button-quiet',
        onclick: () => {
          clearDraft(draftName);
          ctx.rerender({ focusTitle: true });
        },
      },
      params.mode === 'add' ? 'Limpar tudo' : 'Desfazer mudanças',
    ),
  );

  // --- Leitura, conferência e rascunho -------------------------------------
  const rawFields = () => ({
    origin: origin.text(),
    originCode: origin.code() ?? '',
    destination: destination.text(),
    destinationCode: destination.code() ?? '',
    trip: trip.value(),
    departDate: departDate.value,
    returnDate: returnDate.value,
    maxPrice: maxPrice.value,
    stops: stops.value(),
    nickname: nickname.value,
  });

  function check() {
    const oneWay = trip.value() === 'one-way';
    const { value, errors } = validateRoute(
      {
        origin: origin.code(),
        destination: destination.code(),
        departDate: departDate.value,
        returnDate: oneWay ? null : returnDate.value || null,
        maxPrice: maxPrice.value,
        stops: stops.value(),
        nickname: nickname.value,
      },
      { today, routes: data.routes, ignoreId: editId },
    );
    // O que só a tela sabe: data pela metade, volta em branco, texto que não virou um aeroporto.
    if (departDate.validity.badInput) errors.departDate = 'Complete a data de ida.';
    if (!oneWay) {
      if (returnDate.validity.badInput) errors.returnDate = 'Complete a data de volta.';
      else if (!returnDate.value) errors.returnDate = 'Informe a data de volta ou escolha “Só ida”.';
    }
    if (origin.hint()) errors.origin = origin.hint();
    if (destination.hint()) errors.destination = destination.hint();
    if (Object.keys(errors).length === 0 && editId && sameTrip(original, value)
      && original.maxPrice === value.maxPrice && (original.nickname ?? '') === value.nickname) {
      errors.form = 'Você ainda não mudou nada nesta rota.';
    }
    return { value, errors };
  }

  function showErrors(errors) {
    for (const [name, box] of Object.entries(errorBox)) {
      const message = errors[name];
      box.hidden = !message;
      box.replaceChildren(...(message ? [icon('alert'), el('span', {}, message)] : []));
      const control = controls[name];
      if (control) {
        if (message) control.setAttribute('aria-invalid', 'true');
        else control.removeAttribute('aria-invalid');
      }
    }
  }

  function showPlan() {
    // Para contar, basta que a viagem esteja no futuro; a data exata não muda a conta.
    const command = { action: editId ? 'edit' : 'add', id: editId, route: { departDate: lastDay } };
    const lines = original?.paused && editId
      ? el('p', {}, 'Esta rota está pausada e não gasta buscas.')
      : planPreview(previewPlan(data.routes, command));
    planBox.replaceChildren(el('h2', {}, editId ? 'Depois desta mudança' : 'Com esta rota'), ...[lines].flat());
  }

  /**
   * O calendário da volta começa no dia da ida. Mexer no "min" faz o navegador redesenhar o campo
   * e perder o que está sendo digitado, por isso só com a volta parada, vazia ou completa.
   */
  function syncReturnMin() {
    const typing = document.activeElement === returnDate || returnDate.validity.badInput;
    const min = departDate.value > today && departDate.value <= lastDay ? departDate.value : today;
    if (!typing && returnDate.min !== min) returnDate.min = min;
  }

  function refreshHelpers() {
    returnField.hidden = trip.value() === 'one-way';
    if (roundTripNote) roundTripNote.hidden = returnField.hidden;
    syncReturnMin();
    departField.classList.toggle('is-empty', !departDate.value);
    returnField.classList.toggle('is-empty', !returnDate.value);
    const price = parsePriceBRL(maxPrice.value);
    priceRead.textContent = price !== null && price > 0 ? `Aviso quando chegar a ${formatPrice(price)} ou menos.` : '';
  }

  function changed() {
    refreshHelpers();
    saveDraft(draftName, rawFields());
    showErrors(submitted ? check().errors : unfinishedAirports());
  }

  /** Antes de enviar, só avisa do campo que a pessoa já deixou para trás sem escolher um aeroporto. */
  function unfinishedAirports() {
    const errors = {};
    for (const [name, { input, hint }] of Object.entries({ origin, destination })) {
      if (document.activeElement !== input && hint()) errors[name] = hint();
    }
    return errors;
  }

  function submit(event) {
    event.preventDefault();
    submitted = true;
    const { value, errors } = check();
    showErrors(errors);
    const names = Object.keys(errors);
    if (names.length) {
      const first = FIELD_ORDER.find((name) => errors[name]);
      const target = first === 'stops' ? stops.group.querySelector('input') : controls[first];
      target?.focus();
      // O Safari nem sempre leva a tela até o campo que recebeu o foco.
      (target?.closest('.field') ?? errorBox.form).scrollIntoView({ block: 'center' });
      announce(first
        ? `${plural(names.length, 'campo precisa', 'campos precisam')} de correção. ${errors[first]}`
        : errors.form);
      return;
    }
    const command = editId ? { action: 'edit', id: editId, route: value } : { action: 'add', route: value };
    savePrepared({ command, label: value, draft: draftName });
    navigate('#/enviar');
  }

  const form = el(
    'form',
    { class: 'form', novalidate: true, onsubmit: submit, autocomplete: 'off' },
    trip.group,
    field('origin', 'De onde você sai', origin.input, { wrapper: origin.node }),
    field('destination', 'Para onde vai', destination.input, { wrapper: destination.node }),
    el('div', { class: 'pair' }, departField, returnField),
    field('maxPrice', 'Preço máximo', maxPrice, {
      wrapper: el('div', { class: 'money' }, el('span', { 'aria-hidden': 'true' }, 'R$'), maxPrice),
      hint: ['Escreva quanto quer pagar pela viagem toda, para 1 adulto em classe econômica.', roundTripNote],
      extra: priceRead,
    }),
    stops.group,
    field('nickname', 'Apelido (opcional)', nickname, { hint: 'Ajuda a reconhecer a rota, aqui e nos avisos.' }),
    planBox,
    privacyNote(),
    errorBox.form,
    el('button', { type: 'submit', class: 'button button-primary button-large' }, mode.submit),
    el('p', { class: 'hint' }, 'Nada é enviado ainda. Você confere tudo na próxima tela.'),
  );

  refreshHelpers();
  showPlan();

  return {
    title: `${mode.title()} · Radar de Passagens`,
    live: false,
    nodes: [
      backLink(ctx),
      globalBanners(ctx).filter((node) => node.dataset.banner === 'offline'),
      pageTitle(mode.title()),
      original && el('p', { class: 'lead' }, routeName(original)),
      mode.lead && el('p', { class: 'lead' }, mode.lead),
      editId && el('p', { class: 'hint' }, 'Se você mudar aeroporto, data ou escalas, o histórico de preços recomeça do zero.'),
      draftNote,
      form,
    ],
  };
}
