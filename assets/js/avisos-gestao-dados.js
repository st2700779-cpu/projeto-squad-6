// Avisos de pendência da direção com a confirmação de leitura: junta as pendências do PROFIN (calculadas e anotadas), os atos
// autorizativos e as confirmações guardadas (conjunto alterável "avisos-confirmacoes"). As regras ficam em dominio/avisos-gestao.js.
import { carregar, conjunto, salvar, dataDeReferencia, registrarAcao } from './dados.js';
import { sessao } from './auth.js';
import { profinComDeclaracoes } from './prestacao-dados.js';
import { pendenciasDaEscola } from './dominio/ficha-profin.js';
import { notasDaEscola } from './dominio/notas-profin.js';
import { situacaoAto } from './regras.js';
import { avisosDaDirecao, separarPorLeitura, confirmarLeitura, confirmacaoDe } from './dominio/avisos-gestao.js';

/**
 * Avisos da escola para a direção, separados entre os que aguardam confirmação e os já lidos.
 * @returns {Promise<{avisos: object[], aguardando: object[], lidos: object[], hoje: string}>}
 */
export async function avisosDaEscola(escolaId) {
  const [dados, notas, atos, confirmacoes, hoje] = await Promise.all([profinComDeclaracoes(), conjunto('profin-notas'), carregar('atos'), conjunto('avisos-confirmacoes'), dataDeReferencia()]);
  const pendencias = pendenciasDaEscola({ repasses: dados.repasses.filter((r) => r.escolaId === escolaId), declaracoes: dados.declaracoes.filter((d) => d.escolaId === escolaId), hoje });
  const avisos = avisosDaDirecao({ pendencias, notas: notasDaEscola(notas, escolaId, { soCompartilhadas: true }), atos: atos.filter((a) => a.escolaId === escolaId), situacaoAto, hoje });
  return { avisos, ...separarPorLeitura(avisos, confirmacoes, escolaId), hoje };
}

/** Confirma a leitura de um aviso pela pessoa logada (data de referência da demonstração + hora do relógio). */
export async function confirmarAviso(escolaId, aviso) {
  const [lista, hoje] = await Promise.all([conjunto('avisos-confirmacoes'), dataDeReferencia()]);
  const s = sessao();
  const quando = `${hoje}T${new Date().toTimeString().slice(0, 8)}`;
  await salvar('avisos-confirmacoes', confirmarLeitura(lista, { escolaId, chave: aviso.chave, titulo: aviso.titulo, login: s.login, nome: s.nome, papel: 'Direção', quando }));
  await registrarAcao(s.nome, 'Confirmou a leitura do aviso', aviso.titulo);
}

/** Quantos avisos aguardam a confirmação da direção (contador do menu). */
export async function contarAvisosAguardando(escolaId) {
  return (await avisosDaEscola(escolaId)).aguardando.length;
}

/** Para a equipe do PROFIN: função que diz se a direção de uma escola já leu o aviso (confirmação ou null). */
export async function leiturasDaDirecao() {
  const confirmacoes = await conjunto('avisos-confirmacoes');
  return (escolaId, chave) => confirmacaoDe(confirmacoes, escolaId, chave);
}
