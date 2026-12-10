# Integrações de IA e engenharia de prompt

Entrega 1.2 do MVP "AI-Powered". O documento diz quais APIs de IA o projeto usa, em que contexto, com quais prompts e como a saída é validada. Para recriar o ambiente (chaves e variáveis), veja o `GUIA-DE-IMPLANTACAO.md`. O histórico dos prompts está em `prompts/CHANGELOG.md` e os casos que falharam em `prompts/FALHAS-DE-PROMPT.md`.

## 1. Onde a IA é usada

Há um uso de IA em produção: o Assistente de Matrícula e Dúvidas, aberto pelo botão "Tirar dúvida" em boa parte das páginas, por texto ou voz. Ele responde a partir de uma base de 22 perguntas e respostas, e só funciona com IA se o proxy estiver configurado. Sem ele, responde por palavras-chave na mesma base (`assets/js/assistente/faqLocal.js`).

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
| `{itens}` | os 22 itens da base, um por linha, no formato `- [tema] pergunta → resposta` |

Texto do prompt:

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

### 4.2 Por que o prompt é assim

- Regras 1 a 3: o assunto é matrícula, prazo e documento, e uma data inventada prejudica uma família. A base é a única fonte de fatos.
- Campo `na_base`: o portal descobre sozinho quando a IA não achou a resposta e mostra o botão de contato com a secretaria, sem interpretar texto.
- Regra 4: vaga, aprovação e recusa são decisões da escola, não do assistente.
- Regras 5 e 6: evitam conversa fora do tema e coleta de dado pessoal. O navegador já barra o envio antes de chegar ao prompt.
- Regra 7: o público tem dificuldade de leitura, e respostas curtas também ficam melhores em voz alta.
- Regra 8: a lista fechada de ações transforma a resposta num botão que leva à tela certa. O navegador descarta qualquer valor fora da lista.
- Base dentro do prompt, e não buscada à parte: são só 22 itens, cabem no contexto, e a mesma base serve ao modo sem IA.

### 4.3 Base de conhecimento

`data/base-conhecimento.json` está na versão 1.4, de 03/12/2026, e tem 22 itens: matrícula 5, notas 4, calendário 3, atendimento 3, documentos 2, transferência 2, estudos 2 e matriz 1. Cada item traz `id`, `tema`, `pergunta`, `resposta`, `palavras_chave`, `fonte` e `atualizado_em`. A `fonte` dos 20 itens mais antigos diz "Dados simulados, substituir pela orientação oficial da SEED", e a dos dois itens de estudos aponta a tela do sistema (Quiz e Banco ENEM). As datas e os prazos são de demonstração e precisam de revisão humana antes de qualquer uso real.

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

A bateria tem 32 perguntas em `prompts/testes/perguntas-teste.json`:

- 27 que a base responde, com variações de escrita como "oq levar pra matricula";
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

Estes são os pedidos que mais mudaram o sistema, em ordem de data. Só entram pedidos de construção do sistema. Ficam de fora os de publicação, entrega de arquivos e documentação, e os que só geraram um documento, como a auditoria, o plano de funcionalidades e o levantamento de sinais de IA.

### De 24/09 a 07/10: resumo do pedido

O texto original destes pedidos não foi guardado. A tabela traz o resumo do que cada commit fez, na ordem em que foram feitos.

| Data | Pedido (resumo do que o commit fez) | Commits |
| --- | --- | --- |
| 24/09 | Criar o Portal Acadêmico completo: visões de família, professor, escola e rede, dados simulados, assistente com IA (proxy) e prompts versionados | `73f68fa` |
| 24/09 | Criar uma API de dados local que grava matrículas, vagas, turmas e diário | `9b6d50b` |
| 24/09 | Aplicar os wireframes W1–W17 ao portal, com layout mobile primeiro | `b228515` |
| 24/09 | Criar a versão mobile do protótipo e deixá-la no visual dos wireframes | `ea77597`, `90e5b54` |
| 24/09 | Adicionar modo escuro ao portal e ao protótipo | `2ed937c` |
| 24/09 | Fechar as lacunas do TAP e da EAP com as ideias básicas do MVP: declarações, rematrícula, vários estudantes por responsável, chamada rápida e enturmação | `1adff51` |
| 29/09 | Executar as melhorias da auditoria: regras separadas por domínio, turmas unificadas, interface padronizada e acessibilidade | não consta neste histórico |
| 29/09 | Redesenhar o visual: tokens de design, componentes, cabeçalho e menu institucionais, áreas de toque e contraste | não consta neste histórico |
| 29/09 | Corrigir os sinais de interface "gerada por IA": visual sóbrio, tabelas no lugar de cartões, textos revisados e dados fictícios mais críveis, com as mesmas chaves dos JSON | `5c5ede5`, `d1d28dc`, `592bf5a` |
| 29/09 | Entrada com cinco acessos e login por perfil, com proteção das páginas | `b7bfc0f` |
| 29/09 | Tour de primeiro acesso com leitura em voz alta | `57f74e2` |
| 29/09 | Tirar texto de enchimento e elementos repetidos | `201bb08` |
| 29/09 | Modo balcão e matrícula para continuar em outro aparelho | `63fd738` |
| 29/09 | Navegação guiada por voz no portal da família | `24a03be` |
| 29/09 | Mapa de vagas para a família e para a rede | `38aa5ab` |
| 29/09 | Declaração com QR Code e página pública de verificação | `df404fa` |
| 29/09 | Linha do tempo da vida escolar e ficha do estudante | `25f97ec` |
| 29/09 | Boletim falado semanal | `0782272` |
| 29/09 | Carteirinha digital do estudante e app instalável (PWA) | `f300f6e` |
| 29/09 | Painel de impacto dos atos por urgência | `de53dc1` |
| 29/09 | Mapa de falta de professores habilitados | `1140ee4` |
| 29/09 | Diário offline com fila e sincronização | `9a9ad1c` |
| 29/09 | Tirar das telas novas os textos que explicam a implementação e o ruído visual | `1ecd277` |
| 07/10 | Checklist de prototipação: perfis Responsável, Direção, Coordenação e PROFIN, e painel do aluno por faixa etária | `fd0dfb0` |
| 07/10 | Checklist do professor (mapa de calor, painel de hoje, observações rápidas), da direção e da coordenação | `7b6267a` |
| 07/10 | Checklist da secretaria (prazos em cor, central de solicitações, busca com dois códigos) e do PROFIN | `30afba8` |
| 07/10 | Regras transversais e acabamento; rematrícula dos anos iniciais | `8245e67`, `dad8516`, `8bb38d0` |
| 07/10 | "Visual vivo": cores mais chamativas, cantos arredondados e relevo nos cartões | `5e218ac`, `848f38b`, `ace565d` |

### De 07/10 a 15/10: texto como foi escrito

Copiados como foram escritos, com abreviações e erros de digitação. Os de 07/10 vêm do resumo da conversa, que os cita entre aspas, e os de 15/10, do registro original.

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

O que se vê nessa lista:

- Pedidos de aparência sem um resultado definido ("mais parecido com o vídeo") exigiram duas correções. Os que funcionaram descreviam o resultado: "cara mais seria", "volte as bordas arredondas anteriores".
- Pedir para assumir um papel ("pense como um agente de cada área", "como se fosse um usuário de cada um dos perfis") levou a uma busca por telas e regras que faltavam. Isso gerou o `ANALISE-POR-PERFIL.md` e a lista de funcionalidades da segunda rodada.

Os prompts que falharam, com o ajuste de cada um, estão em `prompts/FALHAS-DE-PROMPT.md`.

### De 19/11 a 09/12: pedidos de um colega

Estes vieram da lista que um colega da equipe guardou, com o texto exato, no app do Claude. As quebras de linha do pedido de 09/12 aparecem como " / ". Ficaram de fora o pedido de 26/11 que era um texto para um slide da apresentação e as frases sobre o pitch nos pedidos de 02/12 e 03/12 (19:27), porque não mudam o sistema.

| Data | Prompt | O que gerou |
| --- | --- | --- |
| 19/11 | "agora no projeto quero que faça as seguintes alterações: Falta na matriz da carga horários os componentes curriculares ex história matemática e poder incluir e retirar, no registro de aula acrescentar um campo de observação(exemplo o aluno está na sala mas n na lista ou teve confusão), no plano de aula botar pras pessoas poderem pesquisar os códigos da bncc(clicar ou digitar ele saber oq está informando e se a turma for só de matemática filtrar só os exemplo de matemática),no plano de aula tbm incluir o aula aula(para se referir para o ano todo) e no registro de aula el dise que normalmente puxa do aula aula, alterar no mapa de calor pra já chamar atenção de 5 a 6 pq se baixar da ruim" | Componentes curriculares editáveis em Rede › Matrizes, campo de observação no registro de aula, pesquisa da BNCC (`data/bncc.json`), plano aula a aula com o registro puxando o conteúdo e mapa de calor com atenção de 5,0 a 5,9 e risco abaixo de 5,0 |
| 23/11 | "Estava olhando o perfil do profin e acho que fica bom colocar  no que aparece no “ver como” do técnico do profin aparecer no do gestor da escola a parte que tem uma tabela de categoria,recebido,executado,saldo e prestação de contas. E pensei para enriquecer a apresentação no perfil do aluno colocar as alunos de ensino medio um banco de questões com questões do enem e com explicações do erro." | Tabela de recursos do PROFIN em uma peça só (`assets/js/componentes/recursos-profin.js`), usada no “Ver como › Gestor da escola” e na Visão da escola; Banco ENEM (`aluno/enem.html`, `assets/js/dominio/enem.js`) com 24 questões no formato da prova, só para o Ensino Médio |
| 26/11 | "No caso quero que vc faça as alterações no site" (resposta, depois que a IA conferiu a fala de um slide com o portal e apontou três pontos que o sistema ainda não fazia) | Quiz de reforço indicado pelo mapa de calor, habilidade da BNCC em cada pergunta do quiz, simulado com tempo no Banco ENEM e acertos da turma por habilidade no mapa de calor |
| 02/12 | "“Eu pensei na parte do gestor colocar uma parte de avisos que notifica se a escola dele está com pendências e teria uma confirmação de mensagem lida “ altere isso no sistema" | Tela Avisos e pendências da direção, com Confirmar leitura (`diretor/avisos.html`, `assets/js/dominio/avisos-gestao.js`) |
| 03/12 | "SAGEF , quero q mude o site todo para esse nome" | O sistema passou a se chamar SAGEF, Sistema de Acompanhamento da Gestão Escolar e Financeira, nas páginas, no cabeçalho e no prompt do assistente |
| 03/12 | "Quero que altere no sistema um sistema de organização do calendario escolar para o diretor da escola e tambem altere o nome do sistema que está como  “Secretaria de Estado da Educação · Sergipe”" | Calendário escolar da direção (`diretor/calendario.html`, `assets/js/dominio/calendario-escolar.js`); a linha acima do nome no cabeçalho passou a dizer “Gestão Escolar e Financeira” |
| 09/12 | "Acesso a parte do técnico financeiro apenas / Roupa / Uma parte de tabela consolidada contendo isso / 1 - escolher a dr / 2- aparecer a dr escolhida com todas as escolas daquela dr / -vai aparecer uma tabela de todas as escolas daquela DR com verde se tiver tudo ok e vermelho com as pendências e isso de cada recurso (custeio ,emenda ,merenda,capital ) / Pq um problema que temos que fazer um relatório de olhar escola por escola ,nota por nota , quando fecha o ano precisamos saber se tem alguma escola com pendência se não o profin não libera aquele recurso , então isso iria reduzir o trabalho / Seria um campo mais simplificado ,intuitivo , e sem muitas informações sabe? Se quiser saber clica na pendência que seria o motivo do não repasse do recurso" | Tela Situação por DR no PROFIN, com uma tabela por escola e uma coluna por recurso (`profin/consolidado.html`, `assets/js/dominio/profin-consolidado.js`) |

## 8. Limitações

- A base tem 22 itens simulados. Uma pergunta fora dela deve receber `na_base: false` e o encaminhamento à secretaria, mas isso depende de o modelo seguir o prompt e ainda não foi testado com a IA real.
- O plano gratuito do Gemini limita as requisições por minuto, e por isso existem o modo sem IA e a pausa após falhas.
- Os nomes de modelo mudam. Confira o nome exato no Google AI Studio antes de publicar o Worker.
- Não há memória entre sessões: o histórico existe só na página aberta.
