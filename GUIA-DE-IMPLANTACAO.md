# Guia de implantação: recriar o ambiente do zero

Entrega 1.3 do MVP "AI-Powered". Do `git clone` até o site publicado com o assistente de IA funcionando, incluindo **todas as chaves e variáveis de ambiente**. Sem IA o portal funciona igual; a IA é uma camada opcional (veja a [`DOCUMENTACAO-IA.md`](DOCUMENTACAO-IA.md)).

## 1. As três peças

| Peça | O que é | Onde roda | Precisa de chave? |
| --- | --- | --- | --- |
| **Portal** (front-end) | HTML, CSS e JavaScript estáticos, dados em `data/*.json` | Qualquer servidor estático (Netlify, GitHub Pages, GitLab Pages, Live Server) | Não |
| **Proxy do assistente** | Cloudflare Worker em `worker/` | Cloudflare (plano gratuito) | **Sim**: chave da IA como segredo |
| **API de IA** | Google Gemini (principal) ou Groq (reserva) | Nuvem do provedor | A chave vem da conta do provedor |

O portal **nunca** guarda chave. Quem fala com a IA é o proxy.

## 2. Pré-requisitos

| Item | Para quê | Obrigatório? |
| --- | --- | --- |
| Git | Clonar o repositório | Sim |
| Node.js 22 LTS ou mais novo | Testes (`tools/`) e proxy (`wrangler`) | Para testes e para o proxy |
| VS Code com **Live Server**, ou Python 3 | Servidor estático local (as páginas usam `fetch`: **não abrem por `file://`**) | Sim, um dos dois |
| Conta no Google AI Studio | Chave gratuita do Gemini | Só para ligar a IA |
| Conta na Cloudflare | Publicar o proxy (plano gratuito) | Só para ligar a IA |
| Conta no Groq | Chave de reserva | Opcional |

## 3. Passo 1: rodar o portal (sem chave nenhuma)

```bash
git clone https://github.com/st2700779-cpu/projeto-squad-6.git
cd projeto-squad-6
python3 -m http.server 5500        # ou: Open with Live Server em index.html (porta 5500)
```

Abra `http://127.0.0.1:5500`. Em Windows, dois cliques em `iniciar.bat` (sobe a API local de dados) ou `iniciar-python.bat`. As contas de teste estão no [`README.md`](README.md) e no bloco "Acesso de demonstração" do login. Sem proxy configurado, o assistente responde só pelas perguntas frequentes.

Conferir que está tudo certo:

```bash
node tools/testar-painel.mjs
node tools/testar-cadastros.mjs
node tools/verificar-contraste.mjs
```

## 4. Passo 2: chaves e variáveis de ambiente

Tudo o que a IA precisa, e **onde cada coisa fica**:

| Nome | Tipo | Onde configurar | Valor |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | **Segredo** | Local: `worker/.dev.vars` · Produção: `npx wrangler secret put GEMINI_API_KEY` | Chave criada em https://aistudio.google.com/apikey |
| `GROQ_API_KEY` | **Segredo** (opcional) | Igual à anterior | Chave do painel do Groq |
| `PROVEDOR` | Variável | `worker/wrangler.toml`, `[vars]` | `gemini` (padrão) ou `groq` |
| `MODELO` | Variável | `worker/wrangler.toml` | Nome exato do modelo Gemini no AI Studio (hoje `gemini-flash-lite-latest`) |
| `MODELO_GROQ` | Variável | `worker/wrangler.toml` | Hoje `llama-3.3-70b-versatile` |
| `ORIGEM_PERMITIDA` | Variável | `worker/wrangler.toml` | Endereços do site que podem chamar o proxy, separados por vírgula (sem barra no fim) |
| `assistenteUrl` | Configuração pública | `config.js` (raiz do site) | Endereço do proxy; vazio = modo sem IA |

Regras: **segredo nunca vai para o repositório nem para o `config.js`**. O `worker/.dev.vars` já está no `.gitignore`; o modelo é o `worker/.dev.vars.example`.

## 5. Passo 3: rodar o proxy no computador

```bash
cd worker
npm install
cp .dev.vars.example .dev.vars     # abra o arquivo e cole a chave em GEMINI_API_KEY
npx wrangler dev                   # proxy em http://localhost:8787
```

Teste direto, sem o portal (a origem enviada precisa estar em `ORIGEM_PERMITIDA`):

```bash
curl -s -X POST http://localhost:8787/api/assistente \
  -H "Content-Type: application/json" -H "Origin: http://127.0.0.1:5500" \
  -d '{"pergunta":"Quando é a rematrícula?","perfil":"familia","historico":[]}'
```

Resposta esperada: `{"resposta":"…","acao":"matricula","na_base":true}`. Depois, em `config.js`, troque para `assistenteUrl: "http://localhost:8787/api/assistente"` e recarregue o portal.

## 6. Passo 4: publicar o proxy

```bash
cd worker
npx wrangler login
npx wrangler secret put GEMINI_API_KEY      # cole a chave quando o terminal pedir
npx wrangler secret put GROQ_API_KEY        # opcional
npx wrangler deploy                         # mostra o endereço https://assistente-squad6.SEU-USUARIO.workers.dev
```

Depois: (1) em `worker/wrangler.toml`, ajuste `ORIGEM_PERMITIDA` com o endereço do site publicado e rode `npx wrangler deploy` de novo; (2) em `config.js`, coloque `assistenteUrl: "https://assistente-squad6.SEU-USUARIO.workers.dev/api/assistente"`, faça commit e publique o site.

## 7. Passo 5: publicar o site

| Onde | Como |
| --- | --- |
| **Netlify** (usado hoje) | Conectar o repositório; o `netlify.toml` publica a raiz, sem comando de build, a cada commit no `main`. Se o deploy falhar com "Unrecognized Git contributor", veja a nota no README (repositório privado) |
| **GitHub Pages** | *Settings › Pages › Source: GitHub Actions*. O `.github/workflows/pages.yml` publica no push; sem Pages ativado, ele só avisa e não falha |
| **GitLab Pages** | O `.gitlab-ci.yml` publica a cada commit na branch principal |

O QR Code, o PWA (funcionar sem internet) e a verificação de documentos exigem `https`, que os três oferecem. Depois de acrescentar telas que abrem sem internet, rode `node tools/gerar-sw.mjs` antes do commit.

## 8. Passo 6: testar a IA

```bash
node tools/testar-assistente.mjs https://assistente-squad6.SEU-USUARIO.workers.dev/api/assistente https://SEU-SITE
```

Faz as 30 perguntas de `prompts/testes/perguntas-teste.json`, mostra acertos e tempo mediano e salva o resultado em `prompts/testes/`. Registre o resultado e cada ajuste no `prompts/CHANGELOG.md` e **revise à mão todas as datas e prazos**. Para ver o comportamento em falha sem gastar cota, abra qualquer página com `?simular=cota`, `?simular=erro`, `?simular=lento` ou `?simular=invalida`.

## 9. Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| Páginas em branco ao abrir o arquivo | Aberto por `file://` | Usar Live Server, `python3 -m http.server` ou `iniciar.bat` |
| Assistente só responde perguntas frequentes | `assistenteUrl` vazio em `config.js` | Preencher com o endereço do proxy |
| `NAO_PERMITIDO` (403) | A origem do site não está em `ORIGEM_PERMITIDA` | Incluir o endereço exato (com `https://`, sem barra no fim) e publicar de novo |
| `SERVICO_INDISPONIVEL` (502) | Chave ausente ou inválida, ou nome de modelo errado | `wrangler secret put` de novo; conferir `MODELO` no AI Studio |
| `LIMITE_COTA` (429) | Passou do limite do plano gratuito | Esperar 1 minuto ou trocar `PROVEDOR` para `groq` |
| `TEMPO_ESGOTADO` (504) | A IA demorou mais de 25 s | Tentar de novo |
| `RESPOSTA_INVALIDA` (502) | A IA devolveu fora do formato JSON | Tentar de novo; se repetir, registrar em `prompts/FALHAS-DE-PROMPT.md` |
| Deploy do Netlify "Build blocked: Unrecognized Git contributor" | Repositório privado e commit de quem não é membro da conta | Deixar o repositório público, ou o dono fazer o merge (ver README) |

## 10. Segurança

- Chave só como segredo do proxy: nunca em `config.js`, nunca em commit. Se uma chave vazar, **revogue no provedor** e crie outra.
- O proxy só responde às origens listadas e não grava perguntas nem respostas.
- Os dados do portal são simulados; não coloque dados reais de estudantes neste protótipo.
