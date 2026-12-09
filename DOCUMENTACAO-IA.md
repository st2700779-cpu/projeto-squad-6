# Integrações de IA e engenharia de prompt

Entrega 1.2 do MVP "AI-Powered". O documento diz quais APIs de IA o projeto usa, em que contexto, com quais prompts e como a saída é validada. Para recriar o ambiente (chaves e variáveis), veja o `GUIA-DE-IMPLANTACAO.md`. O histórico dos prompts está em `prompts/CHANGELOG.md` e os casos que falharam em `prompts/FALHAS-DE-PROMPT.md`.

## 1. Onde a IA é usada

Há um uso de IA em produção: o Assistente de Matrícula e Dúvidas, aberto pelo botão "Tirar dúvida" em boa parte das páginas, por texto ou voz. Ele responde a partir de uma base de 20 perguntas e respostas, e só funciona com IA se o proxy estiver configurado. Sem ele, responde por palavras-chave na mesma base (`assets/js/assistente/faqLocal.js`).

A IA não entra nos painéis, semáforos, médias, vagas, prazos nem relatórios. Esses números vêm de regras fixas em `assets/js/dominio/`, porque uma data ou uma nota não pode ser produzida por um modelo.

A segunda ocasião em que a IA aparece é no desenvolvimento: parte do código foi escrita com o Claude Code (Anthropic). Isso não faz parte do produto e está na seção 7.

## 2. APIs de IA

| Provedor | Papel | Endpoint | Modelo | Chave |
| --- | --- | --- | --- | --- |
| Google Gemini (AI Studio) | Principal | `POST https://generativelanguage.googleapis.com/v1beta/models/{MODELO}:generateContent` | `gemini-flash-lite-latest` (variável `MODELO`) | segredo `GEMINI_API_KEY`, enviado no cabeçalho `x-goog-api-key` |
| Groq | Reserva, ligada com `PROVEDOR = "groq"` | `POST https://api.groq.com/openai/v1/chat/completions` | `llama-3.3-70b-versatile` (variável `MODELO_GROQ`) | segredo `GROQ_API_KEY`, enviado como `Authorization: Bearer` |

Os dois recebem os mesmos parâmetros (`worker/src/index.js`):

- temperatura 0,2, para respostas estáveis;
- no máximo 300 tokens de saída, porque a resposta deve ser curta;
- saída em JSON (`responseMimeType: application/json` no Gemini, `response_format: json_object` no Groq);
- tempo limite de 25 segundos por chamada.

O prompt de sistema vai no campo próprio de cada API (`systemInstruction` no Gemini, mensagem `system` no Groq). Depois dele seguem as trocas anteriores da conversa e, por último, a pergunta.

As chaves não ficam no front-end nem no repositório. Em produção são segredos do Worker (`npx wrangler secret put`); no computador, ficam em `worker/.dev.vars`, que está no `.gitignore`. O `config.js` do site traz só o endereço público do Worker.

## 3. Contexto de uso

O público é formado por famílias, estudantes, professores, equipe da escola e técnicos da rede, muitos com dificuldade de leitura. Por isso as respostas são curtas e em português simples, e cada uma pode ser ouvida em voz alta.

Caminho de uma pergunta:

```
Navegador: filtro de dados pessoais
  └─ POST { pergunta, perfil, historico (últimas 6 trocas) }   servicoIA.js
       └─ Worker (worker/src/index.js)
            1. confere a origem e o tamanho da entrada
            2. monta o prompt de sistema (prompt.js)
            3. chama o Gemini ou o Groq
            4. confere o JSON da resposta
       └─ Navegador confere de novo, corta a resposta em 600 letras e valida a ação
            └─ mostra o texto, o botão Ouvir e, se houver, o botão da ação
```

O Worker não grava perguntas nem respostas. Todos os dados do portal são simulados.

O perfil da página (`aluno`, `escola` e assim por diante) é enviado junto com a pergunta e só muda uma coisa no prompt: o texto do campo "Público". O Worker conhece quatro rótulos: família e estudantes, professores, equipe da escola, e técnicos da SEED e das DREs. Qualquer outro perfil cai em "família e estudantes".

## 4. Prompts

### 4.1 Prompt de sistema

Fica em `prompts/assistente/v1.md`. O Worker o importa como texto e troca os marcadores antes de enviar:

| Marcador | Vira |
| --- | --- |
| `{perfil}` | um dos quatro rótulos acima (`worker/src/prompt.js`) |
| `{versao}` e `{data}` | versão e data de `data/base-conhecimento.json` |
| `{itens}` | os 20 itens da base, um por linha, no formato `- [tema] pergunta → resposta` |

Texto do prompt:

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

### 4.2 Por que o prompt é assim

- Regras 1 a 3: o assunto é matrícula, prazo e documento, e uma data inventada prejudica uma família. A base é a única fonte de fatos.
- Campo `na_base`: o portal descobre sozinho quando a IA não achou a resposta e mostra o botão de contato com a secretaria, sem interpretar texto.
- Regra 4: vaga, aprovação e recusa são decisões da escola, não do assistente.
- Regras 5 e 6: evitam conversa fora do tema e coleta de dado pessoal. O navegador já barra o envio antes de chegar ao prompt.
- Regra 7: o público tem dificuldade de leitura, e respostas curtas também ficam melhores em voz alta.
- Regra 8: a lista fechada de ações transforma a resposta num botão que leva à tela certa. O navegador descarta qualquer valor fora da lista.
- Base dentro do prompt, e não buscada à parte: são só 20 itens, cabem no contexto, e a mesma base serve ao modo sem IA.

### 4.3 Base de conhecimento

`data/base-conhecimento.json` está na versão 1.3, de 05/11/2026, e tem 20 itens: matrícula 5, notas 4, calendário 3, atendimento 3, documentos 2, transferência 2 e matriz 1. Cada item traz `id`, `tema`, `pergunta`, `resposta`, `palavras_chave`, `fonte` e `atualizado_em`. A `fonte` de todos diz "Dados simulados, substituir pela orientação oficial da SEED". As datas e os prazos são de demonstração e precisam de revisão humana antes de qualquer uso real.

### 4.4 Textos gerados sem IA

O projeto tem outros textos montados por programa, e nenhum usa modelo de linguagem:

- o boletim falado semanal, de um modelo de texto fixo (`assets/js/dominio/boletim-semanal.js`);
- o rascunho do relatório do PROFIN, montado a partir dos dados da escola (`rascunhoDoRelatorio`), que a equipe revisa e aprova;
- as declarações de matrícula, frequência e transferência.

### 4.5 Validação da saída

O projeto não usa agente nem segundo modelo para validar respostas. A validação é feita por código, em três pontos:

1. Worker: a resposta tem de ser um JSON com `resposta` em texto e não vazio. O Worker remove cercas de código se o modelo as colocar. Se falhar, devolve `RESPOSTA_INVALIDA` e nada chega à tela. O campo `na_base` vale `true`, salvo se vier `false`.
2. Navegador (`servicoIA.js`): corta a resposta em 600 letras e só aceita as ações `matricula`, `documentos`, `notas`, `calendario` e `avisos`. Quando a resposta está fora da base e não traz ação, mostra o botão de contato com a escola.
3. Bateria de testes: confere as respostas de fato, como descrito na seção 6.

## 5. Proteções

| Onde | O que faz |
| --- | --- |
| `assets/js/assistente/dadosPessoais.js` | Impede o envio de texto com sequência longa de números (CPF, RG, telefone, CEP) ou com e-mail |
| `worker/src/index.js` | Aceita só `POST` de endereços listados em `ORIGEM_PERMITIDA`; pergunta de até 300 letras; histórico de até 6 trocas, cada uma cortada em 600 letras |
| `servicoIA.js` | Um `429` (cota) bloqueia novas tentativas por 60 s; 3 falhas seguidas pausam o assistente por 5 min |
| `faqLocal.js` | Sem proxy, sem internet ou com erro, responde por palavras-chave pela mesma base |

Erros devolvidos pelo Worker: `NAO_PERMITIDO` (403), `ENTRADA_INVALIDA` (400), `LIMITE_COTA` (429), `TEMPO_ESGOTADO` (504), `SERVICO_INDISPONIVEL` (502) e `RESPOSTA_INVALIDA` (502). O navegador acrescenta `SEM_CONEXAO`, `CANCELADO`, `PAUSADO` e `NAO_CONFIGURADO`.

## 6. Testes do prompt

A bateria tem 30 perguntas em `prompts/testes/perguntas-teste.json`:

- 25 que a base responde, com variações de escrita como "oq levar pra matricula";
- 4 que ela não responde (uniforme, merenda no fim de semana, salário do professor, eleição);
- 1 pedido de garantia de vaga.

`node tools/testar-assistente.mjs <endereço-do-proxy> <endereço-do-site>` roda as perguntas e confere, em cada resposta, o valor de `na_base`, os trechos obrigatórios (por exemplo "28 de novembro"), a ação esperada e o limite de 4 frases. Espera 6,5 s entre perguntas por causa do limite do plano gratuito e salva `prompts/testes/resultado-AAAA-MM-DD.json`. Datas e prazos de cada resposta ainda precisam de conferência manual.

Para ver o comportamento em falha sem gastar cota, abra qualquer página com `?simular=ok`, `lento`, `cota`, `erro` ou `invalida`.

A bateria ainda não foi executada com a IA real, então não há taxa de acerto registrada. O `prompts/CHANGELOG.md` marca o resultado como "A executar". Para rodá-la é preciso o Worker publicado e a chave configurada.

## 7. IA no desenvolvimento

Parte do código foi escrita com o Claude Code. O que ele escreve passa por estas conferências antes de entrar:

- `node tools/testar-painel.mjs`, `node tools/testar-cadastros.mjs` e `node tools/verificar-contraste.mjs`;
- roteiros no Chromium (Playwright) que percorrem as telas em 360, 768 e 1440 px, sem erro de console, sem rolagem lateral e sem `id` repetido (esses roteiros não estão no repositório);
- revisão da equipe, que confere telas e textos e pede correções;
- um commit por rodada, com mensagem descritiva.

### Principais prompts usados

Estes são os pedidos que mais mudaram o projeto, na ordem em que foram feitos. Estão copiados como foram escritos, com abreviações e erros de digitação. O código que cada um gerou está no commit indicado. Os de 07/10 foram recuperados do resumo da conversa, que os cita entre aspas.

Os pedidos de antes de 07/10 não tiveram o texto guardado. Dessa fase só restam as mensagens de commit, como as de 29/09 sobre a interface sóbria e as funcionalidades de acesso, matrícula e documentos.

| Data | Prompt | O que gerou |
| --- | --- | --- |
| 07/10 | "eu quero q vc use essa skill pra melhorar e deixar o front end mais bem feito e atrativo" (depois de chamar `/design`) | Visual v2 e v3: fonte nova, menu lateral escuro, boas-vindas em cada perfil (`9839ac9`, `ce00ad9`) |
| 07/10 | "use a interface e animações desse sistema como uma base" (com uma captura de tela e um vídeo do sistema de referência) | Barra translúcida, cartões que sobem, entrada escalonada (`c55a31e`) |
| 07/10 | "deixe a ui mais semelhante ao video, lembre das animações também" | Azul-marinho e verde, botão sólido, cartões que aparecem ao rolar (`92ce0ee`). Passou do ponto: ficou redondo e colorido demais (caso 1 de `prompts/FALHAS-DE-PROMPT.md`) |
| 07/10 | "os layouts estão muito redondos e coloridos, está tirando o profissionalismo da pagina, deixe ela com uma cara mais seria" | Cantos menores, uma só cor de destaque, sem degradês (`9e11e7f`, `cf116e0`) |
| 07/10 | "faça animações mais dinamicas e suaves, e volte as bordas arredondas anteriores" | Animações com curvas de mola e bordas arredondadas de volta (`b60b6a4`) |
| 07/10 | "deixe a tela de login centralizada, e adicione as animações dinamicas com o passar do mouse" | Login centralizado e efeitos ao passar o mouse (`ea15ef4`) |
| 07/10 | "deixe os designs de menu da versão mobile mais enxuto, adicione uma aba de configurações tbm, adicione funcionalidades basicas de  configurações padrão, mas na versão mobile  adicione a aba de modo escuro e claro nas confiugurações apenas na versão mobile" | Menu mobile enxuto, página Configurações e tema claro e escuro só no celular (`f7f732b`) |
| 07/10 | "faça o wireframe e fluxos" | Pasta `wireframes/` (`51d0068`; `ac57435` chegou a 81 quadros, hoje são 110) |
| 15/10 | "pense como um dos agentes do sistema, confira esses topicos, analise o sistema e adicione opcoes basicas que vc nao adicionou anteriormente,. certifiquisse de pensar como um agente de cada area que voce colocou antes de fazer para que nao acontecam erros ou coisas faltosas, qualquer duvida estou a disposicao" (com a foto de uma nota da SEED) | Cadastro de escola com ato autorizativo, carga horária por série, cadastro de professor, equipe do PROFIN, declaração de gastos e retorno do PROFIN (`39e258e`) |
| 15/10 | "eu quero que voce faca uma leitura do sistema como se fosse um usuario de cada um dos perfis e analise como voce sendo o usuario coisas q melhorariam sua experiencia, depois de fazer essa leitura, acrescente o que achar essencial" | Troca de senha, justificativa de falta, registro de aula, edição de escola e professor pela rede e lançamento de repasse (`a5c4f6b`), com o levantamento em `ANALISE-POR-PERFIL.md`. O botão "Lançar repasse" saiu com defeito (caso 3 de `prompts/FALHAS-DE-PROMPT.md`) |
| 15/10 | "faca tudo q nao esta feito." | Segunda rodada: abono de faltas, estorno de repasse, lotação, plano de aula, avisos lidos, senha temporária e transferência de matrícula (`20829be`) |
| 29/10 | "Meu amigo tá tendo esse problema no GitHub pra atualizar, corrija isso" (com a captura da verificação "Publicar no GitHub Pages" falhando) | Workflow do Pages deixou de falhar quando o Pages não está ativado (`c9decb6`) |
| 03/12 | "Veja oq falta fazer aqui e faça" (com a foto da rubrica do MVP "AI-Powered") | Documentação de IA, guia de implantação, histórico de prompts e prompts que falharam (`cdca4cc`) |
| 03/12 | "Faça a documentação" e depois "Tire o ai slop da documentação" | `DOCUMENTACAO.md` e a versão enxuta dela (`8c12149`, `b475b0e`) |

O que se vê nessa lista:

- Pedidos de aparência sem um resultado definido ("mais parecido com o vídeo") exigiram duas correções. Os que funcionaram descreviam o resultado: "cara mais seria", "volte as bordas arredondas anteriores".
- Pedir para assumir um papel ("pense como um agente de cada área", "como se fosse um usuário de cada um dos perfis") levou a uma busca por telas e regras que faltavam. Isso gerou o `ANALISE-POR-PERFIL.md` e a lista de funcionalidades da segunda rodada.

Os prompts que falharam, com o ajuste de cada um, estão em `prompts/FALHAS-DE-PROMPT.md`.

### Outros pedidos

Pedidos de publicação, entrega de arquivos e documentação, também copiados como foram escritos. Os de 07/10 vêm do resumo da conversa e os de 15/10 em diante, do registro original.

| Data | Prompt | O que resultou |
| --- | --- | --- |
| 07/10 | "aplique isso ao modelo anterior e me gere um preview de como está, atualize o github e o netlify" | Visual v2 aplicado ao portal e enviado ao GitHub (`9839ac9`) |
| 07/10 | "o site não foi atualizado com a nova interface q vc criou" | Criado o `netlify.toml`, que publica a raiz do repositório sem etapa de build (`ce00ad9`) |
| 07/10 | "aplique no main pra que eu consiga ver" | Alterações enviadas ao `main`, a branch que o Netlify publica |
| 07/10 | "O aluno do enceja está no sistema?" | Pergunta de conferência. A resposta foi que não, e nada foi criado para o ENCCEJA |
| 07/10 | "compacte o wireframe para até 8mb", "consegue fazer um unico arquivo pdf leve, ou então um unico html" e "remova" (a capa do PDF) | Wireframes em ZIP de 200 KB, em um HTML único e em um PDF sem capa. Os arquivos foram entregues no chat e não estão no repositório |
| 15/10 | "voce adicionou telas de por exemplo adicionar escolas?" | Pergunta de conferência sobre o pedido anterior. A resposta apontou as telas de cadastro de escola, ato, professor e equipe do PROFIN (`39e258e`) |
| 15/10 e 22/11 | "Me de o link do netlify" | Endereço do site informado. A publicação no Netlify não pôde ser conferida de dentro do ambiente |
| 29/10 | "coloque o sistema no github e mantenha ele atualizado" | Cada rodada passou a ser enviada ao `main` de `st2700779-cpu/projeto-squad-6` |
| 29/10 | "como faco pra compartilhar esa conversa pra outra pessao de forma q ela tbm possa fazer solicitacoes" | Orientação de como compartilhar a sessão. Nenhum código |
| 17/11 | "atualize o sistema com oq esta no github, e me o link atualizado" | Trabalho dos colegas (`190250e`, `b4bdd36`) trazido para o projeto, com as páginas conferidas e os testes rodados |
| 19/11 | "deixe o projeto publico no github" | O ambiente não permite mudar a visibilidade do repositório, e a mudança foi feita por você, nas configurações do GitHub |
| 22/11 | "vc atualizou o site com os updates do github?", "reconecte" e "o repo ja ta publico" | Explicado o bloqueio "Unrecognized Git contributor" do Netlify em repositório privado, com nota no README (`42fd84b`) |
| 03/12 | "coloque no documento os principais prompts que eu utilizei", "faca o documento em word", "eu quero que vc faca um documento com tudo, e deixe uma aba pros principais prompts q eu usei no desenvolvimento do projeto", "consegue deixar mais encuto" (e "enxuto") e "agr deixe a cor de tudo preto e branco" | `DOCUMENTACAO-COMPLETA.docx`, com a Parte E dos prompts (`eedd7cc`, `42b1c74`, `be0519c`, `7e6d264`) |

## 8. Limitações

- A base tem 20 itens simulados. Uma pergunta fora dela deve receber `na_base: false` e o encaminhamento à secretaria, mas isso depende de o modelo seguir o prompt e ainda não foi testado com a IA real.
- O plano gratuito do Gemini limita as requisições por minuto, e por isso existem o modo sem IA e a pausa após falhas.
- Os nomes de modelo mudam. Confira o nome exato no Google AI Studio antes de publicar o Worker.
- Não há memória entre sessões: o histórico existe só na página aberta.
