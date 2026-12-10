# Rodada 4 — Checklist de prototipação e ciclos de visual (07/10/2026)

- **Ferramenta:** Claude Code · Claude Sonnet 5.5
- **Texto exato dos pedidos:** sessão [session_01AMxm3ZRUzUwzY2yDgwBKFP](https://claude.ai/code/session_01AMxm3ZRUzUwzY2yDgwBKFP).
- **Pedidos:** 31 a 41, resumidos a partir dos commits. Os pedidos 35 a 40 mostram o visual indo e voltando: "visual vivo", vídeo de referência, "tom mais sério" e animações de volta.

| # | Pedido (resumo pelo commit) | Resultado | Commits |
| --- | --- | --- | --- |
| 31 | Checklist de prototipação: perfis Responsável, Direção, Coordenação e PROFIN, e painel do aluno por faixa etária | Novos perfis e regras de painel, com testes em `tools/testar-painel.mjs` | `fd0dfb0` |
| 32 | Checklist do professor (mapa de calor, painel de hoje, observações rápidas), da direção e da coordenação | Mapa de calor, chips de observação com Alt+1 a Alt+6 | `7b6267a` |
| 33 | Checklist da secretaria (prazos em cor, central de solicitações, busca) e do PROFIN | Telas da secretaria e do PROFIN | `30afba8` |
| 34 | Regras transversais, documento de conferência e acabamento; rematrícula dos anos iniciais | `CHECKLIST-PROTOTIPACAO.md`, ajustes de acessibilidade | `8245e67`, `dad8516`, `8bb38d0` |
| 35 | "Visual vivo": cores mais chamativas, cantos arredondados, relevo nos cartões | Novo visual, contraste conferido nos quatro temas | `5e218ac`, `848f38b`, `ace565d` |
| 36 | Wireframes e fluxos de todas as telas | `wireframes/index.html` com 74 quadros | `51d0068` |
| 37 | Visual v2 (fonte nova, boas-vindas, cartão de login) e v3 (menu lateral escuro, grade de perfis) | Visual v2 e v3, `netlify.toml` | `9839ac9`, `ce00ad9` |
| 38 | Interface e animações inspiradas no vídeo de referência | Animações desligadas em "reduzir movimento" | `c55a31e`, `92ce0ee` |
| 39 | "Tom mais sério": cantos pouco arredondados, uma só cor de destaque, sem degradês nem movimentos decorativos | Feito por teago com o Claude | `9e11e7f`, `cf116e0` |
| 40 | Animações mais dinâmicas, bordas arredondadas de volta e login centralizado | Visual final do dia | `b60b6a4`, `ea15ef4` |
| 41 | Menu mobile enxuto, página de Configurações e wireframes atualizados | Wireframes com 81 quadros | `f7f732b`, `ac57435` |
