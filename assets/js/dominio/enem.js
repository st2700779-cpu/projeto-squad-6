// Banco de questões no estilo do ENEM para estudantes do Ensino Médio (aluno › Banco ENEM). Regras puras, sem tela:
//  - as quatro áreas da prova, quem pode usar (só Ensino Médio) e a validação do banco (data/enem.json);
//  - corrigir uma resposta e explicar o erro: por que a alternativa marcada está errada e a resolução da certa;
//  - o registro das respostas do estudante (a última resposta de cada questão vale para "acertei" e "errei"), os filtros,
//    o desempenho por área e os assuntos para revisar.
// As questões são inéditas, escritas para o protótipo no formato do ENEM (texto-base, 5 alternativas, uma habilidade da BNCC).
// Não são itens oficiais do Inep. Testes em tools/testar-painel.mjs.
import { etapaDaSerie } from './matricula.js';

export const AREAS_ENEM = [
  { id: 'linguagens', nome: 'Linguagens, Códigos e suas Tecnologias', curto: 'Linguagens' },
  { id: 'humanas', nome: 'Ciências Humanas e suas Tecnologias', curto: 'Ciências Humanas' },
  { id: 'natureza', nome: 'Ciências da Natureza e suas Tecnologias', curto: 'Ciências da Natureza' },
  { id: 'matematica', nome: 'Matemática e suas Tecnologias', curto: 'Matemática' }
];
export const LETRAS_ENEM = ['A', 'B', 'C', 'D', 'E'];
export const DIFICULDADES = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' };
export const SITUACOES_ENEM = [['', 'Todas'], ['nao-respondida', 'Ainda não respondi'], ['errou', 'Que errei'], ['acertou', 'Que acertei']];
/** Prefixo dos códigos da BNCC aceitos em cada área (EM13LP é Língua Portuguesa, dentro de Linguagens). */
const PREFIXOS_DA_AREA = { linguagens: ['EM13LGG', 'EM13LP'], humanas: ['EM13CHS'], natureza: ['EM13CNT'], matematica: ['EM13MAT'] };

/** O banco é para o Ensino Médio (regular ou EJA): "1ª série EM" → true; "9º ano" → false. */
export const ehEnsinoMedio = (serie) => Boolean(serie) && /Ensino Médio/.test(etapaDaSerie(String(serie)));
export const areaEnem = (id) => AREAS_ENEM.find((a) => a.id === id) || null;

/**
 * Problemas de uma questão do banco (lista vazia = questão pronta para publicar).
 * @param {object} q Questão de data/enem.json.
 * @param {{codigosBncc?: Set<string>}} [opcoes] Códigos da BNCC existentes (data/bncc.json) para conferir a habilidade.
 */
export function validarQuestao(q, { codigosBncc } = {}) {
  const erros = [];
  if (!q?.id) erros.push('A questão precisa de um código (id).');
  if (!areaEnem(q?.area)) erros.push(`${q?.id}: área inválida (${q?.area}).`);
  if (!String(q?.enunciado || '').trim()) erros.push(`${q?.id}: falta o enunciado.`);
  if (!String(q?.assunto || '').trim()) erros.push(`${q?.id}: falta o assunto.`);
  if (!DIFICULDADES[q?.dificuldade]) erros.push(`${q?.id}: dificuldade inválida.`);
  const alts = Array.isArray(q?.alternativas) ? q.alternativas : [];
  if (alts.length !== 5) erros.push(`${q?.id}: são 5 alternativas (A a E), como no ENEM.`);
  if (!Number.isInteger(q?.correta) || q.correta < 0 || q.correta >= alts.length) erros.push(`${q?.id}: a alternativa correta não está entre as alternativas.`);
  alts.forEach((a, i) => {
    if (!String(a?.texto || '').trim()) erros.push(`${q?.id}: a alternativa ${LETRAS_ENEM[i]} está vazia.`);
    if (i !== q?.correta && !String(a?.porque || '').trim()) erros.push(`${q?.id}: falta explicar por que a alternativa ${LETRAS_ENEM[i]} está errada.`);
  });
  const textos = alts.map((a) => String(a?.texto || '').trim().toLowerCase());
  if (new Set(textos).size !== textos.length) erros.push(`${q?.id}: há alternativas repetidas.`);
  if (!String(q?.resolucao || '').trim()) erros.push(`${q?.id}: falta a resolução da alternativa correta.`);
  const cod = String(q?.habilidade || '');
  if (!/^EM13[A-Z]{2,3}\d{2,3}$/.test(cod)) erros.push(`${q?.id}: habilidade da BNCC inválida (${cod}).`);
  else if (q?.area && PREFIXOS_DA_AREA[q.area] && !PREFIXOS_DA_AREA[q.area].some((p) => cod.startsWith(p) && /^\d/.test(cod.slice(p.length)))) erros.push(`${q?.id}: a habilidade ${cod} não é da área ${areaEnem(q.area)?.curto}.`);
  else if (codigosBncc && !codigosBncc.has(cod)) erros.push(`${q?.id}: a habilidade ${cod} não existe na BNCC.`);
  return erros;
}
/** Problemas do banco inteiro: os de cada questão mais códigos repetidos. */
export function validarBanco(questoes, opcoes = {}) {
  const erros = questoes.flatMap((q) => validarQuestao(q, opcoes));
  const ids = questoes.map((q) => q.id);
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => erros.push(`Código repetido: ${id}.`));
  return erros;
}

/**
 * Corrige a resposta e explica o erro.
 * @returns {{certa: boolean, marcada: string, gabarito: string, porqueErrou: string|null, resolucao: string, outras: Array<{letra: string, texto: string, porque: string}>}}
 *   porqueErrou: por que a alternativa marcada está errada (null quando acertou); outras: as alternativas erradas que o
 *   estudante não marcou, com a explicação de cada uma.
 */
export function corrigir(q, indice) {
  const certa = indice === q.correta;
  return {
    certa,
    marcada: LETRAS_ENEM[indice],
    gabarito: LETRAS_ENEM[q.correta],
    porqueErrou: certa ? null : q.alternativas[indice].porque,
    resolucao: q.resolucao,
    outras: q.alternativas.map((a, i) => ({ letra: LETRAS_ENEM[i], texto: a.texto, porque: a.porque, i })).filter((a) => a.i !== q.correta && a.i !== indice).map(({ letra, texto, porque }) => ({ letra, texto, porque }))
  };
}

/**
 * Registra uma resposta sem alterar o registro recebido. A última resposta vale para "acertei/errei"; o histórico conta
 * as tentativas e os acertos.
 * @param {Record<string, {marcada: number, certa: boolean, tentativas: number, acertos: number, quando: string}>} registro
 */
export function registrarResposta(registro, q, indice, quando) {
  const antes = registro[q.id] || { tentativas: 0, acertos: 0 };
  const certa = indice === q.correta;
  return { ...registro, [q.id]: { marcada: indice, certa, tentativas: antes.tentativas + 1, acertos: antes.acertos + (certa ? 1 : 0), quando } };
}
/** 'nao-respondida' | 'acertou' | 'errou', pela última resposta. */
export function situacaoDaQuestao(registro, id) {
  const r = registro[id];
  if (!r) return 'nao-respondida';
  return r.certa ? 'acertou' : 'errou';
}

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Questões pela área, pela situação (última resposta) e por um termo (assunto, componente, enunciado ou habilidade). */
export function filtrarQuestoes(questoes, registro, { area = '', situacao = '', busca = '' } = {}) {
  const termo = semAcento(busca).trim();
  return questoes.filter((q) => (!area || q.area === area)
    && (!situacao || situacaoDaQuestao(registro, q.id) === situacao)
    && (!termo || semAcento(`${q.assunto} ${q.componente} ${q.enunciado} ${q.habilidade}`).includes(termo)));
}

/** Percentual de acerto → nível do semáforo (70% ou mais é verde; de 50% a 69%, amarelo; abaixo, vermelho). */
export function nivelDoAcerto(percentual) {
  if (percentual === null || percentual === undefined) return { chave: 'neutro', icone: 'info', texto: 'Sem respostas' };
  if (percentual >= 70) return { chave: 'verde', icone: 'ok', texto: 'Bom desempenho' };
  if (percentual >= 50) return { chave: 'amarelo', icone: 'alerta', texto: 'Vale revisar' };
  return { chave: 'vermelho', icone: 'fechar', texto: 'Precisa de reforço' };
}

/** Desempenho em cada área, pela última resposta de cada questão. percentual é null quando não respondeu nenhuma. */
export function resumoPorArea(questoes, registro) {
  return AREAS_ENEM.map((a) => {
    const daArea = questoes.filter((q) => q.area === a.id);
    const respondidas = daArea.filter((q) => registro[q.id]);
    const acertos = respondidas.filter((q) => registro[q.id].certa).length;
    const percentual = respondidas.length ? Math.round((acertos / respondidas.length) * 100) : null;
    return { area: a.id, nome: a.curto, total: daArea.length, respondidas: respondidas.length, acertos, percentual, nivel: nivelDoAcerto(percentual) };
  });
}
/** Totais do banco: respondidas, acertos (última resposta) e quantas estão para revisar. */
export function resumoGeral(questoes, registro) {
  const respondidas = questoes.filter((q) => registro[q.id]);
  const acertos = respondidas.filter((q) => registro[q.id].certa).length;
  return { total: questoes.length, respondidas: respondidas.length, acertos, erradas: respondidas.length - acertos, percentual: respondidas.length ? Math.round((acertos / respondidas.length) * 100) : null };
}
/** Assuntos com questão errada (última resposta), do que tem mais erros para o que tem menos; com área e habilidade. */
export function assuntosParaRevisar(questoes, registro) {
  const mapa = new Map();
  for (const q of questoes) {
    if (situacaoDaQuestao(registro, q.id) !== 'errou') continue;
    const chave = `${q.area}|${q.assunto}`;
    const item = mapa.get(chave) || { area: q.area, assunto: q.assunto, componente: q.componente, habilidades: [], questoes: [] };
    if (!item.habilidades.includes(q.habilidade)) item.habilidades.push(q.habilidade);
    item.questoes.push(q.id);
    mapa.set(chave, item);
  }
  return [...mapa.values()].sort((a, b) => b.questoes.length - a.questoes.length || a.assunto.localeCompare(b.assunto, 'pt-BR'));
}

// ---------------- Simulado com tempo ----------------
/** Ritmo do 2º dia do ENEM: 5 horas para 90 questões = 200 segundos (3 min 20 s) por questão. */
export const SEGUNDOS_POR_QUESTAO = 200;
export const tempoDoSimulado = (quantidade) => quantidade * SEGUNDOS_POR_QUESTAO;

/** Embaralhamento que se repete com a mesma semente (para os testes e para refazer o mesmo simulado). */
function aleatorio(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/**
 * Questões de um simulado: da área escolhida (ou de todas), em ordem sorteada, até a quantidade pedida. Com todas as
 * áreas, as questões ficam agrupadas por área, na ordem da prova (Linguagens, Humanas, Natureza, Matemática).
 * @returns {string[]} códigos das questões
 */
export function montarSimulado(questoes, { area = '', quantidade = 10, semente = 1 } = {}) {
  const sortear = aleatorio(semente);
  const daArea = questoes.filter((q) => !area || q.area === area).map((q) => ({ q, ordem: sortear() })).sort((a, b) => a.ordem - b.ordem).map((x) => x.q);
  const escolhidas = daArea.slice(0, Math.max(1, Math.min(quantidade, daArea.length)));
  const posicao = (q) => AREAS_ENEM.findIndex((a) => a.id === q.area);
  return (area ? escolhidas : [...escolhidas].sort((a, b) => posicao(a) - posicao(b))).map((q) => q.id);
}
/**
 * Correção do simulado entregue. respostas: { [questão]: índice marcado }; em branco não entra.
 * @returns {{total: number, respondidas: number, acertos: number, erradas: number, emBranco: number, percentual: number, porArea: Array<{area: string, nome: string, total: number, acertos: number}>}}
 */
export function corrigirSimulado(questoes, ids, respostas) {
  const lista = ids.map((id) => questoes.find((q) => q.id === id)).filter(Boolean);
  const respondidas = lista.filter((q) => Number.isInteger(respostas[q.id]));
  const acertos = respondidas.filter((q) => respostas[q.id] === q.correta).length;
  const porArea = AREAS_ENEM.map((a) => {
    const daArea = lista.filter((q) => q.area === a.id);
    return { area: a.id, nome: a.curto, total: daArea.length, acertos: daArea.filter((q) => respostas[q.id] === q.correta).length };
  }).filter((a) => a.total);
  return { total: lista.length, respondidas: respondidas.length, acertos, erradas: respondidas.length - acertos, emBranco: lista.length - respondidas.length, percentual: lista.length ? Math.round((acertos / lista.length) * 100) : 0, porArea };
}
/** Relógio do simulado: 125 → "2:05"; 3725 → "1:02:05". */
export function relogio(segundos) {
  const s = Math.max(0, Math.round(segundos));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  const dois = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${dois(m)}:${dois(r)}` : `${m}:${dois(r)}`;
}
/** Duração por extenso: 2000 → "33 min 20 s"; 4000 → "1 h 6 min 40 s"; 600 → "10 min"; 3600 → "1 h". */
export function duracaoPorExtenso(segundos) {
  const s = Math.max(0, Math.round(segundos));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : '', r ? `${r} s` : ''].filter(Boolean).join(' ') || '0 s';
}
