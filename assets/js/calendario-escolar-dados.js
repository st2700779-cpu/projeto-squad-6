// Dados do calendário escolar: o que a rede define (data/calendario-rede.json, data/calendario.json e os bimestres de
// data/letivo.json) e o que cada escola marca (conjunto alterável `calendario-escola`, começa em data/calendario-escola.json).
// A direção organiza em diretor/calendario.html; aluno, responsável, professor e secretaria leem as datas já juntas.
// Regras em dominio/calendario-escolar.js.
import { carregar, conjunto, salvar, registrarAcao, letivo, dataDeReferencia } from './dados.js';
import { sessao } from './auth.js';
import { datasDaRedeParaAEscola, calendarioComAEscola, montarEvento, gravarNaLista } from './dominio/calendario-escolar.js';

/** Tudo o que a direção precisa para organizar o calendário da escola. */
export async function calendarioDaDirecao(escolaId) {
  const [lv, redeOficial, calendario, escolas, daEscola, hoje] = await Promise.all([
    letivo(), carregar('calendario-rede'), carregar('calendario'), carregar('escolas'), conjunto('calendario-escola'), dataDeReferencia()
  ]);
  const escola = escolas.find((e) => e.id === escolaId);
  // Os feriados já estão no calendário oficial; de data/calendario.json entram as outras datas da rede (provas, prazos, reuniões).
  const daRede = [...redeOficial.datas, ...calendario.filter((c) => c.tipo !== 'feriado')];
  const bimestres = lv.bimestres.map((b) => ({ ...b, tipo: 'bimestre' }));
  return {
    escola, hoje, ano: lv.ano, bimestres,
    rede: datasDaRedeParaAEscola(daRede, escola?.municipio),
    escolaDatas: daEscola.filter((e) => e.escolaId === escolaId),
    todasDaEscola: daEscola
  };
}

/** Inclui ou altera uma data da escola. Devolve a data gravada. */
export async function gravarDataDaEscola(escolaId, dados) {
  const lista = await conjunto('calendario-escola');
  const antiga = dados.id ? lista.find((e) => e.id === dados.id && e.escolaId === escolaId) : null;
  const agora = `${await dataDeReferencia()}T${new Date().toTimeString().slice(0, 8)}`;
  const quem = sessao()?.nome || 'Direção';
  const ev = montarEvento(dados, { escolaId, id: antiga?.id || `CAL-${escolaId}-${Date.now().toString(36)}`, por: quem, quando: agora, criado: antiga });
  await salvar('calendario-escola', gravarNaLista(lista, ev));
  await registrarAcao(quem, antiga ? 'Alterou data do calendário' : 'Marcou data no calendário', `${ev.titulo} (${ev.inicio})`);
  return ev;
}

/** Tira uma data da escola do calendário. */
export async function apagarDataDaEscola(escolaId, id) {
  const lista = await conjunto('calendario-escola');
  const ev = lista.find((e) => e.id === id && e.escolaId === escolaId);
  if (!ev) return;
  await salvar('calendario-escola', lista.filter((e) => e.id !== id));
  await registrarAcao(sessao()?.nome || 'Direção', 'Tirou data do calendário', `${ev.titulo} (${ev.inicio})`);
}

/**
 * Calendário que aluno, responsável, professor e secretaria veem: o da rede (data/calendario.json) mais as datas da escola.
 * Datas marcadas "só a equipe" saem com `para: 'professores'` e a família não vê.
 */
export async function calendarioDaEscola(escolaId) {
  const [rede, daEscola] = await Promise.all([carregar('calendario'), conjunto('calendario-escola')]);
  return calendarioComAEscola(rede, daEscola, escolaId);
}

/** Escola de quem está usando: secretaria e direção pela sessão; professor pelo cadastro. */
export async function escolaDoUsuario(perfil) {
  if (perfil !== 'professor') return sessao()?.escolaId;
  const [logado, professores] = await Promise.all([carregar('professor'), carregar('professores')]);
  return professores.find((p) => p.id === logado.professorId)?.escolaId;
}
