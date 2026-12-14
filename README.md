# Ritmo — Task Manager

Aplicação full-stack para cadastro de usuários e gestão pessoal de tarefas. O projeto reúne uma API Node.js/TypeScript com PostgreSQL e um frontend React com uma interface responsiva em português.

## Funcionalidades

- Cadastro e login com senha protegida por bcrypt
- Access token JWT com renovação por refresh token rotacionado
- Revogação automática da família de sessões em caso de reutilização
- Logout que revoga somente a sessão atual
- Criação, listagem, edição, conclusão e exclusão de tarefas
- Filtros por status e isolamento completo entre usuários
- Validação de entradas, erros padronizados e endpoint público de saúde

## Estrutura

```text
task-manager/
├── frontend/            # React 19 + Vite + Vitest
└── task-manager-api/    # Express + Prisma + PostgreSQL + Jest
```

### Tecnologias

**Frontend**

- React 19, TypeScript e Vite
- Vitest, Testing Library e cobertura V8
- Interface criada em CSS próprio
- Sessão armazenada na `sessionStorage` do navegador

**API**

- Node.js 20, Express 4 e TypeScript
- PostgreSQL 16 e Prisma 6
- Zod para validação
- bcryptjs e JSON Web Tokens
- Jest, Supertest e Docker

## Pré-requisitos

- Node.js 20
- npm
- Docker e Docker Compose

## Configuração local

### 1. API e banco

Na raiz do projeto:

```bash
cd task-manager-api
cp .env.example .env
docker compose up -d postgres
npm ci
npx prisma generate
npm run prisma:migrate:dev
npm run dev
```

Preencha `JWT_ACCESS_SECRET` e `JWT_REFRESH_SECRET` no `.env` com valores aleatórios e independentes antes de iniciar. A API falha na inicialização se qualquer um dos secrets estiver ausente ou vazio; o comando de desenvolvimento carrega `.env` antes de importar a aplicação.

A API ficará disponível em `http://localhost:3000`. A verificação de saúde é `GET /health`.

As variáveis principais estão em [`.env.example`](/run/media/vtorres/Zion/Desenvolvimento/SDD/task-manager/task-manager-api/.env.example):

| Variável | Finalidade |
|---|---|
| `DATABASE_URL` | Conexão com PostgreSQL |
| `JWT_ACCESS_SECRET` | Assinatura dos access tokens |
| `JWT_REFRESH_SECRET` | Assinatura e validação dos refresh tokens |
| `PORT` | Porta da API; padrão `3000` |
| `WEB_ORIGIN` | Origem ou origens autorizadas pelo CORS |

O login limita cada endereço IP a cinco tentativas a cada 15 minutos. Em produção, a API confia em um proxy reverso para obter o IP do cliente.

### 2. Frontend

Em outro terminal:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

Abra `http://localhost:5173`.

O Vite encaminha `/auth`, `/tasks` e `/health` para `http://localhost:3000` por padrão. Para alterar esse destino, configure `API_PROXY_TARGET` no `.env` do frontend.

Para conectar o frontend a uma API já publicada:

```dotenv
VITE_API_URL=https://sua-api.exemplo
```

## Execução pela API

Os scripts da API também iniciam e validam o frontend:

```bash
cd task-manager-api
npm run web:dev
npm run web:build
npm run web:test
```

O build do frontend é gerado em `task-manager-api/dist/frontend`.

## Banco de dados

O modelo Prisma contém `User`, `Task` e `RefreshSession`.

- `User.email` é único
- cada tarefa pertence a um usuário
- cada refresh session pertence a uma família de sessões
- a reutilização de uma credencial já trocada revoga toda a família
- exclusão de usuário remove suas tarefas e sessões

Comandos úteis:

```bash
npx prisma migrate deploy   # aplica migrações existentes
npx prisma migrate dev      # cria e aplica uma nova migração
npx prisma generate         # gera o cliente Prisma
npm run prisma:seed         # executa o seed
```

## Endpoints principais

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health` | Saúde do serviço |
| `POST` | `/auth/register` | Cadastro |
| `POST` | `/auth/login` | Login |
| `POST` | `/auth/refresh` | Renovação e rotação da sessão |
| `POST` | `/auth/logout` | Encerramento da sessão atual |
| `GET` | `/tasks?status=PENDING` | Lista até 100 tarefas próprias |
| `POST` | `/tasks` | Cria tarefa |
| `GET` | `/tasks/:taskId` | Obtém tarefa própria |
| `PATCH` | `/tasks/:taskId` | Atualiza tarefa própria |
| `DELETE` | `/tasks/:taskId` | Remove tarefa própria |

Os status aceitos são `PENDING`, `IN_PROGRESS` e `COMPLETED`.

O contrato detalhado está em [openapi.yaml](/run/media/vtorres/Zion/Desenvolvimento/SDD/task-manager/task-manager-api/specs/001-task-manager-api/contracts/openapi.yaml).

## Testes e qualidade

### API

```bash
cd task-manager-api
npm run format:check
npm run lint
npm run test:coverage
npm run build
```

### Frontend

```bash
cd frontend
npm run lint
npm test
npm run build
```

API e frontend possuem limiar mínimo de 80% de cobertura de linhas. Os testes da API incluem integração com PostgreSQL; mantenha o banco local iniciado e configure `DATABASE_URL` no `.env` antes de executá-los. A cobertura inclui autenticação, rotação concorrente de sessão, validação, isolamento entre usuários e fluxos principais da interface.

## Docker

Subir PostgreSQL e API:

```bash
cd task-manager-api
docker compose up -d --build
```

O Compose expõe a API em `http://localhost:3000` e o PostgreSQL em `localhost:5432`. A API aplica migrations pendentes antes de iniciar. Banco, usuário e senha locais são definidos em `docker-compose.yml`; use credenciais próprias em ambientes externos.

Construir somente a imagem da API:

```bash
cd task-manager-api
docker build -t task-manager-api .
docker run --env-file .env -p 3000:3000 task-manager-api
```

## CI e deploy

O workflow [`.github/workflows/ci.yml`](/run/media/vtorres/Zion/Desenvolvimento/SDD/task-manager/.github/workflows/ci.yml), na raiz do workspace, executa em cada `push` e `pull_request`:

- inicia PostgreSQL 16 e aplica as migrações da API
- instala dependências separadamente para API e frontend usando os respectivos lockfiles
- verifica a formatação com Prettier
- gera o Prisma Client, compila e executa lint e testes com cobertura da API
- executa lint, testes com cobertura e build do frontend
- constrói a imagem Docker da API

Os dois projetos exigem pelo menos 80% de cobertura de linhas; a pipeline falha se os limites ou qualquer outra etapa não forem atendidos. A pipeline valida e constrói os artefatos, mas não publica imagem nem faz deploy automaticamente.

A API está preparada para deploy Docker no Render por meio de [render.yaml](/run/media/vtorres/Zion/Desenvolvimento/SDD/task-manager/task-manager-api/render.yaml). Configure `DATABASE_URL` e os secrets JWT no provedor. Configure `WEB_ORIGIN` com a origem real do frontend e `VITE_API_URL` no build do frontend. O deploy e a publicação do frontend devem ser configurados no provedor escolhido.

## Histórico e decisões relevantes

O projeto foi desenvolvido a partir de uma especificação e de um plano de implementação registrados em specs. Durante o desenvolvimento foram consolidadas estas decisões:

- refresh tokens são persistidos no PostgreSQL para permitir rotação e revogação
- reutilização de refresh token revoga toda a família da sessão
- logout revoga somente a sessão atual
- tarefas de outros usuários respondem como não encontradas, sem revelar existência
- listagens são limitadas a 100 tarefas e ordenadas pela criação mais recente
- os requisitos de qualidade estabelecem lint, build e cobertura mínima de 80%
