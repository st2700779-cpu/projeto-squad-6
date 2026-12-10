// Direção › Calendário escolar: a direção organiza as datas da escola no ano letivo.
// Feriados, pontos facultativos, recessos e bimestres vêm da rede (SEED) e não mudam aqui. A escola marca provas, reuniões,
// conselhos, planejamento, eventos, sábados letivos e dias sem aula; o portal conta os dias letivos (mínimo de 200)
// e aponta o que falta. O que é marcado para "Alunos, responsáveis e professores" aparece no calendário deles na hora.
// Regras em dominio/calendario-escolar.js; dados em calendario-escolar-dados.js.
import { iniciar, falhaDados } from '../app.js';
import { sessao } from '../auth.js';
import { esc, avisar, confirmar, vazio, etiqueta, icone, plural, comEspera } from '../ui.js';
import { calendarioDaDirecao, gravarDataDaEscola, apagarDataDaEscola } from '../calendario-escolar-dados.js';
import {
  TIPOS, TIPOS_DA_REDE, VISIBILIDADES, SUGESTOES, NOMES_DOS_MESES, contarDiasLetivos, pontosDeAtencao, quadroDoMes,
  validarEvento, montarEvento, gravarNaLista, dataDoEvento, dataCurtaBR, dataPorExtensoLonga, horaBR, diaDaSemana, dataValida, diasDoEvento
} from '../dominio/calendario-escolar.js';

const main = await iniciar({ perfil: 'diretor', pagina: 'diretor/calendario.html', assistente: false });
const escolaId = sessao().escolaId;
const CAMPOS = ['tipo', 'titulo', 'inicio', 'fim', 'horario', 'visibilidade', 'descricao'];
const SEMANA_CURTA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
let dados = null;     // calendarioDaDirecao()
let mes = null;       // mês aberto no quadro (1–12)
let editando = null;  // id da data em edição
let rascunho = null;  // o que está no formulário

const novoRascunho = (extra = {}) => ({ tipo: 'prova', titulo: '', inicio: '', fim: '', horario: '', visibilidade: 'comunidade', semAula: false, descricao: '', ...extra });
const ctx = (escola = dados.escolaDatas) => ({ bimestres: dados.bimestres, rede: dados.rede, escola, hoje: dados.hoje });
const nomeDoMes = (m) => NOMES_DOS_MESES[m - 1].replace(/^./, (c) => c.toUpperCase());
const rotuloDoTipo = (x) => (x.origem === 'escola' ? TIPOS[x.tipo]?.rotulo : TIPOS_DA_REDE[x.tipo]) || 'Data';
const ICONE_DO_PONTO = { erro: 'alerta', atencao: 'alerta', ok: 'ok' };

// ---------- Resumo: dias letivos e pontos de atenção ----------
function resumo() {
  const conta = contarDiasLetivos(ctx());
  const pontos = pontosDeAtencao(ctx());
  const pct = Math.min(100, (conta.total / conta.minimo) * 100);
  return `<section class="cal-resumo" aria-labelledby="cal-dias-titulo">
    <div class="cal-dias ${conta.faltam ? 'falta' : 'completo'}">
      <h2 id="cal-dias-titulo" tabindex="-1">Dias letivos de ${dados.ano}</h2>
      <p class="cal-dias-numero"><strong>${conta.total}</strong> <span>de ${conta.minimo}</span></p>
      <div class="barra cal-barra" role="img" aria-label="${conta.total} de ${conta.minimo} dias letivos"><span style="width:${pct.toFixed(1)}%"></span></div>
      <p class="cal-dias-situacao">${conta.faltam ? etiqueta(`${conta.faltam === 1 ? 'Falta 1 dia' : `Faltam ${conta.faltam} dias`}`, 'erro') : etiqueta('Mínimo garantido', 'ok')}</p>
      <ul class="cal-bimestres">${conta.porBimestre.map((b) => `<li><strong>${b.numero}º bimestre · ${b.dias} ${plural(b.dias, 'dia', 'dias')}</strong><span><small>${dataCurtaBR(b.inicio).slice(0, 5)} a ${dataCurtaBR(b.fim).slice(0, 5)}${b.sabados ? ` · ${b.sabados} ${plural(b.sabados, 'sábado letivo', 'sábados letivos')}` : ''}</small></span></li>`).join('')}</ul>
    </div>
    <div class="cal-pontos">
      <h2>Pontos de atenção</h2>
      <ul class="cal-pontos-lista" id="cal-pontos">${pontos.map((p) => `<li class="cal-ponto cal-ponto-${p.nivel}">${icone(ICONE_DO_PONTO[p.nivel], 20)}<div><p>${esc(p.texto)}</p>${p.sugestoes?.length ? `<div class="linha-botoes">${p.sugestoes.map((s) => `<button type="button" class="botao botao-secundario botao-mini" data-sugerir-sabado="${s}">${icone('mais', 16)}Marcar sábado ${dataCurtaBR(s).slice(0, 5)}</button>`).join('')}</div>` : ''}${p.tipo ? `<button type="button" class="botao botao-secundario botao-mini" data-sugerir-tipo="${p.tipo}" data-bimestre="${p.bimestre}">${icone('mais', 16)}Marcar agora</button>` : ''}</div></li>`).join('')}</ul>
      <p class="texto-suave texto-pequeno">A LDB pede no mínimo ${conta.minimo} dias letivos por ano. Contam os dias de segunda a sexta dentro dos bimestres, sem feriado nem dia sem aula, e os sábados letivos.</p>
    </div>
  </section>`;
}

// ---------- Quadro do mês ----------
function celula(c) {
  if (!c.doMes) return '<td class="cal-dia fora"></td>';
  const fimDeSemana = c.motivo === 'Sábado' || c.motivo === 'Domingo';
  const classe = c.letivo ? (c.motivo === 'Sábado letivo' ? 'letivo sabado-letivo' : 'letivo') : c.bimestre == null ? 'recesso' : fimDeSemana ? 'fim-de-semana' : 'sem-aula';
  // No quadro, os períodos longos da rede (rematrícula, matrícula) só aparecem no primeiro e no último dia, para não
  // esconder as datas da escola; a lista do mês e a leitura em voz mostram tudo.
  const prioridade = (m) => (m.origem === 'escola' ? 0 : m.semAula ? 1 : 2);
  const marcas = c.datas.filter((m) => !m.fim || diasDoEvento(m).length <= 5 || c.dia === m.inicio || c.dia === m.fim).sort((a, b) => prioridade(a) - prioridade(b));
  const motivo = !c.letivo && !fimDeSemana && !marcas.length ? c.motivo : '';
  const leitura = `${dataPorExtensoLonga(c.dia)}: ${c.letivo ? 'dia letivo' : (c.motivo || 'sem aula').toLowerCase()}${c.datas.length ? `. ${c.datas.map((m) => m.titulo).join('; ')}` : ''}. Marcar data neste dia`;
  return `<td class="cal-dia ${classe}${c.dia === dados.hoje ? ' hoje' : ''}"><button type="button" class="cal-dia-botao" data-dia="${c.dia}" aria-label="${esc(leitura)}" title="${esc(leitura.replace('. Marcar data neste dia', ''))}">
    <span class="cal-num">${Number(c.dia.slice(8))}</span>${c.dia === dados.hoje ? '<span class="cal-hoje">hoje</span>' : ''}
    ${motivo ? `<span class="cal-motivo">${esc(motivo)}</span>` : ''}
    ${marcas.slice(0, 2).map((m) => `<span class="cal-marca cal-${m.origem} cal-t-${m.tipo}">${esc(m.titulo)}</span>`).join('')}${marcas.length > 2 ? `<span class="cal-mais">+${marcas.length - 2}</span>` : ''}
  </button></td>`;
}
function quadro() {
  const semanas = quadroDoMes(dados.ano, mes, ctx());
  return `<div class="cal-navegacao">
      <button type="button" class="botao botao-secundario botao-mini" data-mes="${mes - 1}" ${mes <= 1 ? 'disabled' : ''} aria-label="Mês anterior">${icone('voltar', 18)}</button>
      <h2 id="cal-mes-titulo" tabindex="-1">${nomeDoMes(mes)} de ${dados.ano}</h2>
      <button type="button" class="botao botao-secundario botao-mini cal-seguinte" data-mes="${mes + 1}" ${mes >= 12 ? 'disabled' : ''} aria-label="Próximo mês">${icone('voltar', 18)}</button>
      <label class="sr-only" for="cal-ir-mes">Ir para o mês</label>
      <select id="cal-ir-mes" class="entrada cal-ir-mes">${NOMES_DOS_MESES.map((n, i) => `<option value="${i + 1}" ${i + 1 === mes ? 'selected' : ''}>${nomeDoMes(i + 1)}</option>`).join('')}</select>
      <button type="button" class="botao botao-texto botao-mini nao-imprimir" data-imprimir>${icone('imprimir', 18)}Imprimir</button>
    </div>
    <table class="cal-mes" aria-labelledby="cal-mes-titulo">
      <thead><tr>${SEMANA_CURTA.map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead>
      <tbody>${semanas.map((s) => `<tr>${s.map(celula).join('')}</tr>`).join('')}</tbody>
    </table>
    <ul class="legenda cal-legenda" aria-label="Legenda do calendário">
      <li><span class="cal-amostra letivo"></span>Dia letivo</li><li><span class="cal-amostra sem-aula"></span>Feriado ou sem aula</li>
      <li><span class="cal-amostra recesso"></span>Recesso ou férias</li><li><span class="cal-amostra sabado-letivo"></span>Sábado letivo</li>
      <li><span class="cal-amostra rede"></span>Data da SEED</li><li><span class="cal-amostra escola"></span>Data da escola</li>
    </ul>`;
}

// ---------- Datas do mês ----------
function datasDoMes() {
  const ini = `${dados.ano}-${String(mes).padStart(2, '0')}-01`, fim = `${dados.ano}-${String(mes).padStart(2, '0')}-31`;
  const itens = [...dados.rede.map((r) => ({ ...r, origem: 'rede' })), ...dados.escolaDatas.map((e) => ({ ...e, origem: 'escola' }))]
    .filter((x) => x.inicio <= fim && (x.fim || x.inicio) >= ini)
    .sort((a, b) => a.inicio.localeCompare(b.inicio) || (a.origem === 'escola') - (b.origem === 'escola'));
  if (!itens.length) return `<h2 class="cal-subtitulo">Datas de ${NOMES_DOS_MESES[mes - 1]}</h2>${vazio('Nenhuma data neste mês', 'Toque num dia do quadro para marcar prova, reunião, evento ou sábado letivo.')}`;
  return `<h2 class="cal-subtitulo">Datas de ${NOMES_DOS_MESES[mes - 1]}</h2>
    <div class="tabela-rolagem"><table class="tabela tabela-cartoes cal-tabela"><caption class="sr-only">Datas de ${NOMES_DOS_MESES[mes - 1]}</caption>
      <thead><tr><th scope="col">Data</th><th scope="col">O quê</th><th scope="col">Quem vê</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
      <tbody>${itens.map((x) => {
        const daEscola = x.origem === 'escola';
        const quem = daEscola ? VISIBILIDADES[x.visibilidade] : x.para === 'professores' ? 'Professores da rede' : 'Toda a rede';
        return `<tr${editando === x.id ? ' class="em-edicao"' : ''}>
          <td class="sem-quebra-texto" data-rotulo="Data"><div>${esc(dataDoEvento(x))}${x.horario ? `<br><small>às ${horaBR(x.horario)}</small>` : ''}</div></td>
          <td class="titulo-linha"><strong>${esc(x.titulo)}</strong><div class="cal-etiquetas">${etiqueta(rotuloDoTipo(x), daEscola ? 'info' : 'neutra')}${x.semAula ? etiqueta('Sem aula', 'atencao') : ''}${daEscola ? '' : `<span class="cal-seed">${icone('cadeado', 14)}SEED</span>`}</div>${x.descricao ? `<small class="texto-suave">${esc(x.descricao)}</small>` : ''}</td>
          <td data-rotulo="Quem vê"><div>${esc(quem)}</div></td>
          <td class="acoes">${daEscola ? `<div class="linha-botoes"><button type="button" class="botao botao-secundario botao-mini" data-editar="${esc(x.id)}" aria-label="Alterar ${esc(x.titulo)}">Alterar</button><button type="button" class="botao botao-texto botao-mini cor-perigo" data-apagar="${esc(x.id)}" aria-label="Tirar ${esc(x.titulo)} do calendário">Tirar</button></div>` : '<span class="texto-suave texto-pequeno">Definida pela SEED</span>'}</td>
        </tr>`;
      }).join('')}</tbody></table></div>`;
}

// ---------- Formulário ----------
function formulario() {
  const r = rascunho;
  const tipo = TIPOS[r.tipo];
  const semAula = tipo.fixo ? tipo.semAula : r.semAula;
  const ano = dados.ano;
  const campoErro = (c) => `<p class="erro" id="cal-${c}-erro" role="alert"></p>`;
  return `<form id="form-cal" class="painel-inline cal-form nao-imprimir" novalidate aria-labelledby="form-cal-titulo">
    <h2 id="form-cal-titulo" tabindex="-1">${editando ? 'Alterar data' : 'Marcar data no calendário'}</h2>
    <div class="campo"><label for="cal-tipo">Tipo</label><select id="cal-tipo" class="entrada" aria-describedby="cal-tipo-erro">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${k === r.tipo ? 'selected' : ''}>${v.rotulo}</option>`).join('')}</select>${campoErro('tipo')}</div>
    <div class="campo"><label for="cal-titulo">Nome da data</label><input id="cal-titulo" class="entrada" maxlength="80" autocomplete="off" value="${esc(r.titulo)}" aria-describedby="cal-titulo-erro">${campoErro('titulo')}
      <div class="chips" role="group" aria-label="Nomes prontos">${SUGESTOES[r.tipo].map((s) => `<button type="button" class="chip" data-titulo-pronto="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
    <div class="cal-datas">
      <div class="campo"><label for="cal-inicio">${r.tipo === 'sabado' ? 'Sábado' : 'Data'}</label><input type="date" id="cal-inicio" class="entrada" min="${ano}-01-01" max="${ano}-12-31" value="${esc(r.inicio)}" aria-describedby="cal-inicio-erro cal-inicio-dia">${campoErro('inicio')}<span class="dica" id="cal-inicio-dia">${dataValida(r.inicio) ? esc(dataPorExtensoLonga(r.inicio)) : ''}</span></div>
      ${r.tipo === 'sabado' ? '' : `<div class="campo"><label for="cal-fim">Até <span class="dica">(opcional)</span></label><input type="date" id="cal-fim" class="entrada" min="${ano}-01-01" max="${ano}-12-31" value="${esc(r.fim)}" aria-describedby="cal-fim-erro">${campoErro('fim')}</div>`}
    </div>
    <div class="campo"><label for="cal-horario">Horário <span class="dica">(opcional)</span></label><input type="time" id="cal-horario" class="entrada cal-horario" value="${esc(r.horario)}" aria-describedby="cal-horario-erro">${campoErro('horario')}</div>
    <div class="campo"><label class="marca-item"><input type="checkbox" id="cal-sem-aula" ${semAula ? 'checked' : ''} ${tipo.fixo ? 'disabled' : ''}><span>Sem aula para os alunos neste dia<small>${tipo.fixo ? (r.tipo === 'sabado' ? 'O sábado letivo conta como dia de aula.' : r.tipo === 'recesso' ? 'Este tipo é sempre sem aula e tira o dia da contagem.' : 'Prova é dia de aula.') : 'Marcado, o dia sai da contagem de dias letivos.'}</small></span></label></div>
    <fieldset class="campo"><legend>Quem vê esta data</legend>
      ${Object.entries(VISIBILIDADES).map(([k, v]) => `<label class="marca-item"><input type="radio" name="cal-visibilidade" value="${k}" ${r.visibilidade === k || (semAula && k === 'comunidade') ? 'checked' : ''} ${semAula && k === 'equipe' ? 'disabled' : ''}><span>${v}${k === 'comunidade' ? '<small>Aparece no calendário do aluno, do responsável e do professor.</small>' : '<small>Só direção, coordenação, secretaria e professores.</small>'}</span></label>`).join('')}
      ${campoErro('visibilidade')}</fieldset>
    <div class="campo"><label for="cal-descricao">Observação <span class="dica">(opcional)</span></label><textarea id="cal-descricao" class="entrada" maxlength="200" rows="2" aria-describedby="cal-descricao-erro">${esc(r.descricao)}</textarea>${campoErro('descricao')}</div>
    <p class="cal-efeito" id="cal-efeito" role="status">${efeito()}</p>
    <div class="linha-botoes"><button type="submit" class="botao">${icone(editando ? 'ok' : 'calendario', 20)}${editando ? 'Salvar alteração' : 'Marcar no calendário'}</button>${editando || r.inicio || r.titulo ? '<button type="button" class="botao botao-secundario" data-cancelar>Cancelar</button>' : ''}</div>
  </form>`;
}
/** Quanto a data do formulário muda a contagem de dias letivos. */
function efeito() {
  const r = rascunho;
  if (!dataValida(r.inicio) || !TIPOS[r.tipo]) return 'Escolha a data para ver o efeito nos dias letivos.';
  const antes = contarDiasLetivos(ctx()).total;
  const previa = montarEvento({ ...r, titulo: r.titulo || 'Prévia', fim: dataValida(r.fim) && r.fim >= r.inicio ? r.fim : '' }, { escolaId, id: editando || 'previa', por: '', quando: '' });
  const depois = contarDiasLetivos(ctx(gravarNaLista(dados.escolaDatas, previa))).total;
  if (depois === antes) return `Não muda os dias letivos: o ano segue com ${antes}.`;
  const dif = depois - antes;
  return `Com esta data, o ano passa de ${antes} para <strong>${depois} dias letivos</strong> (${dif > 0 ? '+' : ''}${dif}).`;
}

function lerFormulario() {
  const f = main.querySelector('#form-cal');
  if (!f) return;
  rascunho.titulo = f.querySelector('#cal-titulo').value;
  rascunho.inicio = f.querySelector('#cal-inicio').value;
  rascunho.fim = f.querySelector('#cal-fim')?.value || '';
  rascunho.horario = f.querySelector('#cal-horario').value;
  rascunho.descricao = f.querySelector('#cal-descricao').value;
  const caixa = f.querySelector('#cal-sem-aula');
  if (!caixa.disabled) rascunho.semAula = caixa.checked;
  rascunho.visibilidade = f.querySelector('input[name="cal-visibilidade"]:checked')?.value || rascunho.visibilidade;
}
function trocarFormulario(foco) {
  main.querySelector('#form-cal').outerHTML = formulario();
  if (foco) main.querySelector(foco)?.focus();
}

// ---------- Tela ----------
function desenhar() {
  main.innerHTML = `
    <div class="cabecalho-pagina"><h1>Calendário escolar</h1></div>
    <p class="pagina-descricao">Organize as datas de ${esc(dados.escola?.nome || 'sua escola')} no ano letivo. Feriados, recessos e bimestres vêm da SEED e não mudam aqui. O que você marcar para alunos, responsáveis e professores aparece no calendário deles na hora.</p>
    ${resumo()}
    <div class="cal-principal">
      <div class="cal-coluna-mes" id="cal-mes">${quadro()}${datasDoMes()}</div>
      <div class="cal-coluna-form">${formulario()}</div>
    </div>`;
}
function redesenharMes(foco) {
  main.querySelector('#cal-mes').innerHTML = quadro() + datasDoMes();
  if (foco) main.querySelector(foco)?.focus();
}
async function carregarTudo() {
  dados = await calendarioDaDirecao(escolaId);
}
async function mostrar() {
  try {
    await carregarTudo();
    mes ??= Number(dados.hoje.slice(5, 7));
    rascunho ??= novoRascunho();
    desenhar();
  } catch { falhaDados(main, mostrar); }
}

function preencher(extra, foco = '#form-cal-titulo') {
  editando = extra.id || null;
  rascunho = novoRascunho(extra);
  trocarFormulario(foco);
  main.querySelector('#form-cal').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

main.addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.mes) { mes = Math.min(12, Math.max(1, Number(b.dataset.mes))); redesenharMes('#cal-mes-titulo'); return; }
  if ('imprimir' in b.dataset) { window.print(); return; }
  if (b.dataset.dia) {
    lerFormulario();
    const dia = b.dataset.dia;
    const sabado = diaDaSemana(dia) === 6;
    const extra = sabado && rascunho.tipo !== 'evento' && rascunho.tipo !== 'reuniao' ? { tipo: 'sabado', titulo: 'Sábado letivo' } : {};
    rascunho = { ...rascunho, ...extra, inicio: dia, fim: '' };
    trocarFormulario('#cal-titulo');
    main.querySelector('#form-cal').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }
  if (b.dataset.sugerirSabado) { preencher({ tipo: 'sabado', titulo: 'Sábado letivo', inicio: b.dataset.sugerirSabado }); return; }
  if (b.dataset.sugerirTipo) {
    const t = b.dataset.sugerirTipo, n = b.dataset.bimestre;
    const titulo = t === 'prova' ? `Semana de provas do ${n}º bimestre` : t === 'conselho' ? `Conselho de classe do ${n}º bimestre` : `Reunião de pais do ${n}º bimestre`;
    preencher({ tipo: t, titulo }, '#cal-inicio');
    return;
  }
  if (b.dataset.tituloPronto) { const campo = main.querySelector('#cal-titulo'); campo.value = b.dataset.tituloPronto; rascunho.titulo = campo.value; campo.focus(); return; }
  if ('cancelar' in b.dataset) { editando = null; rascunho = novoRascunho(); trocarFormulario('#cal-tipo'); redesenharMes(); return; }
  if (b.dataset.editar) {
    const ev = dados.escolaDatas.find((x) => x.id === b.dataset.editar);
    if (!ev) return;
    preencher({ ...ev, fim: ev.fim || '', horario: ev.horario || '', descricao: ev.descricao || '' }, '#cal-titulo');
    redesenharMes();
    return;
  }
  if (b.dataset.apagar) {
    const ev = dados.escolaDatas.find((x) => x.id === b.dataset.apagar);
    if (!ev) return;
    const ok = await confirmar({ titulo: 'Tirar esta data do calendário?', texto: `${ev.titulo} (${dataDoEvento(ev)}) sai do calendário da escola${ev.visibilidade === 'comunidade' ? ' e das telas de alunos, responsáveis e professores' : ''}.`, botao: 'Tirar data', perigo: true });
    if (!ok) return;
    try {
      await apagarDataDaEscola(escolaId, ev.id);
      if (editando === ev.id) { editando = null; rascunho = novoRascunho(); }
      await carregarTudo(); desenhar();
      avisar(`${ev.titulo} saiu do calendário.`);
      main.querySelector('#cal-mes-titulo')?.focus();
    } catch { avisar('Não foi possível tirar a data. Confira a conexão e tente de novo.'); }
  }
});
main.addEventListener('change', (e) => {
  if (e.target.id === 'cal-ir-mes') { mes = Number(e.target.value); redesenharMes('#cal-ir-mes'); return; }
  if (e.target.id === 'cal-tipo') {
    lerFormulario();
    const novo = e.target.value;
    const sugeridos = Object.values(SUGESTOES).flat();
    rascunho = { ...rascunho, tipo: novo, semAula: TIPOS[novo].semAula, titulo: !rascunho.titulo || sugeridos.includes(rascunho.titulo) ? SUGESTOES[novo][0] : rascunho.titulo };
    trocarFormulario('#cal-tipo');
    return;
  }
  if (e.target.id === 'cal-sem-aula') { lerFormulario(); if (rascunho.semAula) rascunho.visibilidade = 'comunidade'; trocarFormulario('#cal-sem-aula'); return; }
  if (e.target.closest('#form-cal')) { lerFormulario(); main.querySelector('#cal-efeito').innerHTML = efeito(); const dia = main.querySelector('#cal-inicio-dia'); if (dia) dia.textContent = dataValida(rascunho.inicio) ? dataPorExtensoLonga(rascunho.inicio) : ''; }
});
main.addEventListener('input', (e) => {
  if (e.target.id === 'cal-titulo' || e.target.id === 'cal-descricao') lerFormulario();
});
main.addEventListener('submit', async (e) => {
  e.preventDefault();
  lerFormulario();
  const ev = { ...rascunho, id: editando || undefined, fim: rascunho.fim && rascunho.fim !== rascunho.inicio ? rascunho.fim : '' };
  if (TIPOS[ev.tipo]?.fixo) ev.semAula = TIPOS[ev.tipo].semAula;
  const erros = validarEvento(ev, ctx());
  for (const c of CAMPOS) {
    const p = main.querySelector(`#cal-${c}-erro`);
    if (p) p.textContent = erros[c] || '';
    const campo = c === 'visibilidade' ? null : main.querySelector(`#cal-${c}`);
    campo?.toggleAttribute('aria-invalid', Boolean(erros[c]));
  }
  const primeiro = CAMPOS.find((c) => erros[c]);
  if (primeiro) { (main.querySelector(`#cal-${primeiro}`) || main.querySelector('input[name="cal-visibilidade"]'))?.focus(); return; }
  try {
    let gravado;
    await comEspera(e.submitter, async () => { gravado = await gravarDataDaEscola(escolaId, ev); });
    const eraEdicao = Boolean(editando);
    editando = null; rascunho = novoRascunho();
    mes = Number(gravado.inicio.slice(5, 7));
    await carregarTudo(); desenhar();
    avisar(`${gravado.titulo} ${eraEdicao ? 'alterado' : 'marcado'} para ${dataDoEvento(gravado)}. ${gravado.visibilidade === 'comunidade' ? 'Alunos, responsáveis e professores já veem.' : 'Só a equipe da escola vê.'}`);
    main.querySelector('#cal-dias-titulo')?.focus();
  } catch { avisar('Não foi possível salvar a data. Confira a conexão e tente de novo.'); }
});
mostrar();
