// Tabela de recursos do PROFIN por categoria: Categoria, Recebido, Executado, Saldo e Prestação de contas (com o semáforo do
// prazo). É a mesma tabela nas três telas que a usam: o painel do PROFIN na visão "Técnico do PROFIN" (cartão de cada escola),
// o mesmo painel em "Ver como › Gestor da escola" e a Visão da escola da direção. As contas ficam em regras.js.
import { esc, numeroBR, dataBR, plural } from '../ui.js';
import { situacaoDaPrestacao, saldo, percentualExecutado, reais } from '../regras.js';
import { semaforo } from './indicadores.js';

/**
 * @param {Array<{categoria: string, recebido: number, executado: number, emAnalise?: number, prestacao: {prazo: string}, declaracoes?: Array<{situacao: string}>}>} repasses
 *   Repasses de uma escola (de profinComDeclaracoes, já com as declarações de gastos).
 * @param {string} hoje Data de referência (AAAA-MM-DD) para a situação da prestação.
 * @param {{nomeDaEscola?: string}} [opcoes] Nome da escola para a legenda da tabela (leitores de tela).
 */
export function tabelaDeRecursosHtml(repasses, hoje, { nomeDaEscola = '' } = {}) {
  if (!repasses.length) return '<p class="texto-suave">Nenhum repasse do PROFIN registrado para esta escola no ano.</p>';
  return `<div class="tabela-rolagem sem-limite"><table class="tabela tabela-cartoes"><caption class="sr-only">Recursos${nomeDaEscola ? ` de ${esc(nomeDaEscola)}` : ''} por categoria</caption>
    <thead><tr><th scope="col">Categoria</th><th scope="col" class="num">Recebido</th><th scope="col" class="num">Executado</th><th scope="col" class="num">Saldo</th><th scope="col">Prestação de contas</th></tr></thead>
    <tbody>${repasses.map((r) => `<tr><td class="titulo-linha"><strong>${esc(r.categoria)}</strong>${r.declaracoes?.length ? `<small>${r.declaracoes.length} ${plural(r.declaracoes.length, 'declaração', 'declarações')}: ${r.declaracoes.map((d) => esc(d.situacao)).join(', ')}</small>` : ''}</td><td class="num valor-reais" data-rotulo="Recebido"><div>${reais(r.recebido)}</div></td><td class="num valor-reais" data-rotulo="Executado"><div>${reais(r.executado)}<small>${numeroBR(percentualExecutado(r))}%</small>${r.emAnalise ? `<small>+ ${reais(r.emAnalise)} em análise</small>` : ''}</div></td><td class="num valor-reais" data-rotulo="Saldo"><div>${reais(saldo(r))}</div></td><td data-rotulo="Prestação"><div>${semaforo(situacaoDaPrestacao(r, hoje))}<small>prazo ${dataBR(r.prestacao.prazo)}</small></div></td></tr>`).join('')}</tbody></table></div>`;
}
