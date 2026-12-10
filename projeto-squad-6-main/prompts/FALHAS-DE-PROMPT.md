# Exemplos de prompts que falharam

Portal Acadêmico · Squad 6 · entrega 1.5 do MVP “AI-Powered”. Os três casos vieram do desenvolvimento com Claude Code e estão registrados nos commits e documentos do repositório.

## 1. Design “mais parecido com o vídeo” saiu redondo e colorido demais

- **Prompt:** “deixe a ui mais semelhante ao video, lembre das animações também”
- **O que falhou:** A IA seguiu o vídeo e deixou a interface com cantos muito arredondados, várias cores e movimento em muitos elementos. A equipe respondeu: “os layouts estão muito redondos e coloridos, está tirando o profissionalismo da página”.
- **Ajuste:** Novo prompt: “deixe ela com uma cara mais séria”. Resultado: cantos menores, uma só cor de destaque, sem degradês nem faixas coloridas (`9e11e7f`). Depois a equipe pediu animações mais suaves e as bordas arredondadas de volta (`b60b6a4`): o ajuste foi feito em duas rodadas, não em uma.
- **Como validamos a saída:** Telas conferidas em 360, 768 e 1440 px; `node tools/verificar-contraste.mjs` nos quatro temas; revisão da equipe a cada rodada.

## 2. Dados fictícios com cara de “lista de exemplo”

- **Prompt:** (resumo do pedido; o texto original não foi guardado) gerar dados fictícios de escolas, estudantes, turmas e notas para o protótipo.
- **O que falhou:** Os dados saíram arrumados demais: nomes em ordem alfabética perfeita, notas só em múltiplos de 0,5, 80 aulas dadas para todos, capacidades redondas (`SINAIS-DE-IA.md`, itens D1, D4 e D5).
- **Ajuste:** Novo pedido: dados mais críveis **com a mesma estrutura e as mesmas chaves** dos arquivos. Nomes e escolas trocados, turmas de 37, 29 e 34 estudantes, 83 aulas dadas, notas com casas variadas (`592bf5a`).
- **Como validamos a saída:** Como as chaves não mudaram, as telas continuaram funcionando: 20 páginas abertas a 360, 768 e 1440 px, sem erro de console nem rolagem lateral, e script de contraste (seção 8 do `SINAIS-DE-IA.md`).

## 3. Botão “Lançar repasse” do PROFIN não lançava nada

- **Prompt:** “acrescente o que achar essencial” (depois de pedir uma leitura do sistema como usuário de cada perfil).
- **O que falhou:** O código novo parecia certo e passou nos testes de regras. Mas, no navegador, clicar em “Lançar repasse” redesenhava o painel antes do envio: o formulário usava o mesmo atributo `data-escola` dos botões da lista, e o clique era interceptado.
- **Ajuste:** A IA recebeu o resultado do teste de navegador e trocou o atributo para `data-escola-id`, limitando o clique da lista aos botões. O mesmo teste achou ids de campo repetidos entre formulários, também corrigidos (`ANALISE-POR-PERFIL.md`, tabela de erros).
- **Como validamos a saída:** Roteiro automatizado com Playwright preenchendo e enviando o formulário, mais os testes de regras de `tools/testar-cadastros.mjs`; depois, varredura de todas as telas sem erro.

**Assistente em produção:** a bateria de 30 perguntas com a IA real ainda não foi executada, então ainda não há falha dele para relatar. Quando rodar, os casos entram aqui (modelo no `prompts/CHANGELOG.md`).
