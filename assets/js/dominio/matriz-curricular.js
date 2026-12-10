// Domínio: componentes curriculares das matrizes (aulas por semana de cada componente, em cada série).
// data/matrizes.json guarda três partes:
//  - versoes: Ensino Médio, uma versão por ano de entrada ([nome, 1ª, 2ª, 3ª]);
//  - fundamental: Ensino Fundamental — Anos Finais ([nome, 6º, 7º, 8º, 9º]);
//  - porEtapa: os demais níveis (Anos Iniciais, EJA…), cada um com as suas séries.
// A tela Rede › Matrizes edita tudo como "matrizes editáveis" (uma tabela por matriz) e grava de volta no mesmo formato.
// As séries de cada nível vêm de Rede › Cadastros: série nova entra com 0 aula em cada componente.
// Funções puras, sem tela, testadas em tools/testar-cadastros.mjs.
import { normalizar } from './texto.js';

export const AULAS_COMPONENTE_MAX = 10;
export const NOME_COMPONENTE_MAX = 60;
export const ETAPA_MEDIO = 'Ensino Médio';
const SERIES_MEDIO = ['1ª série EM', '2ª série EM', '3ª série EM'];

/** Componentes mais comuns, sugeridos ao incluir (a pessoa pode digitar outro nome). */
export const COMPONENTES_SUGERIDOS = ['Língua Portuguesa', 'Matemática', 'Ciências', 'História', 'Geografia', 'Arte', 'Educação Física', 'Inglês', 'Espanhol', 'Ensino Religioso', 'Projeto de Vida', 'Física', 'Química', 'Biologia', 'Filosofia', 'Sociologia', 'Educação Digital e Computação', 'Redação', 'Estudo Orientado'];

/** Copia as aulas de cada componente para a ordem das séries atuais (série que não existia fica com 0). */
function realinhar(componentes, seriesAntigas, seriesNovas) {
  return componentes.map(([nome, ...aulas]) => [nome, ...seriesNovas.map((s) => { const i = seriesAntigas.indexOf(s); return i < 0 ? 0 : Number(aulas[i]) || 0; })]);
}

/**
 * Uma matriz editável por versão do Médio e por nível ativo.
 * @param {object} matrizes conteúdo de data/matrizes.json
 * @param {Array<{etapa: string, series: string[], ativo?: boolean}>} etapas níveis de ensino (ETAPAS)
 * @returns {Array<{chave: string, etapa: string, titulo: string, aplicacao: string, series: string[], componentes: Array}>}
 */
export function matrizesEditaveis(matrizes, etapas) {
  const lista = [];
  for (const t of etapas.filter((e) => e.ativo !== false)) {
    if (t.etapa === ETAPA_MEDIO) {
      for (const v of matrizes.versoes || []) lista.push({ chave: `em:${v.versao}`, etapa: t.etapa, titulo: `Ensino Médio — versão ${v.versao}`, aplicacao: v.aplicacao || '', series: [...SERIES_MEDIO], componentes: v.componentes.map((c) => [...c]) });
      continue;
    }
    const f = matrizes.fundamental;
    const salva = f && f.curso === t.etapa ? f : matrizes.porEtapa?.[t.etapa];
    lista.push({
      chave: `etapa:${t.etapa}`, etapa: t.etapa, titulo: t.etapa, aplicacao: salva?.aplicacao || '',
      series: [...t.series], componentes: salva ? realinhar(salva.componentes, salva.series, t.series) : []
    });
  }
  return lista;
}

/** Grava as matrizes editáveis de volta no formato de data/matrizes.json (o que não foi editado fica como estava). */
export function aplicarMatrizes(matrizes, editaveis) {
  const nova = { ...matrizes, versoes: [...(matrizes.versoes || [])], porEtapa: { ...(matrizes.porEtapa || {}) } };
  for (const m of editaveis) {
    const componentes = m.componentes.map((c) => [c[0], ...c.slice(1).map((x) => Number(x) || 0)]);
    if (m.chave.startsWith('em:')) {
      const i = nova.versoes.findIndex((v) => `em:${v.versao}` === m.chave);
      if (i >= 0) nova.versoes[i] = { ...nova.versoes[i], componentes };
    } else if (matrizes.fundamental && matrizes.fundamental.curso === m.etapa) {
      nova.fundamental = { ...matrizes.fundamental, series: [...m.series], componentes };
    } else if (componentes.length) {
      nova.porEtapa[m.etapa] = { ...(nova.porEtapa[m.etapa] || { versao: '2026', aplicacao: 'Todas as turmas do nível' }), series: [...m.series], componentes };
    } else delete nova.porEtapa[m.etapa];
  }
  return nova;
}

/** Erro do nome do componente a incluir, ou '' quando pode. */
export function validarNomeDoComponente(nome, matriz) {
  const n = String(nome ?? '').trim().replace(/\s+/g, ' ');
  if (n.length < 3) return 'Digite o nome do componente (pelo menos 3 letras).';
  if (n.length > NOME_COMPONENTE_MAX) return `O nome pode ter até ${NOME_COMPONENTE_MAX} letras.`;
  const igual = matriz.componentes.find((c) => normalizar(c[0]) === normalizar(n));
  if (igual) return `${igual[0]} já está nesta matriz.`;
  return '';
}
/** Inclui o componente com 0 aula em cada série. Não mexe no original. */
export function incluirComponente(matriz, nome) {
  const erro = validarNomeDoComponente(nome, matriz);
  if (erro) return { ok: false, erro, matriz };
  const n = String(nome).trim().replace(/\s+/g, ' ');
  return { ok: true, erro: '', matriz: { ...matriz, componentes: [...matriz.componentes, [n, ...matriz.series.map(() => 0)]] } };
}
export const retirarComponente = (matriz, nome) => ({ ...matriz, componentes: matriz.componentes.filter((c) => c[0] !== nome) });
/** Troca as aulas de um componente numa série (índice da série a partir de 0). */
export function definirAulas(matriz, nome, indiceSerie, valor) {
  return { ...matriz, componentes: matriz.componentes.map((c) => (c[0] === nome ? c.map((x, i) => (i === indiceSerie + 1 ? valor : x)) : c)) };
}

/** Aulas válidas: número inteiro de 0 a 10. */
export const aulasValidas = (v) => Number.isInteger(v) && v >= 0 && v <= AULAS_COMPONENTE_MAX;
/** Erros de uma matriz: { "componente|índice da série": mensagem }. */
export function validarMatriz(matriz) {
  const erros = {};
  for (const [nome, ...aulas] of matriz.componentes) aulas.forEach((v, i) => { if (!aulasValidas(v)) erros[`${nome}|${i}`] = `De 0 a ${AULAS_COMPONENTE_MAX} aulas.`; });
  return { ok: !Object.keys(erros).length, erros };
}

/** Soma das aulas por semana de cada série. */
export const totaisDaMatriz = (matriz) => matriz.series.map((_, i) => matriz.componentes.reduce((s, c) => s + (Number(c[i + 1]) || 0), 0));

/**
 * Compara a soma dos componentes com as aulas por semana da série (carga horária).
 * No Ensino Médio a matriz é a formação geral: o que sobra vai para itinerários e eletivas.
 * @returns {{tipo: 'ok'|'atencao'|'erro', texto: string}}
 */
export function situacaoDoTotal(total, aulasSemana, etapa) {
  if (!aulasSemana) return { tipo: 'neutra', texto: 'sem carga cadastrada' };
  if (total > aulasSemana) return { tipo: 'erro', texto: `passa ${total - aulasSemana} da carga de ${aulasSemana}` };
  if (etapa === ETAPA_MEDIO) return { tipo: 'ok', texto: total === aulasSemana ? `fecha as ${aulasSemana} aulas` : `${aulasSemana - total} para itinerários` };
  if (total < aulasSemana) return { tipo: 'atencao', texto: `faltam ${aulasSemana - total} para as ${aulasSemana}` };
  return { tipo: 'ok', texto: `fecha as ${aulasSemana} aulas` };
}

/** Componentes novos e com carga alterada em relação a outra versão (Médio 2025 × 2023). */
export function diferencasEntreVersoes(nova, antiga) {
  const novos = new Set(), alterados = new Set();
  for (const [nome, ...aulas] of nova.componentes) {
    const o = antiga.componentes.find((c) => c[0] === nome);
    if (!o) novos.add(nome); else if (aulas.some((x, i) => Number(x) !== Number(o[i + 1]))) alterados.add(nome);
  }
  return { novos, alterados };
}
