// Calendário escolar organizado pela direção: datas da rede (SEED), datas da escola, dias letivos e conferências.
// Funções puras (sem DOM e sem dados guardados), testadas em tools/testar-cadastros.mjs.
// Datas sempre em ISO (AAAA-MM-DD). Dia letivo = dia de semana dentro de um bimestre, sem feriado nem dia sem aula,
// mais os sábados letivos marcados pela escola.

/** Mínimo de dias letivos por ano (LDB, Lei 9.394/1996, art. 24, I). */
export const MINIMO_DE_DIAS_LETIVOS = 200;

/** Tipos de data que a direção pode marcar. `semAula`: valor inicial da caixa "sem aula"; `fixo`: a caixa não muda. */
export const TIPOS = {
  prova: { rotulo: 'Prova ou avaliação', semAula: false, fixo: true },
  reuniao: { rotulo: 'Reunião de pais', semAula: false },
  conselho: { rotulo: 'Conselho de classe', semAula: false },
  planejamento: { rotulo: 'Planejamento pedagógico', semAula: true },
  evento: { rotulo: 'Evento da escola', semAula: false },
  sabado: { rotulo: 'Sábado letivo', semAula: false, fixo: true },
  recesso: { rotulo: 'Dia sem aula', semAula: true, fixo: true }
};

/** Rótulos das datas que vêm da rede (data/calendario-rede.json e data/calendario.json). */
export const TIPOS_DA_REDE = { feriado: 'Feriado', facultativo: 'Ponto facultativo', recesso: 'Recesso escolar', prova: 'Provas da rede', reuniao: 'Reunião', prazo: 'Prazo', evento: 'Data da rede', bimestre: 'Bimestre' };

export const VISIBILIDADES = { comunidade: 'Alunos, responsáveis e professores', equipe: 'Só a equipe da escola' };

/** Títulos prontos por tipo, para a direção não precisar digitar. */
export const SUGESTOES = {
  prova: ['Semana de provas do 4º bimestre', 'Recuperação do 4º bimestre', 'Simulado'],
  reuniao: ['Reunião de pais e mestres', 'Entrega de boletins'],
  conselho: ['Conselho de classe do 4º bimestre', 'Conselho de classe final'],
  planejamento: ['Planejamento pedagógico', 'Formação de professores'],
  evento: ['Feira de Ciências', 'Jogos internos', 'Aula de campo', 'Festa da família'],
  sabado: ['Sábado letivo'],
  recesso: ['Manutenção da escola', 'Dedetização da escola']
};

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const NOMES_DOS_MESES = MESES;
export const NOMES_DOS_DIAS = SEMANA;

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dt = (s) => new Date(`${s}T12:00:00Z`);
const paraISO = (d) => d.toISOString().slice(0, 10);
/** Data válida no formato AAAA-MM-DD (rejeita 31/02 e afins). */
export const dataValida = (s) => ISO.test(s || '') && paraISO(dt(s)) === s;
export const somarDias = (s, n) => { const d = dt(s); d.setUTCDate(d.getUTCDate() + n); return paraISO(d); };
/** 0 = domingo … 6 = sábado. */
export const diaDaSemana = (s) => dt(s).getUTCDay();
const dd = (s) => s.slice(8, 10);
const mm = (s) => s.slice(5, 7);
const aaaa = (s) => s.slice(0, 4);
export const dataCurtaBR = (s) => `${dd(s)}/${mm(s)}/${aaaa(s)}`;
/** "terça, 20 de outubro" */
export const dataPorExtensoLonga = (s) => `${SEMANA[diaDaSemana(s)]}, ${Number(dd(s))} de ${MESES[Number(mm(s)) - 1]}`;

/** Todos os dias de uma data (de `inicio` até `fim`, inclusive). */
export function diasDoEvento({ inicio, fim }) {
  const ultimo = fim || inicio;
  const dias = [];
  for (let s = inicio; s <= ultimo && dias.length < 400; s = somarDias(s, 1)) dias.push(s);
  return dias;
}

/** Texto da data no mesmo formato de data/calendario.json: "12/10/2026", "13 a 16/10/2026", "28/09 a 02/10/2026". */
export function dataDoEvento({ inicio, fim }) {
  if (!fim || fim === inicio) return dataCurtaBR(inicio);
  if (aaaa(inicio) !== aaaa(fim)) return `${dataCurtaBR(inicio)} a ${dataCurtaBR(fim)}`;
  if (mm(inicio) === mm(fim)) return `${dd(inicio)} a ${dd(fim)}/${mm(fim)}/${aaaa(fim)}`;
  return `${dd(inicio)}/${mm(inicio)} a ${dataCurtaBR(fim)}`;
}

/** "18h30" a partir de "18:30". */
export const horaBR = (h) => (h ? `${Number(h.slice(0, 2))}h${h.slice(3, 5) === '00' ? '' : h.slice(3, 5)}` : '');

/** Datas da rede que valem para a escola: as estaduais e nacionais, e as municipais só do município dela. */
export function datasDaRedeParaAEscola(rede, municipio) {
  return (rede || []).filter((r) => !r.municipio || r.municipio === municipio);
}

/** Bimestre (número) que contém o dia, ou null nos recessos e férias. */
export function bimestreDoDia(s, bimestres) {
  return bimestres.find((b) => b.inicio <= s && s <= b.fim)?.numero ?? null;
}

/** Situação de cada dia do ano: letivo ou não, e por quê. */
function situacaoDosDias({ bimestres, rede, escola }) {
  const semAula = new Map(); // dia -> motivo
  for (const r of rede) if (r.semAula) for (const d of diasDoEvento(r)) if (!semAula.has(d)) semAula.set(d, r.titulo);
  for (const e of escola) if (e.semAula) for (const d of diasDoEvento(e)) if (!semAula.has(d)) semAula.set(d, e.titulo);
  const sabados = new Set(escola.filter((e) => e.tipo === 'sabado').map((e) => e.inicio));
  return (d) => {
    const bim = bimestreDoDia(d, bimestres);
    if (!bim) return { letivo: false, motivo: d < bimestres[0].inicio || d > bimestres.at(-1).fim ? 'Fora do ano letivo' : 'Recesso escolar', bimestre: null };
    if (semAula.has(d)) return { letivo: false, motivo: semAula.get(d), bimestre: bim };
    const sem = diaDaSemana(d);
    if (sem === 0) return { letivo: false, motivo: 'Domingo', bimestre: bim };
    if (sem === 6) return sabados.has(d) ? { letivo: true, motivo: 'Sábado letivo', bimestre: bim } : { letivo: false, motivo: 'Sábado', bimestre: bim };
    return { letivo: true, motivo: '', bimestre: bim };
  };
}

/**
 * Conta os dias letivos do ano e de cada bimestre.
 * @param {{bimestres: Array<{numero:number,inicio:string,fim:string}>, rede: Array, escola: Array}} ctx
 *   `rede` já filtrada pelo município (datasDaRedeParaAEscola); `escola` = datas da escola.
 */
export function contarDiasLetivos({ bimestres, rede = [], escola = [] }) {
  const situacao = situacaoDosDias({ bimestres, rede, escola });
  const porBimestre = bimestres.map((b) => {
    let dias = 0, sabados = 0;
    for (const d of diasDoEvento(b)) { const s = situacao(d); if (s.letivo) { dias += 1; if (diaDaSemana(d) === 6) sabados += 1; } }
    return { numero: b.numero, inicio: b.inicio, fim: b.fim, dias, sabados };
  });
  const total = porBimestre.reduce((s, b) => s + b.dias, 0);
  return { total, porBimestre, minimo: MINIMO_DE_DIAS_LETIVOS, faltam: Math.max(0, MINIMO_DE_DIAS_LETIVOS - total), sobram: Math.max(0, total - MINIMO_DE_DIAS_LETIVOS) };
}

/** Situação de um dia (para o quadro do mês e para validar). */
export function situacaoDoDia(d, ctx) { return situacaoDosDias({ rede: [], escola: [], ...ctx })(d); }

/** Datas (da rede e da escola) que caem no dia. */
export function datasDoDia(d, { rede = [], escola = [] }) {
  return [...rede.map((r) => ({ ...r, origem: 'rede' })), ...escola.map((e) => ({ ...e, origem: 'escola' }))]
    .filter((x) => x.inicio <= d && d <= (x.fim || x.inicio));
}

/**
 * Quadro do mês, em semanas de domingo a sábado.
 * @returns {Array<Array<{dia:string, doMes:boolean, letivo:boolean, motivo:string, bimestre:number|null, datas:Array}>>}
 */
export function quadroDoMes(ano, mes, ctx) {
  const primeiro = `${ano}-${String(mes).padStart(2, '0')}-01`;
  let s = somarDias(primeiro, -diaDaSemana(primeiro));
  const situacao = situacaoDosDias({ rede: [], escola: [], ...ctx });
  const semanas = [];
  do {
    const semana = [];
    for (let i = 0; i < 7; i += 1) {
      semana.push({ dia: s, doMes: Number(mm(s)) === mes, ...situacao(s), datas: datasDoDia(s, ctx) });
      s = somarDias(s, 1);
    }
    semanas.push(semana);
  } while (Number(mm(s)) === mes);
  return semanas;
}

/** Tipos que precisam de alunos na escola: não podem cair em feriado, recesso ou domingo. */
const COM_ALUNOS = new Set(['prova', 'reuniao', 'evento', 'sabado']);
const SO_DIA_DE_SEMANA = new Set(['prova', 'conselho', 'planejamento', 'recesso']);

/**
 * Confere uma data antes de gravar.
 * @param {object} ev   {tipo, titulo, inicio, fim?, horario?, visibilidade, semAula, descricao?, id?}
 * @param {{bimestres:Array, rede:Array, escola:Array}} ctx  datas já gravadas da escola (para não repetir)
 * @returns {Object<string,string>} erro por campo (vazio = pode gravar)
 */
export function validarEvento(ev, { bimestres, rede = [], escola = [] }) {
  const erros = {};
  const tipo = TIPOS[ev.tipo];
  if (!tipo) erros.tipo = 'Escolha o tipo da data.';
  const titulo = String(ev.titulo || '').trim();
  if (titulo.length < 3) erros.titulo = 'Escreva o nome da data, com pelo menos 3 letras.';
  else if (titulo.length > 80) erros.titulo = 'Use até 80 letras no nome.';
  if (!dataValida(ev.inicio)) { erros.inicio = 'Informe a data.'; return erros; }
  const ano = aaaa(bimestres[0].inicio);
  if (aaaa(ev.inicio) !== ano) { erros.inicio = `Escolha uma data de ${ano}.`; return erros; }
  if (ev.fim) {
    if (!dataValida(ev.fim)) erros.fim = 'A data final não é válida.';
    else if (ev.fim < ev.inicio) erros.fim = 'A data final precisa ser igual ou depois da inicial.';
    else if (diasDoEvento(ev).length > 31) erros.fim = 'Use no máximo 31 dias. Para mais, marque em partes.';
    else if (ev.tipo === 'sabado') erros.fim = 'O sábado letivo é de um dia só.';
  }
  if (erros.fim || !tipo) return erros;
  const extremos = [...new Set([ev.inicio, ev.fim || ev.inicio])];
  const semAulaDaRede = (d) => rede.find((r) => r.semAula && r.inicio <= d && d <= (r.fim || r.inicio));
  const foraDasAulas = (d) => !bimestreDoDia(d, bimestres);
  for (const d of extremos) {
    const campo = d === ev.inicio ? 'inicio' : 'fim';
    const sem = diaDaSemana(d);
    const r = semAulaDaRede(d);
    if (ev.tipo === 'sabado') {
      if (sem !== 6) erros.inicio = `${dataCurtaBR(d)} é ${SEMANA[sem]}. O sábado letivo precisa cair num sábado.`;
      else if (r) erros.inicio = `${dataCurtaBR(d)} é ${r.titulo}. Escolha outro sábado.`;
      else if (foraDasAulas(d)) erros.inicio = 'Esse sábado está fora dos bimestres. Escolha um sábado do período de aulas.';
    } else if (SO_DIA_DE_SEMANA.has(ev.tipo) && (sem === 0 || sem === 6)) erros[campo] = `${dataCurtaBR(d)} cai num ${SEMANA[sem]}. Escolha um dia de segunda a sexta.`;
    else if (COM_ALUNOS.has(ev.tipo) && sem === 0) erros[campo] = `${dataCurtaBR(d)} cai num domingo. Escolha outro dia.`;
    else if (COM_ALUNOS.has(ev.tipo) && r) erros[campo] = `${dataCurtaBR(d)} é ${r.titulo}: não tem aula na rede. Escolha outro dia.`;
    else if (ev.tipo === 'prova' && foraDasAulas(d)) erros[campo] = `${dataCurtaBR(d)} está fora dos bimestres. A prova precisa cair no período de aulas.`;
  }
  if (!VISIBILIDADES[ev.visibilidade]) erros.visibilidade = 'Escolha quem vê esta data.';
  else if (ev.semAula && ev.visibilidade !== 'comunidade') erros.visibilidade = 'Dia sem aula precisa aparecer para alunos e responsáveis.';
  if (ev.horario && !/^([01]\d|2[0-3]):[0-5]\d$/.test(ev.horario)) erros.horario = 'Use o formato 18:30.';
  if (String(ev.descricao || '').length > 200) erros.descricao = 'Use até 200 letras na observação.';
  const repetida = escola.find((e) => e.id !== ev.id && e.tipo === ev.tipo && e.inicio === ev.inicio && e.titulo.trim().toLowerCase() === titulo.toLowerCase());
  if (repetida && !erros.titulo) erros.titulo = 'Essa data já está no calendário da escola.';
  if (ev.tipo === 'sabado' && !erros.inicio && escola.some((e) => e.id !== ev.id && e.tipo === 'sabado' && e.inicio === ev.inicio)) erros.inicio = 'Esse sábado letivo já está marcado.';
  return erros;
}

/** Monta a data como ela fica guardada (conjunto alterável `calendario-escola`). */
export function montarEvento(ev, { escolaId, id, por, quando, criado }) {
  const tipo = TIPOS[ev.tipo];
  const semAula = tipo.fixo ? tipo.semAula : Boolean(ev.semAula);
  const fim = ev.fim && ev.fim !== ev.inicio && ev.tipo !== 'sabado' ? ev.fim : undefined;
  const novo = {
    id, escolaId, tipo: ev.tipo, titulo: String(ev.titulo).trim(), inicio: ev.inicio,
    ...(fim ? { fim } : {}), ...(ev.horario ? { horario: ev.horario } : {}),
    visibilidade: semAula ? 'comunidade' : ev.visibilidade, semAula,
    ...(String(ev.descricao || '').trim() ? { descricao: String(ev.descricao).trim() } : {})
  };
  return criado ? { ...novo, criadoPor: criado.criadoPor, criadoEm: criado.criadoEm, alteradoPor: por, alteradoEm: quando } : { ...novo, criadoPor: por, criadoEm: quando };
}

/** Grava (inclui ou troca) uma data na lista da escola, sem mexer nas outras. */
export function gravarNaLista(lista, ev) {
  const i = lista.findIndex((e) => e.id === ev.id);
  return i < 0 ? [...lista, ev] : lista.map((e, k) => (k === i ? ev : e));
}

/** Sábados que ainda podem virar letivos (a partir de uma semana depois de `hoje`), dentro dos bimestres e sem feriado. */
export function sabadosSugeridos(n, { bimestres, rede = [], escola = [], hoje }) {
  const marcados = new Set(escola.filter((e) => e.tipo === 'sabado').map((e) => e.inicio));
  const ocupado = (d) => rede.concat(escola).some((x) => x.semAula && x.inicio <= d && d <= (x.fim || x.inicio));
  const saida = [];
  const umaSemana = somarDias(hoje, 7); // a família precisa de pelo menos uma semana de aviso
  let d = umaSemana > bimestres[0].inicio ? umaSemana : bimestres[0].inicio;
  d = somarDias(d, (6 - diaDaSemana(d) + 7) % 7);
  for (; d <= bimestres.at(-1).fim && saida.length < n; d = somarDias(d, 7)) {
    if (bimestreDoDia(d, bimestres) && !marcados.has(d) && !ocupado(d)) saida.push(d);
  }
  return saida;
}

/** Os bimestres que ainda importam hoje: os que não acabaram ou acabaram há até 15 dias. */
const bimestresEmAberto = (bimestres, hoje) => bimestres.filter((b) => b.fim >= somarDias(hoje, -15));
const temNaJanela = (lista, tipo, de, ate) => lista.some((x) => x.tipo === tipo && x.inicio <= ate && (x.fim || x.inicio) >= de);

/**
 * Pontos de atenção do calendário, do mais grave para o mais leve.
 * @returns {Array<{nivel:'erro'|'atencao'|'ok', texto:string, sugestoes?:string[]}>}
 */
export function pontosDeAtencao(ctx) {
  const { bimestres, rede = [], escola = [], hoje } = ctx;
  const pontos = [];
  const conta = contarDiasLetivos(ctx);
  if (conta.faltam) {
    const sugestoes = sabadosSugeridos(conta.faltam, ctx);
    pontos.push({ nivel: 'erro', texto: `O calendário tem ${conta.total} dias letivos. ${conta.faltam === 1 ? 'Falta 1 dia' : `Faltam ${conta.faltam} dias`} para os ${conta.minimo} que a LDB exige. Marque ${conta.faltam === 1 ? 'um sábado letivo' : `${conta.faltam} sábados letivos`} ou tire um dia sem aula.`, sugestoes });
  }
  const todas = [...rede, ...escola];
  for (const b of bimestresEmAberto(bimestres, hoje)) {
    if (!temNaJanela(todas, 'prova', b.inicio, b.fim)) pontos.push({ nivel: 'atencao', texto: `O ${b.numero}º bimestre ainda não tem data de prova.`, tipo: 'prova', bimestre: b.numero });
    if (!temNaJanela(todas, 'conselho', somarDias(b.fim, -10), somarDias(b.fim, 15))) pontos.push({ nivel: 'atencao', texto: `Falta marcar o conselho de classe do ${b.numero}º bimestre (o bimestre fecha em ${dataCurtaBR(b.fim)}).`, tipo: 'conselho', bimestre: b.numero });
    if (!temNaJanela(todas, 'reuniao', somarDias(b.fim, -10), somarDias(b.fim, 20))) pontos.push({ nivel: 'atencao', texto: `Falta marcar a reunião de pais do ${b.numero}º bimestre.`, tipo: 'reuniao', bimestre: b.numero });
  }
  if (!conta.faltam) pontos.push({ nivel: 'ok', texto: `${conta.total} dias letivos: o mínimo de ${conta.minimo} está garantido${conta.sobram ? ` (${conta.sobram} a mais)` : ''}.` });
  return pontos;
}

/**
 * Data da escola no formato que aluno, responsável e professor já leem (data/calendario.json).
 * Datas só da equipe saem com `para: 'professores'`, que a família não vê.
 */
export function paraOCalendarioPublico(ev) {
  const hora = ev.horario ? `, às ${horaBR(ev.horario)}` : '';
  const sem = ev.semAula ? ' (sem aula)' : '';
  const tipo = ev.tipo === 'prova' || ev.tipo === 'reuniao' ? ev.tipo : 'evento';
  return {
    data: dataDoEvento(ev), inicio: ev.inicio, ...(ev.fim ? { fim: ev.fim } : {}),
    titulo: `${ev.titulo}${sem}${hora}`, tipo,
    ...(ev.visibilidade === 'equipe' ? { para: 'professores' } : {}),
    origem: 'escola'
  };
}

/** Junta o calendário da rede (data/calendario.json) com as datas da escola, em ordem de data. */
export function calendarioComAEscola(rede, daEscola, escolaId) {
  const proprias = daEscola.filter((e) => e.escolaId === escolaId).map(paraOCalendarioPublico);
  return [...rede, ...proprias].sort((a, b) => a.inicio.localeCompare(b.inicio) || (a.origem === 'escola') - (b.origem === 'escola'));
}
