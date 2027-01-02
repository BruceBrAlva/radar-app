// Monta o endereço de uma viagem no Google Flights. Código puro: navegador e Node.
//
// A busca em texto (?q=Flights from...) não serve: em viagem só de ida, o Google inventa uma volta.
// O parâmetro tfs diz tudo sem ambiguidade. É uma mensagem protobuf em base64, o mesmo formato
// dos endereços que o próprio Google gera. Não é documentado; foi conferido no site em 27/12/2026.
// Os campos marcados como "fixo" parecem dispensáveis, mas sem eles o Google responde
// "Algo deu errado" quando há filtro de escalas.

const VARINT = 0;
const BYTES = 2;

// Os valores e tamanhos daqui são todos menores que 128, então cabem em um byte.
// Só o identificador do campo pode precisar de dois (campos acima de 15).
function tag(field, type) {
  const id = (field << 3) | type;
  return id < 128 ? [id] : [(id & 127) | 128, id >> 7];
}
const number = (field, value) => [...tag(field, VARINT), value];
const message = (field, content) => [...tag(field, BYTES), content.length, ...content];
const text = (field, value) => message(field, [...value].map((char) => char.charCodeAt(0)));

const airport = (field, code) => message(field, [...number(1, 1), ...text(2, code)]); // 1 = é um aeroporto

function leg(date, from, to, stops) {
  return message(3, [
    ...text(2, date),
    ...(stops === 'any' ? [] : number(5, Number(stops))), // máximo de escalas
    ...airport(13, from),
    ...airport(14, to),
  ]);
}

export function buildFlightsUrl({ origin, destination, departDate, returnDate, stops }) {
  const trip = [
    ...number(1, 28), // fixo
    ...number(2, 2), // fixo
    ...leg(departDate, origin, destination, stops),
    ...(returnDate ? leg(returnDate, destination, origin, stops) : []),
    ...number(8, 1), // 1 adulto
    ...number(9, 1), // classe econômica
    ...number(14, 1), // fixo
    ...number(19, returnDate ? 1 : 2), // 1 = ida e volta, 2 = só ida
  ];
  const tfs = btoa(String.fromCharCode(...trip)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `https://www.google.com/travel/flights/search?tfs=${tfs}&hl=pt-BR&gl=BR&curr=BRL`;
}
