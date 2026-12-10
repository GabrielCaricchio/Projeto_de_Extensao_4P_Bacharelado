# CyberTech — Plataforma Educacional de Cibersegurança

> **Cultura Digital, Segurança na Internet e IA Responsável para Todas as Idades**
> Aplicação web unificada em **Angular 22** e **Node.js 24**, com API Serverless para Vercel, dois modos de visualização (**Modo Simples** acessível e **Modo Cibernético** interativo), 15 guias educativos, assistente **CyberBot IA**, Quiz prático e canais oficiais de ajuda.

---

## Arquitetura Atual (100% Node.js + Angular)

```
+-----------------------------------+
|      Navegador do Usuário         |
|  (Modo Simples & Modo Cibernético)|
+-----------------+-----------------+
                  |
           HTTP (Porta 3000)
                  |
                  v
+-----------------------------------+
|      Servidor Unificado Node.js   |
|  - scripts/local-server.mjs (dev) |
|  - api/*.mjs (Vercel Serverless)  |
|  - lib/cyberbot.mjs (núcleo IA)   |
|  - data/conteudo_educativo.txt    |
+-----------------+-----------------+
                  |
       HTTPS (GROQ_API_KEY)
                  |
                  v
+-----------------------------------+
|         Groq API (LLM)            |
+-----------------------------------+
```

1. **Front-end (`/front-end`)**: SPA em Angular 22 standalone com seletor inicial de modo, navegação focada por áreas (`Início`, `Materiais`, `CyberBot`, `Quiz`, `Dúvidas`, `Ajuda`) e barra inferior fixa no celular.
2. **Núcleo da API (`/lib/cyberbot.mjs`)**: Integração com a Groq (`openai/gpt-oss-120b`), leitura da base pedagógica em `data/conteudo_educativo.txt`, validação de tamanho de mensagem (`MAX_MESSAGE_LENGTH`), proteção CORS (`CORS_ALLOWED_ORIGINS`) e sanitização para texto puro.
3. **Endpoints (`/api` e `scripts/local-server.mjs`)**:
   - `GET /api/health` e `GET /health`: status do serviço e carregamento de `data/conteudo_educativo.txt`.
   - `POST /api/chat`: responde dúvidas educativas usando a Groq (retorna `"Funcionamento indisponível"` com `apiAvailable: false` quando não há `GROQ_API_KEY` configurada ou a API está indisponível).

---

## Pré-requisitos

- **Node.js 24** (veja `.nvmrc`) e **npm 10+**; OU
- **Docker** e **Docker Compose** (contêiner único Node.js).

---

## Execução Local

1. **Instale as dependências:**

   ```bash
   npm ci
   ```

2. **Configure o arquivo `.env` (opcional para usar o CyberBot com IA):**

   ```bash
   cp .env.example .env
   ```

3. **Compile o front-end e inicie o servidor unificado (`http://localhost:3000`):**

   ```bash
   npm run dev
   ```

   Para rodar o servidor de desenvolvimento do Angular com hot-reload (`http://localhost:4200`) conectado à API local (`http://localhost:3000`):

   ```bash
   # Terminal 1: API + build estático na porta 3000
   npm start

   # Terminal 2: Angular dev server com proxy configurado em front-end/proxy.conf.json
   npm --workspace=front-end start
   ```

---

## Execução com Docker (Contêiner Único)

```bash
docker compose up --build
```

Acesse em [http://localhost:3000](http://localhost:3000).

---

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | Chave da API Groq para o CyberBot IA | *(vazio)* |
| `GROQ_MODEL` | Modelo utilizado na Groq | `openai/gpt-oss-120b` |
| `PORT` | Porta do servidor Node.js local/Docker | `3000` |
| `CORS_ALLOWED_ORIGINS` | Origens permitidas separadas por vírgula | `http://localhost:4200,http://127.0.0.1:4200,http://localhost:3000,http://127.0.0.1:3000` |

---

## Testes, Lint e Build

```bash
# Lint dos arquivos .mjs e checagem TypeScript
npm run lint

# Testes unitários (Node API + Angular Vitest)
npm run test:unit

# Cobertura do Front-end (Vitest)
npm --workspace=front-end test -- --watch=false --coverage

# Build de produção Angular
npm run build

# Testes de integração HTTP e handlers serverless
npm run test:integration
```

---

## CI/CD e Deploy na Vercel

O workflow [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml) executa:
1. `quality-and-unit-tests`: `npm run lint`, `node --test lib/cyberbot.test.mjs` e Vitest com cobertura.
2. `build-and-integration-tests`: `npm run build` e `npm run test:integration`.
3. `deploy-vercel` (na branch `main`): `vercel pull`, `vercel build --prod`, `vercel deploy --prebuilt --prod` e checagem de saúde em `/api/health`, `/health` e `/`.
