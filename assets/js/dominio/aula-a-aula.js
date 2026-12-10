// Domínio: plano "aula a aula" do ano inteiro e a ligação com o registro de aula.
//  - O professor planeja cada aula do ano numa turma e componente: aula 1, aula 2… até aulas por semana × 40 semanas.
//  - O ano tem 4 bimestres de 10 semanas: com 5 aulas por semana, o 1º bimestre vai da aula 1 à 50.
//  - No registro de aula, o conteúdo vem do plano: a aula registrada numa data é a próxima depois das aulas já
//    registradas em datas anteriores (2 aulas no dia → aulas 13 e 14). O professor pode ajustar o texto.
// Funções puras, sem tela, testadas em tools/testar-cadastros.mjs.
import { CODIGO_BNCC, normalizarCodigos, codigoCombinaComSerie } from './plano-aula.js';

export const SEMANAS_DO_ANO = 40;
export const SEMANAS_DO_BIMESTRE = 10;
export const CONTEUDO_AULA_MAX = 300;
export const HABILIDADES_AULA_MAX = 4;

/** Total de aulas do componente no ano (aulas por semana × 40 semanas). */
export const aulasNoAno = (aulasSemana) => Math.max(0, Math.round(Number(aulasSemana) || 0)) * SEMANAS_DO_ANO;

/** Primeira e última aula de um bimestre (1 a 4). */
export function aulasDoBimestre(bimestre, aulasSemana) {
  const porBim = Math.max(1, Math.round(Number(aulasSemana) || 0)) * SEMANAS_DO_BIMESTRE;
  return { de: (bimestre - 1) * porBim + 1, ate: bimestre * porBim };
}
/** Bimestre (1 a 4) em que cai a aula n. */
export function bimestreDaAula(n, aulasSemana) {
  const porBim = Math.max(1, Math.round(Number(aulasSemana) || 0)) * SEMANAS_DO_BIMESTRE;
  return Math.min(4, Math.max(1, Math.ceil(n / porBim)));
}

/** Plano aula a aula do professor numa turma e componente, ou null. */
export const planoDaTurma = (planos, { professorId, turmaId, componente }) =>
  (planos || []).find((p) => p.professorId === professorId && p.turmaId === turmaId && p.componente === componente) || null;

/** Lista de aulas (n, conteudo, habilidades[]) a partir do que foi digitado, sem as aulas vazias e em ordem. */
export function limparAulas(aulas) {
  return (aulas || [])
    .map((a) => ({ n: Number(a.n), conteudo: String(a.conteudo ?? '').trim(), habilidades: normalizarCodigos(Array.isArray(a.habilidades) ? a.habilidades.join(' ') : a.habilidades) }))
    .filter((a) => Number.isInteger(a.n) && a.n > 0 && (a.conteudo || a.habilidades.length))
    .sort((a, b) => a.n - b.n);
}

/**
 * Confere as aulas do plano. Erros por número da aula: { [n]: { conteudo?, habilidades? } }.
 * @param {Array<{n: number, conteudo: string, habilidades: string|string[]}>} aulas
 * @param {{total: number, serie: string, catalogo?: {porCodigo: Map}|null}} ctx
 */
export function validarAulaAAula(aulas, { total, serie, catalogo = null }) {
  const erros = {};
  for (const a of limparAulas(aulas)) {
    const e = {};
    if (a.n > total) e.conteudo = `A turma tem ${total} aulas no ano.`;
    if (a.conteudo.length > CONTEUDO_AULA_MAX) e.conteudo = `Resuma em até ${CONTEUDO_AULA_MAX} letras.`;
    const invalidos = a.habilidades.filter((c) => !CODIGO_BNCC.test(c));
    if (invalidos.length) e.habilidades = `Código fora do formato da BNCC: ${invalidos.join(', ')}.`;
    else if (a.habilidades.length > HABILIDADES_AULA_MAX) e.habilidades = `Use até ${HABILIDADES_AULA_MAX} habilidades por aula.`;
    else if (catalogo && a.habilidades.some((c) => !catalogo.porCodigo.has(c))) e.habilidades = `${a.habilidades.filter((c) => !catalogo.porCodigo.has(c)).join(', ')} não existe na BNCC.`;
    else if (a.habilidades.some((c) => !codigoCombinaComSerie(c, serie))) e.habilidades = `${a.habilidades.filter((c) => !codigoCombinaComSerie(c, serie)).join(', ')} não combina com a ${serie}.`;
    if (!a.conteudo && a.habilidades.length && !e.habilidades) e.conteudo = 'Escreva o conteúdo previsto para esta aula.';
    if (Object.keys(e).length) erros[a.n] = e;
  }
  return { ok: !Object.keys(erros).length, erros };
}

export function montarAulaAAula({ aulas, id, professorId, turmaId, turmaNome, componente, aulasSemana, agora }) {
  return { id, professorId, turmaId, turma: turmaNome, componente, aulasSemana: Number(aulasSemana) || 0, aulas: limparAulas(aulas), atualizadoEm: agora };
}

/** Copia o mesmo conteúdo (e habilidades) para as aulas de `de` até `ate`. Não mexe no original. */
export function preencherIntervalo(aulas, { de, ate, conteudo, habilidades = '' }) {
  const mapa = new Map(limparAulas(aulas).map((a) => [a.n, a]));
  for (let n = Number(de); n <= Number(ate); n += 1) mapa.set(n, { n, conteudo: String(conteudo).trim(), habilidades: normalizarCodigos(habilidades) });
  return limparAulas([...mapa.values()]);
}
export function validarIntervalo({ de, ate, conteudo }, total) {
  const e = {};
  const a = Number(de), b = Number(ate);
  if (!Number.isInteger(a) || a < 1 || a > total) e.de = `Informe uma aula de 1 a ${total}.`;
  if (!Number.isInteger(b) || b < 1 || b > total) e.ate = `Informe uma aula de 1 a ${total}.`;
  else if (!e.de && b < a) e.ate = 'A última aula precisa vir depois da primeira.';
  else if (!e.de && b - a > 59) e.ate = 'Preencha até 60 aulas de cada vez.';
  const t = String(conteudo ?? '').trim();
  if (t.length < 3) e.conteudo = 'Escreva o conteúdo dessas aulas.';
  else if (t.length > CONTEUDO_AULA_MAX) e.conteudo = `Resuma em até ${CONTEUDO_AULA_MAX} letras.`;
  return { ok: !Object.keys(e).length, erros: e };
}

/**
 * Aulas do plano que caem num registro de aula: as `quantas` aulas seguintes às já registradas em datas anteriores.
 * @returns {{numeros: number[], conteudo: string, habilidades: string[], planejadas: number}} planejadas = quantas dessas aulas têm conteúdo
 */
export function aulasDoPlanoNoRegistro({ plano, registros, turmaId, componente, data, quantas, editandoId = '' }) {
  if (!plano || !quantas) return { numeros: [], conteudo: '', habilidades: [], planejadas: 0 };
  const antes = (registros || [])
    .filter((r) => r.id !== editandoId && r.turmaId === turmaId && r.componente === componente && r.data < data)
    .reduce((s, r) => s + (Number(r.aulas) || 0), 0);
  const numeros = Array.from({ length: quantas }, (_, i) => antes + i + 1);
  const doPlano = numeros.map((n) => plano.aulas.find((a) => a.n === n)).filter(Boolean);
  const textos = [...new Set(doPlano.map((a) => a.conteudo).filter(Boolean))];
  return { numeros, conteudo: textos.join(' / '), habilidades: [...new Set(doPlano.flatMap((a) => a.habilidades))], planejadas: doPlano.filter((a) => a.conteudo).length };
}

/** "aula 13" ou "aulas 13 e 14" ou "aulas 13 a 15". */
export function rotuloDasAulas(numeros) {
  if (!numeros?.length) return '';
  if (numeros.length === 1) return `aula ${numeros[0]}`;
  if (numeros.length === 2) return `aulas ${numeros[0]} e ${numeros[1]}`;
  return `aulas ${numeros[0]} a ${numeros[numeros.length - 1]}`;
}

/** Aulas do plano já dadas: { [n]: data } a partir dos registros que guardaram aulasDoPlano. */
export function aulasDadasDoPlano(registros, { turmaId, componente }) {
  const dadas = {};
  for (const r of registros || []) {
    if (r.turmaId !== turmaId || r.componente !== componente) continue;
    for (const n of r.aulasDoPlano || []) dadas[n] = r.data;
  }
  return dadas;
}
