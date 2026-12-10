// Matrizes curriculares e carga horária por nível e série (rede). A carga é editável pela equipe técnica da SEED:
// aulas por semana × minutos da aula × 40 semanas letivas = horas por ano, comparadas com o mínimo do nível.
<<<<<<< HEAD
// Componentes curriculares: uma tabela por matriz (Anos Iniciais, Anos Finais, versões do Médio, EJA) com as aulas por semana
// de cada componente em cada série. Dá para incluir e retirar componentes; ao salvar, a alocação, a grade e as telas do
// professor passam a usar a matriz nova (conjunto "matrizes").
import { iniciar, falhaDados } from '../app.js';
import { sessao } from '../auth.js';
import { esc, etiqueta, icone, avisar, confirmar, comEspera } from '../ui.js';
import { conjunto, salvar, registrarAcao } from '../dados.js';
import { ETAPAS, HORAS_MINIMAS, SEMANAS_LETIVAS, cargaAnualHoras, situacaoDaCarga, validarCarga, cargaPadrao } from '../dominio/cadastros.js';
import { matrizesEditaveis, aplicarMatrizes, incluirComponente, retirarComponente, validarMatriz, totaisDaMatriz, situacaoDoTotal, diferencasEntreVersoes, COMPONENTES_SUGERIDOS, AULAS_COMPONENTE_MAX } from '../dominio/matriz-curricular.js';

const main = await iniciar({ perfil: 'rede', pagina: 'rede/matrizes.html', assistente: true });
let carga, m, editaveis = [], alterado = false;
=======
import { iniciar, falhaDados } from '../app.js';
import { sessao } from '../auth.js';
import { esc, etiqueta, icone, avisar, confirmar, comEspera } from '../ui.js';
import { carregar, conjunto, salvar, registrarAcao } from '../dados.js';
import { ETAPAS, HORAS_MINIMAS, SEMANAS_LETIVAS, cargaAnualHoras, situacaoDaCarga, validarCarga, cargaPadrao } from '../dominio/cadastros.js';

const main = await iniciar({ perfil: 'rede', pagina: 'rede/matrizes.html', assistente: true });
let carga, m, componentesEtapa;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9

const selo = (etapa, linha) => {
  const s = situacaoDaCarga(etapa, linha);
  return `${s.horas} h ${s.ok ? etiqueta(`cumpre o mínimo de ${s.minimo} h`, 'ok') : etiqueta(`abaixo do mínimo de ${s.minimo} h (faltam ${s.falta} h)`, 'erro')}`;
};

function tabelaCarga() {
  return ETAPAS.filter((t) => t.ativo !== false && carga.some((l) => l.etapa === t.etapa)).map((t) => `<h3>${esc(t.etapa)} <span class="texto-suave peso-normal texto-pequeno">mínimo de ${HORAS_MINIMAS[t.etapa]} h por ano</span></h3>
    <div class="tabela-rolagem sem-limite"><table class="tabela tabela-cartoes cargas"><caption class="sr-only">Carga horária por série: ${esc(t.etapa)}</caption>
      <thead><tr><th scope="col">Série</th><th scope="col" class="num">Aulas por semana</th><th scope="col" class="num">Minutos por aula</th><th scope="col">Carga anual (${SEMANAS_LETIVAS} semanas)</th></tr></thead>
      <tbody>${carga.filter((l) => l.etapa === t.etapa).map((l) => { const i = carga.indexOf(l); return `<tr data-i="${i}"><td class="titulo-linha"><strong>${esc(l.serie.replace(' EM', ' (Ensino Médio)'))}</strong></td>
        <td class="num" data-rotulo="Aulas por semana"><div><label class="sr-only" for="a${i}">Aulas por semana, ${esc(l.serie)}</label><input id="a${i}" class="entrada" type="number" min="15" max="40" step="1" inputmode="numeric" value="${l.aulasSemana}" data-campo="aulasSemana"><p class="erro" id="a${i}-erro" role="alert"></p></div></td>
        <td class="num" data-rotulo="Minutos por aula"><div><label class="sr-only" for="m${i}">Minutos por aula, ${esc(l.serie)}</label><input id="m${i}" class="entrada" type="number" min="40" max="60" step="1" inputmode="numeric" value="${l.minutosAula}" data-campo="minutosAula"><p class="erro" id="m${i}-erro" role="alert"></p></div></td>
        <td data-rotulo="Carga anual"><div class="resultado-carga" aria-live="polite">${selo(t.etapa, l)}</div></td></tr>`; }).join('')}</tbody></table></div>`).join('');
}

<<<<<<< HEAD
const serieCurta = (serie) => serie.replace(' EM', '').replace(/^EJA (EF|EM) — /, '').replace(/^Técnico — /, '');
const cargaDaSerie = (etapa, serie) => carga.find((l) => l.etapa === etapa && l.serie === serie)?.aulasSemana || 0;

function celulaTotal(mz, total, j) {
  const s = situacaoDoTotal(total, cargaDaSerie(mz.etapa, mz.series[j]), mz.etapa);
  return `<td class="num" data-total="${j}" data-rotulo="Total, ${esc(mz.series[j])}"><div><strong>${total}</strong> ${etiqueta(s.texto, s.tipo)}</div></td>`;
}
/** Tabela editável de uma matriz: aulas por semana de cada componente em cada série, com Retirar e Incluir. */
function blocoMatriz(mz, i) {
  const vigente = editaveis.findIndex((x) => x.chave.startsWith('em:'));
  const anterior = mz.chave.startsWith('em:') ? editaveis.slice(i + 1).find((x) => x.chave.startsWith('em:')) : null;
  const dif = anterior ? diferencasEntreVersoes(mz, anterior) : null;
  const marca = (nome) => (dif?.novos.has(nome) ? ` ${etiqueta('Novo', 'info')}` : dif?.alterados.has(nome) ? ` ${etiqueta('Carga alterada', 'atencao')}` : '');
  const totais = totaisDaMatriz(mz);
  return `<section class="matriz-componentes" data-matriz="${i}" aria-labelledby="mz${i}-t">
    <h3 id="mz${i}-t" tabindex="-1">${esc(mz.titulo)} ${mz.aplicacao ? etiqueta(mz.aplicacao, i === vigente ? 'ok' : 'neutra') : ''}</h3>
    ${mz.componentes.length ? `<div class="tabela-rolagem sem-limite"><table class="tabela tabela-cartoes matriz-editavel"><caption class="sr-only">Aulas por semana de cada componente: ${esc(mz.titulo)}</caption>
      <thead><tr><th scope="col">Componente</th>${mz.series.map((s) => `<th scope="col" class="num">${esc(serieCurta(s))}</th>`).join('')}<th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
      <tbody>${mz.componentes.map(([nome, ...aulas], k) => `<tr><th scope="row" class="titulo-linha"><strong>${esc(nome)}</strong>${marca(nome)}</th>
        ${aulas.map((v, j) => `<td class="num" data-rotulo="${esc(mz.series[j])}"><div><label class="sr-only" for="c${i}-${k}-${j}">Aulas por semana de ${esc(nome)}, ${esc(mz.series[j])}</label><input id="c${i}-${k}-${j}" class="entrada" type="number" min="0" max="${AULAS_COMPONENTE_MAX}" step="1" inputmode="numeric" value="${Number.isFinite(v) ? v : ''}" data-m="${i}" data-k="${k}" data-j="${j}"></div></td>`).join('')}
        <td class="acoes"><div><button type="button" class="botao botao-texto botao-mini" data-retirar="${i}|${k}" aria-label="Retirar ${esc(nome)} de ${esc(mz.titulo)}">Retirar</button></div></td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">Total por semana</th>${totais.map((t, j) => celulaTotal(mz, t, j)).join('')}<td></td></tr></tfoot></table></div>`
    : '<p class="texto-suave">Nenhum componente cadastrado neste nível. Inclua os componentes abaixo.</p>'}
    <div class="incluir-componente campo"><label for="inc${i}">Incluir componente em ${esc(mz.titulo)}</label>
      <div class="linha-campo"><input id="inc${i}" class="entrada" list="sugestoes-componentes" maxlength="60" autocomplete="off" placeholder="Ex.: História, Ensino Religioso" aria-describedby="inc${i}-erro"><button type="button" class="botao botao-secundario" data-incluir="${i}">${icone('mais', 18)}Incluir</button></div>
      <p class="erro" id="inc${i}-erro" role="alert"></p></div>
  </section>`;
}
function formComponentes() {
  const nomes = [...new Set([...COMPONENTES_SUGERIDOS, ...editaveis.flatMap((x) => x.componentes.map((c) => c[0]))])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return `<form id="form-componentes" novalidate>${editaveis.map(blocoMatriz).join('')}
    <datalist id="sugestoes-componentes">${nomes.map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist>
    <p class="aviso-pendente" id="aviso-componentes" role="status">${alterado ? `${icone('alerta', 18)}Há alterações nos componentes que ainda não foram salvas.` : ''}</p>
    <div class="form-acoes"><button type="submit" class="botao">${icone('ok', 20)}Salvar componentes</button><button type="button" class="botao botao-secundario" id="desfazer-componentes">Desfazer alterações</button></div></form>`;
}
const marcarAlterado = () => { alterado = true; const a = main.querySelector('#aviso-componentes'); if (a) a.innerHTML = `${icone('alerta', 18)}Há alterações nos componentes que ainda não foram salvas.`; };
const redesenharMatriz = (i) => { main.querySelector(`[data-matriz="${i}"]`).outerHTML = blocoMatriz(editaveis[i], i); };
=======
function tabelaMatriz(v, ref) {
  const somas = [1, 2, 3].map((c) => v.componentes.reduce((s, x) => s + x[c], 0));
  return `<div class="tabela-rolagem"><table class="tabela min-0"><caption class="sr-only">Matriz versão ${esc(v.versao)}</caption>
    <thead><tr><th scope="col">Componente</th><th scope="col" class="num">1ª série</th><th scope="col" class="num">2ª série</th><th scope="col" class="num">3ª série</th></tr></thead>
    <tbody>${v.componentes.map(([c, ...h]) => {
      const o = ref?.componentes.find((x) => x[0] === c);
      const marca = ref ? (!o ? etiqueta('Novo', 'info') : h.some((x, i) => x !== o[i + 1]) ? etiqueta('Carga alterada', 'atencao') : '') : '';
      return `<tr><td>${esc(c)} ${marca}</td>${h.map((x) => `<td class="num">${x}</td>`).join('')}</tr>`;
    }).join('')}</tbody>
    <tfoot><tr><th scope="row">Aulas da formação geral</th>${somas.map((s) => `<td class="num"><strong>${s}</strong></td>`).join('')}</tr></tfoot></table></div>`;
}
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9

async function mostrar() {
  try {
    let salva;
<<<<<<< HEAD
    [salva, m] = await Promise.all([conjunto('carga-horaria'), conjunto('matrizes')]);
    // Uma linha por série dos níveis ativos (Rede › Cadastros). Série nova entra com o padrão do nível até alguém salvar outro valor.
    carga = cargaPadrao().map((p) => salva.find((l) => l.etapa === p.etapa && l.serie === p.serie) || p);
    editaveis = matrizesEditaveis(m, ETAPAS); alterado = false;
=======
    [salva, m, componentesEtapa] = await Promise.all([conjunto('carga-horaria'), carregar('matrizes'), carregar('componentes-etapa')]);
    // Uma linha por série dos níveis ativos (Rede › Cadastros). Série nova entra com o padrão do nível até alguém salvar outro valor.
    carga = cargaPadrao().map((p) => salva.find((l) => l.etapa === p.etapa && l.serie === p.serie) || p);
    const [nova, antiga] = m.versoes;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
    const aulasMedio = carga.filter((l) => l.etapa === 'Ensino Médio').map((l) => l.aulasSemana);
    main.innerHTML = `
      <h1>Matrizes e carga horária</h1>
      <p class="pagina-descricao">A carga horária de cada série e as matrizes por componente. Cada estudante segue a versão da matriz do ano em que entrou.</p>
      <h2>Carga horária por série</h2>
      <p class="texto-suave esp-t-0">Aulas por semana × minutos por aula × ${SEMANAS_LETIVAS} semanas letivas (200 dias) = horas por ano. O mínimo de cada nível (800 h no Ensino Fundamental, 1.000 h no Ensino Médio) e os níveis da lista vêm de Rede › Cadastros.</p>
      <form id="form-carga" novalidate>${tabelaCarga()}
        <div class="form-acoes esp-t-4"><button type="submit" class="botao">${icone('ok', 20)}Salvar carga horária</button><button type="button" class="botao botao-secundario" id="padrao-carga">Restaurar valores padrão</button></div></form>
<<<<<<< HEAD
      <h2>Componentes curriculares por série</h2>
      <p class="texto-suave esp-t-0">Aulas por semana de cada componente (História, Matemática, Ciências…). O total de cada série é comparado com a carga horária acima. No Ensino Médio a matriz é a formação geral: hoje são ${[...new Set(aulasMedio)].join(' e ')} aulas por semana, e o que sobra fica para itinerários e eletivas. Cada estudante do Médio segue a versão do ano em que entrou.</p>
      <p class="texto-suave">Ao salvar, a alocação de professores, a grade de horários e as telas do professor passam a usar a matriz nova.</p>
      ${formComponentes()}`;
=======
      <h2>Ensino Fundamental — Anos Finais: componentes</h2>
      <p class="esp-t-0">${(componentesEtapa['Ensino Fundamental — Anos Finais'] || []).map((c) => etiqueta(c, 'neutra')).join(' ')}</p>
      <h2>Ensino Médio — ${esc(m.curso.replace('Ensino Médio — ', ''))}</h2>
      <p class="texto-suave esp-t-0">Aulas por semana. Carga semanal do Ensino Médio: ${[...new Set(aulasMedio)].join(' e ')} aulas; o que passa das aulas da formação geral fica para itinerários e eletivas.</p>
      <h3>Versão ${esc(nova.versao)} ${etiqueta(nova.aplicacao, 'ok')}</h3>${tabelaMatriz(nova, antiga)}
      <h3>Versão ${esc(antiga.versao)} ${etiqueta(antiga.aplicacao, 'neutra')}</h3>${tabelaMatriz(antiga)}`;
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  } catch { falhaDados(main, mostrar); }
}

// Recalcula a carga anual da linha enquanto a pessoa digita, sem redesenhar a tabela (o foco não se perde).
main.addEventListener('input', (e) => {
  const tr = e.target.closest('tr[data-i]');
  if (!tr || !e.target.dataset.campo) return;
  const l = carga[Number(tr.dataset.i)];
  const a = Number(tr.querySelector('[data-campo="aulasSemana"]').value), mi = Number(tr.querySelector('[data-campo="minutosAula"]').value);
  tr.querySelector('.resultado-carga').innerHTML = (Number.isFinite(a) && Number.isFinite(mi) && a > 0 && mi > 0) ? selo(l.etapa, { aulasSemana: a, minutosAula: mi }) : '—';
});
main.addEventListener('click', async (e) => {
  if (e.target.id !== 'padrao-carga') return;
  if (!(await confirmar({ titulo: 'Restaurar a carga horária padrão?', texto: 'Volta para as aulas por semana padrão de cada nível (25 no Ensino Fundamental e 30 no Ensino Médio), de 50 minutos cada.', botao: 'Restaurar' }))) return;
  try { await salvar('carga-horaria', cargaPadrao()); await registrarAcao(sessao().nome, 'Restaurou a carga horária padrão', 'Todas as séries'); await mostrar(); avisar('Carga horária padrão restaurada.'); } catch { avisar('Não foi possível restaurar. Confira a conexão e tente de novo.'); }
});
main.addEventListener('submit', async (e) => {
<<<<<<< HEAD
  if (e.target.id !== 'form-carga') return;
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  e.preventDefault();
  const form = e.target;
  let falhou = null; let mudou = 0;
  const nova = carga.map((l, i) => {
    const a = form.querySelector(`#a${i}`), mi = form.querySelector(`#m${i}`);
    const linha = { ...l, aulasSemana: a.value === '' ? NaN : Number(a.value), minutosAula: mi.value === '' ? NaN : Number(mi.value) };
    const { erros } = validarCarga(linha);
    for (const [campo, el] of [['aulasSemana', a], ['minutosAula', mi]]) {
      const p = form.querySelector(`#${el.id}-erro`); p.textContent = erros[campo] || '';
      if (erros[campo]) { el.setAttribute('aria-invalid', 'true'); falhou ??= el; } else el.removeAttribute('aria-invalid');
    }
    if (linha.aulasSemana !== l.aulasSemana || linha.minutosAula !== l.minutosAula) mudou += 1;
    return linha;
  });
  if (falhou) { falhou.focus(); avisar('Confira os valores marcados em vermelho.', 'erro'); return; }
  if (!mudou) { avisar('Nenhum valor foi alterado.'); return; }
  const abaixo = nova.filter((l) => !situacaoDaCarga(l.etapa, l).ok);
  if (abaixo.length && !(await confirmar({ titulo: 'Salvar com carga abaixo do mínimo?', texto: `${abaixo.length} ${abaixo.length === 1 ? 'série fica' : 'séries ficam'} abaixo do mínimo de horas por ano: ${abaixo.map((l) => l.serie).join(', ')}.`, botao: 'Salvar mesmo assim', perigo: true }))) return;
  try {
    await comEspera(e.submitter, async () => { await salvar('carga-horaria', nova); await registrarAcao(sessao().nome, `Alterou a carga horária (${mudou} ${mudou === 1 ? 'série' : 'séries'})`, 'Matrizes'); });
    await mostrar(); avisar('Carga horária salva.');
  } catch { avisar('Não foi possível salvar a carga horária. Confira a conexão e tente de novo.'); }
});
<<<<<<< HEAD

// ───── Componentes curriculares ─────
// Digitar as aulas atualiza a matriz em memória e o total da série, sem redesenhar (o foco não se perde).
main.addEventListener('input', (e) => {
  const el = e.target.closest('[data-m]');
  if (!el) return;
  const [i, k, j] = [el.dataset.m, el.dataset.k, el.dataset.j].map(Number);
  const mz = editaveis[i];
  mz.componentes[k][j + 1] = el.value === '' ? NaN : Number(el.value);
  el.removeAttribute('aria-invalid');
  const td = main.querySelector(`[data-matriz="${i}"] tfoot [data-total="${j}"]`);
  if (td) td.outerHTML = celulaTotal(mz, totaisDaMatriz(mz)[j], j);
  marcarAlterado();
});
function incluir(i) {
  const campoNome = main.querySelector(`#inc${i}`);
  const erro = main.querySelector(`#inc${i}-erro`);
  const r = incluirComponente(editaveis[i], campoNome.value);
  if (!r.ok) { erro.textContent = r.erro; campoNome.setAttribute('aria-invalid', 'true'); campoNome.focus(); return; }
  editaveis[i] = r.matriz; marcarAlterado(); redesenharMatriz(i);
  const k = editaveis[i].componentes.length - 1;
  main.querySelector(`#c${i}-${k}-0`)?.focus();
  avisar(`${r.matriz.componentes[k][0]} incluído em ${editaveis[i].titulo}. Informe as aulas por semana e salve.`);
}
main.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('.incluir-componente input')) { e.preventDefault(); incluir(Number(e.target.id.slice(3))); }
});
main.addEventListener('click', async (e) => {
  const inc = e.target.closest('[data-incluir]');
  if (inc) { incluir(Number(inc.dataset.incluir)); return; }
  const ret = e.target.closest('[data-retirar]');
  if (ret) {
    const [i, k] = ret.dataset.retirar.split('|').map(Number);
    const mz = editaveis[i]; const nome = mz.componentes[k][0];
    if (!(await confirmar({ titulo: `Retirar ${nome}?`, texto: `${nome} sai da matriz de ${mz.titulo} quando você salvar. As turmas dessas séries deixam de ter aulas desse componente na alocação e na grade; professores alocados nele precisam ser revistos pela escola.`, botao: 'Retirar', perigo: true }))) return;
    editaveis[i] = retirarComponente(mz, nome); marcarAlterado(); redesenharMatriz(i);
    main.querySelector(`#mz${i}-t`)?.focus();
    avisar(`${nome} retirado de ${mz.titulo}. Salve para valer.`);
    return;
  }
  if (e.target.closest('#desfazer-componentes')) {
    if (!alterado) { avisar('Não há alterações nos componentes.'); return; }
    if (!(await confirmar({ titulo: 'Desfazer as alterações nos componentes?', texto: 'Volta para a última matriz salva. O que foi incluído, retirado ou digitado depois disso se perde.', botao: 'Desfazer' }))) return;
    editaveis = matrizesEditaveis(m, ETAPAS); alterado = false;
    main.querySelector('#form-componentes').outerHTML = formComponentes();
    avisar('Alterações desfeitas.');
  }
});
main.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-componentes') return;
  e.preventDefault();
  let primeiro = null;
  editaveis.forEach((mz, i) => {
    const { erros } = validarMatriz(mz);
    mz.componentes.forEach(([nome], k) => mz.series.forEach((_, j) => {
      const el = main.querySelector(`#c${i}-${k}-${j}`);
      if (erros[`${nome}|${j}`]) { el?.setAttribute('aria-invalid', 'true'); primeiro ??= el; } else el?.removeAttribute('aria-invalid');
    }));
  });
  if (primeiro) { primeiro.focus(); avisar(`Confira as aulas marcadas em vermelho: use de 0 a ${AULAS_COMPONENTE_MAX} aulas por semana.`, 'erro'); return; }
  if (!alterado) { avisar('Nenhum componente foi alterado.'); return; }
  const passam = editaveis.flatMap((mz) => totaisDaMatriz(mz).map((t, j) => ({ mz, j, s: situacaoDoTotal(t, cargaDaSerie(mz.etapa, mz.series[j]), mz.etapa) })).filter((x) => x.s.tipo === 'erro').map((x) => `${x.mz.titulo}, ${x.mz.series[x.j]}`));
  if (passam.length && !(await confirmar({ titulo: 'Salvar com séries acima da carga?', texto: `A soma dos componentes passa das aulas por semana em: ${passam.join('; ')}.`, botao: 'Salvar mesmo assim', perigo: true }))) return;
  try {
    const nova = aplicarMatrizes(m, editaveis);
    await comEspera(e.submitter, async () => { await salvar('matrizes', nova); await registrarAcao(sessao().nome, 'Alterou os componentes curriculares das matrizes', 'Matrizes'); });
    m = nova; editaveis = matrizesEditaveis(m, ETAPAS); alterado = false;
    main.querySelector('#form-componentes').outerHTML = formComponentes();
    avisar('Componentes curriculares salvos.');
  } catch { avisar('Não foi possível salvar os componentes. Confira a conexão e tente de novo.'); }
});
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
mostrar();
