// Domínio: catálogo de habilidades da BNCC (data/bncc.json) para o plano de aula.
//  - lerCodigo: explica o que o código informa (etapa, ano, componente e número) e traz o texto oficial da habilidade.
//  - filtrarHabilidades: pesquisa por código ou por palavra, já filtrada pelo componente e pelo ano da turma.
// O texto das habilidades vem do dataset aberto bncc.dev (CC BY 4.0), extraído da BNCC publicada pelo MEC.
// Funções puras, sem tela, testadas em tools/testar-cadastros.mjs.
import { normalizar } from './texto.js';

/** Componentes do Ensino Fundamental pelo par de letras do código (EF06MA01 → MA). */
export const COMPONENTES_EF = { LP: 'Língua Portuguesa', MA: 'Matemática', CI: 'Ciências', HI: 'História', GE: 'Geografia', AR: 'Arte', EF: 'Educação Física', LI: 'Língua Inglesa', ER: 'Ensino Religioso' };
/** Áreas do Ensino Médio pelo trecho do código (EM13MAT101 → MAT). EM13LP é Língua Portuguesa, dentro de Linguagens. */
export const AREAS_EM = { LP: 'Língua Portuguesa', LGG: 'Linguagens e suas Tecnologias', MAT: 'Matemática e suas Tecnologias', CNT: 'Ciências da Natureza e suas Tecnologias', CHS: 'Ciências Humanas e Sociais Aplicadas' };

/**
 * Chaves da BNCC que valem para cada componente da matriz. No Ensino Médio a BNCC organiza por área:
 * Física, Química e Biologia → CNT; História, Geografia, Filosofia e Sociologia → CHS; Arte, Educação Física e Inglês → LGG.
 * Componente fora da lista (Projeto de Vida, Educação Digital…) não tem filtro: a pesquisa mostra todos.
 */
export const CHAVES_DO_COMPONENTE = {
  'Língua Portuguesa': ['LP', 'LGG'], 'Matemática': ['MA', 'MAT'], 'Ciências': ['CI', 'CNT'],
  'Física': ['CNT'], 'Química': ['CNT'], 'Biologia': ['CNT'],
  'História': ['HI', 'CHS'], 'Geografia': ['GE', 'CHS'], 'Filosofia': ['CHS'], 'Sociologia': ['CHS'],
  'Arte': ['AR', 'LGG'], 'Educação Física': ['EF', 'LGG'], 'Inglês': ['LI', 'LGG'], 'Língua Inglesa': ['LI', 'LGG'], 'Ensino Religioso': ['ER']
};
export const chavesDoComponente = (componente) => CHAVES_DO_COMPONENTE[componente] || null;

/** Etapa da série da turma: 'EM' no Ensino Médio, o número do ano no Fundamental (6º ano → 6), ou null. */
export function etapaDaSerie(serie) {
  if (/EM\b/.test(String(serie))) return 'EM';
  const ano = Number(/^(\d+)º ano/.exec(String(serie))?.[1]);
  return ano || null;
}

/** Chave do componente no código: EF06MA01 → 'MA'; EM13MAT101 → 'MAT'; EM13LP01 → 'LP'. */
export function chaveDoCodigo(codigo) {
  const c = String(codigo || '').toUpperCase();
  if (/^EF\d{2}[A-Z]{2}\d{2}$/.test(c)) return c.slice(4, 6);
  const m = /^EM13(LGG|MAT|CNT|CHS|LP)\d{2,3}$/.exec(c);
  return m ? m[1] : null;
}

/** "6º ano", "6º e 7º anos", "6º ao 9º ano" a partir dos dois dígitos do código (06, 67, 69, 15…). */
function anosDoCodigo(dd) {
  const [a, b] = [Number(dd[0]), Number(dd[1])];
  if (a === 0) return `${b}º ano`;
  return b === a + 1 ? `${a}º e ${b}º anos` : `${a}º ao ${b}º ano`;
}

/**
 * Explica o código e traz a habilidade do catálogo (quando existe).
 * @returns {{codigo: string, valido: boolean, etapa?: string, anos?: string, componente?: string, numero?: string, chave?: string, habilidade?: object|null, resumo?: string}}
 */
export function lerCodigo(codigo, catalogo = null) {
  const c = String(codigo || '').trim().toUpperCase();
  const ef = /^EF(\d{2})([A-Z]{2})(\d{2})$/.exec(c);
  const em = /^EM13(LGG|MAT|CNT|CHS|LP)(\d{2,3})$/.exec(c);
  if (!ef && !em) return { codigo: c, valido: false };
  const habilidade = catalogo ? catalogo.porCodigo.get(c) || null : null;
  if (ef) {
    const componente = COMPONENTES_EF[ef[2]] || `componente ${ef[2]}`;
    const anos = anosDoCodigo(ef[1]);
    return { codigo: c, valido: true, etapa: 'Ensino Fundamental', anos, componente, chave: ef[2], numero: ef[3], habilidade, resumo: `Ensino Fundamental · ${anos} · ${componente} · habilidade ${ef[3]}` };
  }
  const componente = AREAS_EM[em[1]];
  const numero = em[1] === 'LP' ? em[2] : `${em[2].slice(1)} da competência específica ${em[2][0]}`;
  return { codigo: c, valido: true, etapa: 'Ensino Médio', anos: '1ª a 3ª série', componente, chave: em[1], numero, habilidade, resumo: `Ensino Médio · 1ª a 3ª série · ${componente} · habilidade ${numero}` };
}

/** Prepara o conteúdo de data/bncc.json para consulta rápida (mapa por código e texto normalizado para a pesquisa). */
export function prepararCatalogo(dados) {
  const habilidades = (dados?.habilidades || []).map((h) => ({ codigo: h.c, chave: h.k, anos: h.a || [], texto: h.t, objeto: h.o || '', busca: normalizar(`${h.c} ${h.t} ${h.o || ''}`) }));
  return { habilidades, porCodigo: new Map(habilidades.map((h) => [h.codigo, h])), fonte: dados?.fonte || '' };
}

/**
 * Habilidades do catálogo para a pesquisa do plano de aula.
 * @param {{habilidades: Array}} catalogo resultado de prepararCatalogo
 * @param {{componente?: string, serie?: string, busca?: string, todosComponentes?: boolean, todosAnos?: boolean}} filtro
 */
export function filtrarHabilidades(catalogo, { componente = '', serie = '', busca = '', todosComponentes = false, todosAnos = false } = {}) {
  const etapa = etapaDaSerie(serie);
  const chaves = todosComponentes ? null : chavesDoComponente(componente);
  const termo = normalizar(busca).trim();
  // Cada palavra vale pela raiz, para "função" achar "funções" e "fração" achar "frações".
  const palavras = termo.split(/\s+/).filter(Boolean).map(raizDaPalavra);
  const pareceCodigo = /^(ef|em)\d/.test(termo) && !termo.includes(' ');
  return catalogo.habilidades.filter((h) => {
    if (!todosAnos && etapa === 'EM' && !h.codigo.startsWith('EM13')) return false;
    if (!todosAnos && typeof etapa === 'number' && !h.anos.includes(etapa)) return false;
    if (chaves && !chaves.includes(h.chave)) return false;
    if (pareceCodigo) return normalizar(h.codigo).startsWith(termo);
    return palavras.every((p) => h.busca.includes(p));
  });
}

/** Raiz simples para a pesquisa: tira o plural e a terminação "-ão/-ões" (funcao, funcoes → func). Palavras curtas ficam como estão. */
export function raizDaPalavra(palavra) {
  const r = palavra.replace(/(oes|aes|ao|as|os|es|s)$/, '');
  return r.length >= 3 ? r : palavra;
}

/** O código é do componente da turma? Componente sem filtro (ex.: Projeto de Vida) aceita qualquer código. */
export function codigoDoComponente(codigo, componente) {
  const chaves = chavesDoComponente(componente);
  return !chaves || chaves.includes(chaveDoCodigo(codigo));
}
