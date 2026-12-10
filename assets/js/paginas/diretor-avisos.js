// Direção › Avisos e pendências: tudo o que a escola precisa regularizar, avisado à direção, com a confirmação de leitura.
// Vem do PROFIN (pendências calculadas pelo portal e as anotadas e compartilhadas pela equipe) e dos atos autorizativos.
// Ao confirmar a leitura, ficam guardados quem leu e quando; a equipe do PROFIN vê isso no painel e na ficha da escola.
// Quando a pendência é resolvida, o aviso sai da lista sozinho. Regras em dominio/avisos-gestao.js.
import { iniciar, falhaDados, link, atualizarContadorDeAvisos } from '../app.js';
import { sessao } from '../auth.js';
import { avisar, vazio, plural, icone, comEspera } from '../ui.js';
import { avisosDaEscola, confirmarAviso } from '../avisos-gestao-dados.js';
import { cartaoAvisoGestao, resumoDosAvisos } from '../componentes/avisos-gestao.js';

const main = await iniciar({ perfil: 'diretor', pagina: 'diretor/avisos.html', assistente: false });
const escolaId = sessao().escolaId;
let atual = null;

async function mostrar() {
  try {
    atual = await avisosDaEscola(escolaId);
    const { avisos, aguardando, lidos } = atual;
    main.innerHTML = `
      <div class="cabecalho-pagina"><h1>Avisos e pendências</h1></div>
      <p class="pagina-descricao">O portal avisa a direção sempre que a escola tem algo para regularizar: prestação de contas do PROFIN, declaração devolvida, pendência anotada pela equipe do PROFIN e ato autorizativo vencido. Confirme a leitura de cada aviso: o PROFIN e a SEED veem que a direção leu, com a data e a hora. Quando a pendência é resolvida, o aviso sai desta lista sozinho.</p>
      <p class="barra-leitura linha-botoes entre" role="status" tabindex="-1"><span>${resumoDosAvisos({ aguardando, lidos })}</span></p>
      ${!avisos.length ? vazio('Nenhuma pendência', 'A escola está em dia com o PROFIN e com os atos autorizativos.', 'ok') : ''}
      ${aguardando.length ? `<h2>Aguardando a sua confirmação <span class="texto-suave peso-normal texto-pequeno">${aguardando.length} ${plural(aguardando.length, 'aviso', 'avisos')}</span></h2>${aguardando.map((a) => cartaoAvisoGestao(a, { link })).join('')}` : ''}
      ${lidos.length ? `<h2>Leitura confirmada <span class="texto-suave peso-normal texto-pequeno">${lidos.length} ${plural(lidos.length, 'aviso', 'avisos')}, a pendência continua aberta até ser resolvida</span></h2>${lidos.map((a) => cartaoAvisoGestao(a, { link })).join('')}` : ''}
      <p class="contagem">${icone('info', 16)} Os avisos do PROFIN usam as mesmas regras da ficha financeira da escola. <a href="${link('diretor/financeiro.html')}">Ver o financeiro</a> · <a href="${link('diretor/atos.html')}">Ver os atos autorizativos</a></p>`;
  } catch { falhaDados(main, mostrar); }
}
main.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-confirmar-leitura]');
  if (!b || !atual) return;
  const aviso = atual.aguardando.find((a) => a.chave === b.dataset.confirmarLeitura);
  if (!aviso) return;
  try {
    await comEspera(b, () => confirmarAviso(escolaId, aviso));
    avisar(`Leitura confirmada: ${aviso.titulo}. O PROFIN já vê que a direção leu.`);
    await mostrar();
    atualizarContadorDeAvisos();
    main.querySelector('.barra-leitura')?.focus();
  } catch { avisar('Não foi possível confirmar a leitura. Confira a conexão e tente de novo.'); }
});
mostrar();
