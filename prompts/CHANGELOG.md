# Registro de alterações dos prompts e da base de conhecimento

<<<<<<< HEAD
Cada mudança no prompt de sistema (`prompts/assistente/`), na base (`data/base-conhecimento.json`), na bateria de testes (`prompts/testes/`) ou no código que monta e valida o prompt (`worker/`, `assets/js/assistente/`) entra aqui, com data, autor, commit, motivo e resultado da bateria. Os pedidos feitos à IA para construir o portal estão em [`desenvolvimento/`](desenvolvimento/README.md).

**Como conferir qualquer linha:** `git show <commit>` mostra a mudança exata. Para ver o histórico completo de um arquivo:

```bash
git log --follow -p prompts/assistente/v1.md
git log -p data/base-conhecimento.json
git log --format="%h %ad %an %s" --date=short -- prompts worker data/base-conhecimento.json assets/js/assistente
```

> As linhas até 2026-11-05 foram reconstruídas do histórico do Git em 2026-11-19, porque a tabela só tinha a versão inicial. Quando o commit não explica o motivo, a coluna diz "não registrado".
>
> O commit `fc9a8a7` (29/10, "Commit Biel") é um envio do projeto inteiro com histórico próprio, unido ao principal no merge `66fc359` (05/11). Para estes arquivos, o conteúdo dele é igual ao de `39e258e`, então não aparece como mudança na tabela.

## 1. Versões em uso

| Item | Versão | Arquivo |
| --- | --- | --- |
| Prompt de sistema | **v1** (regras sem alterações desde a criação; em 2026-12-03 só o nome do sistema mudou) | `prompts/assistente/v1.md` |
| Base de conhecimento | **1.4** (22 itens, atualizada em 2026-12-03) | `data/base-conhecimento.json` |
| Bateria de testes | 32 perguntas | `prompts/testes/perguntas-teste.json` |
| Modelo | `gemini-flash-lite-latest` (principal) · `llama-3.3-70b-versatile` no Groq (reserva) | `worker/wrangler.toml` |

## 2. Prompt, base e testes

| Data | Versão | Autor | Commit | O que mudou | Motivo | Resultado da bateria |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-09-24 | prompt v1 · base 1.0 | st2700779-cpu, com Claude Opus 5.5 | `73f68fa` | Versão inicial: prompt de sistema v1 (8 regras e saída em JSON), base com perguntas, respostas e palavras-chave, bateria de 30 perguntas, proxy com Gemini e reserva no Groq | Entrega Parcial (Tópicos 2.1 e 4.2) | A executar |
| 2026-09-24 | base 1.0 (número não mudou) | st2700779-cpu, com Claude Opus 5.5 | `b228515` | Palavras-chave novas ("onde faco a matricula", "preciso levar", "o que levar"…) | Fazer o modo sem IA reconhecer as perguntas dos exemplos dos wireframes W1–W17 | Não executada |
| 2026-09-29 | base 1.0 (número não mudou) | Claude Sonnet 5.5 | `75d7627` | "Provas da 3ª unidade" virou "Provas do 3º bimestre"; notas "de cada unidade" viraram "de cada bimestre"; palavra-chave "bimestre" | Usar o mesmo termo do resto do sistema, que é organizado em bimestres | Não executada |
| 2026-10-07 | base 1.0 (número não mudou) | Claude Sonnet 5.5 | `fd0dfb0` | Provas do 3º bimestre: "13 a 17" virou "13 a 16 de outubro" | Igualar ao calendário do sistema (`data/calendario.json`) | Não executada. A pergunta 16 da bateria continuou esperando "17 de outubro" (corrigido em 2026-11-19) |
| 2026-10-15 | base 1.0 (número não mudou) | Claude Sonnet 5.5 | `39e258e` | "SEDUC" virou "SEED" no perfil `rede` do prompt (`worker/src/prompt.js`) e na fonte dos 20 itens | Nota da SEED: usar a sigla oficial | Não executada |
| 2026-11-05 | base 1.0 (número não mudou) | itsbiel-dev | `190250e` | Resposta de matrícula passou a citar o CPF do estudante, o comprovante e o "Acompanhar pedido"; resposta de documentos ganhou NIS, vacinação até 12 anos e guia de transferência | Não registrado no commit ("DIA 05/11") | Não executada |
| 2026-11-19 | base **1.1** | Squad 6 | este commit | Versão da base de 1.0 para 1.1 e data para 2026-11-05; pergunta 16 da bateria passou a esperar "16 de outubro"; `sw.js` regenerado | A base mudou 4 vezes sem trocar o número; a bateria estava desatualizada em relação à base | A executar |
| 2026-11-23 | base **1.2** | Squad 6, com Claude Opus 5.5 | este commit | Item novo `banco-enem` ("Onde treino para o ENEM?", tema `estudos`) e pergunta 31 na bateria | A tela Banco ENEM do aluno do Ensino Médio foi criada; o assistente precisa saber indicar onde ela fica | A executar |
| 2026-11-26 | base **1.3** | Squad 6, com Claude Opus 5.5 | este commit | Item novo `quiz-reforco` ("Por que apareceu um quiz de reforço?") e pergunta 32 na bateria | O portal passou a indicar o quiz de reforço quando a nota cai no mapa de calor | A executar |
| 2026-12-03 | prompt v1 · base **1.4** | Squad 6, com Claude Opus 5.5 | este commit | "Portal Acadêmico" virou "SAGEF" na primeira frase do prompt e na fonte de 2 itens da base (`banco-enem`, `quiz-reforco`) | O sistema passou a se chamar SAGEF (Sistema de Acompanhamento da Gestão Escolar e Financeira) | Não executada. Só o nome mudou; regras e respostas são as mesmas |

## 3. Código que monta e valida o prompt

| Data | Autor | Commit | O que mudou |
| --- | --- | --- | --- |
| 2026-09-24 | st2700779-cpu, com Claude Opus 5.5 | `73f68fa` | Proxy (`worker/src/index.js`): CORS, limites de entrada, temperatura 0,2, 300 tokens, saída JSON e erros padronizados. Navegador (`servicoIA.js`): tempo-limite, pausa após 3 falhas e reserva sem IA |
| 2026-09-24 | st2700779-cpu, com Claude Opus 5.5 | `b228515` | Resposta fora da base (`na_base: false`) passou a mostrar o botão "Contato da escola" (W10); perguntas de continuação por ação (W9) |
| 2026-09-29 | Claude Sonnet 5.5 | `75d7627` | Perguntas sugeridas usam "3º bimestre" |
| 2026-09-29 | Claude Sonnet 5.5 | `e50115b` | Aviso de espera máxima ("Se não houver resposta em 30 segundos…") e botão do assistente recolhido |
| 2026-09-29 | Claude Sonnet 5.5 | `b7bfc0f` | Botões de ação do assistente apontam para as telas do aluno, depois do login por perfil |
| 2026-09-29 | Claude Sonnet 5.5 | `201bb08` | Saudação sem "Olá!" e mais direta |
| 2026-10-15 | Claude Sonnet 5.5 | `39e258e` | Perfil `rede` no prompt: "técnicos da SEED e das DREs" |

## 4. Prompts de desenvolvimento (IA usada para construir o sistema)

Os 57 pedidos feitos à IA para construir o portal ficam em [`desenvolvimento/`](desenvolvimento/README.md), um arquivo por rodada, cada pedido com resultado e commits. Os pedidos ao Claude Code ficam ligados aos commits pelas linhas `Co-Authored-By: Claude …` e `Claude-Session` (61 commits com Claude Sonnet 5.5; outros 8 com Claude Opus 5.5, sem link de sessão).

| Rodada | Período | Pedidos | Destaque para o assistente e os prompts |
| --- | --- | --- | --- |
| [1. Portal inicial](desenvolvimento/01-2026-09-24-portal-inicial.md) | 24/09/2026 | 1 a 7 | Criou o prompt v1, a base, a bateria e o proxy (`73f68fa`) |
| [2. Auditoria, melhorias e redesenho](desenvolvimento/02-2026-09-29-auditoria-e-redesenho.md) | 29/09/2026 | 8 a 13 | Pedidos 12 e 13 = falhas 1 e 2 de [`PROMPTS-QUE-FALHARAM.md`](../PROMPTS-QUE-FALHARAM.md) |
| [3. Plano e funcionalidades novas](desenvolvimento/03-2026-09-29-funcionalidades.md) | 29/09/2026 | 14 a 30 | Funcionalidades novas sem IA |
| [4. Checklist de prototipação e ciclos de visual](desenvolvimento/04-2026-10-07-checklist-e-visual.md) | 07/10/2026 | 31 a 41 | "Visual vivo" → "tom mais sério" → animações de volta |
| [5. Nota da SEED, leitura por perfil e publicação](desenvolvimento/05-2026-10-15-nota-da-seed-e-publicacao.md) | 15/10 a 29/10/2026 | 42 a 45 | "SEDUC" → "SEED" no prompt do assistente (`39e258e`) |
| [6. Conversa no Claude](desenvolvimento/06-2026-11-12-conversa-claude.md) | 12/11 a 09/12/2026 | 46 a 61 | Texto exato dos pedidos; documentação do MVP, alterações de 19/11, 23/11 (base 1.2, Banco ENEM) e 26/11 (base 1.3, quiz de reforço) |

## 5. Pendências

- Rodar a bateria com a IA real (`node tools/testar-assistente.mjs …`), salvar o `resultado-AAAA-MM-DD.json` em `prompts/testes/` e preencher a coluna "Resultado da bateria".
- A cada mudança na base, subir a versão (1.1 → 1.2…), atualizar `atualizado_em` e conferir se alguma pergunta da bateria depende do trecho alterado.
- Se o prompt mudar, criar `prompts/assistente/v2.md` (sem apagar a v1), apontar `worker/src/prompt.js` para ele e registrar aqui.

## Modelo para registrar um prompt que falhou (EAP 3.2)

- **Pergunta de teste:**
- **Resposta obtida:**
- **O que estava errado:** (inventou data, fugiu do tema, ficou longa demais…)
- **Ajuste feito no prompt ou na base:**
- **Resultado depois do ajuste:**
=======
Rastreabilidade do repositório de prompts (entrega 1.4). Cada mudança no prompt de sistema (`prompts/assistente/`), no montador do prompt (`worker/src/prompt.js`) ou na base de conhecimento (`data/base-conhecimento.json`) entra aqui, com data, autor, motivo e resultado da bateria de testes. O histórico completo e as diferenças linha a linha ficam nos commits do GitHub:

```bash
git log --follow --format='%h %ad %an %s' --date=short -- prompts/ data/base-conhecimento.json worker/src/prompt.js
git show <commit> -- prompts/ data/base-conhecimento.json     # o que mudou em cada commit
```

Regras para mudar um prompt: (1) nunca editar uma versão publicada: criar `prompts/assistente/v2.md` e apontar `worker/src/prompt.js` para ele; (2) mudar a base ou o prompt em commit próprio, com mensagem que diga o motivo; (3) subir `versao` e `atualizado_em` de `data/base-conhecimento.json` a cada mudança de conteúdo da base; (4) rodar a bateria (`node tools/testar-assistente.mjs`) e registrar o resultado aqui; (5) se um prompt falhar, registrar em [`FALHAS-DE-PROMPT.md`](FALHAS-DE-PROMPT.md).

## Versão final atual

Prompt `v1` (`prompts/assistente/v1.md`) · base de conhecimento 1.3, de 05/11/2026 (20 itens) · montador `worker/src/prompt.js`. Registrada no commit `cdca4cc` (03/12/2026); qualquer commit mais novo do `main` só muda esta versão se acrescentar uma linha ao histórico abaixo.

## Histórico

As versões 1.1 a 1.3 da base foram numeradas depois, a partir dos commits: na época a mudança foi feita sem subir o número. O prompt `v1.md` não mudou desde a criação.

| Data | Versão | Commit | Autor | O que mudou | Motivo | Resultado da bateria |
| --- | --- | --- | --- | --- | --- | --- |
| 24/09/2026 | prompt v1 · base 1.0 | `73f68fa` | Squad 6 | Versão inicial: prompt de sistema com 8 regras, base de 20 itens, proxy e bateria de 30 perguntas | Entrega parcial (Tópicos 2.1 e 4.2) | Não executada com IA real |
| 07/10/2026 | base 1.1 | `fd0dfb0` | Claude (Claude Code) | Item `provas-3-unidade`: provas do 3º bimestre de "13 a 17" para "13 a 16 de outubro de 2026" | No mesmo commit o calendário do portal (`data/calendario.json`) passou a "13 a 16/10"; a base foi alinhada para as duas fontes não divergirem | Não executada com IA real |
| 15/10/2026 | base 1.2 · `prompt.js` | `39e258e` | Claude (Claude Code) | Campo `fonte` dos 20 itens: "SEDUC" trocado por "SEED"; rótulo do perfil `rede` no montador do prompt | A equipe pediu a correção da sigla da secretaria em todo o sistema (nota "SEED não SEDUC") | Não executada com IA real |
| 05/11/2026 | base 1.3 | `190250e` | itsbiel-dev | Respostas de `matricula-como` e `documentos-matricula`: passam a citar o CPF do estudante, o comprovante e o NIS | Na mesma entrega a matrícula online passou a exigir o CPF do estudante e a ter lista de documentos (`assets/js/dominio/matricula-online.js`); a base acompanhou | Não executada com IA real |

Sobre a coluna "Resultado": a bateria só pode ser executada com o proxy publicado e uma chave de IA (ver `GUIA-DE-IMPLANTACAO.md`, passo 6). Ela ainda não foi rodada e registrada, e este arquivo não inventa resultado. Quando rodar, preencher uma linha nova com acertos, tempo mediano e as respostas que precisaram de ajuste.

## Modelo para registrar um prompt que falhou

- Pergunta de teste:
- Resposta obtida:
- O que estava errado: (inventou data, fugiu do tema, ficou longa demais…)
- Ajuste feito no prompt ou na base:
- Resultado depois do ajuste:
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
