![Licença MIT](https://img.shields.io/badge/Licença-MIT-yellow.svg)

# LUMM-web

## Requisitos

- Node.js 20+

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
npm run dev
```

### Variáveis de ambiente

Localmente, copie `.env.sample` para `.env` e preencha os valores.

O Vite incorpora as variáveis `VITE_*` ao frontend durante o build. Esses valores são públicos.

### ⚠️ Mantenha as regras de Lint e Formatação

Para garantir a consistência e a qualidade do código neste projeto, **antes de mesclar uma PR**, certifique-se de que seu código passou nas ferramentas de lint e formatação (`eslint` e `prettier`) durante a execução da action de CI.

### 🛠️ Dicas

Rode `npm run lint:fix` e `npm run prettier:format` antes de commitar.

## 📄 Licença

Distribuído sob a Licença MIT. Veja `LICENSE` para mais informações.
