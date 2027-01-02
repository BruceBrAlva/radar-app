// O "pedido" que viaja do site para o GitHub dentro de uma Issue.
// O site monta com buildIssue; o GitHub Actions lê com parseIssueBody.
// O conteúdo lido é dado não confiável: só passa o que estiver na lista abaixo.

export const TITLE_PREFIX = '[Radar]';
export const ACTIONS = ['add', 'edit', 'pause', 'resume', 'remove'];
export const ROUTE_FIELDS = [
  'origin',
  'destination',
  'departDate',
  'returnDate',
  'maxPrice',
  'stops',
  'nickname',
];
export const ROUTE_ID = /^r[1-9]\d{0,9}$/;
const MAX_BODY = 5000;

const ACTION_NAMES = {
  add: 'Adicionar',
  edit: 'Editar',
  pause: 'Pausar',
  resume: 'Reativar',
  remove: 'Remover',
};

const formatDate = (iso) => iso.split('-').reverse().join('/');

/** command: { action, id?, route? } ; label: rota atual, usada só no texto legível. */
export function buildIssue(command, label = command.route) {
  const payload = { v: 1, action: command.action };
  if (command.action !== 'add') payload.id = command.id;
  if (command.action === 'add' || command.action === 'edit') {
    payload.route = Object.fromEntries(
      ROUTE_FIELDS.map((field) => [field, command.route[field] ?? null]),
    );
  }
  const trip = label ? `${label.origin} → ${label.destination}` : command.id;
  const dates = label
    ? `${formatDate(label.departDate)}${label.returnDate ? ` a ${formatDate(label.returnDate)}` : ' (só ida)'}`
    : '';
  const lines = [
    'Está tudo preenchido. Só toque no botão verde **Create** para confirmar.',
    '',
    `**${ACTION_NAMES[command.action]}:** ${trip}${dates ? `, ${dates}` : ''}`,
    '',
    'Só você vê este pedido. Não mude o texto abaixo:',
    '',
    '```json',
    JSON.stringify(payload),
    '```',
  ];
  return {
    title: `${TITLE_PREFIX} ${ACTION_NAMES[command.action]} ${trip}`,
    body: lines.join('\n'),
  };
}

/** repo: "dono/nome". Usa os parâmetros title e body, documentados pelo GitHub. */
export function buildIssueUrl(repoUrl, command, label) {
  const { title, body } = buildIssue(command, label);
  return `${repoUrl}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

/** Retorna { ok: true, command } ou { ok: false, error } (mensagem própria, sem ecoar a entrada). */
export function parseIssueBody(body) {
  const fail = (error) => ({ ok: false, error });
  if (typeof body !== 'string' || body.length > MAX_BODY) return fail('O pedido está vazio ou grande demais.');
  const blocks = [...body.replace(/\r\n/g, '\n').matchAll(/^```json\n([\s\S]*?)\n```[ \t]*$/gm)];
  if (blocks.length !== 1) return fail('Não encontrei os dados do pedido. Envie de novo pelo site.');
  let payload;
  try {
    payload = JSON.parse(blocks[0][1]);
  } catch {
    return fail('Os dados do pedido foram alterados e não dá para ler. Envie de novo pelo site.');
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || payload.v !== 1) {
    return fail('Formato de pedido desconhecido. Envie de novo pelo site.');
  }
  if (typeof payload.action !== 'string' || !ACTIONS.includes(payload.action)) {
    return fail('Ação desconhecida. Envie de novo pelo site.');
  }
  const command = { action: payload.action };
  if (command.action !== 'add') {
    if (typeof payload.id !== 'string' || !ROUTE_ID.test(payload.id)) {
      return fail('Não reconheci qual é a rota. Envie de novo pelo site.');
    }
    command.id = payload.id;
  }
  if (command.action === 'add' || command.action === 'edit') {
    if (!payload.route || typeof payload.route !== 'object' || Array.isArray(payload.route)) {
      return fail('Faltam os dados da rota. Envie de novo pelo site.');
    }
    command.route = {};
    for (const field of ROUTE_FIELDS) {
      const value = Object.hasOwn(payload.route, field) ? payload.route[field] : null;
      if (value !== null && typeof value !== 'string' && typeof value !== 'number') {
        return fail('Os dados da rota estão em um formato inválido. Envie de novo pelo site.');
      }
      command.route[field] = value;
    }
  }
  return { ok: true, command };
}
