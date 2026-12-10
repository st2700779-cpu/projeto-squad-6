// Testes das regras dos painéis (semáforo, margem de faltas, calculadora, agenda, horários e PROFIN).
// Uso (Node 22+, sem instalar nada):  node tools/testar-painel.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
<<<<<<< HEAD
import { semaforoNota, semaforoNotaCalor, semaforoFrequencia, semaforoPrazo, rotuloDoPrazo, diasEntre, limiteDeFaltas, margemDeFaltas, fraseDaMargem, simularFaltas, notaNecessaria, montarAgenda, proximaProva, faixaDaSerie, selosDoEstudante, prioridades, resumoDoDiario, desempenhoDaTurma } from '../assets/js/dominio/painel.js';
import { horaDaAula, diaDaSemana, aulasDoDia, aulasDoProfessor, conflitosDeHorario, horarioDaTurma, proximoDiaDeAula } from '../assets/js/dominio/horario.js';
import { situacaoDaPrestacao, adimplenciaDaEscola, saldo, percentualExecutado, rascunhoDoRelatorio } from '../assets/js/dominio/profin.js';
import { proximaSerie, etapaDaSerie } from '../assets/js/dominio/matricula.js';
import { anosDoCodigo, validarBancosDoQuiz, habilidadesDoBanco, bancoDoBimestre, notaMaisRecente, reforcosDoEstudante, ultimasTentativas, acertosPorHabilidade, habilidadesNoPlano } from '../assets/js/dominio/quiz.js';
import { montarSimulado, corrigirSimulado, tempoDoSimulado, relogio, duracaoPorExtenso, SEGUNDOS_POR_QUESTAO } from '../assets/js/dominio/enem.js';
import { AREAS_ENEM, ehEnsinoMedio, validarQuestao, validarBanco, corrigir, registrarResposta, situacaoDaQuestao, filtrarQuestoes, nivelDoAcerto, resumoPorArea, resumoGeral, assuntosParaRevisar } from '../assets/js/dominio/enem.js';
=======
import { semaforoNota, semaforoFrequencia, semaforoPrazo, rotuloDoPrazo, diasEntre, limiteDeFaltas, margemDeFaltas, fraseDaMargem, simularFaltas, notaNecessaria, montarAgenda, proximaProva, faixaDaSerie, selosDoEstudante, prioridades, resumoDoDiario, desempenhoDaTurma } from '../assets/js/dominio/painel.js';
import { horaDaAula, diaDaSemana, aulasDoDia, aulasDoProfessor, conflitosDeHorario, horarioDaTurma, proximoDiaDeAula } from '../assets/js/dominio/horario.js';
import { situacaoDaPrestacao, adimplenciaDaEscola, saldo, percentualExecutado, rascunhoDoRelatorio } from '../assets/js/dominio/profin.js';
import { proximaSerie, etapaDaSerie } from '../assets/js/dominio/matricula.js';
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9

const dado = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'));
let n = 0;
const t = (nome, fn) => { fn(); n += 1; console.log(`ok  ${nome}`); };

t('semáforo de nota: 6 é verde, 5,9 é amarelo, 3,9 é vermelho, sem nota é neutro', () => {
  assert.equal(semaforoNota(6).chave, 'verde'); assert.equal(semaforoNota(5.9).chave, 'amarelo');
  assert.equal(semaforoNota(4).chave, 'amarelo'); assert.equal(semaforoNota(3.9).chave, 'vermelho');
  assert.equal(semaforoNota(null).chave, 'neutro');
  for (const m of [7, 5, 2, null]) assert.ok(semaforoNota(m).texto, 'todo nível tem texto'); // nunca só cor
});
<<<<<<< HEAD
t('mapa de calor: a nota já pede atenção de 5,0 a 5,9 e fica em risco abaixo de 5,0', () => {
  assert.equal(semaforoNotaCalor(6).chave, 'verde'); assert.equal(semaforoNotaCalor(5.9).chave, 'amarelo'); assert.equal(semaforoNotaCalor(5).chave, 'amarelo');
  assert.equal(semaforoNotaCalor(4.9).chave, 'vermelho'); assert.equal(semaforoNotaCalor(4).chave, 'vermelho'); assert.equal(semaforoNotaCalor(null).chave, 'neutro');
  assert.equal(semaforoNota(4.5).chave, 'amarelo', 'o semáforo geral (situação oficial) não muda');
});
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
t('semáforo de frequência: 85 e 75 são os cortes', () => {
  assert.equal(semaforoFrequencia(85).chave, 'verde'); assert.equal(semaforoFrequencia(84.9).chave, 'amarelo');
  assert.equal(semaforoFrequencia(75).chave, 'amarelo'); assert.equal(semaforoFrequencia(74.9).chave, 'vermelho');
});
t('dias entre datas e rótulo do prazo', () => {
  assert.equal(diasEntre('2026-10-07', '2026-10-13'), 6); assert.equal(diasEntre('2026-10-07', '2026-10-05'), -2);
  assert.equal(diasEntre('2026-02-27', '2026-03-01'), 2);
  assert.equal(rotuloDoPrazo(0), 'Vence hoje'); assert.equal(rotuloDoPrazo(1), 'Vence amanhã');
  assert.equal(rotuloDoPrazo(-1), 'Atrasado há 1 dia'); assert.equal(rotuloDoPrazo(5), 'Vence em 5 dias');
  assert.equal(semaforoPrazo(3).chave, 'vermelho'); assert.equal(semaforoPrazo(4).chave, 'amarelo'); assert.equal(semaforoPrazo(15).chave, 'verde');
});
t('margem de faltas: limite = 25% das aulas dadas; 83 aulas → 20 faltas', () => {
  assert.equal(limiteDeFaltas(83), 20); assert.equal(limiteDeFaltas(80), 20); assert.equal(limiteDeFaltas(100), 25);
  const m = margemDeFaltas(13, 83);
  assert.deepEqual([m.limite, m.restantes, m.estado], [20, 7, 'folga']);
  assert.equal(margemDeFaltas(20, 83).estado, 'no-limite'); assert.equal(margemDeFaltas(21, 83).estado, 'acima');
  assert.match(fraseDaMargem(margemDeFaltas(13, 83)), /7 aulas/); assert.match(fraseDaMargem(margemDeFaltas(1, 4)), /0|limite/);
  assert.doesNotMatch(fraseDaMargem(m), /vida|game|perdeu/i); // linguagem neutra
});
t('o limite de 20 faltas em 83 aulas bate com a regra de 75% de notas.js', () => {
  const ok = (f, a) => 100 - (f / a) * 100 >= 75;
  assert.ok(ok(20, 83)); assert.ok(!ok(21, 83)); assert.ok(ok(20, 80)); assert.ok(!ok(21, 80));
});
t('simular falta: faltar 5 aulas em 83 muda margem e percentual', () => {
  const s = simularFaltas(13, 83, 5);
  assert.deepEqual([s.faltas, s.aulasDadas], [18, 88]);
  assert.equal(s.margem.limite, 22); assert.equal(s.margem.restantes, 4);
  assert.ok(s.presenca < 100 - (13 / 83) * 100);
});
t('calculadora: média 6 em 4 bimestres', () => {
  assert.deepEqual(pick(notaNecessaria([5, 5, null, null])), { estado: 'possivel', restantes: 2, precisa: 7 });
  assert.equal(notaNecessaria([8, 8, null, null]).precisa, 4);
  assert.equal(notaNecessaria([9, 9, 9, null]).estado, 'ja-alcancada'); assert.equal(notaNecessaria([9, 9, 9, null]).precisa, 0);
  assert.equal(notaNecessaria([2, 2, null, null]).precisa, 10); // 10 em todas as que faltam ainda fecha a média
  assert.equal(notaNecessaria([1, 1, null, null]).estado, 'impossivel');
  assert.equal(notaNecessaria([1, 1, null, null]).precisaRecuperacao, 7); // para a média 4 ainda dá
  assert.equal(notaNecessaria([6, 6, 6, 6]).estado, 'completo'); assert.equal(notaNecessaria([6, 6, 6, 6]).media, 6);
  assert.equal(notaNecessaria([null, null, null, null]).precisa, 6);
  assert.equal(notaNecessaria(['', '5,0'.replace(',', '.'), null, null]).restantes, 3);
  assert.equal(notaNecessaria([7.5, 6.1, null, null], 7).precisa, 7.2); // (28 − 13,6) ÷ 2 = 7,2
});
function pick(r) { return { estado: r.estado, restantes: r.restantes, precisa: r.precisa }; }

t('agenda: ordena por data, agrupa por urgência e separa os feitos', () => {
  const agenda = dado('agenda');
  const { aFazer, feitos } = montarAgenda({ serie: '1ª série EM', agenda, hoje: '2026-10-07', feitos: ['ag1'] });
  assert.equal(feitos.length, 1); assert.equal(feitos[0].id, 'ag1');
  assert.equal(aFazer[0].id, 'ag2'); assert.equal(aFazer[0].grupo, 'Esta semana');
  assert.deepEqual(aFazer.map((i) => i.data), [...aFazer.map((i) => i.data)].sort());
  assert.equal(proximaProva(aFazer).id, 'ag3');
  assert.equal(montarAgenda({ serie: '1ª série EM', agenda, hoje: '2026-10-09' }).aFazer[0].grupo, 'Atrasado');
  assert.ok(montarAgenda({ serie: 'outra', agenda, hoje: '2026-10-07' }).aFazer.length === 0);
});
t('faixa etária pela série', () => {
  assert.equal(faixaDaSerie('3º ano'), 'iniciais'); assert.equal(faixaDaSerie('5º ano'), 'iniciais');
  assert.equal(faixaDaSerie('6º ano'), 'finais'); assert.equal(faixaDaSerie('9º ano'), 'finais'); assert.equal(faixaDaSerie('1ª série EM'), 'medio');
  assert.equal(proximaSerie('3º ano'), '4º ano'); assert.equal(proximaSerie('5º ano'), '6º ano'); assert.equal(proximaSerie('3ª série EM'), null); assert.equal(proximaSerie('7º ano'), '8º ano');
  assert.equal(etapaDaSerie('3º ano'), 'Ensino Fundamental — Anos Iniciais'); assert.equal(etapaDaSerie('7º ano'), 'Ensino Fundamental — Anos Finais');
});
t('selos: só quem cumpriu o critério ganha', () => {
  const linhas = [{ materia: 'A', n1: 10, n2: 9, media: 9.5 }, { materia: 'B', n1: 5, n2: 6, media: 5.5 }];
  const s = Object.fromEntries(selosDoEstudante({ linhas, presenca: 95, tentativasDoQuiz: [{ certas: 4, total: 5 }] }).map((x) => [x.id, x.conquistado]));
  assert.deepEqual(s, { 'nota-10': true, presenca: true, 'todas-na-media': false, subiu: true, quiz: true, 'quiz-80': true });
  const v = Object.fromEntries(selosDoEstudante({ linhas: [], presenca: 60 }).map((x) => [x.id, x.conquistado]));
  assert.ok(Object.values(v).every((x) => x === false));
});
t('resumo do diário e desempenho da turma tt1', () => {
  const dia = dado('professor').diario.tt1; const lv = dado('letivo');
  const r = resumoDoDiario(dia, lv.aulasDadas);
  assert.equal(r.alunos, 37); assert.ok(r.frequenciaMedia > 70 && r.frequenciaMedia <= 100); assert.ok(r.abaixo75 >= 1);
  const d = desempenhoDaTurma({ id: 'tt1', matriculados: 37 }, dia, dado('desempenho').tt1, lv.aulasDadas);
  assert.ok(d.componentes['Matemática'] > 0 && d.componentes['Língua Portuguesa'] > 0 && d.doDiario);
  const r1 = desempenhoDaTurma({ id: 'r1', matriculados: 31 }, undefined, dado('desempenho').r1, lv.aulasDadas);
  assert.equal(r1.doDiario, false); assert.ok(r1.componentes['Matemática'] > 0);
});
t('horários: grades completas, hora por turno e sem choque de professor', () => {
  const hs = dado('horarios');
  for (const h of hs) { const n = h.turmaId === 'r20' ? 4 : 5; for (const d of ['seg', 'ter', 'qua', 'qui', 'sex']) assert.equal(h.aulas[d].length, n, `${h.turma} ${d}`); }
  assert.deepEqual(horaDaAula('Manhã', 0), { inicio: '07:30', fim: '08:20' }); assert.deepEqual(horaDaAula('Tarde', 2), { inicio: '15:30', fim: '16:20' });
  assert.equal(diaDaSemana('2026-10-07'), 'qua'); assert.equal(diaDaSemana('2026-10-10'), 'sab');
  const vistos = new Set();
  for (const h of hs) for (const d of ['seg', 'ter', 'qua', 'qui', 'sex']) aulasDoDia(h, d).forEach((a) => { if (!a.professorId) return; const k = `${a.professorId}|${h.turno}|${d}|${a.indice}`; assert.ok(!vistos.has(k), `choque ${k}`); vistos.add(k); });
  assert.equal(aulasDoProfessor(hs, 'p1').length, 11); // 4 + 3 + 4 aulas de Matemática, como na alocação
  assert.ok(aulasDoProfessor(hs, 'p1').every((a) => a.componente === 'Matemática'));
  assert.equal(horarioDaTurma(hs, { escolaId: 'e1', turma: '1ª série A' }).turmaId, 'tt1');
  assert.equal(proximoDiaDeAula(horarioDaTurma(hs, { escolaId: 'e1', turma: '1ª série A' }), '2026-10-10').dia, 'seg');
  const aula = hs[0].aulas.seg[0];
  assert.deepEqual(conflitosDeHorario(hs, { turmaId: 'tt1', dia: 'seg', indice: 0, professorId: null }), []);
  const outra = hs.find((h) => h.turmaId === 'tt4'); const ocupada = outra.aulas.seg.findIndex((a) => a.professorId === 'p3');
  if (ocupada >= 0) assert.equal(conflitosDeHorario(hs, { turmaId: 'tt1', dia: 'seg', indice: ocupada, professorId: 'p3' }).length, 1);
  assert.ok(aula.componente);
});
t('PROFIN: situação por prestação e pior caso da escola', () => {
  const p = dado('profin'); const hoje = '2026-10-07';
  const e1 = p.repasses.filter((r) => r.escolaId === 'e1');
  assert.deepEqual(e1.map((r) => situacaoDaPrestacao(r, hoje).chave), ['amarelo', 'verde', 'verde', 'vermelho']);
  const a = adimplenciaDaEscola(e1, hoje); assert.equal(a.chave, 'vermelho'); assert.match(a.texto, /suspenso/);
  const de = (id) => adimplenciaDaEscola(p.repasses.filter((r) => r.escolaId === id), hoje);
  assert.deepEqual(['e2', 'e3', 'e4', 'e5'].map((id) => de(id).chave), ['verde', 'amarelo', 'vermelho', 'verde']);
  assert.equal(situacaoDaPrestacao(p.repasses.find((r) => r.escolaId === 'e2' && r.categoria === 'Emenda Parlamentar'), hoje).chave, 'neutro');
  assert.equal(saldo({ recebido: 100, executado: 33.3 }), 66.7); assert.equal(percentualExecutado({ recebido: 200, executado: 50 }), 25); assert.equal(percentualExecutado({ recebido: 0, executado: 0 }), 0);
});
t('prioridades do responsável: do mais grave ao menos grave, com documento e evento', () => {
  const est = dado('estudantes')[0]; const lv = dado('letivo');
  const linhas = Object.entries(est.notas).map(([materia, [a, b]]) => ({ materia, media: Math.round(((a + b) / 2) * 10) / 10 }));
  const lista = prioridades({ nome: 'Iasmim', presenca: 84.3, margem: { restantes: 7 }, linhas, documentos: est.documentos, eventos: dado('calendario'), hoje: lv.dataReferencia });
  assert.ok(lista.length >= 4);
  assert.deepEqual(lista.map((i) => i.ordem), [...lista.map((i) => i.ordem)].sort((a, b) => a - b));
  assert.equal(lista[0].nivel.chave, 'amarelo'); // sem item vermelho: documento vence em 9 dias, frequência em 84,3%
  assert.ok(lista.some((i) => i.destino === 'documentos' && /16\/10/.test(i.texto)));
  assert.ok(lista.some((i) => i.nivel.texto === 'Em 15 dias' && /Reunião/.test(i.titulo)));
  assert.ok(lista.every((i) => i.nivel.texto && i.titulo && i.texto), 'todo item tem palavra');
  const grave = prioridades({ nome: 'Beto', presenca: 70, margem: { restantes: -3 }, linhas: [{ materia: 'X', media: 3 }], hoje: lv.dataReferencia });
  assert.deepEqual(grave.map((i) => i.nivel.chave), ['vermelho', 'vermelho']);
  assert.deepEqual(prioridades({ nome: 'Ok', presenca: 95, margem: { restantes: 10 }, linhas: [{ materia: 'X', media: 8 }], hoje: lv.dataReferencia }), []);
});
t('rascunho do relatório PROFIN: números, pendências e anotações de contexto', () => {
  const p = dado('profin'); const escolas = dado('escolas'); const notas = dado('profin-notas');
<<<<<<< HEAD
  // As 5 escolas de demonstração (e1–e5) guardam os números conferidos à mão; a rede toda vem logo abaixo.
  const demo = escolas.filter((e) => !e.exemplo); const ids = new Set(demo.map((e) => e.id));
  const texto = rascunhoDoRelatorio({ escolas: demo, repasses: p.repasses.filter((r) => ids.has(r.escolaId)), notas, hoje: '2026-10-07' });
=======
  const texto = rascunhoDoRelatorio({ escolas, repasses: p.repasses, notas, hoje: '2026-10-07' });
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
  assert.match(texto, /RELATÓRIO CONSOLIDADO/); assert.match(texto, /Escolas incluídas: 5/);
  assert.match(texto, /Prestações de contas atrasadas: 2/); assert.match(texto, /ATRASADA: Colégio Estadual Professor Osvaldo[^\n]*Emenda Parlamentar/);
  assert.match(texto, /Contexto \(Equipe PROFIN, 05\/10\/2026\): A direção avisou/); assert.match(texto, /\[Escreva aqui as conclusões/);
  const soE1 = rascunhoDoRelatorio({ escolas: escolas.filter((e) => e.id === 'e1'), repasses: p.repasses.filter((r) => r.escolaId === 'e1'), hoje: '2026-10-07', categorias: ['Custeio'] });
  assert.match(soE1, /Escolas incluídas: 1/); assert.doesNotMatch(soE1, /Merenda|Capital/); assert.match(soE1, /Total recebido: R\$\s48\.600,00/);
<<<<<<< HEAD
  const rede = rascunhoDoRelatorio({ escolas, repasses: p.repasses, notas, hoje: '2026-10-07' });
  assert.match(rede, /Escolas incluídas: 105/); assert.match(rede, /Prestações de contas atrasadas: 18/);
});
t('Banco ENEM: o banco publicado está completo (5 alternativas, porquê de cada erro, resolução e habilidade da BNCC que existe)', () => {
  const { questoes, provasOficiais } = dado('enem');
  const codigosBncc = new Set(dado('bncc').habilidades.map((h) => h.c));
  assert.deepEqual(validarBanco(questoes, { codigosBncc }), []);
  for (const a of AREAS_ENEM) assert.ok(questoes.filter((q) => q.area === a.id).length >= 5, `área ${a.curto} com pelo menos 5 questões`);
  const gabaritos = new Set(questoes.map((q) => q.correta));
  assert.equal(gabaritos.size, 5, 'a resposta certa varia entre A e E');
  assert.match(provasOficiais, /^https:\/\/www\.gov\.br\/inep\//);
});
t('Banco ENEM: a validação aponta questão incompleta', () => {
  const ok = dado('enem').questoes[0];
  assert.deepEqual(validarQuestao(ok), []);
  const semPorque = { ...ok, alternativas: ok.alternativas.map((a, i) => (i === 0 ? { texto: a.texto } : a)) };
  assert.ok(validarQuestao(semPorque).some((e) => /por que a alternativa A está errada/.test(e)));
  assert.ok(validarQuestao({ ...ok, alternativas: ok.alternativas.slice(0, 4), correta: 1 }).some((e) => /5 alternativas/.test(e)));
  assert.ok(validarQuestao({ ...ok, habilidade: 'EM13CNT101' }).some((e) => /não é da área Matemática/.test(e)));
  assert.ok(validarQuestao({ ...ok, habilidade: 'EM13MAT999' }, { codigosBncc: new Set(['EM13MAT104']) }).some((e) => /não existe na BNCC/.test(e)));
  assert.ok(validarQuestao({ ...ok, area: 'artes' }).some((e) => /área inválida/.test(e)));
  assert.ok(validarBanco([ok, ok]).some((e) => /Código repetido/.test(e)));
});
t('Banco ENEM: só para o Ensino Médio (regular e EJA)', () => {
  assert.equal(ehEnsinoMedio('1ª série EM'), true); assert.equal(ehEnsinoMedio('3ª série EM'), true); assert.equal(ehEnsinoMedio('EJA EM — Etapa I'), true);
  assert.equal(ehEnsinoMedio('9º ano'), false); assert.equal(ehEnsinoMedio('3º ano'), false); assert.equal(ehEnsinoMedio(''), false); assert.equal(ehEnsinoMedio(undefined), false);
});
t('Banco ENEM: corrigir explica o erro da alternativa marcada e o das outras', () => {
  const q = dado('enem').questoes.find((x) => x.id === 'mat-01'); // certa: B (R$ 594,00)
  const errou = corrigir(q, 2);
  assert.equal(errou.certa, false); assert.equal(errou.marcada, 'C'); assert.equal(errou.gabarito, 'B');
  assert.match(errou.porqueErrou, /não se anulam/); assert.match(errou.resolucao, /594/);
  assert.deepEqual(errou.outras.map((o) => o.letra), ['A', 'D', 'E'], 'as outras erradas, sem a marcada e sem a certa');
  const acertou = corrigir(q, 1);
  assert.equal(acertou.certa, true); assert.equal(acertou.porqueErrou, null); assert.equal(acertou.outras.length, 4);
});
t('Banco ENEM: registro de respostas (a última vale; conta tentativas e acertos; não altera o registro anterior)', () => {
  const qs = dado('enem').questoes;
  const q = qs[0];
  const r0 = {};
  const r1 = registrarResposta(r0, q, (q.correta + 1) % 5, '2026-10-07');
  assert.deepEqual(r0, {}, 'imutável');
  assert.equal(situacaoDaQuestao(r1, q.id), 'errou'); assert.equal(situacaoDaQuestao(r1, qs[1].id), 'nao-respondida');
  const r2 = registrarResposta(r1, q, q.correta, '2026-10-08');
  assert.equal(situacaoDaQuestao(r2, q.id), 'acertou');
  assert.deepEqual({ t: r2[q.id].tentativas, a: r2[q.id].acertos, quando: r2[q.id].quando }, { t: 2, a: 1, quando: '2026-10-08' });
});
t('Banco ENEM: filtros, desempenho por área e assuntos para revisar', () => {
  const qs = dado('enem').questoes;
  const porId = (id) => qs.find((q) => q.id === id);
  let r = {};
  r = registrarResposta(r, porId('mat-01'), porId('mat-01').correta, 'h');
  r = registrarResposta(r, porId('mat-02'), (porId('mat-02').correta + 1) % 5, 'h');
  r = registrarResposta(r, porId('mat-03'), porId('mat-03').correta, 'h');
  r = registrarResposta(r, porId('nat-05'), (porId('nat-05').correta + 2) % 5, 'h');
  assert.equal(filtrarQuestoes(qs, r, { area: 'matematica' }).length, 6);
  assert.deepEqual(filtrarQuestoes(qs, r, { situacao: 'errou' }).map((q) => q.id), ['mat-02', 'nat-05']);
  assert.equal(filtrarQuestoes(qs, r, { area: 'matematica', situacao: 'nao-respondida' }).length, 3);
  assert.deepEqual(filtrarQuestoes(qs, r, { busca: 'genetica' }).map((q) => q.id), ['nat-05'], 'busca sem acento');
  assert.deepEqual(filtrarQuestoes(qs, r, { busca: 'em13mat316' }).map((q) => q.id), ['mat-02'], 'busca pelo código da habilidade');
  const mat = resumoPorArea(qs, r).find((a) => a.area === 'matematica');
  assert.deepEqual({ resp: mat.respondidas, ac: mat.acertos, p: mat.percentual, n: mat.nivel.chave }, { resp: 3, ac: 2, p: 67, n: 'amarelo' });
  assert.equal(resumoPorArea(qs, r).find((a) => a.area === 'humanas').percentual, null);
  assert.deepEqual(resumoGeral(qs, r), { total: qs.length, respondidas: 4, acertos: 2, erradas: 2, percentual: 50 });
  assert.equal(nivelDoAcerto(70).chave, 'verde'); assert.equal(nivelDoAcerto(69).chave, 'amarelo'); assert.equal(nivelDoAcerto(50).chave, 'amarelo'); assert.equal(nivelDoAcerto(49).chave, 'vermelho'); assert.equal(nivelDoAcerto(null).chave, 'neutro');
  const rev = assuntosParaRevisar(qs, r);
  assert.deepEqual(rev.map((a) => a.assunto), ['Genética: herança recessiva', 'Média, moda e mediana']);
  assert.deepEqual(rev[1].habilidades, ['EM13MAT316']);
});
t('Quiz: cada pergunta treina uma habilidade da BNCC que existe e cabe na série (sem conteúdo de ano à frente)', () => {
  const { bancos } = dado('quiz');
  const codigosBncc = new Set(dado('bncc').habilidades.map((h) => h.c));
  assert.deepEqual(validarBancosDoQuiz(bancos, { codigosBncc }), []);
  assert.ok(bancos.every((b) => b.perguntas.every((q) => q.habilidade)), 'nenhuma pergunta sem habilidade');
  assert.deepEqual(anosDoCodigo('EF07MA18'), [7]); assert.deepEqual(anosDoCodigo('EF69LP03'), [6, 7, 8, 9]); assert.deepEqual(anosDoCodigo('EF35LP07'), [3, 4, 5]); assert.deepEqual(anosDoCodigo('EM13MAT302'), []);
  const b = bancos.find((x) => x.id === 'mat-7-b3');
  const trocar = (codigo) => [{ ...b, perguntas: b.perguntas.map((q, i) => (i === 0 ? { ...q, habilidade: codigo } : q)) }];
  assert.ok(validarBancosDoQuiz(trocar('EF09MA02')).some((e) => /ano à frente/.test(e)));
  assert.ok(validarBancosDoQuiz(trocar('EM13MAT302')).some((e) => /Ensino Médio/.test(e)));
  assert.ok(validarBancosDoQuiz(trocar('EF07CI07')).some((e) => /não é de Matemática/.test(e)));
  assert.ok(validarBancosDoQuiz(trocar('EF07MA99'), { codigosBncc }).some((e) => /não existe na BNCC/.test(e)));
  assert.ok(validarBancosDoQuiz(trocar('')).some((e) => /falta a habilidade/.test(e)));
  assert.deepEqual(habilidadesDoBanco(b), ['EF07MA18', 'EF07MA04']);
  assert.equal(bancoDoBimestre(bancos, { serie: '7º ano', componente: 'Geografia', bimestre: 2 }).id, 'geo-7-b2');
  assert.equal(bancoDoBimestre(bancos, { serie: '7º ano', componente: 'Arte', bimestre: 2 }), null);
});
t('Quiz de reforço: nota mais recente abaixo de 6,0 (alerta do mapa de calor) indica o quiz da matéria e do bimestre', () => {
  const { bancos } = dado('quiz');
  const linha = (materia, n1, n2, n3 = null) => ({ materia, n1, n2, n3, n4: null });
  assert.deepEqual(notaMaisRecente(linha('X', 7, 5.5), 2), { bimestre: 2, nota: 5.5 });
  assert.deepEqual(notaMaisRecente(linha('X', 7, 5.5, 4), 2), { bimestre: 2, nota: 5.5 }, 'o 3º bimestre ainda não foi lançado');
  assert.deepEqual(notaMaisRecente(linha('X', 4.5, null), 2), { bimestre: 1, nota: 4.5 });
  assert.equal(notaMaisRecente(linha('X', null, null), 2), null);
  const ravi = reforcosDoEstudante({ linhas: [linha('Matemática', 7.1, 7.9), linha('Língua Portuguesa', 6.3, 5.6), linha('Geografia', 4.9, 5.6), linha('Arte', 9, 4)], bancos, serie: '7º ano', bimestresLancados: 2 });
  assert.deepEqual(ravi.map((r) => [r.componente, r.banco.id, r.nivel.chave]), [['Língua Portuguesa', 'port-7-b2', 'amarelo'], ['Geografia', 'geo-7-b2', 'amarelo']], 'Arte com 4,0 não tem quiz: fica de fora');
  const vermelhoPrimeiro = reforcosDoEstudante({ linhas: [linha('Física', 6.4, 5.9), linha('Biologia', 6, 6), linha('Matemática', 7, 4.2)], bancos, serie: '1ª série EM', bimestresLancados: 2 });
  assert.deepEqual(vermelhoPrimeiro.map((r) => [r.banco.id, r.nivel.chave]), [['mat-1em-b2', 'vermelho'], ['fis-1em-b2', 'amarelo']], '6,0 é verde: Biologia não pede reforço');
  const feito = reforcosDoEstudante({ linhas: [linha('Física', 5.2, 5.9)], bancos, serie: '1ª série EM', bimestresLancados: 2, tentativas: [{ banco: 'fis-1em-b2', certas: 4, total: 5, quando: '2026-10-07' }] });
  assert.equal(feito[0].feito, true); assert.equal(feito[0].ultima.certas, 4);
});
t('Quiz da turma: acertos por habilidade pela última tentativa de cada estudante', () => {
  const bancos = [{ id: 'q1', serie: '7º ano', componente: 'Matemática', unidade: '3º bimestre', topico: 'T', perguntas: [{ habilidade: 'EF07MA18' }, { habilidade: 'EF07MA18' }, { habilidade: 'EF07MA04' }] }];
  const tent = [
    { estudanteId: 'a', banco: 'q1', quando: '2026-10-01', acertos: [false, false, false] },
    { estudanteId: 'a', banco: 'q1', quando: '2026-10-03', acertos: [true, true, false] },
    { estudanteId: 'b', banco: 'q1', quando: '2026-10-02', acertos: [true, false, true] },
    { estudanteId: 'c', banco: 'q1', quando: '2026-10-02', certas: 3, total: 3 }
  ];
  assert.equal(ultimasTentativas(tent).length, 3);
  const r = acertosPorHabilidade(bancos, tent, 10);
  const ma18 = r.find((h) => h.codigo === 'EF07MA18'); const ma04 = r.find((h) => h.codigo === 'EF07MA04');
  assert.deepEqual({ e: ma18.estudantes, resp: ma18.respostas, ac: ma18.acertos, p: ma18.percentual, n: ma18.nivel.chave, tot: ma18.totalDeEstudantes }, { e: 2, resp: 4, ac: 3, p: 75, n: 'verde', tot: 10 });
  assert.deepEqual({ p: ma04.percentual, n: ma04.nivel.chave, perg: ma04.perguntas }, { p: 50, n: 'amarelo', perg: 1 });
  assert.equal(acertosPorHabilidade(bancos, [], 10)[0].percentual, null);
  assert.deepEqual([...habilidadesNoPlano({ planos: [{ turmaId: 't', componente: 'Matemática', habilidades: ['EF07MA18'] }, { turmaId: 'x', componente: 'Matemática', habilidades: ['EF07MA01'] }], anuais: [{ turmaId: 't', componente: 'Matemática', aulas: [{ n: 1, habilidades: ['EF07MA04'] }] }], turmaId: 't', componente: 'Matemática' })].sort(), ['EF07MA04', 'EF07MA18']);
});
t('Quiz da turma: tentativas de demonstração (data/quiz-resultados.json) batem com o quiz e com as turmas', () => {
  const { tentativas } = dado('quiz-resultados');
  const { bancos } = dado('quiz');
  const diario = dado('professor').diario;
  assert.ok(tentativas.length > 20);
  for (const x of tentativas) {
    const b = bancos.find((y) => y.id === x.banco);
    assert.ok(b, `quiz ${x.banco} existe`);
    assert.equal(x.acertos.length, b.perguntas.length, `${x.estudanteId}: um acerto por pergunta`);
    assert.ok(diario[x.turmaId]?.some((a) => a.id === x.estudanteId), `${x.estudanteId} está na ${x.turmaId}`);
    assert.notEqual(x.estudanteId, 'a3', 'a estudante de demonstração faz o quiz de verdade');
  }
});
t('Banco ENEM: simulado com tempo (sorteio que se repete com a semente, correção e relógio)', () => {
  const { questoes } = dado('enem');
  assert.equal(SEGUNDOS_POR_QUESTAO, 200, '2º dia do ENEM: 5 horas para 90 questões');
  assert.equal(tempoDoSimulado(10), 2000);
  const a = montarSimulado(questoes, { area: 'matematica', quantidade: 5, semente: 42 });
  assert.equal(a.length, 5); assert.ok(a.every((id) => id.startsWith('mat-')));
  assert.deepEqual(montarSimulado(questoes, { area: 'matematica', quantidade: 5, semente: 42 }), a, 'mesma semente, mesmo simulado');
  assert.equal(montarSimulado(questoes, { area: 'humanas', quantidade: 50, semente: 1 }).length, 6, 'não passa do que existe');
  const todas = montarSimulado(questoes, { quantidade: 24, semente: 7 });
  assert.equal(new Set(todas).size, 24);
  assert.deepEqual([...new Set(todas.map((id) => id.slice(0, 3)))], ['lin', 'hum', 'nat', 'mat'], 'na ordem da prova');
  const porId = (id) => questoes.find((q) => q.id === id);
  const resp = { [a[0]]: porId(a[0]).correta, [a[1]]: porId(a[1]).correta, [a[2]]: (porId(a[2]).correta + 1) % 5 };
  const r = corrigirSimulado(questoes, a, resp);
  assert.deepEqual({ total: r.total, resp: r.respondidas, ac: r.acertos, er: r.erradas, br: r.emBranco, p: r.percentual }, { total: 5, resp: 3, ac: 2, er: 1, br: 2, p: 40 });
  assert.deepEqual(r.porArea, [{ area: 'matematica', nome: 'Matemática', total: 5, acertos: 2 }]);
  assert.equal(relogio(2000), '33:20'); assert.equal(relogio(65), '1:05'); assert.equal(relogio(4800), '1:20:00'); assert.equal(relogio(-3), '0:00');
  assert.equal(duracaoPorExtenso(2000), '33 min 20 s'); assert.equal(duracaoPorExtenso(3600), '1 h'); assert.equal(duracaoPorExtenso(200), '3 min 20 s');
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
});
console.log(`\n${n} grupos de testes passaram.`);
