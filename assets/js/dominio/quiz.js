// Quiz da turma (data/quiz.json) ligado à BNCC e ao mapa de calor. Regras puras, sem tela:
//  - cada pergunta traz a habilidade da BNCC que ela treina (validação: o código existe, é da etapa da série e não é de
//    um ano à frente dela; códigos de anos anteriores valem como revisão);
//  - quiz de reforço: quando a nota de um bimestre fica abaixo de 6,0 (amarelo ou vermelho no mapa de calor), o portal
//    indica ao estudante o quiz daquela matéria e daquele bimestre, e o professor vê no mapa quem recebeu e quem já fez;
//  - acertos da turma por habilidade, pela última tentativa de cada estudante em cada quiz.
// Testes em tools/testar-painel.mjs.
import { semaforoNotaCalor } from './painel.js';

const preenchida = (v) => v !== null && v !== undefined && v !== '';
const ANO_DA_SERIE = (serie) => Number((/^(\d)º ano/.exec(serie) || [])[1]) || null;
/** Letras do componente no código da BNCC (EF07MA18 → MA; EM13MAT302 → MAT). */
const LETRAS = { 'Matemática': ['MA', 'MAT'], 'Língua Portuguesa': ['LP', 'LGG'], 'Ciências': ['CI'], 'Geografia': ['GE'], 'História': ['HI'], 'Arte': ['AR'], 'Educação Física': ['EF'], 'Inglês': ['LI', 'LGG'], 'Física': ['CNT'], 'Química': ['CNT'], 'Biologia': ['CNT'] };

/** Anos do Fundamental que um código cobre: EF07MA18 → [7]; EF69LP03 → [6, 7, 8, 9]; EF35LP07 → [3, 4, 5]. */
export function anosDoCodigo(codigo) {
  const m = /^EF(\d)(\d)/.exec(codigo);
  if (!m) return [];
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 0) return [b];
  if (a === b) return [a];
  if (a < b) return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  return [];
}

/** Problemas dos bancos do quiz (lista vazia = pronto). codigosBncc: códigos existentes (data/bncc.json). */
export function validarBancosDoQuiz(bancos, { codigosBncc } = {}) {
  const erros = [];
  const ids = bancos.map((b) => b.id);
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => erros.push(`Quiz repetido: ${id}.`));
  for (const b of bancos) {
    if (!/^\dº bimestre$/.test(b.unidade)) erros.push(`${b.id}: unidade fora do formato "Nº bimestre".`);
    const em = / EM$/.test(b.serie);
    const ano = ANO_DA_SERIE(b.serie);
    b.perguntas.forEach((q, i) => {
      const onde = `${b.id}, pergunta ${i + 1}`;
      if (!q.explicacao?.trim()) erros.push(`${onde}: falta a explicação.`);
      if (!Number.isInteger(q.correta) || q.correta < 0 || q.correta >= q.opcoes.length) erros.push(`${onde}: a resposta certa não está entre as opções.`);
      const c = String(q.habilidade || '');
      if (!c) { erros.push(`${onde}: falta a habilidade da BNCC.`); return; }
      if (codigosBncc && !codigosBncc.has(c)) erros.push(`${onde}: ${c} não existe na BNCC.`);
      if (em && !c.startsWith('EM13') && !/^EF0[6-9]/.test(c)) erros.push(`${onde}: ${c} não é do Ensino Médio nem revisão dos anos finais.`);
      if (!em && c.startsWith('EM')) erros.push(`${onde}: ${c} é do Ensino Médio, e a série é ${b.serie}.`);
      if (!em && ano && anosDoCodigo(c).length && Math.min(...anosDoCodigo(c)) > ano) erros.push(`${onde}: ${c} é de um ano à frente da ${b.serie}.`);
      const letras = LETRAS[b.componente];
      const doCodigo = (/^EF\d\d([A-Z]{2})/.exec(c) || /^EM13([A-Z]{2,3})/.exec(c) || [])[1];
      if (letras && doCodigo && !letras.includes(doCodigo)) erros.push(`${onde}: ${c} não é de ${b.componente}.`);
    });
  }
  return erros;
}

/** Códigos da BNCC de um quiz, na ordem em que aparecem. */
export const habilidadesDoBanco = (banco) => [...new Set(banco.perguntas.map((q) => q.habilidade).filter(Boolean))];
/** Número do bimestre de um quiz ("3º bimestre" → 3). */
export const bimestreDoBanco = (banco) => Number(/^(\d)/.exec(banco.unidade)?.[1]) || null;
/** O quiz da série, da matéria e do bimestre (ou null). */
export const bancoDoBimestre = (bancos, { serie, componente, bimestre }) => bancos.find((b) => b.serie === serie && b.componente === componente && bimestreDoBanco(b) === bimestre) || null;

/** Nota mais recente já lançada de uma linha do boletim ({n1..n4}): { bimestre, nota } ou null. */
export function notaMaisRecente(linha, bimestresLancados = 4) {
  for (let b = Math.min(4, bimestresLancados); b >= 1; b -= 1) if (preenchida(linha[`n${b}`])) return { bimestre: b, nota: Number(linha[`n${b}`]) };
  return null;
}
/** A nota do bimestre pede reforço quando não está verde no mapa de calor (abaixo de 6,0). */
export const pedeReforco = (nota) => preenchida(nota) && semaforoNotaCalor(Number(nota)).chave !== 'verde';

/**
 * Quiz de reforço de um estudante: para cada matéria, olha a nota mais recente já lançada; se ficou abaixo de 6,0 e existe
 * quiz da série para aquela matéria e aquele bimestre, ele entra na lista (vermelho antes de amarelo, nota menor antes).
 * @param {{linhas: Array<{materia: string, n1, n2, n3, n4}>, bancos: Array, serie: string, bimestresLancados: number, tentativas?: Array<{banco: string, certas: number, total: number, quando: string}>}} p
 * @returns {Array<{componente: string, bimestre: number, nota: number, nivel: object, banco: object, feito: boolean, ultima: object|null}>}
 */
export function reforcosDoEstudante({ linhas, bancos, serie, bimestresLancados, tentativas = [] }) {
  const lista = [];
  for (const l of linhas) {
    const r = notaMaisRecente(l, bimestresLancados);
    if (!r || !pedeReforco(r.nota)) continue;
    const banco = bancoDoBimestre(bancos, { serie, componente: l.materia, bimestre: r.bimestre });
    if (!banco) continue;
    const ultima = tentativas.find((t) => t.banco === banco.id) || null;
    lista.push({ componente: l.materia, bimestre: r.bimestre, nota: r.nota, nivel: semaforoNotaCalor(r.nota), banco, feito: Boolean(ultima), ultima });
  }
  const peso = { vermelho: 0, amarelo: 1 };
  return lista.sort((a, b) => peso[a.nivel.chave] - peso[b.nivel.chave] || a.nota - b.nota);
}

/** Última tentativa de cada estudante em cada quiz (as tentativas chegam em qualquer ordem; vale a data mais recente). */
export function ultimasTentativas(tentativas) {
  const mapa = new Map();
  for (const t of tentativas) {
    const chave = `${t.estudanteId}|${t.banco}`;
    const atual = mapa.get(chave);
    if (!atual || String(t.quando) >= String(atual.quando)) mapa.set(chave, t);
  }
  return [...mapa.values()];
}

/** Percentual de acerto → nível (70% ou mais, verde; de 50% a 69%, amarelo; abaixo, vermelho). */
export function nivelDoPercentual(p) {
  if (p === null || p === undefined) return { chave: 'neutro', icone: 'info', texto: 'Ninguém fez ainda' };
  if (p >= 70) return { chave: 'verde', icone: 'ok', texto: 'Turma vai bem' };
  if (p >= 50) return { chave: 'amarelo', icone: 'alerta', texto: 'Vale retomar' };
  return { chave: 'vermelho', icone: 'fechar', texto: 'Retomar com a turma' };
}

/**
 * Acertos da turma por habilidade da BNCC, pela última tentativa de cada estudante em cada quiz. Só entram tentativas que
 * guardaram o acerto de cada pergunta (acertos: [true, false, ...]).
 * @param {Array} bancos Quizzes da série e da matéria.
 * @param {Array<{estudanteId: string, banco: string, quando: string, acertos: boolean[]}>} tentativas Da turma.
 * @param {number} totalDeEstudantes Para "fizeram X de N".
 * @returns {Array<{codigo: string, bancos: Array<object>, perguntas: number, estudantes: number, respostas: number, acertos: number, percentual: number|null, nivel: object}>}
 */
export function acertosPorHabilidade(bancos, tentativas, totalDeEstudantes) {
  const porCodigo = new Map();
  for (const b of bancos) b.perguntas.forEach((q) => {
    const item = porCodigo.get(q.habilidade) || { codigo: q.habilidade, bancos: [], perguntas: 0, quem: new Set(), respostas: 0, acertos: 0 };
    if (!item.bancos.includes(b)) item.bancos.push(b);
    item.perguntas += 1;
    porCodigo.set(q.habilidade, item);
  });
  for (const t of ultimasTentativas(tentativas)) {
    const b = bancos.find((x) => x.id === t.banco);
    if (!b || !Array.isArray(t.acertos)) continue;
    b.perguntas.forEach((q, i) => {
      if (typeof t.acertos[i] !== 'boolean') return;
      const item = porCodigo.get(q.habilidade);
      item.quem.add(t.estudanteId); item.respostas += 1; if (t.acertos[i]) item.acertos += 1;
    });
  }
  return [...porCodigo.values()].map(({ quem, ...r }) => {
    const percentual = r.respostas ? Math.round((r.acertos / r.respostas) * 100) : null;
    return { ...r, estudantes: quem.size, totalDeEstudantes, percentual, nivel: nivelDoPercentual(percentual) };
  });
}

/** Códigos da BNCC que o professor registrou para a turma e a matéria: nos planos de aula e no plano aula a aula. */
export function habilidadesNoPlano({ planos = [], anuais = [], turmaId, componente }) {
  const daTurma = (p) => p.turmaId === turmaId && p.componente === componente;
  return new Set([
    ...planos.filter(daTurma).flatMap((p) => p.habilidades || []),
    ...anuais.filter(daTurma).flatMap((p) => (p.aulas || []).flatMap((a) => a.habilidades || []))
  ]);
}
