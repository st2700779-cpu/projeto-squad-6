# Rodada 3 — Plano e funcionalidades novas (29/09/2026)

- **Ferramenta:** Claude Code · Claude Sonnet 5.5
- **Texto exato dos pedidos:** sessão [session_01AMxm3ZRUzUwzY2yDgwBKFP](https://claude.ai/code/session_01AMxm3ZRUzUwzY2yDgwBKFP).
- **Pedidos:** 14 a 30, resumidos a partir dos commits. O plano (pedido 14) veio antes da implementação, em `PLANO-FUNCIONALIDADES.md`.

| # | Pedido (resumo pelo commit) | Resultado | Commits |
| --- | --- | --- | --- |
| 14 | Planejar as funcionalidades novas: acesso, matrícula inclusiva, documentos, gestão e diário offline | `PLANO-FUNCIONALIDADES.md` | `6529d0e` |
| 15 | Entrada com cinco acessos e login por perfil, com proteção das páginas | Login com mostrar senha, aviso de Caps Lock e sessão | `b7bfc0f` |
| 16 | Tour de primeiro acesso com leitura em voz alta | `data/tour.json` e botão "Como usar" | `57f74e2` |
| 17 | Tirar texto de enchimento e elementos repetidos | Textos e tour mais curtos | `201bb08` |
| 18 | Modo balcão e matrícula para continuar em outro aparelho | `escola/atendimento.html`; link e QR Code que retomam a matrícula no mesmo passo | `63fd738` |
| 19 | Navegação guiada por voz no portal da família | Árvore de decisão em `data/arvore-voz.json` | `24a03be` |
| 20 | Mapa de vagas para a família e para a rede | Mapa com OpenStreetMap | `38aa5ab` |
| 21 | Declaração com QR Code e página pública de verificação | `verificar.html` | `df404fa` |
| 22 | Linha do tempo da vida escolar e ficha do estudante | Linha do tempo com versão da matriz | `25f97ec` |
| 23 | Boletim falado semanal | Modelo de texto fixo com botão Ouvir | `0782272` |
| 24 | Carteirinha digital do estudante e app instalável (PWA) | `manifest.json`, `sw.js` | `f300f6e` |
| 25 | Painel de impacto dos atos por urgência | Faixas vencido, até 30 e até 90 dias | `de53dc1` |
| 26 | Mapa de falta de professores habilitados | Regra em `dominio/habilitacao.js` | `1140ee4` |
| 27 | Diário offline com fila e sincronização | Fila em IndexedDB | `9a9ad1c` |
| 28 | README com contas de demonstração, publicação, roteiro de 10 minutos e limitações; registrar no plano o que não foi testado | `README.md`, `PLANO-FUNCIONALIDADES.md` | `69cde50`, `a7eec16` |
| 29 | `iniciar-local.bat` para abrir o portal com um clique | `iniciar-local.bat` | `5eb792d` |
| 30 | Tirar das telas novas os textos que explicam a implementação e o ruído visual | Telas novas revisadas | `1ecd277` |
