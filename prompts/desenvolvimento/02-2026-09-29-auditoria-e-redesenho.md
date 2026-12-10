# Rodada 2 — Auditoria, melhorias e redesenho (29/09/2026)

- **Ferramenta:** Claude Code · Claude Sonnet 5.5
- **Texto exato dos pedidos:** sessão [session_01AMxm3ZRUzUwzY2yDgwBKFP](https://claude.ai/code/session_01AMxm3ZRUzUwzY2yDgwBKFP), citada na linha `Claude-Session` dos commits.
- **Pedidos:** 8 a 13, resumidos a partir dos commits. Os pedidos 12 e 13 são a falha 1 e a falha 2 de [`PROMPTS-QUE-FALHARAM.md`](../../PROMPTS-QUE-FALHARAM.md).

| # | Pedido (resumo pelo commit) | Resultado | Commits |
| --- | --- | --- | --- |
| 8 | Fazer uma auditoria da Fase 0: mapa do sistema, problemas e plano de melhorias | `AUDITORIA.md` | `f0b7a03` |
| 9 | Executar as melhorias: regras separadas por domínio, turmas unificadas, interface padronizada, acessibilidade e documentação | `assets/js/dominio/`, janelas acessíveis, `MELHORIAS.md` | `75d7627`, `bdac36f`, `4bcaf90`, `d5a0398` |
| 10 | Redesenhar o visual: diagnóstico de UI/UX, design tokens, componentes, cabeçalho e menu institucionais, áreas de toque e contraste | `DIAGNOSTICO-UI.md`, `MELHORIAS-UI.md`, `tools/verificar-contraste.mjs` | `a754160`, `c2b42c3`, `b438455`, `88716a2`, `e50115b`, `a618c32`, `75cf059` |
| 11 | Criar atalhos `.bat` para abrir uma visão, rodar com Python e verificar o projeto | `iniciar-visao.bat`, `iniciar-python.bat`, `verificar.bat` | `1567d4a` |
| 12 | Levantar os sinais de interface "gerada por IA" (só o diagnóstico, sem mexer no código) | `SINAIS-DE-IA.md` com 18 sinais visuais, 11 de texto, 9 de dados e 6 detalhes que faltavam | `35ee541` |
| 13 | Corrigir esses sinais: visual sóbrio, tabelas no lugar de cartões, textos revisados e dados fictícios mais críveis, com as mesmas chaves dos JSON | Interface e dados corrigidos; antes e depois por tela na seção 8 do `SINAIS-DE-IA.md` | `968b0bf`, `5c5ede5`, `d1d28dc`, `592bf5a`, `d766194` |
