<<<<<<< HEAD
// Calendário letivo e avisos. As datas são as da rede mais as que a direção marcou para a comunidade (diretor/calendario.html).
// Serve ao aluno e ao responsável (o perfil vem de <body data-perfil>); o responsável também vê os avisos de reunião de pais.
import { iniciar, falhaDados, controleModoSimples, atualizarContadorDeAvisos } from '../app.js';
import { esc, vazio, etiqueta } from '../ui.js';
import { botaoOuvir } from '../acessibilidade.js';
import { estudantes, escolherEstudante } from '../dados.js';
=======
// Calendário letivo e avisos. Serve ao aluno e ao responsável (o perfil vem de <body data-perfil>); o responsável também vê os avisos de reunião de pais.
import { iniciar, falhaDados, controleModoSimples, atualizarContadorDeAvisos } from '../app.js';
import { esc, vazio, etiqueta } from '../ui.js';
import { botaoOuvir } from '../acessibilidade.js';
import { carregar, estudantes, escolherEstudante } from '../dados.js';
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
import { avisosVisiveis } from '../painel-dados.js';
import { seletorDeEstudante } from '../componentes/indicadores.js';
import { cartaoDeAviso, barraDeLeitura } from '../componentes/avisos.js';
import { lerLidos, marcarAvisos } from '../avisos-dados.js';
import { chaveDoAviso } from '../dominio/avisos.js';
<<<<<<< HEAD
import { calendarioDaEscola } from '../calendario-escolar-dados.js';
=======
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9

const perfil = document.body.dataset.perfil || 'aluno';
let listaAtual = [];
const main = await iniciar({ perfil, pagina: `${perfil}/calendario.html`, assistente: true, titulo: 'Calendário e avisos', estreito: true });
async function mostrar() {
  try {
    const { lista, atual: est } = await estudantes();
<<<<<<< HEAD
    const [cal, avisos, lidos] = await Promise.all([calendarioDaEscola(est.escolaId), avisosVisiveis({ perfil, est }), lerLidos()]);
=======
    const [cal, avisos, lidos] = await Promise.all([carregar('calendario'), avisosVisiveis({ perfil, est }), lerLidos()]);
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
    listaAtual = avisos;
    const doPublico = cal.filter((c) => !c.para || (perfil === 'professor' ? c.para === 'professores' : false));
    const falado = doPublico.map((c) => `${c.titulo}, ${c.data.replace(/\//g, ' de ')}`).join('. ');
    main.innerHTML = `
      <h1>Calendário letivo 2026</h1>
      ${perfil === 'responsavel' ? `${seletorDeEstudante(lista, est.id)}<div class="esp-b-3">${controleModoSimples()}</div>` : ''}
      ${doPublico.length ? `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><caption class="sr-only">Datas do calendário letivo</caption>
        <thead><tr><th scope="col">Data</th><th scope="col">Evento</th></tr></thead>
<<<<<<< HEAD
        <tbody>${doPublico.map((c) => `<tr><td class="sem-quebra-texto" data-rotulo="Data">${esc(c.data)}</td><td class="titulo-linha">${esc(c.titulo)}${c.tipo === 'reuniao' ? ` ${etiqueta('Reunião de pais', 'info')}` : ''}${c.origem === 'escola' ? ` ${etiqueta('Da escola', 'neutra')}` : ''}</td></tr>`).join('')}</tbody>
=======
        <tbody>${doPublico.map((c) => `<tr><td class="sem-quebra-texto" data-rotulo="Data">${esc(c.data)}</td><td class="titulo-linha">${esc(c.titulo)}${c.tipo === 'reuniao' ? ` ${etiqueta('Reunião de pais', 'info')}` : ''}</td></tr>`).join('')}</tbody>
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
      </table></div>
      <div class="linha-botoes">${botaoOuvir(falado, 'Ouvir as datas')}</div>` : vazio('Nenhuma data marcada', 'Provas, feriados e prazos aparecem aqui quando forem definidos.')}
      <h2 id="avisos">Avisos da escola</h2>
      ${barraDeLeitura(avisos, lidos)}
      ${avisos.length ? avisos.map((a) => cartaoDeAviso(a, lidos)).join(''): vazio('Nenhum aviso publicado', 'Os avisos da escola aparecem aqui.')}`;
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  } catch { falhaDados(main, mostrar); }
}
main.addEventListener('click', async (e) => {
  const lido = e.target.closest('[data-lido]');
  if (lido) { await marcarAvisos([lido.dataset.lido], lido.dataset.estado === 'novo'); await mostrar(); atualizarContadorDeAvisos(); main.querySelector(`[data-lido="${CSS.escape(lido.dataset.lido)}"]`)?.focus(); return; }
  if (e.target.closest('[data-todos-lidos]')) { await marcarAvisos(listaAtual.map(chaveDoAviso)); await mostrar(); atualizarContadorDeAvisos(); main.querySelector('.barra-leitura')?.focus(); return; }
  const b = e.target.closest('[data-estudante]');
  if (!b) return;
  escolherEstudante(b.dataset.estudante);
  mostrar().then(() => main.querySelector(`[data-estudante="${b.dataset.estudante}"]`)?.focus());
});
mostrar();
