# Documentação do projeto: Portal Acadêmico (Squad 6)

Documento de referência do projeto. Reúne em um só lugar **o que o sistema é, como é organizado, como funciona por dentro, quais regras aplica, como é testado e publicado e o que ele ainda não faz**. Para detalhes de cada assunto, cada seção aponta o documento específico.

| Se você quer… | Vá para |
| --- | --- |
| Rodar o portal e ver as contas de teste | [`README.md`](README.md) |
| Recriar o ambiente do zero (chaves e variáveis) | [`GUIA-DE-IMPLANTACAO.md`](GUIA-DE-IMPLANTACAO.md) |
| Entender a IA, os prompts e os testes do assistente | [`DOCUMENTACAO-IA.md`](DOCUMENTACAO-IA.md), [`prompts/CHANGELOG.md`](prompts/CHANGELOG.md), [`prompts/FALHAS-DE-PROMPT.md`](prompts/FALHAS-DE-PROMPT.md) |
| Ver o design system (cores, tipografia, componentes) | [`MELHORIAS-UI.md`](MELHORIAS-UI.md) |
| Ver o que cada perfil já tem e o que falta | [`ANALISE-POR-PERFIL.md`](ANALISE-POR-PERFIL.md), [`CHECKLIST-PROTOTIPACAO.md`](CHECKLIST-PROTOTIPACAO.md) |
| Ver os wireframes e fluxos | [`wireframes/`](wireframes/) (abra `wireframes/index.html`) |

---

## 1. Visão geral

### 1.1 Objetivo

Protótipo navegável e funcional de um **portal acadêmico para a rede estadual de ensino de Sergipe** (SEED/SE e as Diretorias Regionais, as DREs). Ele reúne, em uma única base de código, o que hoje costuma estar espalhado: matrícula, diário de classe, notas e frequência, vagas, turmas, atos autorizativos, prestação de contas do PROFIN e atendimento por um assistente.

O projeto existe para **validar a experiência e as regras de negócio com dados simulados**, antes de qualquer sistema definitivo. Por isso:

- **Todos os dados são fictícios** (escolas, pessoas, CPFs, notas).
- **Não há servidor de contas**: o login separa as visões na demonstração, mas não protege nada (seção 5.5).
- Cada alteração feita pelas telas vale **só no navegador** em que foi feita (seção 5.3).

### 1.2 Para quem é (os oito perfis + família)

| Perfil | Quem é | Página inicial | Telas |
| --- | --- | --- | --- |
| **Família** (sem login) | Quem vai matricular um estudante ou acompanhar um pedido | `familia/matricula.html` | 4 |
| **Aluno** | Estudante, com visual que muda por faixa etária (anos iniciais, finais, ensino médio) | `aluno/index.html` | 13 |
| **Responsável** | Mãe, pai ou responsável legal de um ou mais estudantes | `responsavel/index.html` | 6 |
| **Professor** | Diário, notas, plano e registro de aula | `professor/index.html` | 11 |
| **Coordenação pedagógica** | Desempenho das turmas, horários, registros de aula | `coordenador/index.html` | 6 |
| **Direção** | Estrutura da escola, turmas, vagas, financeiro | `diretor/index.html` | 11 |
| **Secretaria** | Matrículas, justificativas, transferências, enturmação, alocação | `escola/index.html` | 13 |
| **Rede (SEED e DRE)** | Atos autorizativos, escolas, cadastros, cursos, mapa de vagas | `rede/atos.html` | 10 |
| **PROFIN** | Análise financeira das escolas e prestação de contas | `profin/index.html` | 6 |

### 1.3 Princípios de projeto

1. **Sem build, sem dependência obrigatória.** HTML, CSS e JavaScript puros (módulos ES). Abre em qualquer servidor estático.
2. **Regras fora das telas.** Toda regra de negócio é função pura em `assets/js/dominio/`, testada em Node sem navegador (seção 9).
3. **Número e prazo não são "criados" por IA.** Semáforos, médias, vagas, prazos e relatórios usam regras fixas e modelos de texto. A IA só aparece no assistente de dúvidas, e é opcional (seção 7).
4. **Acessibilidade e leitura simples.** Português claro, voz em vários pontos (boletim falado, guia por voz, tour, assistente), modo escuro, alto contraste e fonte maior. Cor nunca é o único sinal: o semáforo sempre vem com **cor, símbolo e palavra**.
5. **Mobile primeiro.** O layout foi pensado para celular; no computador o menu vira barra lateral.
6. **Funciona sem internet onde importa.** Parte do aluno e do professor abre offline (PWA); o diário do professor tem fila de sincronização.

---

## 2. Tecnologias

| Camada | O que é usado | Observação |
| --- | --- | --- |
| Linguagem | HTML5, CSS3, JavaScript (módulos ES, sem transpilação) | Sem framework, sem bundler |
| Layout | Grade do Bootstrap (via CDN) + CSS próprio | O visual vem dos tokens de `assets/css/tema.css` |
| Mapa | Leaflet + tiles do OpenStreetMap (CDN) | Sem internet, lista e tabela substituem o mapa |
| QR Code | `qrcodejs` (guardado em cache na primeira visita) | Em `assets/js/qr.js` |
| Voz | `speechSynthesis` do navegador | Sem reconhecimento de fala |
| Armazenamento local | `localStorage`, `sessionStorage`, IndexedDB | Ver seção 5 |
| Offline | Service Worker (`sw.js`) + manifesto PWA | `sw.js` é gerado por `tools/gerar-sw.mjs` |
| Dados | Arquivos JSON em `data/` | Base simulada; 50+ conjuntos |
| Servidor local (opcional) | `tools/servidor.ps1` (PowerShell) ou `python3 -m http.server` | Com o PowerShell há uma API de gravação em disco |
| Assistente de IA (opcional) | Cloudflare Worker (`worker/`) → Google Gemini (principal) ou Groq (reserva) | A chave fica só no Worker |
| Testes | Node 22+ (`node tools/*.mjs`) e roteiros Playwright (fora do repositório) | Sem instalar pacotes |
| Publicação | Netlify (`netlify.toml`), GitHub Pages (`.github/workflows/pages.yml`), GitLab Pages (`.gitlab-ci.yml`) | Todos publicam a raiz, sem comando de build |

---

## 3. Estrutura de pastas

```
projeto-squad-6/
├── index.html · login.html · configuracoes.html · verificar.html · 404.html
├── config.js · manifest.json · sw.js · netlify.toml
├── sistema-academico-seed-prototipo.html   protótipo em arquivo único (duplo clique)
├── aluno/ responsavel/ professor/ coordenador/ diretor/ escola/ rede/ profin/ familia/
├── assets/
│   ├── css/    tema · componentes · layout · painel · acesso · assistente · balcao · documento · mapa · matricula-seduc · tour
│   ├── img/    ícones do PWA e imagens
│   └── js/
│       ├── (núcleo)      app · auth · dados · estado · regras · ui · acessibilidade · tema-inicial · tour · offline · idb · arquivos · qr · dre · solicitacoes · painel-dados · prestacao-dados · avisos-dados · movimentacoes-dados
│       ├── dominio/      regras de negócio (34 módulos, funções puras)
│       ├── componentes/  peças de tela reutilizáveis (14)
│       ├── paginas/      um módulo por página (73)
│       ├── assistente/   chat, serviço de IA, FAQ local, voz, filtro de dados pessoais, mensagens
│       ├── matricula/    formulário único de matrícula e rascunho por link
│       └── mapa/         mapa de escolas e de vagas
├── data/          dados simulados (JSON) e base de conhecimento do assistente
├── prompts/       prompt do assistente, histórico de versões, bateria de testes, prompts que falharam
├── worker/        proxy do assistente (Cloudflare Worker)
├── tools/         testes, geradores e servidor local
├── wireframes/    110 quadros e fluxos em HTML
├── .github/workflows/pages.yml · .gitlab-ci.yml
└── *.md           documentação (seção 11)
```

Cada pasta de perfil contém só HTML fino: o `<main>` vazio, o menu e um `<script type="module">` que importa a página correspondente em `assets/js/paginas/`. A lógica nunca fica no HTML.

---

## 4. Funcionalidades por perfil

Os menus abaixo são os reais (definidos em `MENUS` de `assets/js/app.js`).

| Perfil | Telas do menu |
| --- | --- |
| **Família** | Matrícula · Acompanhar pedido · Escolas com vaga (mapa) · Ouvir instruções (guia por voz) |
| **Aluno** | Início · Notas e faltas · Frequência · Meu horário · Provas e rotina · Quiz · Carteirinha · Vida escolar (linha do tempo) · Boletim falado · Documentos · Calendário e avisos · Meus dados · Configurações |
| **Responsável** | Início · Notas e faltas · Justificar falta · Calendário e avisos · Matrícula e documentos · Configurações |
| **Professor** | Minhas turmas · Diário de classe · Notas · Registro de aula · Plano de aula · Mapa de calor · Meu horário · Materiais e planos · Comunicados · Avisos · Configurações |
| **Coordenação** | Turmas e desempenho · Comparar turmas · Registros de aula · Reunião pedagógica · Horários · Configurações |
| **Direção** | Visão da escola · Estrutura da escola · Turmas · Vagas · Mapa de calor · Tela de reunião · Comunicados · Financeiro (PROFIN) · Prestação de contas · Atos autorizativos · Configurações |
| **Secretaria** | Início · Solicitações · Justificativas · Matrículas · Estudantes · Transferências · Enturmação · Alocação · Professores · Acessos e senhas · Equivalências · Avisos · Configurações |
| **Rede** | Atos autorizativos · Escolas · Cadastros · Cursos · Mapa de vagas · Professores · Matrizes e carga horária · Equipe do PROFIN · Acessos e senhas · Configurações |
| **PROFIN** | Painel por escola · Ficha da escola · Análise das declarações · Relatório consolidado · Equipe do PROFIN · Configurações |

### 4.1 Funcionalidades transversais

| Funcionalidade | Onde | O que faz |
| --- | --- | --- |
| Login por perfil e proteção de rotas | `login.html`, `assets/js/auth.js` | Redireciona ao login certo; mostrar senha, aviso de Caps Lock, erros específicos |
| Configurações | `configuracoes.html` | Aparência, fonte, conta, **alterar senha**, restaurar a demonstração |
| Senha temporária | `escola/acessos.html`, `rede/acessos.html` | A secretaria ou a rede gera uma senha provisória; quem entra com ela só consegue usar Configurações até definir a nova |
| Guia de primeiro acesso | botão "Como usar" | 4 a 6 passos por visão, com leitura em voz alta |
| Modo escuro, alto contraste e fonte maior | cabeçalho | Quatro temas; contraste conferido por script |
| Assistente de dúvidas | botão "Tirar dúvida" | Texto e voz; IA opcional, com reserva por perguntas frequentes |
| Avisos lidos e não lidos | `componentes/avisos.js` | Marcação por usuário do login, guardada no aparelho |
| Declaração e verificação | `aluno/declaracao.html`, `verificar.html` | Código SHA-256 + QR; a página pública recalcula o código a partir de `data/` |
| Carteirinha digital (PWA) | `aluno/carteirinha.html` | QR, faixa com data e hora, abre sem internet |
| Diário offline | `professor/diario.html` | Fila em IndexedDB, sincronização com conflito resolvido pelo registro mais recente |
| Mapas | `familia/mapa.html`, `rede/mapa.html` | Escolas por distância; demanda × oferta por bairro |
| Modo balcão | Secretaria › Matrículas | Mesmo formulário da família, em layout ampliado |
| Continuar em outro aparelho | qualquer passo da matrícula | Link e QR com o rascunho no fragmento `#` do endereço |
| Histórico de ações | todas as ações sensíveis | Quem fez e quando (`registrarAcao`) |

### 4.2 Fluxos principais

| Fluxo | Quem faz | Passo a passo |
| --- | --- | --- |
| **Matrícula** | Família → Secretaria | A família escolhe uma escola **com vaga e ato vigente**, preenche o formulário e recebe um protocolo (`MAT-AAAA-NNNN`) → a secretaria analisa em Solicitações → confirma, recusa ou pede ajuste → o estudante é enturmado em uma turma da mesma série |
| **Justificativa de falta** | Responsável → Secretaria | O responsável anexa o motivo (só nome e tamanho do arquivo ficam registrados) → a secretaria aprova ou recusa → a falta fica **abonada** na chamada, com a data |
| **Transferência e cancelamento** | Secretaria | A escola inicia o pedido → a secretaria de destino aceita → o estudante segue na mesma série. O cancelamento libera a vaga |
| **Plano e registro de aula** | Professor → Coordenação | O professor registra a aula (e, com ela, a chamada) e monta o plano com habilidades da BNCC → a coordenação vê os registros; um alerta aparece quando falta registro |
| **Alocação** | Secretaria | Escolhe o professor de cada disciplina de cada turma; a grade de horário muda junto; bloqueia professor não habilitado ou acima da carga |
| **Ato autorizativo** | Rede | Cadastra o ato (com PDF); alerta a 120 dias do vencimento com botão de renovar; o ato anterior vai para o histórico |
| **Prestação de contas** | Direção → PROFIN | A direção declara gastos por categoria → o PROFIN analisa e devolve (aprova ou pede correção) → a situação da escola é o pior caso entre as categorias |

---

## 5. Arquitetura e funcionamento interno

### 5.1 Visão em camadas

```
 Página (HTML fino)
      │  import
      ▼
 assets/js/paginas/*.js ── monta a tela, trata eventos
      │ usa                         │ usa
      ▼                             ▼
 componentes/*.js            dominio/*.js  ← regras puras, testadas em Node
      │                             ▲
      ▼                             │ recebem dados prontos
 dados.js  ◄── carregar / conjunto / salvar / registrarAcao
      │
      ├─ data/*.json                    (base, somente leitura)
      ├─ localStorage (estado.js)       (alterações, sem API)
      ├─ API local (tools/servidor.ps1) (alterações em disco, com iniciar.bat)
      └─ IndexedDB (arquivos.js)        (PDFs de atos)
```

- **Páginas** só orquestram. **Regras** não conhecem o DOM nem o `fetch`: recebem listas e devolvem resultados, o que permite testá-las em Node.
- Cada página chama `iniciar()` de `app.js`, que confere o login, monta cabeçalho, menu (a partir de `MENUS`) e breadcrumb, aplica tema, escala de fonte, níveis e vínculos, define a data de referência, liga o botão "Como usar" e o assistente (nas páginas que o pedem), registra o service worker (em `https` ou `localhost`) e encerra a sessão após **30 minutos sem uso**.

### 5.2 Camada de dados (`assets/js/dados.js`)

| Função | Para quê |
| --- | --- |
| `carregar(nome)` | Lê `data/{nome}.json` (ou a API) e junta com o que foi cadastrado, quando existe conjunto de "novos" para a base |
| `conjunto(nome)` | Lê um conjunto alterável: do `localStorage`/API; na primeira vez, do arquivo de `data/` |
| `salvar(nome, valor)` | Grava um conjunto alterável (API se houver; senão `localStorage`) |
| `registrarAcao(quem, acao, alvo)` / `ultimaAcao(alvo)` | Histórico de quem fez o quê e quando |
| `novoProtocolo(prefixo)` | Próximo número (`MAT-2026-0006`…), pela API ou por contador local |
| `diarioParaLeitura({soAtivos})` | Diário já cruzado com estudantes ativos; alimenta o boletim da família |
| `escolherEstudante(id)` | Dispara o evento `estudante-escolhido` (o aluno ou o responsável troca de estudante) |
| `reiniciarDados()` | Apaga alterações, `dados-salvos/` e PDFs ("Restaurar dados de demonstração") |

### 5.3 Como o cadastro é salvo

1. Os arquivos de `data/` são a **base** e nunca são alterados pelas telas.
2. O que alguém cadastra ou muda fica em um **conjunto alterável** (`escolas-novas`, `atos-novos`, `professores-novos`, `matriculas`, `turmas`, `salas`, `cursos`, `lista-espera`…).
3. Ao ler, `mesclar` soma base + novos: registro com o mesmo `id` **substitui** o da base (é assim que a edição funciona); registro novo entra no fim.
4. Sem a API (Live Server, GitHub/GitLab/Netlify), os conjuntos ficam no `localStorage`, chave `portal-academico-squad6-v1`. Com `iniciar.bat`, vão para `dados-salvos/*.json` pela API do `tools/servidor.ps1`, que só aceita gravar nos conjuntos da lista `$ALTERAVEIS`.
5. PDFs de ato ficam no IndexedDB (até 5 MB); o ato guarda só `{id, nome, tamanho}`.

**Consequência:** cada navegador tem a sua versão das alterações. Para todos verem o mesmo, seria preciso servidor e banco de dados.

API local (`tools/servidor.ps1`): `GET /api/saude`, `GET /api/{nome}`, `PUT /api/{nome}` (só conjuntos alteráveis), `POST /api/protocolo/MAT`, `DELETE /api/dados`.

### 5.4 Módulos de domínio (`assets/js/dominio/`)

Funções puras, uma responsabilidade por arquivo:

| Área | Módulos | Responsabilidade |
| --- | --- | --- |
| **Matrícula e vagas** | `matricula`, `matricula-online`, `portal-matricula`, `vagas`, `demanda`, `movimentacao` | Séries, atos vigentes, formulário e validações (CPF, protocolo), vagas calculadas, procura por bairro, transferência e cancelamento |
| **Estrutura e turmas** | `estrutura`, `turmas`, `niveis`, `vinculos`, `cadastros` | Turnos, salas, séries oferecidas, turma com sala livre, níveis e tipos de vínculo, cadastros da rede |
| **Pessoas e carga** | `alocacao`, `habilitacao`, `horario` | Professor × disciplina × turma, habilitação por concurso/formação, carga semanal, grade sem choque |
| **Notas e frequência** | `notas`, `diario-bimestral`, `boletim-semanal`, `sincronizacao` | Média, situação, frequência, nota por bimestre (prova 60% + atividade 30% + presença 10%), boletim falado, fila offline |
| **Vida escolar** | `vida-escolar`, `plano-aula`, `avisos`, `trajetoria`, `equivalencias` | Registro de aula, justificativa e abono, plano com BNCC, avisos lidos, linha do tempo, equivalência de histórico |
| **Painéis** | `painel`, `hoje`, `impacto-atos` | Semáforo, margem de faltas, nota necessária, prazos, agenda, data de referência, prioridade de atos |
| **Financeiro** | `profin`, `prestacao`, `ficha-profin`, `notas-profin` | Prestação por categoria, declaração de gastos, ficha da escola, anotações |
| **Segurança e documentos** | `senha`, `codigos`, `verificacao` | Regras de senha, os dois códigos do estudante (aluno × matrícula), código SHA-256 de verificação |
| **Apoio** | `texto` | Texto sem acento e caixa, para comparar nomes |

`assets/js/regras.js` reexporta os módulos principais para quem prefere um único ponto de entrada.

### 5.5 Autenticação e sessão (somente protótipo)

- Contas em `data/usuarios.json`, com senha em texto simples e todas fictícias.
- A conferência acontece no navegador; a sessão fica em `sessionStorage` (`{perfil, login, nome, papel, refId, escolaId, dre, trocarSenha}`).
- **Troca de senha:** guarda o resumo SHA-256 em `localStorage` (`portal-senhas`), só no aparelho. **Senha temporária:** guardada como `{h, t:true}`; a sessão recebe `trocarSenha` e `app.js` redireciona para `configuracoes.html?trocar=1` até a pessoa definir a nova.
- **Escopo por DRE:** contas da rede com `dre` veem e alteram só as escolas da sua regional (regra aplicada nas telas).
- Em produção, login, hash, sessão com prazo e filtro por DRE ficam no servidor.

### 5.6 PWA e funcionamento offline

- `sw.js` guarda em cache o núcleo (aluno, professor, CSS, imagens, JSON, módulos que não são de outros perfis). A versão do cache é um resumo SHA-256 dos arquivos: **depois de acrescentar telas que precisam abrir offline, rode `node tools/gerar-sw.mjs`**.
- O diário do professor usa uma fila em IndexedDB (`idb.js`, `offline.js`, `sincronizacao.js`). Ao voltar a conexão, sincroniza; em conflito, vale o registro mais recente.
- QR, mapa e fontes externas dependem de visita anterior com internet.

### 5.7 Design system

Tokens em `assets/css/tema.css` (cores, espaçamentos, raios, tipografia, quatro temas). Componentes em `componentes.css` e `painel.css` (semáforo, anel de frequência, mapa de calor, barras, agenda, quiz). Formulários usam `.campo/.entrada/.erro`, e `campo({prefixo})` evita IDs repetidos quando a mesma página tem formulário de criar e de editar. Guia completo em [`MELHORIAS-UI.md`](MELHORIAS-UI.md). O contraste dos tokens é conferido em todos os temas por `tools/verificar-contraste.mjs`.

---

## 6. Dados

### 6.1 Arquivos em `data/`

| Grupo | Arquivos |
| --- | --- |
| **Rede e escolas** | `escolas`, `escolas-novas`, `dres`, `localidades`, `atos`, `atos-novos`, `cursos`, `niveis`, `matrizes`, `carga-horaria`, `componentes-etapa`, `censo-escolar` |
| **Pessoas** | `usuarios`, `estudantes`, `professores`, `professores-novos`, `professor`, `vinculos`, `rh-servidores`, `equipe-profin` |
| **Matrícula e vagas** | `matriculas`, `matricula-online`, `solicitacoes`, `vagas`, `lista-espera`, `demanda`, `renovacoes`, `movimentacoes`, `equivalencias` |
| **Turmas e aulas** | `turmas`, `turmas-rede`, `turmas-rede-novas`, `salas`, `enturmacao`, `alocacoes`, `horarios`, `agenda`, `calendario`, `letivo` |
| **Diário e desempenho** | `chamadas`, `diario-meta`, `desempenho`, `atencao-turmas`, `registros-aula`, `planos-aula`, `justificativas`, `historico`, `historicos`, `trajetorias` |
| **Comunicação** | `avisos`, `avisos-lidos`, `comunicados`, `materiais`, `quiz` |
| **Financeiro** | `profin`, `profin-notas`, `declaracoes-gastos`, `repasses-lancados` |
| **Assistente e guias** | `base-conhecimento`, `arvore-voz`, `tour` |

`data/letivo.json` define a **data de referência** da demonstração (07/10/2026): é o "hoje" de agendas, prazos e horário do dia.

### 6.2 Limite honesto dos dados

Dados e contas são fictícios. Documentos emitidos levam marca-d'água de "documento simulado". O código de verificação prova que o conteúdo bate com `data/`, **não** quem emitiu nem quando.

---

## 7. Assistente de IA (resumo)

| Item | Valor |
| --- | --- |
| Caminho | Navegador (filtro de dados pessoais) → Cloudflare Worker (`worker/src/index.js`) → Gemini (`gemini-flash-lite-latest`) ou Groq (`llama-3.3-70b-versatile`) |
| Prompt | `prompts/assistente/v1.md` + base de conhecimento (20 itens, versão 1.3) |
| Parâmetros | temperatura 0,2 · 300 tokens · saída forçada em JSON `{resposta, acao, na_base}` · limite de 25 s |
| Proteções | Chave só no Worker · origem permitida · pergunta ≤ 300 letras · ação em lista fechada · pausa após 3 falhas · cota 429 bloqueia por 60 s |
| Sem IA | `assistenteUrl` vazio em `config.js` → responde por palavras-chave pela mesma base (`faqLocal.js`) |
| Testes | 30 perguntas (`prompts/testes/perguntas-teste.json`) e `?simular=ok\|lento\|cota\|erro\|invalida` |

A bateria **com a IA real ainda não foi executada nem registrada**. Detalhes em [`DOCUMENTACAO-IA.md`](DOCUMENTACAO-IA.md).

---

## 8. Regras de negócio

Resumo das regras aplicadas pelo código (fonte: `assets/js/dominio/`). A lista completa está na seção "Regras de negócio implementadas" do [`README.md`](README.md).

**Matrícula, vagas e escolas**
- Escola **sem ato autorizativo vigente** não aparece na matrícula e não abre turma na etapa. Alerta a 120 dias do vencimento.
- **Vaga é calculada**, ninguém digita: lugares livres nas turmas aprovadas (capacidade − matriculados − enturmados), menos pedidos aguardando confirmação e confirmados ainda sem turma.
- A escola só oferece as séries marcadas em cada ato; quem marca é a direção.
- Matrícula on-line: CPF obrigatório e válido (dígitos verificadores); sem dois pedidos ativos para o mesmo CPF; acompanhamento pede protocolo e data de nascimento.
- Rematrícula mantém a escola e passa para a série seguinte, sem consumir vaga nova. Na transferência, a série se mantém.
- Procura por bairro = pedidos aguardando + lista de espera; acima de 120% das vagas é **falta**, de 90% a 120% **equilíbrio**, abaixo de 90% **sobra**.

**Estrutura, turmas e professores**
- Só a **direção** cria, muda e apaga turmas, salas, turnos e séries oferecidas. Turma: série com ato vigente, turno da escola, sala livre no turno (integral ocupa manhã e tarde), vagas até a capacidade da sala. Série ou nível em uso é desativado, não apagado.
- Enturmação só em turma aprovada, da mesma série e sem passar da capacidade.
- O professor de uma disciplina numa turma é **um só**; alocação e grade mudam juntas. Sem duas aulas no mesmo dia e hora.
- Alocação bloqueada se o professor não for habilitado no componente (concurso e formação) ou passar da carga semanal.
- O município da escola tem de ser da DRE escolhida; a conta de uma DRE altera só as escolas da sua regional.

**Notas, frequência e situação**
- Notas de 0 a 10; faltas até o total de aulas dadas. Nota do bimestre = prova (60%) + atividade (30%) + presença (10%); cada nota é lançada **uma vez** e fica travada; só o bimestre em andamento abre.
- Média do ano = média dos quatro bimestres. **Situação por matéria:** média ≥ 6 aprova; de 4 a 5,9 recuperação; abaixo de 4 reprova; **frequência abaixo de 75% reprova** (LDB).
- Margem de faltas: limite de 25% das aulas dadas até hoje; a margem é o que sobra.
- Retirar uma falta exige data e motivo da lista, que fica na chamada. Falta justificada pelo responsável e aprovada pela secretaria vira abono.

**Semáforo (sempre cor + símbolo + palavra)**
- Nota: verde ≥ 6,0 · amarelo 4,0–5,9 · vermelho < 4,0.
- Frequência: verde ≥ 85% · amarelo 75–84,9% · vermelho < 75%.
- Prazo: vermelho se vencido ou em até 3 dias.
- PROFIN: prestação entregue é verde; atrasada é vermelha (pode suspender o repasse); a vencer em até 30 dias é amarela; o pior caso decide a situação da escola.

**Documentos e histórico**
- Declarações de matrícula, frequência e transferência numeradas (`DEC-ano-número`) com marca-d'água de simulado.
- Equivalência de histórico: mesmo componente (com sinônimos) e carga de ao menos 75% da rede é equivalente; carga menor pede complementação; componente não cursado ou nota < 6 vira pendência de adaptação.
- Ações irreversíveis pedem confirmação; confirmações, recusas, aprovações, enturmações, alocações, chamadas e declarações ficam no histórico (quem e quando).

---

## 9. Testes e qualidade

| Verificação | Comando | O que cobre |
| --- | --- | --- |
| Regras dos painéis | `node tools/testar-painel.mjs` | Semáforo, margem de faltas, nota necessária, agenda, horários, prioridades, PROFIN |
| Cadastros e regras da rede | `node tools/testar-cadastros.mjs` | Níveis e vínculos, estrutura e turmas, alocação e grade, matrícula on-line, vagas, procura por bairro, atos, senha, vida escolar, plano de aula, movimentação, avisos |
| Contraste | `node tools/verificar-contraste.mjs` | Tokens nos quatro temas |
| Assistente (com IA real) | `node tools/testar-assistente.mjs <proxy> <site>` | 30 perguntas, 6,5 s entre elas; salva `prompts/testes/resultado-AAAA-MM-DD.json` |
| Protótipo em arquivo único | `node tools/gerar-prototipo.mjs` | Sincroniza `sistema-academico-seed-prototipo.html` com dados e regras |
| Cache offline | `node tools/gerar-sw.mjs` | Recalcula a lista e a versão do `sw.js` |

Além dos scripts, as telas foram percorridas no Chromium (Playwright) em 360, 768 e 1440 px, sem erro de console, sem rolagem lateral e sem `id` repetido. Esses roteiros de navegador **não** fazem parte do repositório.

---

## 10. Publicação e operação

| Destino | Como |
| --- | --- |
| **Netlify** (endereço público) | Conectado ao repositório; `netlify.toml` publica a raiz (`publish = "."`), sem build, a cada commit no `main` |
| **GitHub Pages** | *Settings › Pages › Source: GitHub Actions*; o workflow publica no push e só avisa (sem falhar) se o Pages não estiver ativado |
| **GitLab Pages** | `.gitlab-ci.yml` publica a cada commit na branch principal |
| **Local** | Live Server, `python3 -m http.server 5500` ou `iniciar.bat` (Windows, com API) |

O repositório é público. No Netlify, repositório privado só compila commits de membros verificados da conta; público, esse bloqueio não existe. O passo a passo com chaves e variáveis do assistente está no [`GUIA-DE-IMPLANTACAO.md`](GUIA-DE-IMPLANTACAO.md).

**Fluxo de trabalho da equipe:** uma branch por história, merge request revisado por outra pessoa, "Assistido por IA" na descrição quando houver contribuição relevante de IA, e nunca commitar `worker/.dev.vars` nem colar chaves ou dados pessoais em ferramentas de IA.

---

## 11. Mapa dos documentos do repositório

| Arquivo | Conteúdo |
| --- | --- |
| `README.md` | Entrada: como rodar, contas de teste, funcionalidades, regras, limitações, publicação |
| `DOCUMENTACAO.md` | Este documento |
| `DOCUMENTACAO-IA.md` | APIs de IA, engenharia de prompt, proteções e testes |
| `GUIA-DE-IMPLANTACAO.md` | Recriar o ambiente: chaves, variáveis, Worker, publicação |
| `prompts/` | Prompt versionado, `CHANGELOG.md`, `FALHAS-DE-PROMPT` (.md e .pdf), bateria de testes |
| `ANALISE-POR-PERFIL.md` | O que cada perfil tem e o que falta |
| `CHECKLIST-PROTOTIPACAO.md` | Conferência item a item do checklist de prototipação |
| `AUDITORIA.md`, `MELHORIAS.md`, `SUGESTOES.md`, `PLANO-FUNCIONALIDADES.md` | Auditoria, melhorias feitas, ideias futuras e plano |
| `DIAGNOSTICO-UI.md`, `MELHORIAS-UI.md` | Diagnóstico visual e guia do design system |
| `SINAIS-DE-IA.md` | Pontos do projeto em que há (ou não) IA |
| `wireframes/` | 110 quadros e fluxos de todas as telas |

---

## 12. Limitações e próximos passos

### 12.1 O que o protótipo **não** é

- **Não é seguro:** login no navegador, senha em texto simples, sessão em `sessionStorage`. Serve para separar visões, não para proteger dados.
- **Não compartilha dados:** cada navegador tem as suas alterações; senha trocada, justificativa, transferência e pedidos de balcão valem só no aparelho. A transferência chega à secretaria de destino, mas a demonstração só tem a secretaria de uma escola.
- **Não usa dados reais:** escolas, pessoas, CPFs, coordenadas, distâncias e demanda são fictícios. O diário só tem Matemática; as demais matérias vêm de `data/desempenho.json`.
- **Não confere conteúdo oficial:** o plano de aula valida o formato do código BNCC e o ano da turma, não o texto da habilidade; o CPF é conferido só pelos dígitos verificadores; as datas da matrícula on-line seguem o calendário 2026 da SEDUC, mas o portal não bloqueia pedidos fora delas.
- **Depende de internet em partes:** mapa (tiles), QR offline (precisa de visita anterior) e fontes externas.
- **IA ainda sem bateria real registrada**, com base de conhecimento de 20 itens simulados que precisam de revisão humana antes de qualquer uso real.

A lista completa por funcionalidade está em "Limitações por funcionalidade" no [`README.md`](README.md).

### 12.2 Para virar um sistema real

1. Servidor e banco de dados (contas, sessões, perfis e filtro por DRE no servidor).
2. Autenticação segura (hash, prazo de sessão, mensagem única de erro, recuperação de senha).
3. Integração com Censo Escolar, RH e Matrícula Online oficial da SEDUC/SE.
4. Armazenamento real de anexos (justificativas, PDFs de atos).
5. Rodar e registrar a bateria do assistente com a IA real; revisar as datas e os prazos da base com a SEED.
6. Roteiros de navegador (Playwright) versionados no repositório e integrados à pipeline.
7. Reconhecimento de fala no guia por voz e sincronização em segundo plano (Background Sync) no diário offline.
