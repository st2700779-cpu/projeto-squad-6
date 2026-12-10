// Banco ENEM (aluno do Ensino Médio): questões no estilo do ENEM (data/enem.json), separadas pelas quatro áreas da prova.
//  - Lista: desempenho por área, assuntos para revisar, filtros (área, situação, busca) e as questões.
//  - Treino: uma questão por vez (texto-base, enunciado, alternativas A a E; dá para pular). Ao responder, o portal mostra por que a
//    alternativa marcada está errada, a resolução da certa, o porquê de cada uma das outras e a habilidade da BNCC.
//  - Resultado do treino e "Refazer as que errei". A última resposta de cada questão vale para acertei/errei.
//  - Simulado com tempo: área e quantidade de questões, relógio no ritmo do 2º dia do ENEM (200 s por questão), sem
//    correção até entregar; entrega automática quando o tempo acaba; resultado por área e revisão com as explicações.
// Só aparece no menu para quem está no Ensino Médio (app.js); no Fundamental, a página explica e aponta o Quiz.
// As respostas ficam só neste navegador, como as do Quiz. Regras em dominio/enem.js.
import { iniciar, falhaDados, link } from '../app.js';
import { esc, icone, vazio, plural, etiqueta, dataBR } from '../ui.js';
import { estudantes, carregar, dataDeReferencia } from '../dados.js';
import { respostasDoEnem, salvarRespostasDoEnem, simuladosDoEnem, registrarSimulado } from '../painel-dados.js';
import { AREAS_ENEM, LETRAS_ENEM, DIFICULDADES, SITUACOES_ENEM, ehEnsinoMedio, areaEnem, nivelDoAcerto, corrigir, registrarResposta, situacaoDaQuestao, filtrarQuestoes, resumoPorArea, resumoGeral, assuntosParaRevisar,
  montarSimulado, corrigirSimulado, tempoDoSimulado, relogio, duracaoPorExtenso, SEGUNDOS_POR_QUESTAO } from '../dominio/enem.js';
import { prepararCatalogo } from '../dominio/bncc.js';
import { graficoDeBarras, semaforo } from '../componentes/indicadores.js';

const main = await iniciar({ perfil: 'aluno', pagina: 'aluno/enem.html', assistente: true, titulo: 'Banco ENEM' });
const ROTULO_SITUACAO = { 'nao-respondida': ['Não respondida', 'neutra'], acertou: ['Acertei', 'ok'], errou: ['Errei', 'erro'] };
let est, banco, questoes, registro, hoje, catalogo = null;
let filtro = { area: '', situacao: '', busca: '' };
let treino = null; // { ids: string[], indice, respostas: { [id]: índice marcado }, origem?: 'simulado' }
let simulado = null; // { ids, indice, respostas, area, inicio (ms), limite (s), relogio (intervalo) }
let ultimoSimulado = null; // o último entregue, para rever questão por questão
let escolhaSimulado = { area: '', quantidade: 10 };

const questao = (id) => questoes.find((q) => q.id === id);
const textoDaHabilidade = (codigo) => catalogo?.porCodigo.get(codigo)?.texto || '';
/** "Ciências da Natureza · Física"; em Matemática, área e matéria têm o mesmo nome e aparecem uma vez só. */
const ondeFica = (area, componente) => (areaEnem(area).curto === componente ? componente : `${areaEnem(area).curto} · ${componente}`);
const resumoDoTexto = (q) => { const t = `${q.texto ? `${q.texto} ` : ''}${q.enunciado}`; return t.length > 150 ? `${t.slice(0, 147).trimEnd()}…` : t; };

// ---------------- Lista ----------------
function blocoDesempenho() {
  const geral = resumoGeral(questoes, registro);
  const areas = resumoPorArea(questoes, registro);
  const comResposta = areas.filter((a) => a.respondidas), semResposta = areas.filter((a) => !a.respondidas);
  const revisar = assuntosParaRevisar(questoes, registro);
  const nErradas = revisar.reduce((t, a) => t + a.questoes.length, 0);
  return `<dl class="resumo-linha">
      <div><dd>${geral.respondidas} de ${geral.total}</dd><dt>questões respondidas</dt></div>
      <div><dd>${geral.percentual === null ? '—' : `${geral.percentual}%`}</dd><dt>de acerto</dt></div>
      <div class="${geral.erradas ? 'atencao' : ''}"><dd>${geral.erradas}</dd><dt>${plural(geral.erradas, 'questão para revisar', 'questões para revisar')}</dt></div>
    </dl>
    <h2>Desempenho por área</h2>
    ${geral.respondidas ? `${graficoDeBarras(comResposta.map((a) => ({ rotulo: a.nome, valor: a.percentual, nivel: a.nivel, texto: `${a.percentual}% · ${a.acertos} de ${a.respondidas}` })), { maximo: 100, formato: (v) => `${v}%` })}
      ${semResposta.length ? `<p class="texto-suave esp-t-0">Ainda sem respostas: ${semResposta.map((a) => esc(a.nome)).join(', ')}.</p>` : ''}`
      : '<p class="texto-suave">Responda algumas questões para ver aqui o seu desempenho em cada área.</p>'}
    <p class="contagem">Conta a última resposta de cada questão. É um treino: a nota do ENEM é calculada de outro jeito (pela Teoria de Resposta ao Item), então o percentual de acerto não é a sua nota na prova.</p>
    ${revisar.length ? `<h2>Assuntos para revisar</h2>
      <ul class="lista-revisar">${revisar.map((a) => `<li><strong>${esc(a.assunto)}</strong> <span class="texto-suave">· ${esc(ondeFica(a.area, a.componente))}</span><br><small>${a.questoes.length} ${plural(a.questoes.length, 'questão errada', 'questões erradas')} · habilidade da BNCC ${a.habilidades.map(esc).join(', ')}</small></li>`).join('')}</ul>
      <div class="linha-botoes"><button type="button" class="botao" data-treino="erradas">${icone('repetir', 20)}Refazer ${nErradas === 1 ? 'a questão que errei' : `as ${nErradas} questões que errei`}</button></div>` : ''}`;
}
function blocoQuestoes() {
  const lista = filtrarQuestoes(questoes, registro, filtro);
  return `<h2 id="titulo-questoes">Questões</h2>
    <div class="ferramentas-tabela" role="search" aria-label="Filtrar questões">
      <div class="campo"><label for="f-area">Área</label><select id="f-area" class="entrada"><option value="">Todas as áreas</option>${AREAS_ENEM.map((a) => `<option value="${a.id}" ${filtro.area === a.id ? 'selected' : ''}>${esc(a.curto)}</option>`).join('')}</select></div>
      <div class="campo"><label for="f-situacao">Situação</label><select id="f-situacao" class="entrada">${SITUACOES_ENEM.map(([v, t]) => `<option value="${v}" ${filtro.situacao === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
      <div class="campo"><label for="f-busca">Buscar assunto ou matéria</label><input id="f-busca" class="entrada" type="search" value="${esc(filtro.busca)}" placeholder="ex.: porcentagem, genética, EM13MAT"></div>
    </div>
    <div id="area-lista">${listaHtml(lista)}</div>`;
}
function listaHtml(lista) {
  if (!lista.length) return vazio('Nenhuma questão com esses filtros', 'Escolha outra área ou situação, ou limpe a busca.');
  return `<div class="linha-botoes esp-b-3"><button type="button" class="botao" data-treino="filtro">${icone('alvo', 20)}Treinar com ${lista.length === 1 ? 'esta questão' : `estas ${lista.length} questões`}</button></div>
    <ul class="lista-limpa grade-cartoes">${lista.map((q) => {
      const s = situacaoDaQuestao(registro, q.id);
      const [rotulo, tipo] = ROTULO_SITUACAO[s];
      return `<li class="cartao-turma cartao-enem"><h3>${esc(q.assunto)}</h3>
        <p class="texto-suave texto-pequeno esp-t-0 esp-b-1">${esc(ondeFica(q.area, q.componente))} · ${esc(DIFICULDADES[q.dificuldade])} · ${esc(q.habilidade)}</p>
        <p class="esp-t-0 esp-b-2">${esc(resumoDoTexto(q))}</p>
        <p class="esp-t-0 esp-b-2">${etiqueta(rotulo, tipo)}${registro[q.id]?.tentativas > 1 ? ` <span class="texto-suave texto-pequeno">${registro[q.id].tentativas} tentativas</span>` : ''}</p>
        <button type="button" class="botao botao-secundario" data-questao="${esc(q.id)}">${s === 'nao-respondida' ? 'Responder' : 'Refazer'}<span class="sr-only">: ${esc(q.assunto)}</span></button></li>`;
    }).join('')}</ul>
    <p class="contagem">${lista.length} de ${questoes.length} ${plural(questoes.length, 'questão', 'questões')}</p>`;
}
const opcoesDeQuantidade = (area) => {
  const disponiveis = questoes.filter((q) => !area || q.area === area).length;
  return [...new Set([5, 10, disponiveis].filter((n) => n <= disponiveis))];
};
function blocoSimulado() {
  const quantidades = opcoesDeQuantidade(escolhaSimulado.area);
  if (!quantidades.includes(escolhaSimulado.quantidade)) escolhaSimulado.quantidade = quantidades[quantidades.length - 1];
  const feitos = simuladosDoEnem(est.id);
  return `<section class="bloco-simulado" aria-labelledby="titulo-simulado">
    <h2 id="titulo-simulado" tabindex="-1">${icone('relogio', 22)}Simulado com tempo</h2>
    <p class="esp-t-0">Questões sorteadas, relógio correndo e correção só no fim, como na prova. O tempo segue o ritmo do 2º dia do ENEM: 5 horas para 90 questões, ou ${duracaoPorExtenso(SEGUNDOS_POR_QUESTAO)} por questão.</p>
    <div class="ferramentas-tabela">
      <div class="campo"><label for="sim-area">Área</label><select id="sim-area" class="entrada"><option value="">Todas as áreas</option>${AREAS_ENEM.map((a) => `<option value="${a.id}" ${escolhaSimulado.area === a.id ? 'selected' : ''}>${esc(a.curto)}</option>`).join('')}</select></div>
      <div class="campo"><label for="sim-quantidade">Questões</label><select id="sim-quantidade" class="entrada">${quantidades.map((n) => `<option value="${n}" ${escolhaSimulado.quantidade === n ? 'selected' : ''}>${n} questões · ${duracaoPorExtenso(tempoDoSimulado(n))}</option>`).join('')}</select></div>
    </div>
    <div class="linha-botoes"><button type="button" class="botao" id="comecar-simulado">${icone('relogio', 20)}Começar o simulado</button></div>
    <p class="contagem">Se sair desta página antes de entregar, o simulado não é salvo. As respostas entregues contam no seu desempenho por área.</p>
    ${feitos.length ? `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><caption>Seus simulados</caption>
      <thead><tr><th scope="col">Data</th><th scope="col">Área</th><th scope="col" class="num">Acertos</th><th scope="col" class="num">Tempo usado</th></tr></thead>
      <tbody>${feitos.slice(0, 5).map((f) => `<tr><td data-rotulo="Data"><div>${dataBR(f.quando)}</div></td><td data-rotulo="Área"><div>${esc(f.area ? areaEnem(f.area).curto : 'Todas as áreas')}</div></td><td class="num" data-rotulo="Acertos"><div>${f.acertos} de ${f.total}</div></td><td class="num" data-rotulo="Tempo usado"><div>${relogio(f.segundosUsados)} de ${relogio(f.segundosLimite)}${f.motivo === 'tempo' ? '<small>tempo esgotado</small>' : ''}</div></td></tr>`).join('')}</tbody></table></div>` : ''}
  </section>`;
}
function telaLista(focarEm = null) {
  treino = null;
  pararRelogio(); simulado = null;
  main.innerHTML = `
    <h1>Banco de questões ENEM</h1>
    <p class="pagina-descricao">Questões no formato do ENEM, separadas pelas quatro áreas da prova. Quando você erra, o portal mostra por que a alternativa que você marcou está errada e como chegar à resposta certa.</p>
    <div class="alerta-info">${icone('info', 20)}<span>As questões são inéditas, escritas para o portal no formato da prova: texto-base, 5 alternativas e uma habilidade da BNCC. Não são questões oficiais do Inep. Para treinar com as provas aplicadas, veja as <a href="${esc(banco.provasOficiais)}" target="_blank" rel="noopener">provas e gabaritos do Enem no site do Inep<span class="sr-only"> (abre em outra aba)</span></a>.</span></div>
    ${blocoDesempenho()}
    ${blocoSimulado()}
    ${blocoQuestoes()}`;
  if (focarEm) main.querySelector(focarEm)?.focus();
}

// ---------------- Treino ----------------
function comecar(ids) {
  if (!ids.length) return;
  treino = { ids, indice: 0, respostas: {} };
  telaQuestao();
}
function explicacaoHtml(q, marcada) {
  const hab = textoDaHabilidade(q.habilidade);
  if (marcada === null) {
    return `<div class="explicacao explicacao-enem exp-errou">
      <p class="esp-t-0"><strong>Ficou em branco. A resposta certa é a ${LETRAS_ENEM[q.correta]}.</strong></p>
      <h2>Resolução</h2><p>${esc(q.resolucao)}</p>
      <details class="outras-alternativas"><summary>Por que as outras alternativas estão erradas</summary>
        <ul>${q.alternativas.map((a, i) => (i === q.correta ? '' : `<li><strong>${LETRAS_ENEM[i]})</strong> ${esc(a.texto)}<br><span>${esc(a.porque)}</span></li>`)).join('')}</ul></details>
      <p class="texto-pequeno esp-b-0">Habilidade da BNCC: <strong>${esc(q.habilidade)}</strong>${hab ? ` · ${esc(hab)}` : ''}</p></div>`;
  }
  const c = corrigir(q, marcada);
  return `<div class="explicacao explicacao-enem ${c.certa ? 'exp-acertou' : 'exp-errou'}">
    <p class="esp-t-0"><strong>${c.certa ? `Acertou: a resposta é a ${c.gabarito}.` : `Não foi dessa vez. Você marcou a ${c.marcada}; a resposta certa é a ${c.gabarito}.`}</strong></p>
    ${c.certa ? '' : `<h2>Por que a ${c.marcada} está errada</h2><p>${esc(c.porqueErrou)}</p>`}
    <h2>Resolução</h2><p>${esc(c.resolucao)}</p>
    <details class="outras-alternativas"><summary>Por que as outras alternativas estão erradas</summary>
      <ul>${c.outras.map((o) => `<li><strong>${o.letra})</strong> ${esc(o.texto)}<br><span>${esc(o.porque)}</span></li>`).join('')}</ul></details>
    <p class="texto-pequeno esp-b-0">Habilidade da BNCC: <strong>${esc(q.habilidade)}</strong>${hab ? ` · ${esc(hab)}` : ''}</p>
  </div>`;
}
function telaQuestao(foco = true) {
  const { ids, indice, respostas } = treino;
  const q = questao(ids[indice]);
  const marcada = respostas[q.id] ?? null;
  const revisao = treino.origem === 'simulado';
  const respondida = marcada !== null || revisao;
  const total = ids.length;
  const ultima = indice === total - 1;
  main.innerHTML = `
    <p class="quiz-topo"><span>${esc(ondeFica(q.area, q.componente))}</span><span>Questão ${indice + 1} de ${total}</span></p>
    <div class="progresso" role="img" aria-label="Questão ${indice + 1} de ${total}"><span style="width:${((indice + (respondida ? 1 : 0)) / total) * 100}%"></span></div>
    <h1 id="enem-titulo" class="titulo-questao" tabindex="-1">${esc(q.assunto)} <span class="texto-suave peso-normal texto-pequeno">${esc(DIFICULDADES[q.dificuldade])} · ${esc(q.habilidade)}</span></h1>
    ${q.texto ? `<blockquote class="texto-base">${esc(q.texto)}</blockquote>` : ''}
    <p class="enunciado-enem" id="enem-enunciado">${esc(q.enunciado)}</p>
    <div class="opcoes" role="group" aria-labelledby="enem-enunciado">${q.alternativas.map((a, i) => {
      const certa = i === q.correta;
      const classe = respondida ? (certa ? ' certa' : i === marcada ? ' errada' : '') : '';
      const retorno = respondida ? (certa ? `<span class="retorno">${icone('ok', 18)}${i === marcada ? 'Correta' : 'Resposta certa'}</span>` : i === marcada ? `<span class="retorno">${icone('fechar', 18)}Sua resposta</span>` : '') : '';
      return `<button type="button" class="opcao${classe}" data-opcao="${i}" ${respondida ? 'disabled aria-disabled="true"' : ''} aria-pressed="${i === marcada}"><strong aria-hidden="true">${LETRAS_ENEM[i]}</strong><span><span class="sr-only">Alternativa ${LETRAS_ENEM[i]}: </span>${esc(a.texto)}</span>${retorno}</button>`;
    }).join('')}</div>
    <div id="enem-retorno" role="status" aria-live="polite">${respondida ? explicacaoHtml(q, marcada) : ''}</div>
    <div class="barra-acoes compacta">
      <button type="button" class="botao botao-secundario" id="anterior" ${indice === 0 ? 'disabled' : ''}>Anterior</button>
      ${revisao ? `${ultima ? '' : '<button type="button" class="botao" id="proxima">Próxima</button>'}<button type="button" class="botao ${ultima ? '' : 'botao-texto'}" id="voltar-simulado">Voltar ao resultado do simulado</button>`
        : `${ultima ? `<button type="button" class="botao${respondida ? '' : ' botao-secundario'}" id="finalizar">Ver resultado</button>` : `<button type="button" class="botao${respondida ? '' : ' botao-secundario'}" id="proxima">${respondida ? 'Próxima' : 'Pular'}</button>`}
      <button type="button" class="botao botao-texto" id="sair">Voltar ao banco</button>`}
    </div>`;
  if (foco) main.querySelector('#enem-titulo').focus();
}
function responder(indiceDaAlternativa) {
  const q = questao(treino.ids[treino.indice]);
  if (treino.respostas[q.id] !== undefined) return;
  treino.respostas[q.id] = indiceDaAlternativa;
  registro = registrarResposta(registro, q, indiceDaAlternativa, hoje);
  salvarRespostasDoEnem(est.id, registro);
  telaQuestao(false);
  main.querySelector('#proxima, #finalizar')?.focus();
}
function telaResultado() {
  const { ids, respostas } = treino;
  const feitas = ids.filter((id) => respostas[id] !== undefined);
  const certas = feitas.filter((id) => respostas[id] === questao(id).correta);
  const erradas = feitas.filter((id) => respostas[id] !== questao(id).correta);
  main.innerHTML = `
    <div class="quiz-resultado">
      <h1 tabindex="-1" id="enem-resultado">Resultado do treino</h1>
      <p class="placar" role="status">${certas.length} de ${feitas.length} ${plural(certas.length, 'acerto', 'acertos')}</p>
      <p>${!feitas.length ? 'Você não respondeu nenhuma questão neste treino.' : certas.length === feitas.length ? 'Você acertou todas. Tente outra área ou as questões mais difíceis.' : 'Releia a explicação das que você errou e refaça: o banco guarda a sua última resposta.'}</p>
      <h2>Questão por questão</h2>
      <ol class="lista-texto">${ids.map((id, i) => {
        const q = questao(id); const r = respostas[id];
        const nivel = r === undefined ? { chave: 'neutro', icone: 'info', texto: 'Não respondida' } : r === q.correta ? { chave: 'verde', icone: 'ok', texto: 'Acertou' } : { chave: 'vermelho', icone: 'fechar', texto: `Errou (marcou ${LETRAS_ENEM[r]}, certa ${LETRAS_ENEM[q.correta]})` };
        return `<li>${semaforo(nivel)} ${esc(q.assunto)} <span class="texto-suave">· ${esc(q.componente)}</span> <button type="button" class="botao botao-texto botao-mini" data-rever="${i}">Rever<span class="sr-only"> a questão ${i + 1}</span></button></li>`;
      }).join('')}</ol>
      <div class="linha-botoes esp-t-4">${erradas.length ? `<button type="button" class="botao" data-refazer="${erradas.map(esc).join(',')}">${icone('repetir', 20)}Refazer ${erradas.length === 1 ? 'a que errei' : `as ${erradas.length} que errei`}</button>` : ''}<button type="button" class="botao botao-secundario" id="sair">Voltar ao banco</button></div>
    </div>`;
  main.querySelector('#enem-resultado').focus();
}

// ---------------- Simulado com tempo ----------------
const restante = () => simulado.limite - Math.floor((Date.now() - simulado.inicio) / 1000);
function pararRelogio() { if (simulado?.relogio) { clearInterval(simulado.relogio); simulado.relogio = null; } }
function anunciar(texto) { const el = main.querySelector('#sim-aviso'); if (el) el.textContent = texto; }
function marcarRelogio() {
  const resta = restante();
  const el = main.querySelector('#sim-tempo');
  if (el) {
    el.textContent = relogio(resta);
    el.closest('.cronometro')?.classList.toggle('pouco-tempo', resta <= 300);
    el.closest('.cronometro')?.classList.toggle('acabando', resta <= 60);
  }
  if (resta <= 300 && !simulado.avisou5 && simulado.limite > 300) { simulado.avisou5 = true; anunciar('Faltam 5 minutos para o fim do simulado.'); }
  if (resta <= 60 && !simulado.avisou1) { simulado.avisou1 = true; anunciar('Falta 1 minuto para o fim do simulado.'); }
  if (resta <= 0) entregarSimulado('tempo');
}
function comecarSimulado() {
  const ids = montarSimulado(questoes, { area: escolhaSimulado.area, quantidade: escolhaSimulado.quantidade, semente: Date.now() % 2147483647 });
  simulado = { ids, indice: 0, respostas: {}, area: escolhaSimulado.area, inicio: Date.now(), limite: tempoDoSimulado(ids.length), relogio: null };
  telaSimulado();
  simulado.relogio = setInterval(marcarRelogio, 1000);
}
function telaSimulado(foco = true) {
  const { ids, indice, respostas, area } = simulado;
  const q = questao(ids[indice]);
  const marcada = respostas[q.id] ?? null;
  main.innerHTML = `
    <div class="simulado-topo">
      <p class="quiz-topo esp-b-0"><span>Simulado · ${esc(area ? areaEnem(area).curto : 'Todas as áreas')} · ${ids.length} questões</span><span>Questão ${indice + 1} de ${ids.length}</span></p>
      <p class="cronometro" role="timer" aria-live="off">${icone('relogio', 20)}<span class="sr-only">Tempo restante: </span><span id="sim-tempo">${relogio(restante())}</span></p>
    </div>
    <p id="sim-aviso" class="sr-only" role="status" aria-live="assertive"></p>
    <nav class="navegador-questoes" aria-label="Questões do simulado"><ol>${ids.map((id, k) => `<li><button type="button" class="${k === indice ? 'atual' : ''}${respostas[id] !== undefined ? ' respondida' : ''}" data-sim-ir="${k}" ${k === indice ? 'aria-current="step"' : ''} aria-label="Questão ${k + 1}, ${respostas[id] !== undefined ? `marcou ${LETRAS_ENEM[respostas[id]]}` : 'em branco'}">${k + 1}</button></li>`).join('')}</ol></nav>
    <h1 id="sim-titulo" class="titulo-questao" tabindex="-1">Questão ${indice + 1} <span class="texto-suave peso-normal texto-pequeno">${esc(ondeFica(q.area, q.componente))} · ${esc(q.assunto)}</span></h1>
    ${q.texto ? `<blockquote class="texto-base">${esc(q.texto)}</blockquote>` : ''}
    <p class="enunciado-enem" id="sim-enunciado">${esc(q.enunciado)}</p>
    <div class="opcoes" role="group" aria-labelledby="sim-enunciado">${q.alternativas.map((a, i) => `<button type="button" class="opcao${i === marcada ? ' marcada' : ''}" data-sim-opcao="${i}" aria-pressed="${i === marcada}"><strong aria-hidden="true">${LETRAS_ENEM[i]}</strong><span><span class="sr-only">Alternativa ${LETRAS_ENEM[i]}: </span>${esc(a.texto)}</span>${i === marcada ? `<span class="retorno">${icone('ok', 18)}Marcada</span>` : ''}</button>`).join('')}</div>
    <p class="texto-suave texto-pequeno">No simulado, a correção e as explicações aparecem depois de entregar. Dá para trocar a resposta e voltar a qualquer questão.</p>
    <div class="barra-acoes compacta">
      <button type="button" class="botao botao-secundario" id="sim-anterior" ${indice === 0 ? 'disabled' : ''}>Anterior</button>
      ${indice < ids.length - 1 ? '<button type="button" class="botao botao-secundario" id="sim-proxima">Próxima</button>' : ''}
      <button type="button" class="botao" id="sim-entregar">Entregar o simulado</button>
    </div>
    <div id="sim-confirmacao" role="region" aria-live="polite" aria-label="Confirmação da entrega"></div>`;
  marcarRelogio();
  if (foco) main.querySelector('#sim-titulo').focus();
}
function pedirEntrega() {
  const emBranco = simulado.ids.filter((id) => simulado.respostas[id] === undefined).length;
  if (!emBranco) { entregarSimulado('aluno'); return; }
  const caixa = main.querySelector('#sim-confirmacao');
  caixa.innerHTML = `<div class="alerta-info esp-t-3">${icone('alerta', 20)}<span>Você deixou ${emBranco} ${plural(emBranco, 'questão', 'questões')} em branco. Entregar assim mesmo?
    <span class="linha-botoes esp-t-2"><button type="button" class="botao" id="sim-confirmar">Entregar</button><button type="button" class="botao botao-secundario" id="sim-continuar">Continuar respondendo</button></span></span></div>`;
  caixa.querySelector('#sim-confirmar').focus();
}
function entregarSimulado(motivo) {
  if (!simulado) return;
  pararRelogio();
  const { ids, respostas, area, limite } = simulado;
  const usados = Math.min(limite, Math.floor((Date.now() - simulado.inicio) / 1000));
  for (const id of ids) if (respostas[id] !== undefined) registro = registrarResposta(registro, questao(id), respostas[id], hoje);
  salvarRespostasDoEnem(est.id, registro);
  const resultado = corrigirSimulado(questoes, ids, respostas);
  registrarSimulado(est.id, { quando: hoje, area, total: resultado.total, acertos: resultado.acertos, emBranco: resultado.emBranco, segundosUsados: usados, segundosLimite: limite, motivo });
  ultimoSimulado = { ids, respostas: { ...respostas }, area, resultado, usados, limite, motivo };
  simulado = null;
  telaResultadoSimulado();
}
function telaResultadoSimulado() {
  const { ids, respostas, resultado: r, usados, limite, motivo } = ultimoSimulado;
  main.innerHTML = `
    <div class="quiz-resultado">
      <h1 tabindex="-1" id="sim-resultado">Resultado do simulado</h1>
      <p class="placar" role="status">${r.acertos} de ${r.total} ${plural(r.acertos, 'acerto', 'acertos')}</p>
      <p>${motivo === 'tempo' ? '<strong>O tempo acabou e o simulado foi entregue automaticamente.</strong> ' : ''}Tempo usado: ${duracaoPorExtenso(usados)} de ${duracaoPorExtenso(limite)}.${r.emBranco ? ` ${r.emBranco} ${plural(r.emBranco, 'questão ficou', 'questões ficaram')} em branco.` : ''}</p>
      ${r.porArea.length > 1 ? `<h2>Por área</h2>${graficoDeBarras(r.porArea.map((a) => ({ rotulo: a.nome, valor: Math.round((a.acertos / a.total) * 100), nivel: nivelDoAcerto(Math.round((a.acertos / a.total) * 100)), texto: `${a.acertos} de ${a.total}` })), { maximo: 100, formato: (v) => `${v}%` })}` : ''}
      <p class="contagem">Aqui cada questão vale o mesmo. No ENEM, a nota é calculada pela Teoria de Resposta ao Item, então o número de acertos não vira a nota da prova.</p>
      <h2>Questão por questão</h2>
      <ol class="lista-texto">${ids.map((id, i) => {
        const q = questao(id); const m = respostas[id];
        const nivel = m === undefined ? { chave: 'neutro', icone: 'info', texto: `Em branco (certa ${LETRAS_ENEM[q.correta]})` } : m === q.correta ? { chave: 'verde', icone: 'ok', texto: 'Acertou' } : { chave: 'vermelho', icone: 'fechar', texto: `Errou (marcou ${LETRAS_ENEM[m]}, certa ${LETRAS_ENEM[q.correta]})` };
        return `<li>${semaforo(nivel)} ${esc(q.assunto)} <span class="texto-suave">· ${esc(ondeFica(q.area, q.componente))}</span> <button type="button" class="botao botao-texto botao-mini" data-rever-sim="${i}">Ver explicação<span class="sr-only"> da questão ${i + 1}</span></button></li>`;
      }).join('')}</ol>
      <div class="linha-botoes esp-t-4"><button type="button" class="botao" id="novo-simulado">${icone('relogio', 20)}Fazer outro simulado</button><button type="button" class="botao botao-secundario" id="sair">Voltar ao banco</button></div>
    </div>`;
  main.querySelector('#sim-resultado').focus();
}

// ---------------- Eventos ----------------
main.addEventListener('click', (e) => {
  const alvo = e.target.closest('button');
  if (!alvo) return;
  if (simulado) {
    if (alvo.dataset.simOpcao !== undefined) { simulado.respostas[questao(simulado.ids[simulado.indice]).id] = Number(alvo.dataset.simOpcao); telaSimulado(false); main.querySelector(`[data-sim-opcao="${alvo.dataset.simOpcao}"]`)?.focus(); return; }
    if (alvo.dataset.simIr !== undefined) { simulado.indice = Number(alvo.dataset.simIr); telaSimulado(); return; }
    if (alvo.id === 'sim-anterior') { simulado.indice -= 1; telaSimulado(); return; }
    if (alvo.id === 'sim-proxima') { simulado.indice += 1; telaSimulado(); return; }
    if (alvo.id === 'sim-entregar') { pedirEntrega(); return; }
    if (alvo.id === 'sim-confirmar') { entregarSimulado('aluno'); return; }
    if (alvo.id === 'sim-continuar') { main.querySelector('#sim-confirmacao').innerHTML = ''; main.querySelector('#sim-entregar').focus(); return; }
    return;
  }
  if (alvo.id === 'comecar-simulado') { comecarSimulado(); return; }
  if (alvo.id === 'novo-simulado') { telaLista('#titulo-simulado'); return; }
  if (alvo.dataset.reverSim !== undefined && ultimoSimulado) { treino = { ids: ultimoSimulado.ids, indice: Number(alvo.dataset.reverSim), respostas: ultimoSimulado.respostas, origem: 'simulado' }; telaQuestao(); return; }
  if (alvo.id === 'voltar-simulado') { treino = null; telaResultadoSimulado(); return; }
  if (alvo.dataset.treino === 'erradas') { comecar(questoes.filter((q) => situacaoDaQuestao(registro, q.id) === 'errou').map((q) => q.id)); return; }
  if (alvo.dataset.treino === 'filtro') { comecar(filtrarQuestoes(questoes, registro, filtro).map((q) => q.id)); return; }
  if (alvo.dataset.questao) { comecar([alvo.dataset.questao]); return; }
  if (alvo.dataset.refazer) { comecar(alvo.dataset.refazer.split(',')); return; }
  if (alvo.dataset.rever !== undefined && treino) { treino.indice = Number(alvo.dataset.rever); telaQuestao(); return; }
  if (alvo.dataset.opcao !== undefined && treino && treino.origem !== 'simulado') { responder(Number(alvo.dataset.opcao)); return; }
  if (alvo.id === 'proxima') { treino.indice += 1; telaQuestao(); }
  else if (alvo.id === 'anterior') { treino.indice -= 1; telaQuestao(); }
  else if (alvo.id === 'finalizar') telaResultado();
  else if (alvo.id === 'sair') telaLista('#titulo-questoes');
});
main.addEventListener('change', (e) => {
  if (e.target.id === 'sim-area') {
    escolhaSimulado = { ...escolhaSimulado, area: e.target.value };
    const qs = opcoesDeQuantidade(escolhaSimulado.area);
    if (!qs.includes(escolhaSimulado.quantidade)) escolhaSimulado.quantidade = qs[qs.length - 1];
    main.querySelector('#sim-quantidade').innerHTML = qs.map((n) => `<option value="${n}" ${escolhaSimulado.quantidade === n ? 'selected' : ''}>${n} questões · ${duracaoPorExtenso(tempoDoSimulado(n))}</option>`).join('');
  }
  if (e.target.id === 'sim-quantidade') escolhaSimulado = { ...escolhaSimulado, quantidade: Number(e.target.value) };
  if (e.target.id === 'f-area') { filtro = { ...filtro, area: e.target.value }; main.querySelector('#area-lista').innerHTML = listaHtml(filtrarQuestoes(questoes, registro, filtro)); }
  if (e.target.id === 'f-situacao') { filtro = { ...filtro, situacao: e.target.value }; main.querySelector('#area-lista').innerHTML = listaHtml(filtrarQuestoes(questoes, registro, filtro)); }
});
main.addEventListener('input', (e) => {
  if (e.target.id !== 'f-busca') return;
  filtro = { ...filtro, busca: e.target.value };
  main.querySelector('#area-lista').innerHTML = listaHtml(filtrarQuestoes(questoes, registro, filtro));
});

(async function iniciarBanco() {
  try {
    ({ atual: est } = await estudantes());
    if (!ehEnsinoMedio(est.serie)) {
      main.innerHTML = `<h1>Banco de questões ENEM</h1>
        ${vazio('O banco de questões do ENEM é para o Ensino Médio', `${est.nome.split(' ')[0]} está no ${est.serie}. Quando chegar à 1ª série do Ensino Médio, o banco aparece no menu. Até lá, dá para treinar no Quiz da sua série.`)}
        <p class="esp-t-3"><a class="botao" href="${link('aluno/quiz.html')}">${icone('pergunta', 20)}Ir para o Quiz</a></p>`;
      return;
    }
    [banco, hoje] = await Promise.all([carregar('enem'), dataDeReferencia()]);
    questoes = banco.questoes;
    registro = respostasDoEnem(est.id);
    telaLista();
    // O texto das habilidades da BNCC é um arquivo grande: carrega depois, só para mostrar junto da explicação.
    carregar('bncc').then((d) => { catalogo = prepararCatalogo(d); }).catch(() => { /* sem o catálogo, mostra só o código */ });
  } catch { falhaDados(main, iniciarBanco); }
})();
