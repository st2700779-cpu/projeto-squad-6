# Documentação das integrações de IA e engenharia de prompt

Entrega 1.2 do MVP "AI-Powered". Este documento diz **quais APIs de IA o projeto usa, para quê, com quais prompts, que proteções existem em volta delas e como isso é testado**. Para recriar o ambiente (chaves e variáveis), veja o [`GUIA-DE-IMPLANTACAO.md`](GUIA-DE-IMPLANTACAO.md). Para o histórico dos prompts, o [`prompts/CHANGELOG.md`](prompts/CHANGELOG.md). Para os prompts que falharam, o [`prompts/FALHAS-DE-PROMPT.md`](prompts/FALHAS-DE-PROMPT.md).

## 1. Onde a IA entra (e onde não entra)

| Parte | Usa IA? | Como funciona |
| --- | --- | --- |
| **Assistente de Matrícula e Dúvidas** (botão "Tirar dúvida", por texto e voz) | **Sim, opcional** | Pergunta → proxy → API de IA → resposta curta em JSON. Sem proxy configurado, responde pelas perguntas frequentes (sem IA) |
| Painéis, semáforos, relatórios, boletim falado, rascunho do relatório do PROFIN, prazos, alertas | **Não** | Regras fixas em `assets/js/dominio/` e modelos de texto. É uma decisão do projeto: número e prazo não podem ser "criados" por um modelo |
| Desenvolvimento do código | Sim, como ferramenta da equipe | Claude Code (Anthropic) escreveu e revisou boa parte do código; tudo passou por testes e conferência (seção 7) |

## 2. APIs de IA usadas em produção

| Provedor | Papel | Endpoint | Modelo (em `worker/wrangler.toml`) | Chave |
| --- | --- | --- | --- | --- |
| **Google Gemini** (AI Studio) | Principal | `POST https://generativelanguage.googleapis.com/v1beta/models/{MODELO}:generateContent` | `gemini-flash-lite-latest` (variável `MODELO`) | segredo `GEMINI_API_KEY` |
| **Groq** | Reserva (troca por `PROVEDOR = "groq"`) | `POST https://api.groq.com/openai/v1/chat/completions` | `llama-3.3-70b-versatile` (variável `MODELO_GROQ`) | segredo `GROQ_API_KEY` |

Parâmetros iguais nos dois, definidos em `worker/src/index.js`: `temperature 0.2` (respostas estáveis, quase sem variação), no máximo `300` tokens de saída (resposta curta de propósito) e **saída forçada em JSON** (`responseMimeType: application/json` no Gemini; `response_format: json_object` no Groq). Tempo limite de 25 s por chamada.

As chaves **nunca** vão para o front-end nem para o repositório: ficam como segredos do proxy (`npx wrangler secret put`) e, no computador, em `worker/.dev.vars`, que está no `.gitignore`. O `config.js` do site traz só o endereço público do proxy.

## 3. Como a pergunta chega à IA

```
Pessoa digita ou fala ──► filtro de dados pessoais (navegador)
        │ (CPF, RG, telefone, CEP, e-mail → não envia)
        ▼
assets/js/assistente/servicoIA.js ── POST { pergunta, perfil, historico (últimas 6 trocas) }
        ▼
Proxy (Cloudflare Worker, worker/src/index.js)
  1. confere a origem (ORIGEM_PERMITIDA) e o tamanho (pergunta ≤ 300 letras)
  2. monta o prompt de sistema (worker/src/prompt.js): prompts/assistente/v1.md + base de conhecimento
  3. chama Gemini (ou Groq) com o prompt de sistema, o histórico e a pergunta
  4. valida o JSON devolvido ({resposta, acao, na_base}); se vier inválido, responde RESPOSTA_INVALIDA
        ▼
Navegador valida de novo (resposta ≤ 600 letras, ação só da lista) e mostra a resposta com o botão Ouvir
```

O proxy **não grava** perguntas nem respostas. Todos os dados do portal são simulados.

## 4. O prompt que sustenta o assistente

Arquivo versionado: [`prompts/assistente/v1.md`](prompts/assistente/v1.md). O proxy o importa como texto e troca quatro marcadores antes de enviar:

| Marcador | Vira |
| --- | --- |
| `{perfil}` | "família e estudantes", "professores", "equipe da escola" ou "técnicos da SEED e das DREs" (`worker/src/prompt.js`) |
| `{versao}` e `{data}` | versão e data de `data/base-conhecimento.json` |
| `{itens}` | os 20 itens da base, um por linha: `- [tema] pergunta → resposta` |

Texto do prompt de sistema (v1):

```text
Você é o Assistente do Portal Acadêmico da rede estadual de ensino de Sergipe (protótipo com dados simulados). Público: {perfil}. Muitas pessoas leem com dificuldade.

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

### Por que o prompt é assim (decisões de engenharia de prompt)

| Escolha | Motivo |
| --- | --- |
| Responder **só com a base** (regras 1 a 3) | O assunto é matrícula, prazo e documento: uma data inventada prejudica uma família. A base é a única fonte de fatos |
| Campo `na_base` na resposta | Deixa o próprio portal saber quando a IA **não** achou a resposta e encaminhar à secretaria (botão de contato), sem depender de interpretar texto |
| Não prometer resultado individual (regra 4) | Vaga, aprovação e recusa são decisões da escola, não do assistente |
| Fora do tema e dados pessoais (regras 5 e 6) | Evita desvio de assunto e coleta de dado sensível; o navegador ainda bloqueia o envio antes do prompt |
| Português simples, até 4 frases (regra 7) | Público com dificuldade de leitura; resposta curta também lê bem em voz alta |
| `acao` com lista fechada (regra 8) | Transforma a resposta em botão que leva à tela certa (matrícula, documentos, notas, calendário, avisos); o navegador descarta qualquer valor fora da lista |
| Saída só em JSON + temperatura 0,2 | Resposta previsível e fácil de validar por código |
| Base de conhecimento **dentro** do prompt, não buscada à parte | Só 20 itens: cabem no contexto e a mesma base serve ao modo sem IA |

### Base de conhecimento

[`data/base-conhecimento.json`](data/base-conhecimento.json): `versao`, `atualizado_em`, `responsavel` e 20 itens (matrícula 5, notas 4, calendário 3, atendimento 3, documentos 2, transferência 2, matriz 1). Cada item tem `id`, `tema`, `pergunta`, `resposta`, `palavras_chave`, `fonte` e `atualizado_em`. A `fonte` diz "Dados simulados — substituir pela orientação oficial da SEED": **as datas e os prazos são de demonstração e precisam de revisão humana antes de qualquer uso real**.

## 5. Proteções em volta da IA

| Camada | Onde | O que faz |
| --- | --- | --- |
| Filtro de dados pessoais | `assets/js/assistente/dadosPessoais.js` | Não deixa enviar texto com sequência longa de números (CPF, RG, telefone, CEP) nem e-mail |
| Origem e tamanho | `worker/src/index.js` | Só aceita `POST` de endereços de `ORIGEM_PERMITIDA`; pergunta de até 300 letras; histórico de até 6 trocas |
| JSON obrigatório | proxy e `servicoIA.js` | Resposta fora do formato vira `RESPOSTA_INVALIDA`, nunca texto cru na tela |
| Ação em lista fechada | `servicoIA.js` | Só `matricula`, `documentos`, `notas`, `calendario`, `avisos`; fora da base e sem ação, vira `contato` (secretaria) |
| Limite de cota | `servicoIA.js` | `429` bloqueia "Tentar de novo" por 60 s |
| Pausa após falhas | `servicoIA.js` | 3 falhas seguidas pausam o assistente por 5 min |
| Reserva sem IA | `assets/js/assistente/faqLocal.js` | Sem proxy, sem internet ou com erro, responde por palavras-chave na mesma base |

Catálogo de erros: `NAO_PERMITIDO` (403), `ENTRADA_INVALIDA` (400), `LIMITE_COTA` (429), `TEMPO_ESGOTADO` (504), `SERVICO_INDISPONIVEL` (502), `RESPOSTA_INVALIDA` (502), mais os do navegador: `SEM_CONEXAO`, `CANCELADO`, `PAUSADO` e `NAO_CONFIGURADO`.

## 6. Como o prompt é testado

- **Bateria de 30 perguntas** em [`prompts/testes/perguntas-teste.json`](prompts/testes/perguntas-teste.json): 25 que a base responde (com variações de escrita, como "oq levar pra matricula"), 4 que ela **não** responde (uniforme, merenda no fim de semana, salário do professor, eleição) e 1 pedido de garantia de vaga.
- **Critérios automáticos** (`tools/testar-assistente.mjs`): `na_base` igual ao esperado, trechos obrigatórios na resposta (por exemplo "28 de novembro"), `acao` esperada e no máximo 4 frases. O script espera 6,5 s entre perguntas por causa do limite do plano gratuito e salva `prompts/testes/resultado-AAAA-MM-DD.json`.
- **Revisão manual obrigatória** de datas e prazos de cada resposta.
- **Simulação de falhas sem gastar cota:** `?simular=ok|lento|cota|erro|invalida` em qualquer página (ver o README).
- **Estado atual, sem maquiagem:** a bateria **com a IA real ainda não foi executada e registrada** nesta versão (o `prompts/CHANGELOG.md` mostra "A executar"). Para executar: `node tools/testar-assistente.mjs https://SEU-PROXY.workers.dev/api/assistente https://clever-chimera-bf3b22.netlify.app` com o proxy publicado e a chave configurada; depois, registrar o resultado e cada ajuste no `CHANGELOG.md`.

## 7. IA no desenvolvimento e como a saída foi validada

O código foi escrito com apoio do Claude Code. Nada entrou sem verificação:

- **Testes das regras:** `node tools/testar-painel.mjs`, `node tools/testar-cadastros.mjs` e `node tools/verificar-contraste.mjs` (contraste de cores nos quatro temas).
- **Navegador de verdade:** roteiros com Playwright (login de cada perfil, fluxos completos e varredura de todas as telas no computador e no celular, sem erro de console, sem rolagem lateral e sem `id` repetido).
- **Revisão por pessoas:** a equipe confere telas e textos e pede correções (exemplos reais no [`prompts/FALHAS-DE-PROMPT.md`](prompts/FALHAS-DE-PROMPT.md)).
- **Registro:** cada rodada deixa commit com mensagem descritiva e documento de conferência (`CHECKLIST-PROTOTIPACAO.md`, `ANALISE-POR-PERFIL.md`, `SINAIS-DE-IA.md`).

## 8. Limitações conhecidas

- A base tem 20 itens simulados; perguntas fora dela devem receber `na_base: false` e o encaminhamento à secretaria.
- O plano gratuito do Gemini tem limite de requisições por minuto; por isso o modo sem IA e a pausa existem.
- Os nomes de modelo mudam: confira o nome exato no Google AI Studio antes de publicar o proxy.
- Não há memória entre sessões: o histórico vive só na página aberta.
