![Licença MIT](https://img.shields.io/badge/Licença-MIT-yellow.svg)

# LUMM-web

## Requisitos

- Node.js 20+

### Acesso ao Infisical

Para usar `npm run dev:infisical`, confira os requisitos abaixo.

- [CLI do Infisical](https://infisical.com/docs/cli/overview) instalada.
- Acesso à organização **G2BC** no Infisical Cloud (US).
- Permissão para ler os segredos da raiz (`/`) do ambiente `dev` no projeto `g2bc-lumm-web`.

Se ainda não tiver acesso, peça à equipe responsável pela G2BC um convite para
a organização e a permissão de leitura no projeto. Para trabalhar com o `.env`
local, você pode pular essa configuração.

## Setup do Projeto

### 1️⃣ Clonar o repositório

```bash
git@github.com:G2BC/LUMM-web.git
cd LUMM-web
```

### 2️⃣ Instalar dependências

```bash
npm install
```

### 3️⃣ Rodar em desenvolvimento

#### Com arquivo local

Se ainda não tiver um `.env`, copie `.env.sample` para `.env` na raiz do projeto.
Preencha as variáveis e inicie o Vite.

```bash
npm run dev
```

#### Com Infisical

No primeiro acesso, execute `infisical login` e escolha Infisical Cloud (US)
e a organização G2BC. O arquivo `.infisical.yaml` vincula a CLI ao projeto
`g2bc-lumm-web`. O comando abaixo carrega as variáveis da raiz de `dev`
a cada inicialização, sem exigir um arquivo `.env`.

```bash
npm run dev:infisical
```

### Variáveis de ambiente

O Vite incorpora as variáveis `VITE_*` ao frontend durante o build. Esses valores são públicos.
Use apenas uma chave pública em `VITE_API_KEY`.

### Produção

O workflow CD autentica no Infisical via OIDC e lê a raiz de `prod`.
Antes da primeira publicação, configure o acesso seguindo a
[documentação do Infisical para GitHub Actions](https://infisical.com/docs/integrations/cicd/githubactions).

1. No GitHub, restrinja o ambiente `production` à branch `main` e às tags de release confiáveis.
2. No Infisical, crie uma Machine Identity com leitura apenas da raiz de `prod` no projeto
   `g2bc-lumm-web`. Configure o OIDC com os seguintes valores.
   - Discovery URL e issuer — `https://token.actions.githubusercontent.com`
   - Audience — `https://github.com/G2BC`
   - Subject — `repo:G2BC/LUMM-web:environment:production`
3. Em **Settings → Environments → production → Environment variables**, salve o ID
   da Machine Identity em `INFISICAL_IDENTITY_ID`.

O CD exporta as variáveis da raiz de `prod` para um `.env.production` temporário.
O BuildKit monta o arquivo apenas durante `npm run build`. O workflow remove o arquivo
do runner ao final, inclusive se o build falhar.

Para adicionar uma variável pública, cadastre-a no Infisical com o prefixo `VITE_`
e use `import.meta.env.VITE_NOME` no frontend. O CD e o Dockerfile recebem o arquivo
inteiro. Se a variável for obrigatória, inclua-a na validação de `vite.config.ts`,
que já exige `VITE_SITE_URL`, `VITE_API_URL`, `VITE_API_KEY` e `VITE_ROBOTS`.

Para recompilar a versão em produção, execute o CD na `main` com `refresh` marcado
e a tag em branco. Para publicar uma tag específica, informe a tag e deixe
`refresh` desmarcado.

Para automatizar, configure o Make para validar a assinatura do webhook do
Infisical e filtrar `secrets.modified` na raiz de `prod` do projeto `g2bc-lumm-web`.
Envie `{"ref":"main","inputs":{"refresh":true}}` por POST para
`/repos/G2BC/LUMM-web/actions/workflows/cd.yml/dispatches` na API do GitHub.
Após 30 segundos sem novos eventos, o CD recompila a tag em uso sem atualizar
`latest`. O deploy é interrompido se a versão em produção mudar durante o build.

Reiniciar o Nginx reaproveita os arquivos já compilados.

### ⚠️ Mantenha as regras de Lint e Formatação

Para garantir a consistência e a qualidade do código neste projeto, **antes de mesclar uma PR**, certifique-se de que seu código passou nas ferramentas de lint e formatação (`eslint` e `prettier`) durante a execução da action de CI.

### 🛠️ Dicas

Rode `npm run lint:fix` e `npm run prettier:format` antes de commitar.

## 📊 Dashboards de pesquisa

Painéis interativos para explorar a coleção (LUMM-61), abertos ao público.

- **Onde:** página pública Explorar (`/:lang/explorar`), no menu superior. Não exige login. O
  catálogo de espécies, que ficava em `/explorar`, agora está em `/:lang/especies`; links antigos
  com filtros do catálogo (`/explorar?search=…`) são redirecionados para lá.
- **Menu superior:** Início · Espécies · Mapa de distribuição · Explorar · Sobre.
- **Visões** (parâmetro `?visao=`): `filtros-cruzados` (linhagem, estruturas luminescentes,
  década, região, seção e país do tipo), `taxonomia` (árvore de classificação, mapa de calor por
  gênero e linha do tempo) e `biogeografia` (matriz regiões × linhagens, localidades-tipo, habitat e
  completude dos dados).
- **Filtros cruzados:** valores do mesmo gráfico combinam com OU; gráficos diferentes com E;
  estruturas luminescentes sempre com E. Cada gráfico ignora o próprio filtro e mostra a
  coleção inteira em cinza. "Sem registro" é tratado como lacuna, nunca como "não luminescente".
- **Exportação:** CSV/JSON das espécies filtradas (o JSON inclui filtros e versão dos dados) e
  SVG/PNG de cada gráfico, com título, filtros e fonte escritos na figura.
- **Fonte dos dados (provisória):** o snapshot público JSON
  (`GET /snapshots/latest/download?format=json`), carregado e filtrado no navegador. As chaves
  do snapshot são localizadas; o adaptador fica em `normalizeSnapshot`
  (`src/pages/dashboards/utils.ts`). Os dados só mudam quando o LUMM-server gera um novo
  snapshot. A troca por um endpoint dedicado do LUMM-server está planejada; quando ele for
  publicado, basta trocar a busca em `useDashboardsPage` e o adaptador.
- **Código:** `src/pages/dashboards/` (gráficos em SVG com React, sem biblioteca de
  gráficos).
- **Tema:** textos, eixos e superfícies usam os tokens do tema (`text-foreground`,
  `border-border`, `bg-card`…). As cores dos dados vêm de `theme.ts`, com uma paleta clara e uma
  escura validadas para daltonismo; a página pública usa a escura. Figuras exportadas são sempre
  claras (para artigos e slides). A personalização de gráficos vale só durante a visita; persistir layout por
  usuário é outra história (US-006).
- **Guia para usuários:** seção "Dashboards de pesquisa" em `/:lang/guia`.

## 📄 Licença

Distribuído sob a Licença MIT. Veja `LICENSE` para mais informações.
