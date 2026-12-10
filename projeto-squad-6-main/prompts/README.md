# Repositório de prompts (Prompt Ops)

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
