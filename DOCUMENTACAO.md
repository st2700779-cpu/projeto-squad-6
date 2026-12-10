# SAGEF: documentação do projeto

O SAGEF (Sistema de Acompanhamento da Gestão Escolar e Financeira) é um protótipo para a rede estadual de ensino de Sergipe (SEED/SE e as Diretorias Regionais, as DREs). Até 03/12/2026 o sistema se chamava Portal Acadêmico. Junta no mesmo sistema matrícula, diário de classe, notas e frequência, vagas, turmas, atos autorizativos, prestação de contas do PROFIN e um assistente de dúvidas. Serve para testar telas e regras de negócio com dados simulados, não para uso real.

Três coisas valem para o projeto inteiro:

- Todos os dados são fictícios.
- O login só separa as visões na demonstração; não protege nada (seção 5.5).
- O que se cadastra pelas telas fica no navegador onde foi feito (seção 5.3).

## 1. Perfis e telas

Os menus abaixo são os de `MENUS`, em `assets/js/app.js`.

| Perfil | Para que serve | Telas |
| --- | --- | --- |
| Família (sem login) | Matricular um estudante e acompanhar o pedido | Matrícula, Acompanhar pedido, Escolas com vaga, Ouvir instruções |
| Aluno | Notas, frequência, horário, rotina, documentos | Início, Notas e faltas, Frequência, Meu horário, Provas e rotina, Quiz, Banco ENEM, Carteirinha, Vida escolar, Boletim falado, Documentos, Calendário e avisos, Meus dados, Configurações |
| Responsável | Acompanhar os estudantes e justificar faltas | Início, Notas e faltas, Justificar falta, Calendário e avisos, Matrícula e documentos, Configurações |
| Professor | Diário, notas, registro e plano de aula | Minhas turmas, Diário de classe, Notas, Registro de aula, Plano de aula, Mapa de calor, Meu horário, Materiais e planos, Comunicados, Avisos, Configurações |
| Coordenação pedagógica | Desempenho das turmas e horários | Turmas e desempenho, Comparar turmas, Registros de aula, Reunião pedagógica, Horários, Configurações |
| Direção | Estrutura da escola, turmas, vagas, financeiro | Visão da escola, Avisos e pendências, Calendário escolar, Estrutura da escola, Turmas, Vagas, Mapa de calor, Tela de reunião, Comunicados, Financeiro (PROFIN), Prestação de contas, Atos autorizativos, Configurações |
| Secretaria | Matrículas e vida escolar dos estudantes | Início, Solicitações, Justificativas, Matrículas, Estudantes, Transferências, Enturmação, Alocação, Professores, Acessos e senhas, Equivalências, Avisos, Configurações |
| Rede (SEED e DRE) | Cadastros da rede, atos e vagas | Atos autorizativos, Escolas, Cadastros, Cursos, Mapa de vagas, Professores, Matrizes e carga horária, Equipe do PROFIN, Acessos e senhas, Configurações |
| PROFIN | Análise financeira das escolas | Painel por escola, Situação por DR, Ficha da escola, Análise das declarações, Relatório consolidado, Equipe do PROFIN, Configurações |

Além das telas de cada perfil, o portal tem:

- Configurações (`configuracoes.html`): aparência, tamanho da fonte, troca de senha e restauração dos dados de demonstração.
- Tema escuro, alto contraste e fonte maior, no cabeçalho. São quatro temas, e `tools/verificar-contraste.mjs` confere o contraste de cada um.
- Botão "Como usar": guia de 4 a 6 passos por perfil, com leitura em voz alta.
- Assistente de dúvidas, por texto e voz (seção 7).
- Declaração de matrícula, frequência ou transferência com código SHA-256 e QR Code. A página pública `verificar.html` recalcula o código a partir de `data/`.
- Carteirinha digital com QR Code, que abre sem internet.
- Diário do professor com fila offline: sem conexão, os registros ficam no IndexedDB e sincronizam depois.
- Mapas de escolas por distância (família) e de demanda e oferta de vagas por bairro (rede).
- Modo balcão: o mesmo formulário de matrícula da família, em layout ampliado, para atendimento presencial.
- Continuar a matrícula em outro aparelho: o rascunho vai no fragmento `#` do endereço, com link e QR Code.
- Histórico de ações: confirmações, recusas, aprovações, enturmações, alocações, chamadas e declarações guardam quem fez e quando.
- Banco ENEM, para o aluno do Ensino Médio: 24 questões no formato da prova, com a explicação de cada alternativa errada, e simulado com tempo (200 segundos por questão).
- Quiz de reforço: quando a nota mais recente cai abaixo de 6,0 no mapa de calor, o painel do aluno e o do responsável indicam o quiz da mesma matéria e do mesmo bimestre. Cada pergunta traz a habilidade da BNCC.
- Avisos e pendências da direção, com confirmação de leitura (ver Fluxos).
- Calendário escolar da direção: dias letivos do ano e de cada bimestre contra o mínimo de 200 da LDB, e datas da escola que aparecem para alunos e responsáveis.
- Situação por DR, no PROFIN: tabela com todas as escolas de uma DR e uma coluna por recurso (custeio, emenda, merenda e capital), em verde ou vermelho.

### 1.1 Fluxos

Matrícula. A família escolhe uma escola com vaga e ato autorizativo vigente, preenche o formulário e recebe um protocolo no formato `MAT-AAAA-NNNN`. O pedido fica como "Aguardando confirmação" na secretaria, que confirma ou recusa. Depois de confirmada, a matrícula segue para a enturmação, em turma aprovada da mesma série.

Justificativa de falta. O responsável envia a justificativa (do anexo, só nome e tamanho ficam registrados). A secretaria aceita ou recusa; a recusa exige um parecer de pelo menos 5 letras. Aceita, a falta fica abonada na chamada.

Transferência e cancelamento. Na transferência, o estudante sai da escola de origem na hora e a vaga é liberada. Um pedido do tipo "Transferência" vai para a escola de destino, que confirma ou recusa. Enquanto o destino não confirma, a origem pode desfazer. O cancelamento também libera a vaga, exige um motivo da lista e pode ser desfeito.

Registro de aula. O professor registra a aula e a chamada, com um campo de observação para o que não cabe nela. O plano de aula pesquisa as habilidades da BNCC por código ou palavra, filtradas pelo componente e pelo ano da turma, e tem a visão aula a aula do ano inteiro, de onde o registro puxa a próxima aula. A coordenação vê há quanto tempo cada turma está sem registro: verde até 7 dias, amarelo de 8 a 14, vermelho acima disso ou sem nenhum registro.

Prestação de contas. A direção declara os gastos de uma categoria de recurso. O PROFIN analisa item a item e devolve como aprovada, aprovada com ressalvas (itens glosados) ou devolvida para correção. Se devolvida, a escola corrige e reenvia.

## 2. Tecnologias

- HTML, CSS e JavaScript puros, com módulos ES. Sem framework, sem bundler e sem etapa de build.
- Grade do Bootstrap por CDN, mais CSS próprio. As cores e medidas vêm dos tokens de `assets/css/tema.css`.
- Mapas com Leaflet e tiles do OpenStreetMap, por CDN. Sem internet, uma lista e uma tabela ocupam o lugar do mapa.
- QR Code com `qrcodejs` (`assets/js/qr.js`), guardado em cache na primeira visita.
- Voz com `speechSynthesis`, do navegador. Não há reconhecimento de fala.
- Armazenamento no navegador: `localStorage`, `sessionStorage` e IndexedDB.
- PWA: manifesto e Service Worker (`sw.js`), que `tools/gerar-sw.mjs` gera.
- Dados em arquivos JSON na pasta `data/`.
- Servidor local opcional: `tools/servidor.ps1` (PowerShell, com API que grava em disco) ou `python3 -m http.server`.
- Assistente de IA opcional: um Cloudflare Worker (`worker/`) que chama o Google Gemini (principal) ou o Groq (reserva). A chave fica só no Worker.
- Testes em Node 22 ou mais novo (`node tools/*.mjs`), sem instalar pacotes.
- Publicação: Netlify (`netlify.toml`), GitHub Pages (`.github/workflows/pages.yml`) e GitLab Pages (`.gitlab-ci.yml`). Os três publicam a raiz do repositório.

## 3. Estrutura de pastas

```
projeto-squad-6/
├── index.html, login.html, configuracoes.html, verificar.html, 404.html
├── config.js, manifest.json, sw.js, netlify.toml
├── sistema-academico-seed-prototipo.html   protótipo em arquivo único
├── aluno/ responsavel/ professor/ coordenador/ diretor/ escola/ rede/ profin/ familia/
├── assets/
│   ├── css/    tema, componentes, layout, painel, acesso, assistente, balcao, documento, mapa, matricula-seduc, tour
│   ├── img/    ícones do PWA e imagens
│   └── js/
│       ├── (raiz)        app, auth, dados, estado, regras, ui, acessibilidade, tour, offline, idb, arquivos, qr e outros
│       ├── dominio/      regras de negócio (42 módulos)
│       ├── componentes/  peças de tela reutilizadas (16)
│       ├── paginas/      um módulo por página (77)
│       ├── assistente/   chat, chamada à IA, perguntas frequentes, voz, filtro de dados pessoais
│       ├── matricula/    formulário de matrícula e rascunho por link
│       └── mapa/         mapas de escolas e de vagas
├── data/          dados simulados e base de conhecimento do assistente
├── prompts/       prompt do assistente, histórico de versões, testes e falhas
├── worker/        proxy do assistente (Cloudflare Worker)
├── tools/         testes, geradores e servidor local
├── wireframes/    110 quadros e fluxos em HTML
└── .github/workflows/pages.yml, .gitlab-ci.yml
```

Os HTML de cada perfil são finos: um `<main>` vazio, o menu e um `<script type="module">` que importa o módulo da página em `assets/js/paginas/`. A lógica fica nesses módulos e em `dominio/`.

## 4. Como o código se organiza

```
HTML da página
  └─ assets/js/paginas/*.js    monta a tela e trata os eventos
       ├─ componentes/*.js     peças de tela reutilizadas
       ├─ dominio/*.js         regras de negócio, funções puras
       └─ dados.js             carregar, conjunto, salvar, registrarAcao
            ├─ data/*.json              base, só leitura
            ├─ localStorage (estado.js) alterações, sem API
            ├─ API local (servidor.ps1) alterações em disco
            └─ IndexedDB (arquivos.js)  PDFs de atos
```

As funções de `dominio/` não conhecem o DOM nem o `fetch`. Recebem listas e devolvem resultados, e por isso os testes rodam em Node, sem navegador.

Cada página chama `iniciar()`, de `app.js`. Ela confere o login, monta cabeçalho, menu e breadcrumb, aplica tema e tamanho de fonte, define a data de referência, liga o botão "Como usar" e o assistente (nas páginas que o pedem) e registra o service worker (só em `https` ou `localhost`). A sessão termina depois de 30 minutos sem uso.

## 5. Funcionamento interno

### 5.1 Camada de dados

`assets/js/dados.js` é a única porta de acesso aos dados.

| Função | O que faz |
| --- | --- |
| `carregar(nome)` | Lê `data/{nome}.json` (ou a API) e soma o que foi cadastrado, quando há um conjunto de "novos" para aquela base |
| `conjunto(nome)` | Lê um conjunto alterável do `localStorage` ou da API; na primeira leitura, usa o arquivo de `data/` |
| `salvar(nome, valor)` | Grava um conjunto alterável, na API se houver, senão no `localStorage` |
| `registrarAcao(quem, acao, alvo)`, `ultimaAcao(alvo)` | Gravam e leem o histórico de ações |
| `novoProtocolo(prefixo)` | Gera o próximo protocolo (`MAT-2026-0006`), pela API ou por um contador local |
| `diarioParaLeitura({soAtivos})` | Devolve o diário cruzado com os estudantes ativos; é o que o boletim da família lê |
| `escolherEstudante(id)` | Dispara o evento `estudante-escolhido` quando aluno ou responsável troca de estudante |
| `reiniciarDados()` | Apaga alterações, `dados-salvos/` e PDFs (o botão "Restaurar dados de demonstração") |

### 5.2 API local

A API de `tools/servidor.ps1` tem cinco rotas: `GET /api/saude`, `GET /api/{nome}`, `PUT /api/{nome}`, `POST /api/protocolo/MAT` e `DELETE /api/dados`. O `PUT` só aceita os conjuntos da lista `$ALTERAVEIS` do próprio script.

### 5.3 Como o cadastro é salvo

1. Os arquivos de `data/` são a base. As telas nunca os alteram.
2. O que alguém cadastra ou muda vai para um conjunto alterável (`escolas-novas`, `atos-novos`, `professores-novos`, `matriculas`, `turmas`, `salas`, `cursos`, `lista-espera` e outros).
3. Ao ler, `mesclar` soma a base e os novos. Um registro com o mesmo `id` substitui o da base (é assim que a edição funciona) e um registro novo entra no fim.
4. Sem a API (Live Server, GitHub Pages, Netlify), os conjuntos ficam no `localStorage`, na chave `portal-academico-squad6-v1`. Com o `iniciar.bat`, ficam em `dados-salvos/*.json`.
5. O PDF de um ato fica no IndexedDB (até 5 MB). O ato guarda só `{id, nome, tamanho}`.

Por isso cada navegador tem a sua própria versão das alterações. Para todos verem os mesmos dados seria preciso um servidor com banco de dados.

### 5.4 Módulos de domínio

Ficam em `assets/js/dominio/`. `assets/js/regras.js` reexporta os principais.

| Área | Módulos |
| --- | --- |
| Matrícula e vagas | `matricula`, `matricula-online`, `portal-matricula`, `vagas`, `demanda`, `movimentacao` |
| Estrutura e turmas | `estrutura`, `turmas`, `niveis`, `vinculos`, `cadastros` |
| Professores e horários | `alocacao`, `habilitacao`, `horario` |
| Notas e frequência | `notas`, `diario-bimestral`, `boletim-semanal`, `sincronizacao` |
| Vida escolar | `vida-escolar`, `plano-aula`, `avisos`, `trajetoria`, `equivalencias` |
| Painéis | `painel`, `hoje`, `impacto-atos` |
| Financeiro | `profin`, `prestacao`, `ficha-profin`, `notas-profin` |
| Senhas e documentos | `senha`, `codigos`, `verificacao` |
| Apoio | `texto` (compara nomes sem acento e sem diferença de maiúsculas) |

### 5.5 Login e sessão

- As contas ficam em `data/usuarios.json`, com senha em texto simples. Todas são fictícias.
- A conferência é feita no navegador e a sessão fica em `sessionStorage`.
- Quem troca a senha grava um resumo SHA-256 no `localStorage` (`portal-senhas`), válido só naquele aparelho.
- Uma senha temporária (gerada pela secretaria ou pela rede) marca a sessão com `trocarSenha`. Até definir uma senha nova, a pessoa só consegue abrir Configurações.
- Contas da rede ligadas a uma DRE veem e alteram só as escolas da sua regional. A regra é aplicada nas telas.
- Num sistema real, login, hash de senha, prazo de sessão e filtro por DRE ficariam no servidor.

### 5.6 Funcionamento offline

O `sw.js` guarda em cache as páginas do aluno e do professor, o CSS, as imagens, os JSON e os módulos que não são de outros perfis. A versão do cache é um resumo SHA-256 dos arquivos. Depois de acrescentar uma tela que precisa abrir offline, rode `node tools/gerar-sw.mjs`.

A fila do diário usa IndexedDB (`idb.js`, `offline.js`, `sincronizacao.js`). Quando a conexão volta, ela sincroniza, e em caso de conflito vale o registro mais recente. O mapa, o QR Code e as fontes externas só abrem sem internet se a pessoa já os tinha visitado antes.

### 5.7 Visual

Os tokens (cores, espaçamentos, raios e tipografia dos quatro temas) estão em `assets/css/tema.css`. Os componentes ficam em `componentes.css` e `painel.css`. Os formulários usam `.campo`, `.entrada` e `.erro`; `campo({prefixo})` evita `id` repetido quando a mesma página tem um formulário de criar e outro de editar. O guia completo está em `MELHORIAS-UI.md`.

## 6. Arquivos de dados

`data/` tem 68 arquivos JSON.

| Grupo | Arquivos |
| --- | --- |
| Rede e escolas | `escolas`, `escolas-novas`, `dres`, `localidades`, `atos`, `atos-novos`, `cursos`, `niveis`, `matrizes`, `carga-horaria`, `componentes-etapa`, `censo-escolar` |
| Pessoas | `usuarios`, `estudantes`, `professores`, `professores-novos`, `professor`, `vinculos`, `rh-servidores`, `equipe-profin` |
| Matrícula e vagas | `matriculas`, `matricula-online`, `solicitacoes`, `vagas`, `lista-espera`, `demanda`, `renovacoes`, `movimentacoes`, `equivalencias` |
| Turmas e aulas | `turmas`, `turmas-rede`, `turmas-rede-novas`, `salas`, `enturmacao`, `alocacoes`, `horarios`, `agenda`, `calendario`, `calendario-escola`, `calendario-rede`, `letivo` |
| Diário e desempenho | `chamadas`, `diario-meta`, `desempenho`, `atencao-turmas`, `registros-aula`, `planos-aula`, `justificativas`, `historico`, `historicos`, `trajetorias`, `aula-a-aula`, `bncc` |
| Comunicação | `avisos`, `avisos-lidos`, `comunicados`, `materiais`, `quiz`, `quiz-resultados`, `enem`, `avisos-confirmacoes` |
| Financeiro | `profin`, `profin-notas`, `declaracoes-gastos`, `repasses-lancados` |
| Assistente e guias | `base-conhecimento`, `arvore-voz`, `tour` |

`letivo.json` define a data de referência da demonstração, 07/10/2026. Ela é o "hoje" das agendas, dos prazos e do horário do dia.

## 7. Assistente de IA

O assistente responde dúvidas de matrícula e do portal. A pergunta passa por um filtro de dados pessoais no navegador, vai ao Worker em `worker/src/index.js` e de lá ao Gemini (`gemini-flash-lite-latest`) ou ao Groq (`llama-3.3-70b-versatile`). O prompt é `prompts/assistente/v1.md` mais a base de conhecimento (22 itens, versão 1.4). A resposta volta em JSON, com `resposta`, `acao` e `na_base`.

Sem `assistenteUrl` em `config.js`, o assistente responde por palavras-chave na mesma base, sem IA (`assets/js/assistente/faqLocal.js`).

Painéis, semáforos, médias, vagas, prazos e relatórios não usam IA. São regras fixas e modelos de texto.

A bateria de 32 perguntas (`prompts/testes/perguntas-teste.json`) ainda não foi executada com a IA real. Parâmetros, proteções, o prompt completo e os testes estão em `DOCUMENTACAO-IA.md`.

## 8. Regras de negócio

Resumo do que o código aplica, em `assets/js/dominio/`. A lista completa está no `README.md`.

Matrícula, vagas e escolas:

- Escola sem ato autorizativo vigente não aparece na matrícula e não abre turma na etapa. O ato entra em alerta 120 dias antes do vencimento.
- A vaga é calculada, ninguém digita: lugares livres nas turmas aprovadas (capacidade, menos matriculados, menos enturmados), descontados os pedidos aguardando confirmação e os confirmados que ainda não têm turma.
- A escola só oferece as séries marcadas em cada ato. Quem marca é a direção.
- Matrícula on-line: CPF obrigatório e com dígitos verificadores válidos; não pode haver dois pedidos ativos para o mesmo CPF; acompanhar o pedido exige protocolo e data de nascimento.
- Na rematrícula o estudante mantém a escola e passa para a série seguinte, sem ocupar vaga nova. Na transferência, a série não muda.
- Procura por bairro é a soma dos pedidos aguardando com a lista de espera. Acima de 120% das vagas é falta, de 90% a 120% é equilíbrio e abaixo de 90% é sobra.

Estrutura, turmas e professores:

- Só a direção cria, muda e apaga turmas, salas, turnos e séries oferecidas. A turma precisa de série com ato vigente, turno da escola, sala livre no turno (a integral ocupa manhã e tarde) e vagas até a capacidade da sala. Série ou nível em uso é desativado, não apagado.
- A enturmação só vale em turma aprovada, da mesma série, sem passar da capacidade da sala.
- O professor de uma disciplina numa turma é um só. A alocação e a grade de horário mudam juntas, e o professor não pode ter duas aulas no mesmo dia e hora.
- A alocação é bloqueada se o professor não for habilitado no componente (concurso e formação) ou se passar da carga horária semanal.
- O município da escola tem de pertencer à DRE escolhida.

Notas, frequência e situação:

- Notas vão de 0 a 10, e as faltas não passam do total de aulas dadas.
- A nota do bimestre é prova (60%), atividade (30%) e presença (10%). Cada nota é lançada uma vez e fica travada, e só o bimestre em andamento abre.
- A média do ano é a média dos quatro bimestres.
- Situação por matéria: média de 6 ou mais aprova, de 4 a 5,9 fica em recuperação e abaixo de 4 reprova. Frequência abaixo de 75% reprova, pela LDB.
- A margem de faltas é o que sobra do limite de 25% das aulas dadas até hoje.
- Para retirar uma falta é preciso escolher a data e um motivo da lista, que fica registrado na chamada.

Semáforo (sempre com cor, símbolo e palavra):

- Nota: verde com 6,0 ou mais, amarelo de 4,0 a 5,9, vermelho abaixo de 4,0.
- Frequência: verde com 85% ou mais, amarelo de 75% a 84,9%, vermelho abaixo de 75%.
- Prazo: vermelho se vencido ou a até 3 dias.
- Mapa de calor: média de 5,0 a 5,9 chama atenção (amarelo) e abaixo de 5,0 é risco (vermelho). A situação oficial da matéria continua pelas faixas de 6 e de 4.
- PROFIN: prestação entregue é verde, atrasada é vermelha (e pode suspender o repasse) e a que vence em até 30 dias é amarela. O pior caso define a situação da escola.

Calendário, avisos e estudo:

- A SEED define feriados, recessos e bimestres, e a direção organiza as datas da escola dentro disso. Dia letivo é dia de semana dentro de um bimestre, sem feriado nem dia sem aula, mais os sábados letivos. O mínimo é de 200 (LDB, art. 24, I).
- Prova, reunião de pais, sábado letivo e evento não podem cair em feriado, recesso ou domingo.
- Aviso de pendência: prestação atrasada ou perto do prazo, saldo parado, declaração devolvida, valor glosado, pendência anotada pelo PROFIN e ato vencido ou perto de vencer. A direção confirma a leitura de cada aviso, não existe confirmar todos, e confirmar não resolve a pendência.
- Quiz de reforço: vale a nota mais recente abaixo de 6,0. O quiz indicado é o da mesma matéria e do mesmo bimestre, e sem quiz para aquele bimestre não há indicação.
- Situação por DR: vermelho só para o que segura o repasse no fechamento do ano, que é prestação vencida sem entrega, declaração devolvida, valor glosado ou pendência anotada pelo PROFIN ainda aberta. Prazo que ainda não venceu, saldo parado e rascunho sem enviar ficam verdes ali.

Documentos:

- As declarações têm numeração `DEC-ano-número` e marca-d'água de documento simulado.
- Equivalência de histórico: mesmo componente (com sinônimos) e carga de pelo menos 75% da rede é equivalente; carga menor pede complementação; componente não cursado ou nota abaixo de 6 vira pendência de adaptação.
- Ações irreversíveis pedem confirmação.

## 9. Testes

Sem instalar nada, com Node 22 ou mais novo:

```bash
node tools/testar-painel.mjs         # semáforo, margem de faltas, nota necessária, agenda, horários, prioridades, PROFIN
node tools/testar-cadastros.mjs      # níveis, estrutura, turmas, alocação, matrícula on-line, vagas, atos, senha, vida escolar, plano de aula, movimentação, avisos
node tools/verificar-contraste.mjs   # contraste dos tokens nos quatro temas
node tools/gerar-prototipo.mjs       # atualiza o protótipo em arquivo único com os dados e regras atuais
node tools/gerar-sw.mjs              # recalcula a lista e a versão do cache do sw.js
node tools/testar-assistente.mjs <proxy> <site>   # as 32 perguntas, com a IA real
```

As telas foram percorridas no Chromium com Playwright em 360, 768 e 1440 px, sem erro de console, sem rolagem lateral e sem `id` repetido. Esses roteiros não estão no repositório.

## 10. Publicação

- Netlify: o `netlify.toml` publica a raiz (`publish = "."`), sem build, a cada commit no `main`. Com o repositório privado, o Netlify só compila commits de membros da conta; o repositório agora é público.
- GitHub Pages: em Settings, Pages, Source, escolha GitHub Actions. Sem o Pages ativado, o workflow só avisa e termina sem erro.
- GitLab Pages: o `.gitlab-ci.yml` publica a cada commit na branch principal.
- Local: Live Server, `python3 -m http.server 5500` ou `iniciar.bat` no Windows (com a API de gravação).

Chaves e variáveis do assistente estão no `GUIA-DE-IMPLANTACAO.md`.

## 11. Limitações

- O login não é seguro: senha em texto simples, conferida no navegador.
- Senha trocada, justificativa de falta, transferência e pedidos de balcão valem só no aparelho em que foram feitos.
- A transferência chega à secretaria de destino, mas a demonstração só tem a secretaria de uma escola. A outra ponta só é testada.
- O diário só tem Matemática. As outras matérias vêm de `data/desempenho.json`.
- O plano de aula confere se o código da BNCC existe e se combina com o ano da turma. O texto das 1.487 habilidades vem do dataset aberto bncc.dev, em `data/bncc.json`.
- As questões do Banco ENEM são inéditas, no formato da prova, e não cópias das provas do Inep. Os acertos da turma por habilidade (`data/quiz-resultados.json`) são tentativas de demonstração.
- O CPF é conferido só pelos dígitos verificadores.
- As datas da matrícula on-line seguem o calendário 2026 da SEDUC, mas o portal não bloqueia pedidos fora delas.
- O código de verificação de um documento prova que o conteúdo bate com `data/`, não quem o emitiu nem quando.
- Escolas, pessoas, CPFs, coordenadas, distâncias e demanda são fictícios. As datas e os prazos da base do assistente precisam de revisão humana antes de qualquer uso real.

O `README.md` traz a lista completa, por funcionalidade.

## 12. Outros documentos

`README.md` (como rodar e contas de teste), `GUIA-DE-IMPLANTACAO.md`, `DOCUMENTACAO-IA.md`, `prompts/CHANGELOG.md`, `prompts/FALHAS-DE-PROMPT.md`, `MELHORIAS-UI.md` (design system), `ANALISE-POR-PERFIL.md`, `CHECKLIST-PROTOTIPACAO.md` e a pasta `wireframes/`.
