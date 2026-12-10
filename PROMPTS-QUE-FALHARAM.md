# Prompts que falharam

SAGEF — Squad 6 · Pedidos ao Claude Code (IA usada para construir o sistema) cujo resultado precisou ser refeito. Os pedidos estão resumidos a partir dos commits. O texto exato fica na sessão ligada a cada commit (linha `Claude-Session`). Detalhes item a item em [`SINAIS-DE-IA.md`](SINAIS-DE-IA.md).

## Falha 1 — Interface com "cara de IA" (29/09/2026)

- **Pedido:** redesenhar a interface com um design system (paleta, tipografia, componentes, cores por perfil). Commits `c2b42c3`, `b438455`, `88716a2`.
- **O que saiu errado:** um visual genérico de template. Eram cinco cores de destaque ao mesmo tempo, uma por perfil. Os cartões de indicador eram iguais em todas as telas e tinham faixa colorida. Havia sombra em quase tudo (27 `box-shadow`), cantos grandes, selos em pílula e animação de entrada em toda página. Dados de tabela, como pedidos de matrícula e turmas, viraram cartões. Num sistema público, isso parecia template genérico e atrapalhava a leitura.
- **Ajuste:** primeiro, um pedido só de diagnóstico, sem mexer no código: levantar os sinais com o arquivo, a tela e a correção de cada um (`35ee541`, 18 itens visuais). Depois, um pedido de correção com regras objetivas em vez de adjetivos: uma cor primária e uma de apoio, raios de 3 a 6 px, sombra só em menu, janela e aviso, sem animação de entrada e tabelas no lugar de cartões (`968b0bf`, `5c5ede5`).
- **Validação:** as 20 páginas foram conferidas em 360, 768 e 1440 px, sem rolagem lateral e sem erro no console. Os fluxos de matrícula, diário, rematrícula, declaração e equivalência foram testados de novo. O script de contraste (`tools/verificar-contraste.mjs`) passou em todas as combinações. O antes e depois de cada tela está registrado (`d766194`).

## Falha 2 — Dados fictícios que pareciam inventados (29/09/2026)

- **Pedido:** gerar dados simulados para o protótipo (estudantes, diário, escolas, turmas, notas).
- **O que saiu errado:** os nomes do diário estavam em ordem alfabética perfeita pela inicial (Ana, Bruno, Carla, Davi, Emanuelly, Felipe…), e sobrenomes como "Santos" se repetiam três vezes na mesma família. As escolas tinham nomes de natureza (Rio Sergipe, Maré Alta, Coqueiral), em vez de nomes de pessoas, como as escolas estaduais costumam ter. Os números eram redondos demais: 80 aulas dadas para todos, notas só em múltiplos de 0,5 e salas de 40, 35 e 30 lugares.
- **Ajuste:** novo pedido com restrições explícitas: nomes brasileiros variados (compostos, sobrenomes menos comuns) em ordem real de diário, escolas com nomes de pessoas fictícias e municípios reais de Sergipe, e números irregulares (83 aulas, notas como 7,3 e 4,6, alunos com muitas faltas). O pedido também exigia **manter as mesmas chaves e a mesma estrutura dos JSON**, para não quebrar as telas (`592bf5a`).
- **Validação:** os itens D1 a D9 do levantamento foram conferidos um a um e marcados como resolvidos. As telas e os fluxos foram refeitos com os dados novos. Um aviso de "dados fictícios" foi posto no rodapé, porque um nome inventado pode coincidir com o de uma pessoa ou escola real. A nomenclatura das DREs ficou marcada para confirmação com a SEED.

## O que a equipe aprendeu

1. Adjetivos ("moderno", "vivo", "realista") geram o padrão mais comum do modelo. Funciona melhor pedir **critérios que dá para conferir** (quantas cores, quantos px, o que é proibido).
2. Antes de pedir uma correção, vale pedir **só o diagnóstico** e aprovar a lista. A IA fica restrita ao que foi aprovado.
3. Toda saída da IA passa por uma conferência que não depende dela: testes, script de contraste, telas em 3 larguras e revisão de uma pessoa da equipe.
