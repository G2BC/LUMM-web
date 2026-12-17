![Licença MIT](https://img.shields.io/badge/Licença-MIT-yellow.svg)

# LUMM-web

## Requisitos

- Node.js 20+
- [CLI do Infisical](https://infisical.com/docs/cli/overview) para desenvolvimento local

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

```bash
infisical login
npm run dev
```

### Variáveis de ambiente

No primeiro acesso, escolha Infisical Cloud (US) e a organização G2BC.
O arquivo `.infisical.yaml` vincula a CLI ao projeto `g2bc-lumm-web`.
`npm run dev` busca a raiz de `dev` a cada inicialização, sem precisar de `.env`.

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

Após alterações no Infisical, execute o CD com uma tag que contenha esta integração.
Reiniciar o Nginx reaproveita os arquivos já compilados.

### ⚠️ Mantenha as regras de Lint e Formatação

Para garantir a consistência e a qualidade do código neste projeto, **antes de mesclar uma PR**, certifique-se de que seu código passou nas ferramentas de lint e formatação (`eslint` e `prettier`) durante a execução da action de CI.

### 🛠️ Dicas

Rode `npm run lint:fix` e `npm run prettier:format` antes de commitar.

## 📄 Licença

Distribuído sob a Licença MIT. Veja `LICENSE` para mais informações.
