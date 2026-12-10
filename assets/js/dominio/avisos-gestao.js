// Domínio: avisos de pendência para a direção da escola, com confirmação de leitura.
// O portal avisa a direção sempre que a escola tem algo para regularizar:
//  - PROFIN, calculado pelo portal: prestação atrasada ou perto do prazo, saldo parado, declaração devolvida, rascunho sem
//    enviar e valor glosado (as mesmas pendências da ficha do PROFIN, dominio/ficha-profin.js);
//  - Equipe do PROFIN: pendência anotada e compartilhada com a gestão (dominio/notas-profin.js);
//  - SEED, atos autorizativos: ato vencido ou perto de vencer (sem ato vigente a escola não abre turma nem matricula).
// A direção confirma a leitura de cada aviso. A confirmação guarda quem leu e quando (conjunto alterável
// "avisos-confirmacoes", data/avisos-confirmacoes.json), e a equipe do PROFIN vê no painel se a direção já leu.
// Cada aviso tem uma chave que não muda com o passar dos dias: "atrasada há 5 dias" e "atrasada há 6 dias" são o mesmo aviso.
// Quando a situação muda (a prestação que vencia passa a estar atrasada), é outro aviso e pede nova confirmação.
// Funções puras, testadas em tools/testar-cadastros.mjs.

export const ORIGENS = { profin: 'PROFIN · Prestação de contas', equipe: 'Equipe do PROFIN', atos: 'SEED · Atos autorizativos' };
export const ROTULOS_DA_GRAVIDADE = { erro: 'Urgente', atencao: 'Atenção', info: 'Para acompanhar' };
const PESO = { erro: 0, atencao: 1, info: 2 };
/** Pendências do PROFIN que viram aviso para a direção ("espera análise" é com o PROFIN, não com a escola). */
const TIPOS_PARA_A_DIRECAO = ['atrasada', 'a-vencer', 'saldo-parado', 'devolvida', 'rascunho', 'glosa'];
const ACOES = {
  atrasada: ['diretor/prestacao.html', 'Declarar os gastos'], 'a-vencer': ['diretor/prestacao.html', 'Declarar os gastos'],
  'saldo-parado': ['diretor/financeiro.html', 'Ver o financeiro'], devolvida: ['diretor/prestacao.html', 'Corrigir e reenviar'],
  rascunho: ['diretor/prestacao.html', 'Abrir o rascunho'], glosa: ['diretor/financeiro.html', 'Ver o que foi glosado'],
  nota: ['diretor/financeiro.html', 'Ver no financeiro'], ato: ['diretor/atos.html', 'Ver o ato']
};

/** Resumo curto e estável de um texto (para a chave de uma anotação, que não tem identificador próprio). */
export function resumoDoTexto(texto) {
  let h = 5381;
  for (const c of String(texto)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

/** A pendência calculada vira aviso para a direção? ("espera análise" fica com o PROFIN.) */
export const viraAvisoParaADirecao = (p) => TIPOS_PARA_A_DIRECAO.includes(p.tipo);
/** A anotação do PROFIN vira aviso para a direção: só pendência aberta e compartilhada com a gestão. */
export const notaViraAviso = (n) => n.tipo === 'pendencia' && n.aberta && n.compartilhada;

/** Chave de uma pendência do PROFIN calculada pelo portal: tipo, recurso e prazo (ou a declaração). */
export const chaveDePendencia = (p) => ['profin', p.tipo, p.categoria || '', p.declaracaoId || p.prazo || ''].join('|');
/** Chave de uma pendência anotada pelo PROFIN: a anotação não tem número, então vão a escola|recurso, a data e o texto. */
export const chaveDeNota = (n) => ['nota', n.chave, n.quando, resumoDoTexto(n.texto)].join('|');
/** Chave de um ato: o número e se o aviso é de ato vencido ou de ato perto de vencer. */
export const chaveDeAto = (ato, vencido) => ['ato', ato.numero, ato.validade, vencido ? 'vencido' : 'vence'].join('|');

const br = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');

/**
 * Avisos de pendência da escola para a direção, do mais grave ao menos grave.
 * @param {{pendencias: object[], notas?: object[], atos?: object[], situacaoAto: Function, hoje: string}} d
 *   pendencias: pendenciasDaEscola() da escola; notas: anotações do PROFIN já filtradas para a escola e só as compartilhadas
 *   (notasDaEscola(..., {soCompartilhadas: true})); atos: atos da escola; situacaoAto: a regra de dominio/matricula.js.
 * @returns {Array<{chave: string, gravidade: string, origem: string, titulo: string, texto: string, documentos: string[], acao: {pagina: string, rotulo: string}, desde: string}>}
 */
export function avisosDaDirecao({ pendencias = [], notas = [], atos = [], situacaoAto, hoje }) {
  const lista = [];
  for (const p of pendencias) {
    if (!viraAvisoParaADirecao(p)) continue;
    const [pagina, rotulo] = ACOES[p.tipo];
    lista.push({ chave: chaveDePendencia(p), gravidade: p.gravidade, origem: ORIGENS.profin, titulo: p.titulo, texto: p.detalhe, documentos: p.documentos || [], acao: { pagina, rotulo }, desde: hoje });
  }
  for (const n of notas) {
    if (!notaViraAviso(n)) continue;
    const [pagina, rotulo] = ACOES.nota;
    const onde = n.categoria && n.categoria !== 'Geral' ? ` · ${n.categoria}` : '';
    lista.push({ chave: chaveDeNota(n), gravidade: 'atencao', origem: ORIGENS.equipe, titulo: `Pendência anotada pelo PROFIN${onde}${n.nf ? ` (${n.nf})` : ''}`, texto: n.texto, documentos: [], acao: { pagina, rotulo }, desde: n.quando, por: n.por });
  }
  for (const ato of atos) {
    const s = situacaoAto(ato, hoje);
    if (s.tipo === 'ok') continue;
    const [pagina, rotulo] = ACOES.ato;
    const vencido = !s.vigente;
    lista.push({
      chave: chaveDeAto(ato, vencido), gravidade: vencido ? 'erro' : 'atencao', origem: ORIGENS.atos,
      titulo: vencido ? `Ato de ${ato.etapa} vencido` : `Ato de ${ato.etapa} ${s.texto.toLowerCase()}`,
      texto: vencido ? `${ato.numero} venceu em ${br(ato.validade)}. Sem ato vigente, a escola não abre turma nem recebe matrícula nessa etapa. Peça a renovação à SEED.`
        : `${ato.numero} vale até ${br(ato.validade)}. Peça a renovação à SEED antes do vencimento para não travar turmas e matrículas.`,
      documentos: [], acao: { pagina, rotulo }, desde: hoje
    });
  }
  return lista.sort((a, b) => PESO[a.gravidade] - PESO[b.gravidade]);
}

/** Confirmação de leitura de um aviso da escola, ou null. */
export const confirmacaoDe = (confirmacoes, escolaId, chave) => (confirmacoes || []).find((c) => c.escolaId === escolaId && c.chave === chave) || null;

/**
 * Registra que a direção leu o aviso. Devolve uma lista nova (a original não muda). Confirmar de novo não duplica nem troca a data.
 * @param {Array} confirmacoes lista atual
 * @param {{escolaId: string, chave: string, titulo: string, login: string, nome: string, papel?: string, quando: string}} c quando em AAAA-MM-DDTHH:MM:SS
 */
export function confirmarLeitura(confirmacoes, c) {
  const lista = confirmacoes || [];
  if (!c?.escolaId || !c?.chave || !c?.login || !c?.quando) throw new Error('Confirmação de leitura sem escola, aviso, usuário ou horário.');
  if (confirmacaoDe(lista, c.escolaId, c.chave)) return lista;
  return [{ escolaId: c.escolaId, chave: c.chave, titulo: c.titulo || '', login: c.login, nome: c.nome || c.login, papel: c.papel || 'Direção', quando: c.quando }, ...lista];
}

/** Separa os avisos entre os que aguardam a confirmação da direção e os já lidos (com quem leu e quando). */
export function separarPorLeitura(avisos, confirmacoes, escolaId) {
  const aguardando = [], lidos = [];
  for (const a of avisos) {
    const c = confirmacaoDe(confirmacoes, escolaId, a.chave);
    if (c) lidos.push({ ...a, confirmacao: c }); else aguardando.push(a);
  }
  lidos.sort((a, b) => String(b.confirmacao.quando).localeCompare(String(a.confirmacao.quando)));
  return { aguardando, lidos };
}

/** "07/10/2026 às 18:56" a partir de "2026-10-07T18:56:12". */
export function dataHoraDaLeitura(quando) {
  const [d, h = ''] = String(quando).split('T');
  return `${br(d)}${h ? ` às ${h.slice(0, 5)}` : ''}`;
}
/** Texto da confirmação para quem enviou o aviso (PROFIN) e para a própria direção. */
export const textoDaLeitura = (c) => `Leitura confirmada por ${c.nome} em ${dataHoraDaLeitura(c.quando)}`;
