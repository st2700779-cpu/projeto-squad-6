// Quadro consolidado do PROFIN por DR (só o técnico do PROFIN vê, em profin/consolidado.html).
// Para cada escola da diretoria e cada recurso (custeio, emenda, merenda, capital): verde quando está em dia, vermelho quando
// há pendência que segura o repasse, com o motivo. Feito para o fechamento do ano: em vez de olhar escola por escola e nota
// por nota, o técnico escolhe a DR e vê numa tabela só quem pode receber.
// Segura o repasse: prestação vencida sem entrega, declaração devolvida, valor glosado que precisa voltar para a conta e
// pendência anotada pelo PROFIN ainda aberta (com a nota fiscal, quando houver). Prazo ainda aberto, saldo parado ou rascunho
// não seguram: ficam no painel por escola. Funções puras, testadas em tools/testar-cadastros.mjs.
import { pendenciasDaEscola } from './ficha-profin.js';
import { notasDaEscola, pendenciasAbertas } from './notas-profin.js';

/** Colunas da tabela, na ordem pedida pela equipe do PROFIN. */
export const RECURSOS = ['Custeio', 'Emenda Parlamentar', 'Merenda', 'Capital'];
export const ROTULOS_CURTOS = { Custeio: 'Custeio', 'Emenda Parlamentar': 'Emenda', Merenda: 'Merenda', Capital: 'Capital' };
/** Tipos de pendência calculada (dominio/ficha-profin.js) que seguram o repasse. */
export const SEGURAM_O_REPASSE = ['atrasada', 'devolvida', 'glosa'];
export const ESTADOS = { ok: 'Em dia', pendente: 'Pendente', sem: 'Sem repasse' };

const br = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
const motivoCalculado = (p) => ({ origem: 'portal', titulo: p.titulo, detalhe: p.detalhe, documentos: p.documentos || [] });
const motivoAnotado = (n) => ({ origem: 'profin', titulo: `Pendência anotada pelo PROFIN${n.nf ? ` · ${n.nf}` : ''}`, detalhe: n.texto, documentos: [], por: n.por, quando: n.quando, nf: n.nf || '' });

/**
 * Situação de uma escola em cada recurso.
 * @param {{escola: object, repasses: object[], declaracoes: object[], notas: object, hoje: string}} d repasses e declarações só desta escola
 * @returns {{escola: object, recursos: Object<string, {estado: 'ok'|'pendente'|'sem', motivos: object[], recebido: number}>, geral: object[], pendencias: number, emDia: boolean}}
 */
export function situacaoDaEscola({ escola, repasses, declaracoes = [], notas = {}, hoje }) {
  const calculadas = pendenciasDaEscola({ repasses, declaracoes, hoje }).filter((p) => SEGURAM_O_REPASSE.includes(p.tipo));
  const anotadas = pendenciasAbertas(notasDaEscola(notas, escola.id));
  const recursos = Object.fromEntries(RECURSOS.map((categoria) => {
    const r = repasses.find((x) => x.categoria === categoria);
    const motivos = [
      ...calculadas.filter((p) => p.categoria === categoria).map(motivoCalculado),
      ...anotadas.filter((n) => n.categoria === categoria).map(motivoAnotado)
    ];
    const estado = motivos.length ? 'pendente' : !r || r.recebido <= 0 ? 'sem' : 'ok';
    return [categoria, { estado, motivos, recebido: r?.recebido || 0 }];
  }));
  const geral = anotadas.filter((n) => !RECURSOS.includes(n.categoria)).map(motivoAnotado);
  const pendencias = geral.length + RECURSOS.reduce((n, c) => n + recursos[c].motivos.length, 0);
  return { escola, recursos, geral, pendencias, emDia: pendencias === 0 };
}

/**
 * Todas as escolas de uma DR, as com pendência primeiro (mais pendências antes), depois em ordem alfabética.
 * @returns {{dr: string, linhas: object[], total: number, emDia: number, comPendencia: number, porRecurso: Object<string, number>}}
 */
export function quadroDaDR({ dr, escolas, repasses, declaracoes = [], notas = {}, hoje }) {
  const linhas = escolas.filter((e) => e.dre === dr)
    .map((escola) => situacaoDaEscola({ escola, repasses: repasses.filter((r) => r.escolaId === escola.id), declaracoes: declaracoes.filter((d) => d.escolaId === escola.id), notas, hoje }))
    .sort((a, b) => b.pendencias - a.pendencias || a.escola.nome.localeCompare(b.escola.nome, 'pt-BR'));
  const comPendencia = linhas.filter((l) => !l.emDia).length;
  const porRecurso = Object.fromEntries(RECURSOS.map((c) => [c, linhas.filter((l) => l.recursos[c].estado === 'pendente').length]));
  return { dr, linhas, total: linhas.length, emDia: linhas.length - comPendencia, comPendencia, porRecurso };
}

/** As DRs em ordem (DEA, DRE 1 … DRE 9), cada uma com o total de escolas e quantas têm pendência. */
export function resumoDasDRs(d) {
  const drs = [...new Set(d.escolas.map((e) => e.dre))].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  return drs.map((dr) => { const q = quadroDaDR({ ...d, dr }); return { dr, total: q.total, comPendencia: q.comPendencia }; });
}

/**
 * Planilha (CSV com ponto e vírgula, que o Excel abre em português) da DR: uma linha por escola, a situação de cada recurso
 * e os motivos das pendências. Substitui o relatório montado à mão no fechamento do ano.
 */
export function planilhaDaDR(q) {
  const cel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const cab = ['Escola', 'INEP', 'Município', ...RECURSOS.map((c) => ROTULOS_CURTOS[c]), 'Motivos das pendências'];
  const linhas = q.linhas.map((l) => {
    const motivos = [
      ...l.geral.map((m) => `Geral: ${m.titulo}. ${m.detalhe}`),
      ...RECURSOS.flatMap((c) => l.recursos[c].motivos.map((m) => `${ROTULOS_CURTOS[c]}: ${m.titulo}${m.origem === 'profin' ? `. ${m.detalhe}` : ''}`))
    ];
    return [l.escola.nome, l.escola.inep, l.escola.municipio, ...RECURSOS.map((c) => ESTADOS[l.recursos[c].estado]), motivos.join(' | ')].map(cel).join(';');
  });
  return [cab.map(cel).join(';'), ...linhas].join('\r\n');
}

/** Nome do arquivo da planilha: "profin-situacao-dea-aracaju-2026-10-07.csv". */
export function nomeDaPlanilha(dr, hoje) {
  const slug = dr.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `profin-situacao-${slug}-${hoje}.csv`;
}

/** "Anotada pelo PROFIN em 01/10/2026" ou "Calculada pelo SAGEF a partir da prestação de contas". */
export const origemDoMotivo = (m) => (m.origem === 'profin' ? `Anotada por ${m.por || 'Equipe PROFIN'} em ${br(m.quando)}` : 'Calculada pelo SAGEF a partir da prestação de contas');
