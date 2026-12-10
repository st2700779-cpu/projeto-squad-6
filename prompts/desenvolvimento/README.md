# Prompts de desenvolvimento

Pedidos feitos à IA para construir o SAGEF (até 03/12/2026, Portal Acadêmico): 61 pedidos em 6 rodadas, de 24/09 a 09/12/2026. O prompt do assistente que roda dentro do portal fica em [`../assistente/`](../assistente/).

| Rodada | Período | Ferramenta e modelo | Pedidos | Texto do pedido |
| --- | --- | --- | --- | --- |
| [1. Portal inicial](01-2026-09-24-portal-inicial.md) | 24/09/2026 | Claude Code · Claude Opus 5.5 | 1 a 7 | Resumo pelo commit |
| [2. Auditoria, melhorias e redesenho](02-2026-09-29-auditoria-e-redesenho.md) | 29/09/2026 | Claude Code · Claude Sonnet 5.5 | 8 a 13 | Resumo pelo commit |
| [3. Plano e funcionalidades novas](03-2026-09-29-funcionalidades.md) | 29/09/2026 | Claude Code · Claude Sonnet 5.5 | 14 a 30 | Resumo pelo commit |
| [4. Checklist de prototipação e ciclos de visual](04-2026-10-07-checklist-e-visual.md) | 07/10/2026 | Claude Code · Claude Sonnet 5.5 | 31 a 41 | Resumo pelo commit |
| [5. Nota da SEED, leitura por perfil e publicação](05-2026-10-15-nota-da-seed-e-publicacao.md) | 15/10 a 29/10/2026 | Claude Code · Claude Sonnet 5.5 | 42 a 45 | Resumo pelo commit |
| [6. Conversa no Claude: análise, documentação e alterações](06-2026-11-12-conversa-claude.md) | 12/11 a 09/12/2026 | Claude (app) | 46 a 61 | Texto exato |

## Como conferir cada pedido

- **Texto exato das rodadas 2 a 5:** sessão do Claude Code [session_01AMxm3ZRUzUwzY2yDgwBKFP](https://claude.ai/code/session_01AMxm3ZRUzUwzY2yDgwBKFP), aberta com a conta que fez o trabalho. O link aparece na linha `Claude-Session` de 61 commits.
- **Texto exato da rodada 1:** os commits de 24/09/2026 não têm link de sessão; estão no histórico do Claude da conta st2700779-cpu.
- **O que cada pedido mudou:** `git show <commit>`, com os commits listados em cada rodada.
- **Quais commits tiveram IA:** `git log --grep="Co-Authored-By: Claude" --oneline` (69 dos 79 commits até 12/11/2026: 61 com Claude Sonnet 5.5 e 8 com Claude Opus 5.5).

## Como registrar um pedido novo

1. Faça o pedido à IA e confira o resultado (testes, telas, revisão de alguém da equipe).
2. No commit, mantenha a linha `Co-Authored-By` e, se houver, `Claude-Session`.
3. Acrescente o pedido no arquivo da rodada atual (ou crie `07-AAAA-MM-DD-assunto.md`): número, data, texto do pedido, resultado e commits.
4. Se o resultado da IA precisou ser refeito, registre também em [`../../PROMPTS-QUE-FALHARAM.md`](../../PROMPTS-QUE-FALHARAM.md).
