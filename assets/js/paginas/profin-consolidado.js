// PROFIN › Situação por DR: tabela consolidada para o técnico do PROFIN (o menu e a página são só do perfil PROFIN).
// 1. O técnico escolhe a DR (cada uma mostra quantas escolas têm pendência).
// 2. Aparecem todas as escolas da DR, com um quadro por recurso (custeio, emenda, merenda, capital): verde em dia,
//    vermelho com pendência que segura o repasse, cinza sem repasse no ano. Tocar no vermelho mostra o motivo.
// Dá para imprimir e baixar a planilha da DR, no lugar do relatório montado escola por escola, nota por nota.
// Regras em dominio/profin-consolidado.js.
import { iniciar, falhaDados, link } from '../app.js';
import { profinComDeclaracoes } from '../prestacao-dados.js';
import { carregar, conjunto, dataDeReferencia } from '../dados.js';
import { esc, plural, icone, abrirJanela, baixarTexto, dataBR } from '../ui.js';
import { RECURSOS, ROTULOS_CURTOS, quadroDaDR, resumoDasDRs, planilhaDaDR, nomeDaPlanilha, origemDoMotivo } from '../dominio/profin-consolidado.js';

const main = await iniciar({ perfil: 'profin', pagina: 'profin/consolidado.html', assistente: false });
let base = null;
let dr = new URLSearchParams(location.search).get('dr') || '';
let soPendencias = false;
let quadro = null;

const nomeCurtoDaDR = (x) => x.split(' — ')[1] || x;

function passoDRs() {
  const resumo = resumoDasDRs(base);
  return `<section class="cons-passo nao-imprimir" aria-labelledby="cons-passo-1">
    <h2 id="cons-passo-1"><span class="cons-num" aria-hidden="true">1</span>Escolha a DR</h2>
    <ul class="cons-drs" role="list">${resumo.map((r) => `<li><button type="button" class="cons-dr${r.dr === dr ? ' ativa' : ''}" data-dr="${esc(r.dr)}" aria-pressed="${r.dr === dr}">
      <strong>${esc(r.dr)}</strong><span class="texto-suave">${r.total} ${plural(r.total, 'escola', 'escolas')}</span>
      ${r.comPendencia ? `<span class="cons-dr-pend">${icone('alerta', 16)}${r.comPendencia} com pendência</span>` : `<span class="cons-dr-ok">${icone('ok', 16)}Todas em dia</span>`}
    </button></li>`).join('')}</ul>
  </section>`;
}

function celula(l, c) {
  const r = l.recursos[c];
  const nome = l.escola.nome;
  const rotulo = `data-rotulo="${ROTULOS_CURTOS[c]}"`; // no celular a tabela vira um cartão por escola, com o nome do recurso ao lado
  if (r.estado === 'pendente') {
    const n = r.motivos.length;
    return `<td class="cons-celula cons-pendente" ${rotulo}><button type="button" data-motivo="${esc(l.escola.id)}" data-recurso="${esc(c)}" aria-label="${esc(`${nome}, ${ROTULOS_CURTOS[c]}: ${n} ${n === 1 ? 'pendência' : 'pendências'}. Ver o motivo`)}">${icone('alerta', 18)}${n === 1 ? 'Pendente' : `${n} pendências`}</button></td>`;
  }
  if (r.estado === 'sem') return `<td class="cons-celula cons-sem" ${rotulo}><span>Sem repasse</span></td>`;
  return `<td class="cons-celula cons-ok" ${rotulo}><span>${icone('ok', 18)}Em dia</span></td>`;
}

function passoTabela() {
  if (!dr) return '<p class="texto-suave">Escolha uma DR para ver as escolas.</p>';
  quadro = quadroDaDR({ ...base, dr });
  const linhas = soPendencias ? quadro.linhas.filter((l) => !l.emDia) : quadro.linhas;
  return `<h2 id="cons-titulo" tabindex="-1"><span class="cons-num nao-imprimir" aria-hidden="true">2</span>${esc(dr)}</h2>
    <p class="cons-resumo"><strong>${quadro.total}</strong> ${plural(quadro.total, 'escola', 'escolas')} · <span class="cons-resumo-ok">${icone('ok', 16)}${quadro.emDia} em dia</span> · ${quadro.comPendencia ? `<span class="cons-resumo-pend">${icone('alerta', 16)}${quadro.comPendencia} com pendência</span>` : '<span class="texto-suave">nenhuma com pendência</span>'} <span class="texto-suave">· situação em ${dataBR(base.hoje)}</span></p>
    <div class="ferramentas-tabela cons-ferramentas nao-imprimir">
      <label class="marca-item marca-filtro"><input type="checkbox" id="cons-so-pendencias" ${soPendencias ? 'checked' : ''}><span>Só escolas com pendência</span></label>
      <div class="linha-botoes"><button type="button" class="botao botao-secundario" data-imprimir>${icone('imprimir', 20)}Imprimir</button><button type="button" class="botao botao-secundario" data-baixar>${icone('baixar', 20)}Baixar planilha</button></div>
    </div>
    ${quadro.comPendencia ? '' : `<p class="cons-vazio">${icone('ok', 20)}Nenhuma escola de ${esc(nomeCurtoDaDR(dr))} tem pendência: todos os recursos podem ser liberados.</p>`}
    ${!linhas.length ? '' : `
    <div class="tabela-rolagem"><table class="tabela tabela-cartoes cons-tabela">
      <caption class="sr-only">Situação do PROFIN nas escolas da ${esc(dr)}, por recurso</caption>
      <thead><tr><th scope="col">Escola</th>${RECURSOS.map((c) => `<th scope="col">${ROTULOS_CURTOS[c]}</th>`).join('')}</tr></thead>
      <tbody>${linhas.map((l) => `<tr${l.emDia ? '' : ' class="cons-linha-pend"'}>
        <th scope="row"><span class="cons-escola">${esc(l.escola.nome)}</span><small>${esc(l.escola.municipio)}${l.escola.inep ? ` · INEP ${esc(l.escola.inep)}` : ''}</small>
          ${l.geral.length ? `<button type="button" class="cons-geral" data-motivo="${esc(l.escola.id)}" data-recurso="Geral">${icone('alerta', 16)}Pendência geral</button>` : ''}</th>
        ${RECURSOS.map((c) => celula(l, c)).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Escolas com pendência</th>${RECURSOS.map((c) => `<td>${quadro.porRecurso[c] ? `<strong class="cons-conta-pend">${quadro.porRecurso[c]}</strong>` : '<span class="texto-suave">0</span>'}</td>`).join('')}</tr></tfoot>
    </table></div>`}
    <ul class="legenda cons-legenda" aria-label="Legenda">
      <li><span class="cons-amostra ok"></span>Em dia: pode liberar</li>
      <li><span class="cons-amostra pendente"></span>Pendente: o repasse fica segurado (toque para ver o motivo)</li>
      <li><span class="cons-amostra sem"></span>Sem repasse neste ano</li>
    </ul>
    <p class="texto-suave texto-pequeno">Segura o repasse: prestação vencida sem entrega, declaração devolvida, valor glosado que precisa voltar para a conta e pendência anotada pelo PROFIN ainda aberta. Prazos ainda abertos e saldo parado ficam no <a href="${link('profin/index.html')}">painel por escola</a>.</p>`;
}

function desenhar() {
  main.innerHTML = `
    <div class="cabecalho-pagina"><h1>Situação por DR</h1></div>
    <p class="pagina-descricao">Veja de uma vez quais escolas de uma diretoria estão em dia com o PROFIN em cada recurso. Vermelho é pendência que segura o repasse: toque nele para ver o motivo.</p>
    ${passoDRs()}
    <section class="cons-passo" id="cons-escolas" aria-live="polite">${passoTabela()}</section>`;
}

async function mostrar() {
  try {
    const [dados, escolas, notas, hoje] = await Promise.all([profinComDeclaracoes(), carregar('escolas'), conjunto('profin-notas'), dataDeReferencia()]);
    base = { escolas, repasses: dados.repasses, declaracoes: dados.declaracoes, notas, hoje };
    if (dr && !escolas.some((e) => e.dre === dr)) dr = '';
    desenhar();
  } catch { falhaDados(main, mostrar); }
}

function motivoDaEscola(id, recurso) {
  const l = quadro.linhas.find((x) => x.escola.id === id);
  if (!l) return;
  const motivos = recurso === 'Geral' ? l.geral : l.recursos[recurso].motivos;
  const titulo = recurso === 'Geral' ? 'Pendência geral' : recurso;
  abrirJanela(`
    <h2 id="cons-motivo-titulo" class="esp-t-0">${esc(titulo)}: ${motivos.length === 1 ? 'por que o repasse está segurado' : `${motivos.length} pendências seguram o repasse`}</h2>
    <p class="texto-suave esp-t-0">${esc(l.escola.nome)} · ${esc(l.escola.municipio)}</p>
    <ul class="cons-motivos" role="list">${motivos.map((m) => `<li>
      <strong>${esc(m.titulo)}</strong><p>${esc(m.detalhe)}</p>
      ${m.documentos.length ? `<ul class="cons-documentos">${m.documentos.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
      <small class="texto-suave">${esc(origemDoMotivo(m))}</small></li>`).join('')}</ul>
    <div class="linha-botoes fim">
      <a class="botao botao-secundario" href="${link(`profin/escola.html?escola=${encodeURIComponent(id)}`)}">${icone('documento', 20)}Abrir a ficha da escola</a>
      <button type="button" class="botao" data-acao="fechar">Fechar</button>
    </div>`, {
    foco: '[data-acao="fechar"]',
    aoClicar(e, fechar) { if (e.target.closest('[data-acao="fechar"]')) fechar(); }
  });
}

main.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.dr) {
    dr = b.dataset.dr;
    history.replaceState(null, '', `?dr=${encodeURIComponent(dr)}`);
    desenhar();
    const t = main.querySelector('#cons-titulo');
    t?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    t?.focus({ preventScroll: true });
    return;
  }
  if (b.dataset.motivo) { motivoDaEscola(b.dataset.motivo, b.dataset.recurso); return; }
  if ('imprimir' in b.dataset) { window.print(); return; }
  if ('baixar' in b.dataset) baixarTexto(nomeDaPlanilha(dr, base.hoje), planilhaDaDR(quadro));
});
main.addEventListener('change', (e) => {
  if (e.target.id === 'cons-so-pendencias') {
    soPendencias = e.target.checked;
    main.querySelector('#cons-escolas').innerHTML = passoTabela();
    main.querySelector('#cons-so-pendencias')?.focus();
  }
});
mostrar();
