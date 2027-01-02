// Confirmação antes de trancar o Radar neste aparelho.

import { hasDoor } from '../porteiro.js';
import { el } from '../ui.js';
import { backLink, copyLink, pageTitle } from './comum.js';

export function lockDeviceScreen(ctx) {
  return {
    title: 'Trancar neste aparelho? · Radar de Passagens',
    live: false,
    nodes: [
      backLink(ctx),
      pageTitle('Trancar neste aparelho?'),
      el('p', { class: 'lead' }, 'Suas rotas e os avisos no celular continuam funcionando. Só este aparelho deixa de mostrar o Radar.'),
      hasDoor
        ? el('p', {}, 'Para abrir aqui de novo, basta digitar sua senha.')
        : el(
          'section',
          { class: 'panel' },
          el('h2', {}, 'Antes, guarde o link'),
          el('p', {}, 'Você vai precisar do link secreto para abrir o Radar aqui de novo.'),
          copyLink(),
        ),
      el(
        'section',
        { class: 'panel' },
        el('h2', {}, 'Depois, apague o histórico do navegador'),
        // O navegador anota o endereço antes de a página poder tirar a chave dele, e nenhum site apaga essa lista.
        el('p', {}, `${hasDoor ? 'Se você já abriu o link secreto aqui, ele' : 'O link que você abriu aqui'} pode continuar na lista de sites visitados. Quem tocar nele abre o Radar de novo.`),
      ),
      el('p', { class: 'hint' }, 'O que você começou a preencher e ainda não enviou será apagado. No iPhone, o Radar instalado e o Safari são trancados separadamente.'),
      el(
        'p',
        { class: 'actions' },
        el('button', { type: 'button', class: 'button button-large button-danger', 'data-foco': 'confirmar-trancar', onclick: ctx.lockDevice }, 'Sim, trancar'),
        el('button', { type: 'button', class: 'button button-large button-secondary', onclick: ctx.goBack }, 'Não, deixar aberto'),
      ),
    ],
  };
}
