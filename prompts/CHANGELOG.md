# Registro de alterações dos prompts e da base de conhecimento

Rastreabilidade do repositório de prompts (entrega 1.4). Cada mudança no prompt de sistema (`prompts/assistente/`), no montador do prompt (`worker/src/prompt.js`) ou na base de conhecimento (`data/base-conhecimento.json`) entra aqui, com data, autor, motivo e resultado da bateria de testes. O histórico completo e as diferenças linha a linha ficam nos commits do GitHub:

```bash
git log --follow --format='%h %ad %an %s' --date=short -- prompts/ data/base-conhecimento.json worker/src/prompt.js
git show <commit> -- prompts/ data/base-conhecimento.json     # o que mudou em cada commit
```

**Regras para mudar um prompt:** (1) nunca editar uma versão publicada: criar `prompts/assistente/v2.md` e apontar `worker/src/prompt.js` para ele; (2) mudar a base ou o prompt em commit próprio, com mensagem que diga o motivo; (3) subir `versao` e `atualizado_em` de `data/base-conhecimento.json` a cada mudança de conteúdo da base; (4) rodar a bateria (`node tools/testar-assistente.mjs`) e registrar o resultado aqui; (5) se um prompt falhar, registrar em [`FALHAS-DE-PROMPT.md`](FALHAS-DE-PROMPT.md).

## Versão final atual

**Prompt `v1`** (`prompts/assistente/v1.md`) · **base de conhecimento 1.3**, de 05/11/2026 (20 itens) · montador `worker/src/prompt.js`. Registrada no commit `cdca4cc` (03/12/2026); qualquer commit mais novo do `main` só muda esta versão se acrescentar uma linha ao histórico abaixo.

## Histórico

As versões 1.1 a 1.3 da base **foram numeradas depois**, a partir dos commits: na época a mudança foi feita sem subir o número. O prompt `v1.md` não mudou desde a criação.

| Data | Versão | Commit | Autor | O que mudou | Motivo | Resultado da bateria |
| --- | --- | --- | --- | --- | --- | --- |
| 24/09/2026 | prompt v1 · base 1.0 | `73f68fa` | Squad 6 | Versão inicial: prompt de sistema com 8 regras, base de 20 itens, proxy e bateria de 30 perguntas | Entrega parcial (Tópicos 2.1 e 4.2) | Não executada com IA real |
| 07/10/2026 | base 1.1 | `fd0dfb0` | Claude (Claude Code) | Item `provas-3-unidade`: provas do 3º bimestre de "13 a 17" para "13 a 16 de outubro de 2026" | No mesmo commit o calendário do portal (`data/calendario.json`) passou a "13 a 16/10"; a base foi alinhada para as duas fontes não divergirem | Não executada com IA real |
| 15/10/2026 | base 1.2 · `prompt.js` | `39e258e` | Claude (Claude Code) | Campo `fonte` dos 20 itens: "SEDUC" trocado por "SEED"; rótulo do perfil `rede` no montador do prompt | A equipe pediu a correção da sigla da secretaria em todo o sistema (nota "SEED não SEDUC") | Não executada com IA real |
| 05/11/2026 | base 1.3 | `190250e` | itsbiel-dev | Respostas de `matricula-como` e `documentos-matricula`: passam a citar o CPF do estudante, o comprovante e o NIS | Na mesma entrega a matrícula online passou a exigir o CPF do estudante e a ter lista de documentos (`assets/js/dominio/matricula-online.js`); a base acompanhou | Não executada com IA real |

**Sobre a coluna "Resultado":** a bateria só pode ser executada com o proxy publicado e uma chave de IA (ver `GUIA-DE-IMPLANTACAO.md`, passo 6). Ela ainda não foi rodada e registrada, e este arquivo não inventa resultado. Quando rodar, preencher uma linha nova com acertos, tempo mediano e as respostas que precisaram de ajuste.

## Modelo para registrar um prompt que falhou

- **Pergunta de teste:**
- **Resposta obtida:**
- **O que estava errado:** (inventou data, fugiu do tema, ficou longa demais…)
- **Ajuste feito no prompt ou na base:**
- **Resultado depois do ajuste:**
