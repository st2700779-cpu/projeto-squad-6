# Repositório de prompts (Prompt Ops)

<<<<<<< HEAD
Dois tipos de prompt: o do **assistente** que roda dentro do portal e os **pedidos de desenvolvimento** feitos à IA para construir o portal.

- `assistente/v1.md`: prompt de sistema do assistente. O proxy o lê na publicação. Para mudar o comportamento, crie `v2.md`, aponte `worker/src/prompt.js` para ele e registre no `CHANGELOG.md`.
- `testes/perguntas-teste.json`: bateria de 30 perguntas com o resultado esperado.
- `testes/resultado-AAAA-MM-DD.json`: saídas geradas por `tools/testar-assistente.mjs`.
- `CHANGELOG.md`: histórico de versões do assistente com o commit de cada mudança (prompt, base, testes e código do proxy) e modelo para registrar prompts que falharam (EAP 3.2).
- `desenvolvimento/`: os 61 pedidos feitos à IA para construir o SAGEF, em 6 rodadas (24/09 a 09/12/2026), cada um com resultado e commits. Comece pelo [`desenvolvimento/README.md`](desenvolvimento/README.md).

A base de conhecimento fica em `data/base-conhecimento.json`, porque o front-end também a usa para as perguntas frequentes sem IA.

Documentação completa da integração: [`../INTEGRACOES-IA.md`](../INTEGRACOES-IA.md). Prompts que falharam: [`../PROMPTS-QUE-FALHARAM.md`](../PROMPTS-QUE-FALHARAM.md).
=======
Entrega 1.4: prompts versionados, com histórico que dá para verificar.

| Arquivo | Para quê |
| --- | --- |
| `assistente/v1.md` | Prompt de sistema do assistente. O proxy o lê na publicação. Para mudar o comportamento, crie `v2.md`, aponte `worker/src/prompt.js` para ele e registre no `CHANGELOG.md` |
| `testes/perguntas-teste.json` | Bateria de 30 perguntas com o resultado esperado |
| `testes/resultado-AAAA-MM-DD.json` | Saídas geradas por `tools/testar-assistente.mjs` (aparecem quando a bateria é executada com a IA real) |
| `CHANGELOG.md` | Histórico de versões do prompt e da base, com commit, motivo e resultado, e as regras para mudar um prompt |
| `FALHAS-DE-PROMPT.md` | Exemplos de prompts que falharam, como foram ajustados e como a saída foi validada (1 página) |

A base de conhecimento fica em `data/base-conhecimento.json`, porque o front-end também a usa para as perguntas frequentes sem IA. A explicação de como tudo funciona está em [`../DOCUMENTACAO-IA.md`](../DOCUMENTACAO-IA.md).

**Rastreabilidade:** o histórico completo está nos commits do GitHub (`git log --follow -- prompts/ data/base-conhecimento.json worker/src/prompt.js`) e a versão final atual (prompt v1 + base 1.3) está registrada no `CHANGELOG.md`, com o commit correspondente.
>>>>>>> a542c0dd4c35bc2bbd5872e0244115f5f63778a9
