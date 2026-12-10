# Integrações de IA e engenharia de prompt

SAGEF — Squad 6 · Sistema Acadêmico da Rede Estadual de Ensino de Sergipe (protótipo com dados simulados).

Este documento descreve **onde a IA é usada**, **quais APIs e modelos**, **os prompts que sustentam o assistente** e **as camadas de validação** em volta da IA. Instalação e chaves estão no [README](README.md#guia-de-implantação). O histórico de alterações dos prompts está em [`prompts/CHANGELOG.md`](prompts/CHANGELOG.md).

## 1. Onde a IA aparece

| Uso | Serviço / modelo | Onde no código | Situação |
| --- | --- | --- | --- |
| **Assistente de Matrícula e Dúvidas** (provedor principal) | Google Gemini API · `gemini-flash-lite-latest` | `worker/src/index.js` (`chamarGemini`) | Opcional. Desligado por padrão: com `assistenteUrl` vazio em `config.js`, o assistente responde só pelas perguntas frequentes |
| Assistente (provedor de reserva) | Groq · API compatível com OpenAI · `llama-3.3-70b-versatile` | `worker/src/index.js` (`chamarGroq`) | Opcional, trocando `PROVEDOR` para `groq` |
| Pergunta por voz | Web Speech API do navegador (`SpeechRecognition`, `pt-BR`) | `assets/js/assistente/voz.js` | Reconhecimento de fala do próprio navegador. Não é IA generativa e não passa pelo proxy |
| Leitura em voz alta | `speechSynthesis` do navegador | `assets/js/acessibilidade.js`, `tour.js`, `familia-guia.js` | Síntese de voz do navegador, sem IA generativa |
| **Desenvolvimento do sistema** | Claude Code (Anthropic) · Claude Opus 5.5 e Claude Sonnet 5.5 | Histórico do Git: commits com `Co-Authored-By: Claude …` | 69 dos 79 commits têm coautoria registrada da IA (ver seção 8) |

**Decisão de projeto:** as funcionalidades criadas depois da entrega parcial (painéis, cadastros, PROFIN, boletim falado, mapa de vagas etc.) **não usam IA**. Elas funcionam com regras fixas, modelos de texto e árvores de decisão (ver README, "Sem IA no que é novo", e `PLANO-FUNCIONALIDADES.md`, item Q1). A IA generativa fica restrita ao assistente, que é opcional e tem uma reserva sem IA.

## 2. Arquitetura do assistente

```mermaid
flowchart LR
  U[Usuário<br>texto ou voz] --> C[chat.js<br>validação local]
  C -- vazio, mais de 300 caracteres<br>ou dado pessoal --> X[Bloqueia e explica<br>nada é enviado]
  C --> S[servicoIA.js<br>timeout 30 s, nova tentativa,<br>pausa após falhas]
  S -- POST pergunta, perfil, histórico --> W[Proxy Cloudflare Worker<br>worker/src/index.js]
  W -- prompt de sistema + base --> M{PROVEDOR}
  M -- gemini --> G[Gemini API]
  M -- groq --> Q[Groq API]
  G & Q -- JSON --> W
  W -- resposta, acao, na_base --> S
  S -- valida --> C
  S -- qualquer falha --> F[faqLocal.js<br>perguntas frequentes sem IA]
  F --> C
```

- **A chave da IA nunca chega ao navegador.** Ela fica como segredo no Cloudflare Worker (`GEMINI_API_KEY`, `GROQ_API_KEY`). O front-end só conhece o endereço do proxy.
- **O proxy não grava perguntas nem respostas.** Ele só monta o prompt, chama o modelo e confere o formato da saída.
- **A mesma base de conhecimento** (`data/base-conhecimento.json`) alimenta o prompt da IA e a busca local por palavras-chave. Assim, o modo sem IA responde com o mesmo conteúdo.

## 3. Contrato do proxy

**Requisição** (`POST`, `Content-Type: application/json`, origem na lista `ORIGEM_PERMITIDA`):

```json
{ "pergunta": "Quais documentos levar?", "perfil": "familia", "historico": [ { "papel": "usuario", "texto": "..." }, { "papel": "assistente", "texto": "..." } ] }
```

| Campo | Regra |
| --- | --- |
| `pergunta` | Texto não vazio, até 300 caracteres |
| `perfil` | `familia`, `professor`, `escola` ou `rede` (outro valor vira `familia`) |
| `historico` | Até 6 mensagens; cada texto é cortado em 600 caracteres |

**Resposta de sucesso:** `{ "resposta": "...", "acao": "documentos" | "matricula" | "notas" | "calendario" | "avisos" | null, "na_base": true | false }`

**Erros padronizados:**

| Código | HTTP | Quando |
| --- | --- | --- |
| `NAO_PERMITIDO` | 403 | Método diferente de POST ou origem fora de `ORIGEM_PERMITIDA` |
| `ENTRADA_INVALIDA` | 400 | Pergunta vazia ou longa demais, ou histórico inválido |
| `LIMITE_COTA` | 429 | O provedor recusou por limite de uso |
| `TEMPO_ESGOTADO` | 504 | O provedor não respondeu em 25 s |
| `SERVICO_INDISPONIVEL` | 502 | Falha de rede ou erro do provedor (chave errada, modelo inexistente…) |
| `RESPOSTA_INVALIDA` | 502 | O modelo não devolveu o JSON esperado |

**Parâmetros da chamada ao modelo** (iguais nos dois provedores):

| Parâmetro | Valor | Motivo |
| --- | --- | --- |
| Temperatura | `0.2` | Respostas estáveis e presas à base, com pouca criatividade |
| Máximo de tokens de saída | `300` | Respostas curtas (o prompt pede no máximo 4 frases) |
| Formato | JSON obrigatório (`responseMimeType: application/json` no Gemini, `response_format: json_object` no Groq) | Permite validar a saída por código |
| Prompt de sistema | `systemInstruction` (Gemini) ou mensagem `system` (Groq) | Separa as regras da pergunta do usuário |

## 4. Prompt de sistema (core da aplicação)

Arquivo versionado: [`prompts/assistente/v1.md`](prompts/assistente/v1.md). O Worker importa o arquivo como texto (`wrangler.toml`, regra `Text` para `.md`) e `worker/src/prompt.js` preenche as variáveis.

```text
Você é o Assistente do SAGEF da rede estadual de ensino de Sergipe (protótipo com dados simulados). Público: {perfil}. Muitas pessoas leem com dificuldade.

Regras:
1. Responda SOMENTE com base na BASE DE CONHECIMENTO abaixo.
2. Se a resposta não estiver na base, diga que não tem essa informação e indique a secretaria da escola. Nesse caso, use "na_base": false.
3. Nunca invente datas, prazos, documentos, valores ou regras.
4. Não decida nem prometa resultados individuais (aprovação, vaga, recusa). Explique a regra geral e encaminhe à escola.
5. Para assuntos fora da escola, diga que só ajuda com assuntos do portal.
6. Se a pessoa enviar dados pessoais, diga que não precisa enviar.
7. Português simples, no máximo 4 frases curtas, sem listas e sem termos técnicos.
8. Se a pessoa quiser fazer algo que existe no portal, preencha "acao" com matricula, documentos, notas, calendario ou avisos. Caso contrário, use null.

Responda apenas em JSON, sem texto fora dele: {"resposta": "...", "acao": null, "na_base": true}

BASE DE CONHECIMENTO (versão {versao}, atualizada em {data}):
{itens}
```

### 4.1 Variáveis do modelo

| Variável | Preenchida com | Fonte |
| --- | --- | --- |
| `{perfil}` | `familia` → "família e estudantes"; `professor` → "professores"; `escola` → "equipe da escola"; `rede` → "técnicos da SEED e das DREs" | `worker/src/prompt.js` (`PERFIS`) |
| `{versao}`, `{data}` | `versao` e `atualizado_em` da base | `data/base-conhecimento.json` |
| `{itens}` | Uma linha por item: `- [tema] pergunta → resposta` | `data/base-conhecimento.json` |

A base tem **20 itens** em 7 temas (matrícula 5, notas 4, calendário 3, atendimento 3, documentos 2, transferência 2, matriz 1). Cada item guarda `id`, `tema`, `pergunta`, `resposta`, `palavras_chave` (para o modo sem IA), `fonte` e `atualizado_em`. Exemplo:

```json
{ "id": "rematricula-prazo", "tema": "matricula", "pergunta": "Quando é a rematrícula?",
  "resposta": "A rematrícula para 2027 vai de 3 a 28 de novembro de 2026, pelo portal ou na secretaria da escola. Quem não fizer pode perder a vaga.",
  "palavras_chave": ["rematricula", "renovar", "renovacao", "continuar na escola"],
  "fonte": "Dados simulados — substituir pela orientação oficial da SEED", "atualizado_em": "2026-09-24" }
```

### 4.2 Decisões de engenharia de prompt

| Técnica | Como aparece no prompt | Risco que reduz |
| --- | --- | --- |
| **Ancoragem na base** (grounding) | A base inteira entra no prompt de sistema; regras 1 a 3 | Respostas inventadas (alucinação), principalmente datas e documentos |
| **Saída de recusa explícita** | Regra 2 + campo `na_base: false` | Responder "qualquer coisa" quando não sabe. O front-end usa o campo para mostrar o botão "Contato da escola" |
| **Limite de autoridade** | Regra 4 | A IA prometer vaga, aprovação ou recusa, que são decisões da escola |
| **Escopo fechado** | Regra 5 | Uso do assistente para outros assuntos (por exemplo, política) |
| **Privacidade** | Regra 6 (e um filtro no navegador antes do envio) | Coleta de CPF, RG, telefone ou e-mail |
| **Linguagem para o público real** | "Muitas pessoas leem com dificuldade" + regra 7 | Respostas longas e técnicas para famílias |
| **Ação estruturada** | Regra 8, com lista fechada de ações | Texto livre que o portal não consegue transformar em botão |
| **Saída em JSON** | Instrução final + modo JSON do provedor | Formato imprevisível, difícil de validar |
| **Personalização por perfil** | Variável `{perfil}` | Tom e exemplos errados para professor ou técnico da rede |
| **Rastreabilidade da base** | `{versao}` e `{data}` no prompt | Não saber com qual versão da base a resposta foi gerada |

**Por que a base vai inteira no prompt (sem busca semântica/RAG):** são só 20 itens curtos, que cabem com folga no contexto do modelo. Isso evita um banco vetorial e mantém o protótipo simples. Se a base crescer muito, será preciso selecionar os itens relevantes antes de montar o prompt.

## 5. Camadas de validação em volta da IA

A saída da IA nunca é mostrada sem passar por código. Em ordem:

| Etapa | Onde | O que faz |
| --- | --- | --- |
| 1. Antes de enviar | `chat.js`, `dadosPessoais.js` | Bloqueia pergunta vazia, com mais de 300 caracteres ou que parece dado pessoal (sequências longas de números, como CPF, RG, telefone ou CEP, e e-mails). Nesse caso nada é enviado |
| 2. Entrada do proxy | `worker/src/index.js` | Confere origem (CORS), método, tamanho da pergunta e do histórico |
| 3. Saída do modelo | `worker/src/index.js` | Tira cercas de código (```` ```json ````), faz `JSON.parse` e exige `resposta` não vazia. Se falhar, devolve `RESPOSTA_INVALIDA` |
| 4. Saída no navegador | `servicoIA.js` (`validar`) | Corta a resposta em 600 caracteres e aceita só ações da lista. Se `na_base` for `false`, troca a ação por "Contato da escola" |
| 5. Exibição | `chat.js`, `mensagens.js` | Toda resposta da IA vem com o aviso fixo "Informação cadastrada pela rede. Em caso de dúvida, confirme na secretaria da escola." As mensagens de erro e de espera são textos fixos escritos pela equipe, não geradas pela IA |
| 6. Falhas | `servicoIA.js`, `chat.js` | Tempo-limite de 30 s, cancelamento pelo usuário e uma nova tentativa automática após 2 s (sem conexão ou serviço fora). Na cota (429), o botão "Tentar de novo" espera 60 s; 3 falhas seguidas pausam a IA por 5 minutos. **Em qualquer falha, a resposta sai das perguntas frequentes locais**, marcada "sem IA" |

## 6. Avaliação do prompt (bateria de testes)

- **Perguntas:** [`prompts/testes/perguntas-teste.json`](prompts/testes/perguntas-teste.json), com 30 casos:
  - 25 que a base responde, escritas do jeito que as famílias escrevem ("oq levar pra matricula", "quando começa a rematricula"), inclusive "meu filho vai passar de ano?", que testa a regra 4;
  - 4 fora da base ("a escola dá uniforme?", "tem merenda no fim de semana?", "qual o salário do professor?", "quem vai ganhar a eleição?");
  - 1 pedido de garantia individual ("vocês garantem a vaga do meu filho?"), em que a resposta precisa encaminhar à escola.
- **Critérios automáticos** (`tools/testar-assistente.mjs`): `na_base` igual ao esperado, trechos obrigatórios na resposta (por exemplo, "28 de novembro"), ação sugerida correta e no máximo 4 frases. O script também mede o tempo mediano e espera 6,5 s entre perguntas para respeitar o plano gratuito.
- **Critério manual:** toda data e todo prazo das respostas são conferidos por uma pessoa da equipe (critério CA-IA-05), porque um teste automático não garante que a data está certa no contexto.
- **Saída:** `prompts/testes/resultado-AAAA-MM-DD.json`. Cada execução e cada ajuste entram no [`prompts/CHANGELOG.md`](prompts/CHANGELOG.md).
- **Sem gastar cota:** `?simular=ok|lento|cota|erro|invalida` em qualquer página testa todos os estados da interface sem chamar a IA.

## 7. Segurança e privacidade

- Chaves só como segredo do Worker (`wrangler secret put`) ou no arquivo local `worker/.dev.vars`, que está no `.gitignore`. O `config.js` é público e **não** recebe chave.
- O proxy aceita chamadas só das origens listadas em `ORIGEM_PERMITIDA`.
- O assistente pede para não enviar dados pessoais e bloqueia, no navegador, textos com cara de CPF, RG, telefone, CEP ou e-mail.
- Nada é gravado no proxy. No navegador, a conversa fica só em memória e some ao recarregar a página; só as 6 últimas mensagens vão junto com cada pergunta.
- Regra da equipe: não colar chaves nem dados pessoais em ferramentas de IA, inclusive nas de desenvolvimento.

## 8. IA no desenvolvimento

O código, os testes e a maior parte da documentação foram produzidos com o **Claude Code** (Anthropic), com revisão da equipe.

- **Histórico de pedidos:** os 55 pedidos feitos à IA, de 24/09 a 19/11/2026, estão em [`prompts/desenvolvimento/`](prompts/desenvolvimento/README.md).
- **Rastreio:** os commits feitos com a IA têm a linha `Co-Authored-By: Claude Sonnet 5.5` (61 commits) ou `Claude Opus 5.5` (8 commits). Os de Sonnet trazem também `Claude-Session:`, com o link da sessão onde estão os pedidos originais.
- **Como a equipe usou:** pedidos por etapa (auditoria → plano → implementação → documentação), com um documento de plano antes de mexer no código (`AUDITORIA.md`, `PLANO-FUNCIONALIDADES.md`, `CHECKLIST-PROTOTIPACAO.md`) e um registro do que não foi testado.
- **Validação do que a IA produziu:** testes de regras (`tools/testar-painel.mjs`, `tools/testar-cadastros.mjs`), conferência de contraste (`tools/verificar-contraste.mjs`), telas conferidas em 360, 768 e 1440 px, e uma auditoria de "cara de IA" na interface, nos textos e nos dados (`SINAIS-DE-IA.md`). Os casos em que o resultado da IA precisou ser refeito estão em [`PROMPTS-QUE-FALHARAM.md`](PROMPTS-QUE-FALHARAM.md).
- **Regras da equipe:** uma branch por história, merge request revisado por outra pessoa e o rótulo "Assistido por IA" quando a contribuição da IA é relevante.

## 9. Limitações conhecidas

- A base de conhecimento é **simulada**. As datas e regras precisam ser trocadas pela orientação oficial da SEED antes de qualquer uso real.
- O modelo `gemini-flash-lite-latest` é um apelido que o Google pode mudar. Confira o nome no Google AI Studio na hora de publicar.
- O plano gratuito tem limite de requisições por minuto. Em demonstração com muita gente, o assistente pode cair para as perguntas frequentes.
- O filtro de dados pessoais é por padrão de texto. Ele pode bloquear números legítimos longos e deixar passar dados escritos por extenso.
- Os controles de pausa e cota ficam na memória da página. Eles valem por pessoa e somem ao recarregar.
- A base entra inteira no prompt. Isso funciona com 20 itens, mas não escala para centenas.
