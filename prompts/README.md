# Repositório de prompts (Prompt Ops)

Dois tipos de prompt: o do **assistente** que roda dentro do portal e os **pedidos de desenvolvimento** feitos à IA para construir o portal.

- `assistente/v1.md`: prompt de sistema do assistente. O proxy o lê na publicação. Para mudar o comportamento, crie `v2.md`, aponte `worker/src/prompt.js` para ele e registre no `CHANGELOG.md`.
- `testes/perguntas-teste.json`: bateria de 32 perguntas com o resultado esperado.
- `testes/resultado-AAAA-MM-DD.json`: saídas geradas por `tools/testar-assistente.mjs`.
- `CHANGELOG.md`: histórico de versões do assistente com o commit de cada mudança (prompt, base, testes e código do proxy) e modelo para registrar prompts que falharam (EAP 3.2).
- `desenvolvimento/`: os 61 pedidos feitos à IA para construir o SAGEF, em 6 rodadas (24/09 a 09/12/2026), cada um com resultado e commits. Comece pelo [`desenvolvimento/README.md`](desenvolvimento/README.md).

A base de conhecimento fica em `data/base-conhecimento.json`, porque o front-end também a usa para as perguntas frequentes sem IA.

Documentação completa da integração: [`../INTEGRACOES-IA.md`](../INTEGRACOES-IA.md). Prompts que falharam: [`../PROMPTS-QUE-FALHARAM.md`](../PROMPTS-QUE-FALHARAM.md).

Resumo de uma página dos prompts que falharam: [`FALHAS-DE-PROMPT.md`](FALHAS-DE-PROMPT.md). Documentação das integrações de IA: [`../DOCUMENTACAO-IA.md`](../DOCUMENTACAO-IA.md).
