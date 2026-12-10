// Peças dos avisos de pendência da direção: o cartão do aviso (com "Confirmar leitura" ou a leitura já confirmada), o bloco do
// topo da Visão da escola e a linha que a equipe do PROFIN vê ("a direção confirmou a leitura em…").
import { esc, etiqueta, icone, plural } from '../ui.js';
import { ROTULOS_DA_GRAVIDADE, dataHoraDaLeitura, textoDaLeitura, resumoDoTexto } from '../dominio/avisos-gestao.js';

const TIPO_DA_ETIQUETA = { erro: 'erro', atencao: 'atencao', info: 'info' };

/**
 * Cartão de um aviso para a direção.
 * @param {object} a aviso (dominio/avisos-gestao.js); com `confirmacao` quando já foi lido
 * @param {{link: Function, nivel?: number}} opcoes link: monta o endereço de uma página do portal
 */
export function cartaoAvisoGestao(a, { link, nivel = 3 }) {
  const lido = Boolean(a.confirmacao);
  const h = `h${nivel}`;
  const id = `av-${resumoDoTexto(a.chave)}`;
  return `<article class="aviso-gestao grav-${a.gravidade}${lido ? ' lido' : ''}" aria-labelledby="${id}">
    <div class="tags-nota"><strong>${icone('sino', 16)} ${esc(a.origem)}</strong>${etiqueta(ROTULOS_DA_GRAVIDADE[a.gravidade], TIPO_DA_ETIQUETA[a.gravidade])}${lido ? '' : etiqueta('Não lido', 'info')}</div>
    <${h} class="titulo-cartao esp-t-2 esp-b-1" id="${id}">${esc(a.titulo)}</${h}>
    <p class="esp-t-0 esp-b-1">${esc(a.texto)}</p>
    ${a.documentos?.length ? `<ul class="texto-pequeno esp-b-1">${a.documentos.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
    ${a.por ? `<p class="texto-pequeno texto-suave esp-t-0 esp-b-1">Anotado por ${esc(a.por)}</p>` : ''}
    <div class="linha-botoes entre esp-t-2">
      <a href="${link(a.acao.pagina)}">${esc(a.acao.rotulo)}</a>
      ${lido ? `<span class="leitura-confirmada">${icone('lido', 18)} Leitura confirmada em ${esc(dataHoraDaLeitura(a.confirmacao.quando))}</span>`
        : `<button type="button" class="botao botao-mini" data-confirmar-leitura="${esc(a.chave)}" aria-describedby="${id}">${icone('ok', 18)}Confirmar leitura</button>`}
    </div>
  </article>`;
}

/** Resumo de uma linha: "2 avisos aguardam a sua confirmação de leitura · 1 lido". */
export function resumoDosAvisos({ aguardando, lidos }) {
  const n = aguardando.length, m = lidos.length;
  if (!n && !m) return 'Nenhuma pendência: a escola está em dia.';
  return `${n ? `<strong>${n} ${plural(n, 'aviso aguarda', 'avisos aguardam')} a sua confirmação de leitura</strong>` : '<strong>Todos os avisos foram lidos</strong>'}${m ? ` · ${m} ${plural(m, 'lido', 'lidos')}` : ''}`;
}

/** Bloco do topo da Visão da escola: avisa as pendências e mostra os avisos ainda não lidos (até 3). */
export function blocoAvisosDoTopo({ avisos, aguardando, lidos }, { link }) {
  const urgentes = aguardando.filter((a) => a.gravidade === 'erro').length;
  const classe = !avisos.length ? 'alerta-sucesso' : aguardando.length ? (urgentes ? 'alerta-erro' : 'alerta-atencao') : 'alerta-info';
  const frase = !avisos.length ? 'Nenhuma pendência: a escola está em dia com o PROFIN e com os atos autorizativos.'
    : `A escola tem ${avisos.length} ${plural(avisos.length, 'pendência', 'pendências')}. ${resumoDosAvisos({ aguardando, lidos })}.`;
  return `<section class="avisos-gestao-topo" aria-labelledby="titulo-avisos-gestao">
    <div class="linha-entre"><h2 class="esp-t-0 esp-b-2" id="titulo-avisos-gestao">${icone('sino', 22)} Avisos da escola</h2>${avisos.length ? `<a href="${link('diretor/avisos.html')}">Ver todos os avisos (${avisos.length})</a>` : ''}</div>
    <p class="${classe}" role="status" id="avisos-gestao-status" tabindex="-1">${icone(aguardando.length ? 'alerta' : 'ok', 20)}<span>${frase}${aguardando.length ? ' Ao confirmar, o PROFIN e a SEED veem que a direção leu o aviso.' : ''}</span></p>
    ${aguardando.slice(0, 3).map((a) => cartaoAvisoGestao(a, { link })).join('')}
    ${aguardando.length > 3 ? `<p class="contagem"><a href="${link('diretor/avisos.html')}">Mais ${aguardando.length - 3} ${plural(aguardando.length - 3, 'aviso', 'avisos')} aguardando leitura</a></p>` : ''}
  </section>`;
}

/**
 * Linha para a equipe do PROFIN embaixo de uma pendência: se a direção já confirmou a leitura do aviso.
 * @param {object|null|undefined} c confirmação; undefined quando a pendência não vira aviso para a direção
 */
export function linhaDeLeitura(c) {
  if (c === undefined) return '';
  return c ? `<p class="leitura-confirmada esp-t-1 esp-b-0">${icone('lido', 18)} ${esc(textoDaLeitura(c))}</p>`
    : `<p class="leitura-pendente esp-t-1 esp-b-0">${icone('relogio', 18)} A direção ainda não confirmou a leitura deste aviso</p>`;
}
