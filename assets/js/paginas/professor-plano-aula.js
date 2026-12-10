<<<<<<< HEAD
// Plano de aula, em dois modos:
//  - Plano de uma aula: tema, data, objetivos, habilidades da BNCC, atividades, recursos e avaliação. A lista tem "Imprimir".
//  - Aula a aula (ano todo): o conteúdo previsto de cada aula do ano na turma (aula 1, aula 2… até aulas por semana × 40),
//    organizado por bimestre. O registro de aula puxa daqui o conteúdo de cada dia.
// Habilidades da BNCC: o campo explica cada código digitado (etapa, ano, componente e o texto oficial da habilidade) e a
// pesquisa mostra as habilidades do componente e do ano da turma (turma de Matemática → só Matemática), por código ou palavra.
import { iniciar, falhaDados } from '../app.js';
import { esc, avisar, confirmar, dataBR, vazio, comEspera, plural, icone, etiqueta } from '../ui.js';
import { carregar, turmasEscola, conjunto, salvar, registrarAcao, dataDeReferencia } from '../dados.js';
import { turmasDoProfessor } from '../regras.js';
import { campo, lerFormulario, mostrarErros } from '../componentes/formulario.js';
import { validarPlano, montarPlano, normalizarCodigos, codigoCombinaComSerie, PLANO } from '../dominio/plano-aula.js';
import { prepararCatalogo, filtrarHabilidades, lerCodigo, codigoDoComponente, chavesDoComponente, etapaDaSerie } from '../dominio/bncc.js';
import { aulasNoAno, aulasDoBimestre, bimestreDaAula, planoDaTurma, validarAulaAAula, montarAulaAAula, preencherIntervalo, validarIntervalo, aulasDadasDoPlano, limparAulas, CONTEUDO_AULA_MAX } from '../dominio/aula-a-aula.js';

const main = await iniciar({ perfil: 'professor', pagina: 'professor/plano-aula.html', assistente: true });
const MAX_RESULTADOS = 12;
let prof, minhas, planos, hoje, horarios = [], registros = [], anuais = [], catalogo = null, editando = null, rascunho = {};
let modo = new URLSearchParams(location.search).get('modo') === 'anual' ? 'anual' : 'aula';
// Pesquisa da BNCC (vale nos dois modos). alvo: campo de habilidades que recebe o código escolhido.
let busca = '', todosComponentes = false, todosAnos = false, alvo = 'f-habilidades', bnccAberta = false;
// Aula a aula: turma escolhida, bimestre visível, aulas em edição ({ n, conteudo, habilidades }) e erros por aula.
let anualChave = null, anualBim = 1, anualAulas = [], anualAlterado = false, anualErros = {};

const chaveTurma = (m) => `${m.turma.id}|${m.componente}`;
const daChave = (chave) => minhas.find((m) => chaveTurma(m) === chave) || minhas[0];
const area = (id, rotulo, valor, { obrigatorio = false, dica = '', max = 800, linhas = 3 } = {}) => `<div class="campo"><label for="f-${id}">${rotulo}${obrigatorio ? ' <span class="obrigatorio" aria-hidden="true">*</span>' : ' <span class="dica">(opcional)</span>'}</label><textarea id="f-${id}" name="${id}" class="entrada" rows="${linhas}" maxlength="${max}" aria-describedby="${dica ? `f-${id}-dica ` : ''}f-${id}-erro">${esc(valor)}</textarea>${dica ? `<span class="dica" id="f-${id}-dica">${esc(dica)}</span>` : ''}<p class="erro" id="f-${id}-erro" role="alert"></p></div>`;
const textoHabilidades = (h) => (Array.isArray(h) ? h.join(', ') : String(h ?? ''));

/** Aulas por semana do componente na turma: pela matriz; sem matriz, pela grade de horários. */
function aulasPorSemana(m) {
  if (m.aulasSemana) return m.aulasSemana;
  const grade = horarios.find((h) => h.turmaId === m.turma.id);
  return Object.values(grade?.aulas || {}).reduce((s, dia) => s + dia.filter((a) => a?.componente === m.componente).length, 0);
}

// ───── BNCC: leitura dos códigos e pesquisa ─────

/** Explica cada código digitado: etapa, ano, componente, número e o texto da habilidade. */
function leituraDosCodigos(texto, m) {
  const codigos = normalizarCodigos(texto);
  if (!codigos.length) return '';
  return `<ul class="leitura-bncc" aria-label="O que cada código informa">${codigos.map((c) => {
    const l = lerCodigo(c, catalogo);
    if (!l.valido) return `<li><span class="codigo-bncc">${esc(c)}</span> ${etiqueta('Fora do formato da BNCC', 'erro')} <span class="texto-suave">Formato: EF06MA01 (Fundamental) ou EM13MAT101 (Médio).</span> ${botaoTirar(c)}</li>`;
    const avisos = [];
    if (catalogo && !l.habilidade) avisos.push(etiqueta('Não existe na BNCC', 'erro'));
    else if (!codigoCombinaComSerie(c, m.turma.serie)) avisos.push(etiqueta(`Não é da ${m.turma.serie}`, 'atencao'));
    if (l.habilidade && !codigoDoComponente(c, m.componente)) avisos.push(etiqueta(`Habilidade de ${l.componente}`, 'info'));
    return `<li><span class="codigo-bncc">${esc(c)}</span> <strong>${esc(l.resumo)}</strong> ${avisos.join(' ')} ${botaoTirar(c)}${l.habilidade ? `<span class="leitura-texto">${esc(l.habilidade.texto)}</span>` : ''}</li>`;
  }).join('')}</ul>`;
}
const botaoTirar = (c) => `<button type="button" class="botao botao-texto botao-mini" data-tirar="${esc(c)}" aria-label="Tirar ${esc(c)} do plano">Tirar</button>`;

function resultadosBncc(m) {
  const lista = filtrarHabilidades(catalogo, { componente: m.componente, serie: m.turma.serie, busca, todosComponentes, todosAnos });
  const etapa = etapaDaSerie(m.turma.serie);
  const semFiltro = !chavesDoComponente(m.componente);
  const doComp = todosComponentes || semFiltro ? 'todos os componentes' : m.componente;
  const doAno = todosAnos ? 'todos os anos' : etapa === 'EM' ? 'Ensino Médio' : etapa ? `${etapa}º ano` : 'todos os anos';
  const ja = new Set(normalizarCodigos((alvo && main.querySelector(`#${CSS.escape(alvo)}`)?.value) || ''));
  return `<p class="texto-pequeno esp-b-1" id="bncc-resumo" aria-live="polite">${lista.length} ${plural(lista.length, 'habilidade', 'habilidades')} de ${esc(doComp)} · ${esc(doAno)}${busca ? ` com “${esc(busca)}”` : ''}.${semFiltro && !todosComponentes ? ` ${esc(m.componente)} não tem habilidades próprias na BNCC: a lista mostra todos os componentes.` : ''}${lista.length > MAX_RESULTADOS ? ` Mostrando ${MAX_RESULTADOS}: digite uma palavra para achar mais rápido.` : ''}</p>
    ${lista.length ? `<ul class="resultados-bncc">${lista.slice(0, MAX_RESULTADOS).map((h) => `<li><button type="button" class="resultado-bncc${ja.has(h.codigo) ? ' ja-incluida' : ''}" data-codigo="${h.codigo}" aria-label="${ja.has(h.codigo) ? 'Já no plano' : 'Acrescentar'} ${h.codigo}: ${esc(h.texto)}"><span class="codigo-bncc">${h.codigo}</span><span class="resultado-texto">${esc(h.texto)}${h.objeto ? `<small>${esc(h.objeto)}</small>` : ''}</span><span class="resultado-acao">${ja.has(h.codigo) ? `${icone('ok', 16)}No plano` : `${icone('mais', 16)}Acrescentar`}</span></button></li>`).join('')}</ul>`
      : '<p class="texto-suave">Nenhuma habilidade encontrada. Tente outra palavra ou marque "Todos os componentes" ou "Todos os anos".</p>'}`;
}
function painelBncc(m) {
  if (!catalogo) return '<p class="texto-pequeno texto-suave">A pesquisa da BNCC não carregou agora. Digite o código e confira o texto em basenacionalcomum.mec.gov.br.</p>';
  // No aula a aula a pesquisa fica recolhida, para a tabela das aulas aparecer logo.
  const titulo = `${icone('busca', 20)}Pesquisar habilidades da BNCC`;
  const abre = modo === 'anual' ? `<details class="busca-bncc" id="bncc-dobravel" ${bnccAberta ? 'open' : ''}><summary><h3 id="bncc-titulo" class="esp-t-0 esp-b-0">${titulo}</h3></summary>` : `<section class="busca-bncc" aria-labelledby="bncc-titulo"><h3 id="bncc-titulo" class="esp-t-0">${titulo}</h3>`;
  return `${abre}
    <p class="texto-pequeno texto-suave esp-t-0">A lista já vem filtrada pela turma escolhida: ${esc(m.componente)}, ${esc(m.turma.serie)}. Clique numa habilidade para acrescentar o código${modo === 'anual' ? ' na aula selecionada' : ''}.</p>
    <div class="grade-busca-bncc">
      <div class="campo esp-b-0"><label for="bncc-busca">Código ou palavra</label><input id="bncc-busca" type="search" class="entrada" value="${esc(busca)}" placeholder="Ex.: EF06MA01, frações, gráfico" autocomplete="off" spellcheck="false" aria-describedby="bncc-resumo"></div>
      <fieldset class="filtros-bncc"><legend class="sr-only">Ampliar a pesquisa</legend>
        <label><input type="checkbox" id="bncc-todos-comp" ${todosComponentes ? 'checked' : ''}> Todos os componentes</label>
        <label><input type="checkbox" id="bncc-todos-anos" ${todosAnos ? 'checked' : ''}> Todos os anos</label></fieldset>
    </div>
    <div id="bncc-resultados">${resultadosBncc(m)}</div>
    <p class="texto-pequeno texto-suave esp-b-0">Texto das habilidades: BNCC (MEC), pelos dados abertos do bncc.dev (CC BY 4.0).</p>
  ${modo === 'anual' ? '</details>' : '</section>'}`;
}
const atualizarResultados = (m) => { const r = main.querySelector('#bncc-resultados'); if (r) r.innerHTML = resultadosBncc(m); };

// ───── Plano de uma aula ─────
=======
// Plano de aula: modelo com tema, data, objetivos, habilidades da BNCC (pelo código), atividades, recursos e avaliação.
// O protótipo confere o formato do código e se ele combina com o ano da turma. A lista tem "Imprimir" por plano.
import { iniciar, falhaDados } from '../app.js';
import { esc, avisar, confirmar, dataBR, vazio, comEspera, plural, icone } from '../ui.js';
import { carregar, turmasEscola, conjunto, salvar, registrarAcao, dataDeReferencia } from '../dados.js';
import { turmasDoProfessor } from '../regras.js';
import { campo, lerFormulario, mostrarErros } from '../componentes/formulario.js';
import { validarPlano, montarPlano, EXEMPLOS_DE_CODIGOS, PLANO } from '../dominio/plano-aula.js';

const main = await iniciar({ perfil: 'professor', pagina: 'professor/plano-aula.html', assistente: true });
let prof, minhas, planos, hoje, editando = null, rascunho = {};

const chaveTurma = (m) => `${m.turma.id}|${m.componente}`;
const area = (id, rotulo, valor, { obrigatorio = false, dica = '', max = 800, linhas = 3 } = {}) => `<div class="campo"><label for="f-${id}">${rotulo}${obrigatorio ? ' <span class="obrigatorio" aria-hidden="true">*</span>' : ' <span class="dica">(opcional)</span>'}</label><textarea id="f-${id}" name="${id}" class="entrada" rows="${linhas}" maxlength="${max}" aria-describedby="${dica ? `f-${id}-dica ` : ''}f-${id}-erro">${esc(valor)}</textarea>${dica ? `<span class="dica" id="f-${id}-dica">${esc(dica)}</span>` : ''}<p class="erro" id="f-${id}-erro" role="alert"></p></div>`;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9

function formulario() {
  const r = editando ? planos.find((x) => x.id === editando) : null;
  const v = { turma: r ? `${r.turmaId}|${r.componente}` : rascunho.turma || chaveTurma(minhas[0]), tema: r?.tema ?? rascunho.tema ?? '', data: r?.data || rascunho.data || hoje, aulas: String(r?.aulas || rascunho.aulas || 2), habilidades: r ? r.habilidades.join(', ') : rascunho.habilidades ?? '', objetivos: r?.objetivos ?? rascunho.objetivos ?? '', atividades: r?.atividades ?? rascunho.atividades ?? '', recursos: r?.recursos ?? rascunho.recursos ?? '', avaliacao: r?.avaliacao ?? rascunho.avaliacao ?? '' };
<<<<<<< HEAD
  const m = daChave(v.turma);
  return `<form id="form-plano" class="form-cadastro" novalidate>
    <h2 class="esp-t-0">${r ? 'Editar plano' : 'Novo plano de aula'}</h2>
    ${campo({ nome: 'turma', rotulo: 'Turma e componente', valor: v.turma, opcoes: minhas.map((x) => [chaveTurma(x), `${x.turma.nome} · ${x.componente}`]), obrigatorio: true })}
=======
  return `<form id="form-plano" class="form-cadastro" novalidate>
    <h2 class="esp-t-0">${r ? 'Editar plano' : 'Novo plano de aula'}</h2>
    ${campo({ nome: 'turma', rotulo: 'Turma e componente', valor: v.turma, opcoes: minhas.map((m) => [chaveTurma(m), `${m.turma.nome} · ${m.componente}`]), obrigatorio: true })}
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
    ${campo({ nome: 'tema', rotulo: 'Tema da aula', valor: v.tema, obrigatorio: true, atributos: 'maxlength="90" autocomplete="off"' })}
    <div class="grade-2">
      ${campo({ nome: 'data', rotulo: 'Data prevista', tipo: 'date', valor: v.data, obrigatorio: true })}
      ${campo({ nome: 'aulas', rotulo: 'Quantas aulas', tipo: 'number', valor: v.aulas, obrigatorio: true, atributos: `min="1" max="${PLANO.aulasMax}" inputmode="numeric"` })}
    </div>
<<<<<<< HEAD
    ${campo({ nome: 'habilidades', rotulo: 'Habilidades da BNCC (códigos)', valor: v.habilidades, obrigatorio: true, dica: 'Digite ou escolha na pesquisa abaixo. Separe por vírgula. Logo abaixo aparece o que cada código informa: EF06MA01 = Ensino Fundamental, 6º ano, Matemática, habilidade 01.', atributos: 'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="200"' })}
    <div id="leitura-bncc" aria-live="polite">${leituraDosCodigos(v.habilidades, m)}</div>
    ${painelBncc(m)}
=======
    ${campo({ nome: 'habilidades', rotulo: 'Habilidades da BNCC (códigos)', valor: v.habilidades, obrigatorio: true, dica: 'Separe por vírgula. Exemplo: EF06MA01, EF06MA02. A leitura do código: EF06MA01 = Ensino Fundamental, 6º ano, Matemática, habilidade 01. Confira o texto da habilidade na BNCC.', atributos: 'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="200"' })}
    <p class="texto-pequeno esp-b-2" id="exemplos-codigos">Exemplos de Matemática: ${EXEMPLOS_DE_CODIGOS.map(([c, t]) => `<button type="button" class="botao botao-secundario botao-mini" data-codigo="${c}" title="${esc(t)}" aria-label="Acrescentar ${c}: ${esc(t)}">${c}</button>`).join(' ')}</p>
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
    ${area('objetivos', 'Objetivos de aprendizagem', v.objetivos, { obrigatorio: true, dica: 'O que o estudante deve ser capaz de fazer ao fim da aula.' })}
    ${area('atividades', 'Atividades e metodologia', v.atividades, { obrigatorio: true, dica: 'Como a aula acontece, passo a passo.', linhas: 4 })}
    ${area('recursos', 'Recursos', v.recursos, { max: 400, linhas: 2 })}
    ${area('avaliacao', 'Como avaliar', v.avaliacao, { max: 400, linhas: 2 })}
    <p class="erro" id="f-geral-erro" role="alert"></p>
    <div class="linha-botoes"><button type="submit" class="botao">${r ? 'Salvar alterações' : 'Salvar plano'}</button>${r ? '<button type="button" class="botao botao-texto" data-acao="cancelar">Cancelar edição</button>' : ''}</div>
  </form>`;
}

function cartao(p) {
  return `<article class="cartao-plano" data-plano="${esc(p.id)}" aria-labelledby="pl-${esc(p.id)}">
    <h3 id="pl-${esc(p.id)}" class="esp-t-0">${esc(p.tema)}</h3>
    <p class="texto-suave texto-pequeno esp-t-0">${esc(p.turma)} · ${esc(p.componente)} · ${dataBR(p.data)} · ${p.aulas} ${plural(p.aulas, 'aula', 'aulas')}</p>
<<<<<<< HEAD
    <p class="esp-b-1"><strong>Habilidades:</strong> ${p.habilidades.map((c) => `<span class="codigo-bncc" title="${esc(catalogo?.porCodigo.get(c)?.texto || '')}">${esc(c)}</span>`).join(' ')}</p>
=======
    <p class="esp-b-1"><strong>Habilidades:</strong> ${p.habilidades.map((c) => `<span class="codigo-bncc">${esc(c)}</span>`).join(' ')}</p>
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
    <p class="esp-b-1"><strong>Objetivos:</strong> ${esc(p.objetivos)}</p>
    <p class="esp-b-1"><strong>Atividades:</strong> ${esc(p.atividades)}</p>
    ${p.recursos ? `<p class="esp-b-1"><strong>Recursos:</strong> ${esc(p.recursos)}</p>` : ''}${p.avaliacao ? `<p class="esp-b-1"><strong>Avaliação:</strong> ${esc(p.avaliacao)}</p>` : ''}
    <div class="linha-botoes nao-imprimir"><button type="button" class="botao botao-secundario botao-mini" data-imprimir="${esc(p.id)}">${icone('imprimir', 18)}Imprimir</button><button type="button" class="botao botao-secundario botao-mini" data-editar="${esc(p.id)}" aria-label="Editar o plano ${esc(p.tema)}">Editar</button><button type="button" class="botao botao-texto botao-mini" data-remover="${esc(p.id)}" aria-label="Remover o plano ${esc(p.tema)}">Remover</button></div>
  </article>`;
}
function lista() {
  const meus = planos.filter((p) => p.professorId === prof.id).sort((a, b) => b.data.localeCompare(a.data));
  if (!meus.length) return vazio('Nenhum plano de aula', 'Os planos que você salvar aparecem aqui, do mais recente ao mais antigo.');
  return `<div class="lista-planos">${meus.map(cartao).join('')}</div><p class="contagem">${meus.length} ${plural(meus.length, 'plano', 'planos')}</p>`;
}
<<<<<<< HEAD

// ───── Aula a aula (ano todo) ─────

function carregarAnual(chave) {
  const m = daChave(chave);
  anualChave = chaveTurma(m);
  const plano = planoDaTurma(anuais, { professorId: prof.id, turmaId: m.turma.id, componente: m.componente });
  anualAulas = plano ? plano.aulas.map((a) => ({ n: a.n, conteudo: a.conteudo, habilidades: a.habilidades.join(', ') })) : [];
  anualAlterado = false; anualErros = {};
  // Abre no bimestre da próxima aula a dar (a primeira sem registro).
  const dadas = aulasDadasDoPlano(registros.filter((r) => r.professorId === prof.id), { turmaId: m.turma.id, componente: m.componente });
  const ultima = Math.max(0, ...Object.keys(dadas).map(Number));
  anualBim = bimestreDaAula(ultima + 1, aulasPorSemana(m) || 1);
  if (modo === 'anual') alvo = '';
}
const aulaEmEdicao = (n) => anualAulas.find((a) => a.n === n);
function linhaAnual(n, dadas, m) {
  const a = aulaEmEdicao(n) || { conteudo: '', habilidades: '' };
  const er = anualErros[n] || {};
  return `<tr data-aula="${n}"><th scope="row" class="titulo-linha"><strong>Aula ${n}</strong></th>
    <td data-rotulo="Conteúdo previsto"><div><label class="sr-only" for="aa-c-${n}">Conteúdo previsto da aula ${n}</label><input id="aa-c-${n}" class="entrada" maxlength="${CONTEUDO_AULA_MAX}" autocomplete="off" value="${esc(a.conteudo)}" data-aula-campo="conteudo" ${er.conteudo ? `aria-invalid="true" aria-describedby="aa-c-${n}-erro"` : ''}>${er.conteudo ? `<p class="erro" id="aa-c-${n}-erro">${esc(er.conteudo)}</p>` : ''}</div></td>
    <td data-rotulo="Habilidades"><div><label class="sr-only" for="aa-h-${n}">Habilidades da BNCC da aula ${n}</label><input id="aa-h-${n}" class="entrada entrada-codigos" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="EF06MA01" value="${esc(textoHabilidades(a.habilidades))}" data-aula-campo="habilidades" ${er.habilidades ? `aria-invalid="true" aria-describedby="aa-h-${n}-erro"` : ''}>${er.habilidades ? `<p class="erro" id="aa-h-${n}-erro">${esc(er.habilidades)}</p>` : ''}</div></td>
    <td data-rotulo="Situação"><div>${dadas[n] ? etiqueta(`Dada em ${dataBR(dadas[n]).slice(0, 5)}`, 'ok') : '<span class="texto-suave">—</span>'}</div></td></tr>`;
}
function formAnual() {
  const m = daChave(anualChave);
  const semana = aulasPorSemana(m);
  if (!semana) return `${seletorTurmaAnual(m)}${vazio('Sem aulas na matriz', `${m.componente} não tem aulas por semana na matriz da ${m.turma.serie} nem na grade. Fale com a coordenação.`)}`;
  const total = aulasNoAno(semana);
  const { de, ate } = aulasDoBimestre(anualBim, semana);
  const dadas = aulasDadasDoPlano(registros.filter((r) => r.professorId === prof.id), { turmaId: m.turma.id, componente: m.componente });
  const comConteudo = limparAulas(anualAulas).filter((a) => a.conteudo);
  const doBim = (b) => { const r = aulasDoBimestre(b, semana); return comConteudo.filter((a) => a.n >= r.de && a.n <= r.ate).length; };
  const numeros = Array.from({ length: ate - de + 1 }, (_, i) => de + i);
  return `<form id="form-anual" class="form-cadastro" novalidate>
    <h2 class="esp-t-0">Aula a aula · ano todo</h2>
    ${seletorTurmaAnual(m)}
    <p class="aulas-da-grade">${icone('calendario', 20)}<span><strong>${esc(m.componente)}: ${semana} ${plural(semana, 'aula', 'aulas')} por semana</strong> → ${total} aulas no ano (${semana * 10} por bimestre). ${comConteudo.length} de ${total} com conteúdo previsto. O registro de aula puxa daqui o conteúdo de cada dia.</span></p>
    <div class="abas-bimestre" role="group" aria-label="Bimestre">${[1, 2, 3, 4].map((b) => { const r = aulasDoBimestre(b, semana); return `<button type="button" class="aba-bimestre" data-bim-anual="${b}" aria-pressed="${b === anualBim}"><span><strong>${b}º bimestre</strong><small>aulas ${r.de} a ${r.ate} · ${doBim(b)} planejadas</small></span></button>`; }).join('')}</div>
    <details class="preencher-varias"><summary>Preencher várias aulas de uma vez</summary>
      <p class="texto-pequeno texto-suave">Útil quando o mesmo conteúdo ocupa várias aulas seguidas. Substitui o que estiver nessas aulas.</p>
      <div class="grade-intervalo">
        <div class="campo"><label for="aa-de">Da aula</label><input id="aa-de" class="entrada" type="number" min="1" max="${total}" inputmode="numeric" value="${de}"><p class="erro" id="aa-de-erro" role="alert"></p></div>
        <div class="campo"><label for="aa-ate">Até a aula</label><input id="aa-ate" class="entrada" type="number" min="1" max="${total}" inputmode="numeric" value="${Math.min(de + 4, ate)}"><p class="erro" id="aa-ate-erro" role="alert"></p></div>
        <div class="campo campo-largo"><label for="aa-conteudo">Conteúdo</label><input id="aa-conteudo" class="entrada" maxlength="${CONTEUDO_AULA_MAX}" autocomplete="off" placeholder="Ex.: Frações: comparação e equivalência"><p class="erro" id="aa-conteudo-erro" role="alert"></p></div>
        <div class="campo"><label for="aa-hab">Habilidades <span class="dica">(opcional)</span></label><input id="aa-hab" class="entrada entrada-codigos" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="EF06MA07"></div>
      </div>
      <button type="button" class="botao botao-secundario" data-acao="preencher">Preencher essas aulas</button>
    </details>
    ${painelBncc(m)}
    <div id="leitura-anual" aria-live="polite"></div>
    <div class="tabela-rolagem sem-limite"><table class="tabela tabela-cartoes aula-a-aula"><caption class="sr-only">Aulas do ${anualBim}º bimestre: ${esc(m.turma.nome)}, ${esc(m.componente)}</caption>
      <thead><tr><th scope="col">Aula</th><th scope="col">Conteúdo previsto</th><th scope="col">Habilidades da BNCC</th><th scope="col">Situação</th></tr></thead>
      <tbody>${numeros.map((n) => linhaAnual(n, dadas, m)).join('')}</tbody></table></div>
    <p class="aviso-pendente" id="aviso-anual" role="status">${anualAlterado ? `${icone('alerta', 18)}Há alterações não salvas no aula a aula.` : ''}</p>
    <p class="erro" id="anual-geral-erro" role="alert"></p>
    <div class="linha-botoes"><button type="submit" class="botao">${icone('ok', 20)}Salvar aula a aula</button></div>
  </form>`;
}
const seletorTurmaAnual = (m) => campo({ nome: 'turma-anual', rotulo: 'Turma e componente', valor: chaveTurma(m), opcoes: minhas.map((x) => [chaveTurma(x), `${x.turma.nome} · ${x.componente}`]), obrigatorio: true });
const marcarAnualAlterado = () => { anualAlterado = true; const a = main.querySelector('#aviso-anual'); if (a) a.innerHTML = `${icone('alerta', 18)}Há alterações não salvas no aula a aula.`; };

// ───── Página ─────

function desenhar(foco = '') {
  const alternar = `<div class="alternar-modo" role="group" aria-label="Tipo de plano">
      <button type="button" class="botao ${modo === 'aula' ? '' : 'botao-secundario'}" data-modo="aula" aria-pressed="${modo === 'aula'}">${icone('formulario', 18)}Plano de uma aula</button>
      <button type="button" class="botao ${modo === 'anual' ? '' : 'botao-secundario'}" data-modo="anual" aria-pressed="${modo === 'anual'}">${icone('calendario', 18)}Aula a aula (ano todo)</button></div>`;
  main.innerHTML = `<h1 tabindex="-1">Plano de aula</h1>
    <p class="pagina-descricao">Planeje uma aula com objetivos e habilidades da BNCC, ou o ano todo aula a aula. A coordenação consulta os planos, e o registro de aula usa o aula a aula para preencher o conteúdo.</p>
    ${minhas.length ? `${alternar}${modo === 'anual' ? formAnual() : `${formulario()}<h2>Meus planos</h2>${lista()}`}` : vazio('Nenhuma turma alocada', 'Quando a coordenação alocar você em uma turma, dá para planejar as aulas.')}`;
=======
function desenhar(foco = '') {
  main.innerHTML = `<h1 tabindex="-1">Plano de aula</h1>
    <p class="pagina-descricao">Planeje a aula com os objetivos e as habilidades da BNCC. A coordenação consulta os planos.</p>
    ${minhas.length ? `${formulario()}<h2>Meus planos</h2>${lista()}` : vazio('Nenhuma turma alocada', 'Quando a coordenação alocar você em uma turma, dá para planejar as aulas.')}`;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  if (foco) main.querySelector(foco)?.focus();
}
async function mostrar() {
  try {
<<<<<<< HEAD
    const [logado, professores, turmas, alocacoes, matrizes, ps, dia, hs, regs, aa] = await Promise.all([carregar('professor'), carregar('professores'), turmasEscola(), conjunto('alocacoes'), conjunto('matrizes'), conjunto('planos-aula'), dataDeReferencia(), conjunto('horarios'), conjunto('registros-aula'), conjunto('aula-a-aula')]);
    // A BNCC é um arquivo grande e não é essencial: sem ela, o plano funciona só com o formato do código.
    catalogo = await carregar('bncc').then(prepararCatalogo).catch(() => null);
    prof = professores.find((p) => p.id === logado.professorId);
    minhas = turmasDoProfessor(prof.id, { alocacoes, turmas, matriz: matrizes });
    planos = ps; hoje = dia; horarios = hs; registros = regs; anuais = aa;
    if (minhas.length) carregarAnual(anualChave || chaveTurma(minhas[0]));
=======
    const [logado, professores, turmas, alocacoes, matrizes, ps, dia] = await Promise.all([carregar('professor'), carregar('professores'), turmasEscola(), conjunto('alocacoes'), carregar('matrizes'), conjunto('planos-aula'), dataDeReferencia()]);
    prof = professores.find((p) => p.id === logado.professorId);
    minhas = turmasDoProfessor(prof.id, { alocacoes, turmas, matriz: matrizes });
    planos = ps; hoje = dia;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
    desenhar();
  } catch { falhaDados(main, mostrar); }
}

<<<<<<< HEAD
/** Turma da tela no modo atual (para filtrar a BNCC). */
const turmaDaTela = () => (modo === 'anual' ? daChave(anualChave) : daChave(main.querySelector('#f-turma')?.value || rascunho.turma || chaveTurma(minhas[0])));
function acrescentarCodigo(codigo) {
  const campoH = alvo && main.querySelector(`#${CSS.escape(alvo)}`);
  if (!campoH) { avisar('Clique primeiro no campo de habilidades da aula que vai receber o código.'); return; }
  const atuais = normalizarCodigos(campoH.value);
  if (!atuais.includes(codigo)) campoH.value = [...atuais, codigo].join(', ');
  campoH.dispatchEvent(new Event('input', { bubbles: true }));
  campoH.focus();
}

main.addEventListener('input', (e) => {
  const m = minhas?.length ? turmaDaTela() : null;
  if (!m) return;
  if (e.target.id === 'bncc-busca') { busca = e.target.value; atualizarResultados(m); return; }
  if (e.target.id === 'f-habilidades') { main.querySelector('#leitura-bncc').innerHTML = leituraDosCodigos(e.target.value, m); atualizarResultados(m); return; }
  const tr = e.target.closest('tr[data-aula]');
  if (tr && e.target.dataset.aulaCampo) {
    const n = Number(tr.dataset.aula);
    let a = aulaEmEdicao(n);
    if (!a) { a = { n, conteudo: '', habilidades: '' }; anualAulas.push(a); }
    a[e.target.dataset.aulaCampo] = e.target.value;
    if (e.target.dataset.aulaCampo === 'habilidades') { main.querySelector('#leitura-anual').innerHTML = leituraAnual(n, e.target.value, m); atualizarResultados(m); }
    marcarAnualAlterado();
  }
});
const leituraAnual = (n, texto, m) => (normalizarCodigos(texto).length ? `<p class="texto-pequeno esp-b-1"><strong>Aula ${n}:</strong></p>${leituraDosCodigos(texto, m)}` : '');
main.addEventListener('toggle', (e) => { if (e.target.id === 'bncc-dobravel') bnccAberta = e.target.open; }, true);
main.addEventListener('focusin', (e) => {
  if (e.target.id === 'f-habilidades') alvo = 'f-habilidades';
  else if (e.target.dataset?.aulaCampo === 'habilidades' || e.target.id === 'aa-hab') {
    alvo = e.target.id;
    const n = Number(e.target.closest('tr[data-aula]')?.dataset.aula);
    const caixa = main.querySelector('#leitura-anual');
    if (caixa && n) caixa.innerHTML = leituraAnual(n, e.target.value, daChave(anualChave));
    atualizarResultados(daChave(anualChave));
  }
});
main.addEventListener('change', async (e) => {
  if (e.target.id === 'bncc-todos-comp' || e.target.id === 'bncc-todos-anos') {
    if (e.target.id === 'bncc-todos-comp') todosComponentes = e.target.checked; else todosAnos = e.target.checked;
    atualizarResultados(turmaDaTela()); return;
  }
  if (e.target.id === 'f-turma-anual') {
    if (anualAlterado && !(await confirmar({ titulo: 'Trocar de turma sem salvar?', texto: 'As alterações no aula a aula desta turma se perdem.', botao: 'Trocar sem salvar' }))) { e.target.value = anualChave; return; }
    carregarAnual(e.target.value); desenhar('#f-turma-anual'); return;
  }
=======
main.addEventListener('change', (e) => {
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  if (e.target.id !== 'f-turma' || editando) return;
  rascunho = lerFormulario(main.querySelector('#form-plano'));
  desenhar('#f-turma');
});
main.addEventListener('click', async (e) => {
<<<<<<< HEAD
  const md = e.target.closest('[data-modo]');
  if (md) {
    if (md.dataset.modo === modo) return;
    if (modo === 'anual' && anualAlterado && !(await confirmar({ titulo: 'Sair do aula a aula sem salvar?', texto: 'As alterações que você fez no aula a aula se perdem.', botao: 'Sair sem salvar' }))) return;
    if (modo === 'anual') carregarAnual(anualChave);
    modo = md.dataset.modo; alvo = modo === 'aula' ? 'f-habilidades' : '';
    history.replaceState(null, '', modo === 'anual' ? '?modo=anual' : location.pathname);
    desenhar(`[data-modo="${modo}"]`); return;
  }
  const cod = e.target.closest('[data-codigo]');
  if (cod) { acrescentarCodigo(cod.dataset.codigo); return; }
  const tirar = e.target.closest('[data-tirar]');
  if (tirar) {
    const campoH = main.querySelector(`#${CSS.escape(alvo || 'f-habilidades')}`);
    if (campoH) { campoH.value = normalizarCodigos(campoH.value).filter((c) => c !== tirar.dataset.tirar).join(', '); campoH.dispatchEvent(new Event('input', { bubbles: true })); campoH.focus(); }
    return;
  }
  const bim = e.target.closest('[data-bim-anual]');
  if (bim) { anualBim = Number(bim.dataset.bimAnual); alvo = ''; desenhar(`[data-bim-anual="${anualBim}"]`); return; }
  if (e.target.closest('[data-acao="preencher"]')) {
    const m = daChave(anualChave); const total = aulasNoAno(aulasPorSemana(m));
    const f = { de: main.querySelector('#aa-de').value, ate: main.querySelector('#aa-ate').value, conteudo: main.querySelector('#aa-conteudo').value, habilidades: main.querySelector('#aa-hab').value };
    const { ok, erros } = validarIntervalo(f, total);
    for (const k of ['de', 'ate', 'conteudo']) { const p = main.querySelector(`#aa-${k}-erro`); p.textContent = erros[k] || ''; main.querySelector(`#aa-${k}`).toggleAttribute('aria-invalid', !!erros[k]); }
    if (!ok) { main.querySelector(`#aa-${Object.keys(erros)[0]}`).focus(); return; }
    anualAulas = preencherIntervalo(anualAulas, f).map((a) => ({ ...a, habilidades: a.habilidades.join(', ') }));
    anualBim = bimestreDaAula(Number(f.de), aulasPorSemana(m)); anualAlterado = true;
    desenhar(`#aa-c-${Number(f.de)}`);
    avisar(`Aulas ${f.de} a ${f.ate} preenchidas. Salve para valer.`); return;
=======
  const cod = e.target.closest('[data-codigo]');
  if (cod) {
    const campoH = main.querySelector('#f-habilidades');
    const atuais = campoH.value.split(/[\s,;]+/).filter(Boolean);
    if (!atuais.includes(cod.dataset.codigo)) campoH.value = [...atuais, cod.dataset.codigo].join(', ');
    campoH.focus(); return;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  }
  const ed = e.target.closest('[data-editar]');
  if (ed) { editando = ed.dataset.editar; desenhar('#f-tema'); main.querySelector('#form-plano').scrollIntoView({ block: 'nearest' }); return; }
  if (e.target.closest('[data-acao="cancelar"]')) { editando = null; desenhar('h1'); return; }
  const imp = e.target.closest('[data-imprimir]');
  if (imp) {
    const cartaoAlvo = main.querySelector(`[data-plano="${CSS.escape(imp.dataset.imprimir)}"]`);
    main.dataset.imprimindo = '1'; cartaoAlvo.classList.add('plano-para-imprimir');
    const limpar = () => { delete main.dataset.imprimindo; cartaoAlvo.classList.remove('plano-para-imprimir'); removeEventListener('afterprint', limpar); };
    addEventListener('afterprint', limpar); window.print(); return;
  }
  const rem = e.target.closest('[data-remover]');
  if (rem) {
    const p = planos.find((x) => x.id === rem.dataset.remover);
    if (!p || !(await confirmar({ titulo: 'Remover este plano de aula?', texto: `${p.tema} · ${p.turma}. O plano some da sua lista e da consulta da coordenação.`, botao: 'Remover', perigo: true }))) return;
    try {
      planos = (await conjunto('planos-aula')).filter((x) => x.id !== p.id);
      await salvar('planos-aula', planos);
      await registrarAcao(prof.nome, 'Removeu plano de aula', `${p.turma} · ${p.tema}`);
      if (editando === p.id) editando = null;
      desenhar('h1'); avisar('Plano removido.');
    } catch { avisar('Não foi possível remover. Tente de novo.'); }
  }
});
main.addEventListener('submit', async (e) => {
<<<<<<< HEAD
  if (e.target.id === 'form-anual') { e.preventDefault(); await salvarAnual(e); return; }
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  if (e.target.id !== 'form-plano') return;
  e.preventDefault();
  const f = e.target;
  const dados = lerFormulario(f);
  const r = editando ? planos.find((x) => x.id === editando) : null;
<<<<<<< HEAD
  const { ok, erros } = validarPlano(dados, { minhasTurmas: minhas.map((m) => m.turma), hoje, catalogo });
=======
  const { ok, erros } = validarPlano(dados, { minhasTurmas: minhas.map((m) => m.turma), hoje });
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  if (!mostrarErros(f, erros) || !ok) return;
  const turmaNome = minhas.find((m) => m.turma.id === dados.turma.split('|')[0]).turma.nome;
  try {
    await comEspera(e.submitter, async () => {
      const atuais = await conjunto('planos-aula');
      const novo = montarPlano(dados, { id: r?.id || `PL-${Date.now().toString(36)}`, professorId: prof.id, turmaNome, agora: new Date().toISOString() });
      planos = r ? atuais.map((x) => (x.id === r.id ? novo : x)) : [novo, ...atuais];
      await salvar('planos-aula', planos);
      await registrarAcao(prof.nome, r ? 'Editou plano de aula' : 'Criou plano de aula', `${turmaNome} · ${novo.tema}`);
    });
    editando = null; rascunho = {};
    desenhar('h1'); avisar(r ? 'Plano atualizado.' : 'Plano salvo.');
  } catch { f.querySelector('#f-geral-erro').textContent = 'Não foi possível salvar agora. Os dados continuam no formulário: tente de novo.'; }
});
<<<<<<< HEAD

async function salvarAnual(e) {
  const m = daChave(anualChave);
  const semana = aulasPorSemana(m);
  const { ok, erros } = validarAulaAAula(anualAulas, { total: aulasNoAno(semana), serie: m.turma.serie, catalogo });
  anualErros = erros;
  if (!ok) {
    const primeira = Math.min(...Object.keys(erros).map(Number));
    anualBim = bimestreDaAula(primeira, semana);
    desenhar(`#aa-${erros[primeira].conteudo ? 'c' : 'h'}-${primeira}`);
    avisar(`Confira ${Object.keys(erros).length === 1 ? 'a aula marcada' : 'as aulas marcadas'} em vermelho.`, 'erro'); return;
  }
  try {
    await comEspera(e.submitter, async () => {
      const atuais = await conjunto('aula-a-aula');
      const existente = planoDaTurma(atuais, { professorId: prof.id, turmaId: m.turma.id, componente: m.componente });
      const novo = montarAulaAAula({ aulas: anualAulas, id: existente?.id || `AA-${Date.now().toString(36)}`, professorId: prof.id, turmaId: m.turma.id, turmaNome: m.turma.nome, componente: m.componente, aulasSemana: semana, agora: new Date().toISOString() });
      anuais = existente ? atuais.map((x) => (x.id === existente.id ? novo : x)) : [novo, ...atuais];
      await salvar('aula-a-aula', anuais);
      await registrarAcao(prof.nome, 'Salvou o plano aula a aula', `${m.turma.nome} · ${m.componente} (${novo.aulas.length} aulas)`);
    });
    anualAlterado = false; anualErros = {};
    desenhar('h1'); avisar('Aula a aula salvo. O registro de aula já usa o conteúdo planejado.');
  } catch { main.querySelector('#anual-geral-erro').textContent = 'Não foi possível salvar agora. O que você digitou continua na tela: tente de novo.'; }
}
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
mostrar();
