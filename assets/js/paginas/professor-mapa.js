// Mapa de calor da turma: cada estudante numa linha, cada indicador numa coluna colorida (cor, símbolo e palavra).
// Mostra de relance quem está com nota baixa ou falta alta, sem abrir aluno por aluno.
<<<<<<< HEAD
// Quiz de reforço: quem ficou abaixo de 6,0 no bimestre mais recente recebe no painel o quiz daquela matéria e daquele
// bimestre (dominio/quiz.js); a linha do estudante, logo abaixo do nome, mostra o quiz enviado e se já fez. Abaixo do mapa, os acertos da turma no quiz por
// habilidade da BNCC (tentativas de demonstração em data/quiz-resultados.json + as feitas neste navegador).
import { iniciar, link, falhaDados } from '../app.js';
import { esc, numeroBR, plural, vazio, etiqueta, icone } from '../ui.js';
import { carregar, turmasEscola, conjunto, diarioParaLeitura, letivo } from '../dados.js';
import { tentativasDaTurma } from '../painel-dados.js';
import { notaMaisRecente, pedeReforco, bancoDoBimestre, ultimasTentativas, acertosPorHabilidade, habilidadesNoPlano } from '../dominio/quiz.js';
import { prepararCatalogo } from '../dominio/bncc.js';
import { turmasDoProfessor, presenca, media, semaforoNotaCalor as semaforoNota, semaforoFrequencia, PRESENCA_MINIMA, NOTA_RISCO_CALOR, nomeCurto } from '../regras.js';
=======
import { iniciar, link, falhaDados } from '../app.js';
import { esc, numeroBR, plural, vazio } from '../ui.js';
import { carregar, turmasEscola, conjunto, diarioParaLeitura, letivo } from '../dados.js';
import { turmasDoProfessor, presenca, media, semaforoNota, semaforoFrequencia, PRESENCA_MINIMA, nomeCurto } from '../regras.js';
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
import { celulaDeCalor, legendaDeNiveis, semaforo } from '../componentes/indicadores.js';

const main = await iniciar({ perfil: 'professor', pagina: 'professor/mapa.html', assistente: true });
let turmaId = new URLSearchParams(location.search).get('turma');
let ordem = 'risco';
let ctx;
<<<<<<< HEAD
let tentativas = [];

/** Linha "quiz de reforço" embaixo do nome do estudante (vazia quando a nota mais recente está em 6,0 ou mais). */
function linhaReforco(a, serie, componente) {
  const r = notaMaisRecente(a, ctx.bimestres);
  if (!r || !pedeReforco(r.nota)) return '';
  const banco = bancoDoBimestre(ctx.bancos, { serie, componente, bimestre: r.bimestre });
  if (!banco) return '';
  const feita = ultimasTentativas(tentativas).find((x) => x.estudanteId === a.id && x.banco === banco.id);
  const situacao = feita ? `feito: ${feita.acertos.filter(Boolean).length} de ${feita.acertos.length}` : 'ainda não fez';
  return `<span class="reforco-na-linha">${icone('alvo', 14)}Quiz de reforço enviado: ${esc(banco.topico)} (${r.bimestre}º bim.) · <strong>${situacao}</strong></span>`;
}
/** Acertos da turma no quiz, por habilidade da BNCC. */
function secaoHabilidades(t, componente, alunos) {
  const bancos = ctx.bancos.filter((b) => b.serie === t.serie && b.componente === componente);
  if (!bancos.length) return `<h2>Quiz da turma por habilidade da BNCC</h2><p class="texto-suave">Ainda não há quiz de ${esc(componente)} para a ${esc(t.serie)}.</p>`;
  const linhasHab = acertosPorHabilidade(bancos, tentativas, alunos.length);
  const noPlano = habilidadesNoPlano({ planos: ctx.planos, anuais: ctx.anuais, turmaId: t.id, componente });
  const texto = (c) => ctx.catalogo?.porCodigo.get(c)?.texto || '';
  return `<h2 id="titulo-habilidades">Quiz da turma por habilidade da BNCC</h2>
    <p class="pagina-descricao esp-t-0">Acertos de cada habilidade no quiz da série, pela última tentativa de cada estudante. Ajuda a decidir o que retomar em sala.</p>
    <div class="tabela-rolagem sem-limite"><table class="tabela tabela-cartoes"><caption class="sr-only">Acertos da turma ${esc(t.nome)} no quiz de ${esc(componente)}, por habilidade da BNCC</caption>
      <thead><tr><th scope="col">Habilidade</th><th scope="col">Quiz</th><th scope="col" class="num">Fizeram</th><th scope="col" class="num">Acertos</th></tr></thead>
      <tbody>${linhasHab.map((h) => `<tr><td class="titulo-linha"><strong>${esc(h.codigo)}</strong>${noPlano.has(h.codigo) ? ` ${etiqueta('no plano de aula', 'info')}` : ''}${texto(h.codigo) ? `<small>${esc(texto(h.codigo))}</small>` : ''}</td>
        <td data-rotulo="Quiz"><div>${h.bancos.map((b) => `${esc(b.topico)} <span class="texto-suave">(${esc(b.unidade)})</span>`).join('<br>')}<small>${h.perguntas} ${plural(h.perguntas, 'pergunta', 'perguntas')}</small></div></td>
        <td class="num" data-rotulo="Fizeram"><div>${h.estudantes} de ${h.totalDeEstudantes}</div></td>
        <td class="num" data-rotulo="Acertos"><div>${h.percentual === null ? '—' : `${h.percentual}%`}<small>${semaforo(h.nivel)}</small></div></td></tr>`).join('')}</tbody></table></div>
    <p class="contagem">Verde: 70% de acertos ou mais · amarelo: de 50% a 69% · vermelho: abaixo de 50%. Dados de demonstração: as tentativas da turma são fictícias, somadas às feitas neste navegador pelos estudantes de teste.</p>`;
}
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9

const GRAVE = { vermelho: 0, amarelo: 1, verde: 2, neutro: 3 };
function linhas() {
  const alunos = ctx.dados[turmaId] || [];
  const l = alunos.map((a) => { const m = media(a.n1, a.n2, a.n3, a.n4); const f = presenca(a.faltas, ctx.aulasDadas); return { a, m, f, sm: semaforoNota(m), sf: semaforoFrequencia(f) }; });
  if (ordem === 'nome') return l.sort((x, y) => x.a.nome.localeCompare(y.a.nome, 'pt-BR'));
  const pior = (x) => Math.min(GRAVE[x.sm.chave], GRAVE[x.sf.chave]);
  return l.sort((x, y) => pior(x) - pior(y) || (x.m ?? 99) - (y.m ?? 99) || x.f - y.f);
}

function desenhar() {
  const { minhas } = ctx;
  if (!minhas.length) { main.innerHTML = `<h1>Mapa de calor</h1>${vazio('Nenhuma turma alocada', 'O mapa abre quando a coordenação da escola aloca você em uma turma aprovada.')}`; return; }
  if (!minhas.some((m) => m.turma.id === turmaId)) turmaId = minhas[0].turma.id;
  const { turma: t, componente } = minhas.find((m) => m.turma.id === turmaId);
  const lista = linhas();
  const emRisco = lista.filter((x) => x.sm.chave === 'vermelho' || x.sf.chave === 'vermelho').length;
  const emAtencao = lista.filter((x) => x.sm.chave !== 'vermelho' && x.sf.chave !== 'vermelho' && (x.sm.chave === 'amarelo' || x.sf.chave === 'amarelo')).length;
  const nf = (v) => (v === null ? '—' : numeroBR(v));
  main.innerHTML = `
    <div class="barra-turma">
      <div class="campo campo-turma"><label for="turma">Turma e componente</label><select id="turma" class="entrada">${minhas.map((m) => `<option value="${m.turma.id}" ${m.turma.id === turmaId ? 'selected' : ''}>${esc(m.turma.nome)} — ${esc(m.componente)}</option>`).join('')}</select></div>
      <div class="campo"><label for="ordem">Ordem</label><select id="ordem" class="entrada"><option value="risco" ${ordem === 'risco' ? 'selected' : ''}>Quem precisa de atenção primeiro</option><option value="nome" ${ordem === 'nome' ? 'selected' : ''}>Ordem alfabética</option></select></div>
      <a class="botao botao-secundario botao-mini" href="${link('professor/diario.html')}?turma=${turmaId}">Abrir o diário</a>
    </div>
    <h1 class="esp-b-1">Mapa de calor · ${esc(t.nome)} · ${esc(componente)}</h1>
    <p class="pagina-descricao">${esc(nomeCurto(ctx.escola.nome))} · ${ctx.bimestres + 1}º bimestre em andamento · ${ctx.aulasDadas} aulas dadas no ano</p>
    ${lista.length ? `<dl class="resumo-linha">
      <div><dd>${lista.length}</dd><dt>${plural(lista.length, 'estudante', 'estudantes')}</dt></div>
      <div class="${emRisco ? 'alerta' : ''}"><dd>${emRisco}</dd><dt>em risco (nota ou frequência)</dt></div>
      <div class="${emAtencao ? 'atencao' : ''}"><dd>${emAtencao}</dd><dt>pedem atenção</dt></div></dl>
<<<<<<< HEAD
    ${legendaDeNiveis([[semaforoNota(7), 'nota 6,0 ou mais · frequência 85% ou mais'], [semaforoNota(5), `nota de ${NOTA_RISCO_CALOR},0 a 5,9 · frequência de 75% a 84,9%`], [semaforoNota(2), `nota abaixo de ${NOTA_RISCO_CALOR},0 · frequência abaixo de 75%`]])}
    <div class="tabela-rolagem sem-limite"><table class="tabela mapa-calor"><caption class="sr-only">Mapa de calor de ${esc(t.nome)}, ${esc(componente)}: notas e frequência por estudante</caption>
      <thead><tr><th scope="col">Estudante</th>${[1, 2, 3, 4].map((b) => `<th scope="col">${b}º bim.</th>`).join('')}<th scope="col">Média</th><th scope="col" class="num">Faltas <small class="th-apoio">aulas perdidas</small></th><th scope="col">Frequência <small class="th-apoio">% de presença</small></th><th scope="col">Observação</th></tr></thead>
      <tbody>${lista.map(({ a, m, f, sm, sf }) => { const pior = GRAVE[sm.chave] <= GRAVE[sf.chave] ? sm : sf; return `<tr><th scope="row" class="nome nome-${pior.chave}"><span class="ponto-desempenho" aria-hidden="true"></span>${esc(a.nome)}<span class="sr-only"> (${esc(pior.texto)})</span>${linhaReforco(a, t.serie, componente)}</th>${[1, 2, 3, 4].map((b) => (a[`n${b}`] === null || a[`n${b}`] === undefined ? '<td class="celula-vazia"><span class="texto-suave">—</span></td>' : celulaDeCalor(nf(a[`n${b}`]), semaforoNota(a[`n${b}`])))).join('')}${celulaDeCalor(nf(m), sm)}<td class="num celula-faltas"><strong>${a.faltas}</strong> <span class="texto-suave texto-pequeno">${a.faltas === 1 ? 'aula' : 'aulas'}</span></td>${celulaDeCalor(`${numeroBR(f, 0)}%`, sf)}<td>${esc(a.obs || '')}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="contagem">A cor do nome mostra o desempenho geral do estudante (o pior entre média e frequência): verde em dia, amarelo pede atenção, vermelho em risco. No mapa, a nota já pede atenção de ${NOTA_RISCO_CALOR},0 a 5,9: é o aviso antes de cair para a recuperação de verdade.</p>
    <p class="contagem">Quiz de reforço: quando a nota mais recente fica abaixo de 6,0, o portal já mostra ao estudante (e ao responsável), no painel, o quiz daquela matéria e daquele bimestre. Embaixo do nome aparece o quiz enviado e se o estudante já fez.</p>
    <p class="contagem">${lista.length} estudantes · mínimo de frequência: ${PRESENCA_MINIMA}%. Para lançar ou corrigir, abra o diário.</p>
    ${secaoHabilidades(t, componente, lista)}` : vazio('Nenhum estudante enturmado', 'Quando a secretaria colocar estudantes nesta turma, eles aparecem aqui.')}`;
}

async function atualizarTentativas() {
  if (!ctx.minhas.some((m) => m.turma.id === turmaId)) turmaId = ctx.minhas[0]?.turma.id;
  tentativas = turmaId ? await tentativasDaTurma(turmaId, (ctx.dados[turmaId] || []).map((a) => a.id)) : [];
}
async function mostrar() {
  try {
    const [logado, professores, turmas, alocacoes, matrizes, escolas, lv, quiz, planos, anuais] = await Promise.all([carregar('professor'), carregar('professores'), turmasEscola(), conjunto('alocacoes'), conjunto('matrizes'), carregar('escolas'), letivo(), carregar('quiz'), conjunto('planos-aula'), conjunto('aula-a-aula')]);
    const prof = professores.find((p) => p.id === logado.professorId);
    const minhas = turmasDoProfessor(prof.id, { alocacoes, turmas, matriz: matrizes });
    ctx = { minhas, dados: await diarioParaLeitura({ soAtivos: true }), escola: escolas.find((e) => e.id === prof.escolaId), aulasDadas: lv.aulasDadas, bimestres: lv.bimestresLancados, bancos: quiz.bancos, planos, anuais, catalogo: null };
    await atualizarTentativas();
    desenhar();
    // Texto das habilidades (data/bncc.json, arquivo grande): carrega depois e redesenha a tabela de habilidades.
    carregar('bncc').then((d) => { ctx.catalogo = prepararCatalogo(d); const foco = document.activeElement?.id; desenhar(); if (foco) main.querySelector(`#${foco}`)?.focus(); }).catch(() => {});
  } catch { falhaDados(main, mostrar); }
}
main.addEventListener('change', (e) => {
  if (e.target.id === 'turma') { turmaId = e.target.value; history.replaceState(null, '', `?turma=${turmaId}`); atualizarTentativas().then(() => { desenhar(); main.querySelector('#turma').focus(); }); }
=======
    ${legendaDeNiveis([[semaforoNota(7), 'nota 6,0 ou mais · frequência 85% ou mais'], [semaforoNota(5), 'nota de 4,0 a 5,9 · frequência de 75% a 84,9%'], [semaforoNota(2), 'nota abaixo de 4,0 · frequência abaixo de 75%']])}
    <div class="tabela-rolagem sem-limite"><table class="tabela mapa-calor"><caption class="sr-only">Mapa de calor de ${esc(t.nome)}, ${esc(componente)}: notas e frequência por estudante</caption>
      <thead><tr><th scope="col">Estudante</th>${[1, 2, 3, 4].map((b) => `<th scope="col">${b}º bim.</th>`).join('')}<th scope="col">Média</th><th scope="col" class="num">Faltas <small class="th-apoio">aulas perdidas</small></th><th scope="col">Frequência <small class="th-apoio">% de presença</small></th><th scope="col">Observação</th></tr></thead>
      <tbody>${lista.map(({ a, m, f, sm, sf }) => { const pior = GRAVE[sm.chave] <= GRAVE[sf.chave] ? sm : sf; return `<tr><th scope="row" class="nome nome-${pior.chave}"><span class="ponto-desempenho" aria-hidden="true"></span>${esc(a.nome)}<span class="sr-only"> (${esc(pior.texto)})</span></th>${[1, 2, 3, 4].map((b) => (a[`n${b}`] === null || a[`n${b}`] === undefined ? '<td class="celula-vazia"><span class="texto-suave">—</span></td>' : celulaDeCalor(nf(a[`n${b}`]), semaforoNota(a[`n${b}`])))).join('')}${celulaDeCalor(nf(m), sm)}<td class="num celula-faltas"><strong>${a.faltas}</strong> <span class="texto-suave texto-pequeno">${a.faltas === 1 ? 'aula' : 'aulas'}</span></td>${celulaDeCalor(`${numeroBR(f, 0)}%`, sf)}<td>${esc(a.obs || '')}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="contagem">A cor do nome mostra o desempenho geral do estudante (o pior entre média e frequência): verde em dia, amarelo pede atenção, vermelho em risco.</p>
    <p class="contagem">${lista.length} estudantes · mínimo de frequência: ${PRESENCA_MINIMA}%. Para lançar ou corrigir, abra o diário.</p>` : vazio('Nenhum estudante enturmado', 'Quando a secretaria colocar estudantes nesta turma, eles aparecem aqui.')}`;
}

async function mostrar() {
  try {
    const [logado, professores, turmas, alocacoes, matrizes, escolas, lv] = await Promise.all([carregar('professor'), carregar('professores'), turmasEscola(), conjunto('alocacoes'), carregar('matrizes'), carregar('escolas'), letivo()]);
    const prof = professores.find((p) => p.id === logado.professorId);
    const minhas = turmasDoProfessor(prof.id, { alocacoes, turmas, matriz: matrizes });
    ctx = { minhas, dados: await diarioParaLeitura({ soAtivos: true }), escola: escolas.find((e) => e.id === prof.escolaId), aulasDadas: lv.aulasDadas, bimestres: lv.bimestresLancados };
    desenhar();
  } catch { falhaDados(main, mostrar); }
}
main.addEventListener('change', (e) => {
  if (e.target.id === 'turma') { turmaId = e.target.value; history.replaceState(null, '', `?turma=${turmaId}`); desenhar(); main.querySelector('#turma').focus(); }
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  if (e.target.id === 'ordem') { ordem = e.target.value; desenhar(); main.querySelector('#ordem').focus(); }
});
mostrar();
