# Backend do FieldPulse

API REST e camada de dados PostgreSQL do aplicativo móvel FieldPulse. Gerencia usuários, organizações, autenticação JWT, convites para organizações, inspeções, envio de fotos, downloads protegidos de fotos e sincronização entre dispositivos.

## Funcionalidades

- Cadastro e login de usuários
- O cadastro cria uma organização e associa o novo usuário a ela como proprietário
- Convites criados pelo proprietário e enviados por e-mail para membros com os perfis `ADMIN`, `INSPECTOR` ou `VIEWER`
- Aceitação de convites por contas existentes e cadastro de novas contas convidadas
- Autorização por organização para inspeções e fotos
- Tokens de acesso JWT e tokens de atualização rotativos
- Encerramento de sessão por token e revogação de tokens de atualização
- Operações de criação, leitura, atualização e exclusão de inspeções restritas à organização
- Envio de fotos de inspeção com validação de tamanho e tipo MIME
- Download protegido de fotos de inspeção
- Validação da organização e do nome do arquivo antes de disponibilizar arquivos armazenados
- Remoção automática da foto de uma inspeção quando ela é excluída
- Endpoint de saúde para verificações básicas de disponibilidade
- Persistência no PostgreSQL por meio do Prisma

## Tecnologias

- Node.js e TypeScript
- Fastify 5
- Prisma 7 com PostgreSQL
- PostgreSQL 17
- Validação de requisições com Zod
- JSON Web Tokens
- Hash de senhas com bcrypt
- `@fastify/multipart` para envio de fotos
- Registro de logs com Pino/Fastify
- Vitest para testes

## Requisitos

- Docker e Docker Compose para a configuração padrão da aplicação completa
- Node.js 24 ou posterior e npm para desenvolvimento apenas do backend
- PostgreSQL 17, em contêiner ou instalado localmente
- Variáveis de ambiente do Docker em `.env.docker` ou um arquivo `.env` no host

## Ambiente

Para executar o backend diretamente no host, crie um arquivo `.env` na raiz do projeto:

Configure pelo menos:

```dotenv
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/fieldpulse
JWT_ACCESS_SECRET=substitua-por-um-segredo-de-pelo-menos-32-caracteres
JWT_REFRESH_SECRET=substitua-por-outro-segredo-de-pelo-menos-32-caracteres
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=30d
```

Os dois segredos JWT são obrigatórios e devem ter pelo menos 32 caracteres. Não versione segredos reais nem reutilize os valores de exemplo em produção.

## Configuração do Docker

A configuração do Compose inicia o PostgreSQL e o backend Fastify. Crie `.env.docker` na raiz do projeto e adicione as seguintes variáveis:

```bash
touch .env.docker
chmod 600 .env.docker
```

```dotenv
POSTGRES_PASSWORD=sua-senha-do-postgresql
JWT_ACCESS_SECRET=substitua-por-um-segredo-de-pelo-menos-32-caracteres
JWT_REFRESH_SECRET=substitua-por-outro-segredo-de-pelo-menos-32-caracteres
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=seu-usuario-smtp
SMTP_PASSWORD=sua-senha-smtp
SMTP_FROM="FieldPulse <no-reply@example.com>"
INVITATION_ACCEPT_URL=fieldpulse://invitation/accept
```

Use a senha do PostgreSQL configurada para o volume do banco de dados. O Compose exige `POSTGRES_PASSWORD`; ele não inicia silenciosamente com uma senha vazia. Mantenha `.env.docker` privado e fora do controle de versão.

Compile e inicie os serviços:

```bash
docker compose --env-file .env.docker up -d --build
```

O Docker inicia estes serviços:

- `fieldpulse-postgres`: PostgreSQL 17 com volume nomeado persistente
- `fieldpulse-backend`: backend Fastify compilado, exposto na porta `3000`
- `./uploads:/app/uploads`: diretório do host montado para armazenamento persistente de fotos

Verifique os serviços e os logs do backend:

```bash
docker compose ps
docker compose logs -f backend
curl http://localhost:3000/health
```

A imagem Docker de produção executa o servidor compilado; ela não inclui a CLI do Prisma nem os arquivos de migração. Aplique as migrações a partir do host do projeto enquanto o contêiner PostgreSQL estiver em execução. Se necessário, instale primeiro as dependências do projeto; depois, exporte as variáveis de `.env.docker` e use a porta PostgreSQL mapeada para o host:

```bash
set -a
. ./.env.docker
set +a

DATABASE_URL="postgresql://gazua_inspections:${POSTGRES_PASSWORD}@localhost:5432/fieldpulse" \
  npx prisma migrate deploy
```

Se a senha do banco de dados contiver caracteres reservados em URLs (por exemplo, `@`, `:`, `/` ou `#`), codifique a senha para URL em `DATABASE_URL`.

## Executar o servidor

O uso diário com contêineres não requer `npm run dev`:

```bash
docker compose --env-file .env.docker up -d
docker compose --env-file .env.docker down
docker compose --env-file .env.docker restart backend
docker compose --env-file .env.docker logs -f backend
```

Reconstrua o backend após alterações no Dockerfile ou no código-fonte da aplicação:

```bash
docker compose --env-file .env.docker up -d --build
```

Para desenvolver apenas o backend no host, com monitoramento de alterações nos arquivos:

```bash
npm install
npx prisma generate
npm run dev
```

Nesse modo, configure `.env` com uma `DATABASE_URL` que permita acessar o PostgreSQL e com os segredos JWT obrigatórios. Se o PostgreSQL estiver em execução na pilha Docker Compose deste projeto, use `localhost:5432` a partir do host e aplique as migrações com:

```bash
npx prisma migrate deploy
```

Use `npx prisma migrate dev` somente ao criar ou alterar migrações durante o desenvolvimento.

Para compilar e executar no host em modo semelhante à produção:

```bash
npm run build
npm start
```

Por padrão, a API escuta na porta `3000` e pode ser acessada em:

```text
http://localhost:3000/api/v1
```

Em um dispositivo móvel físico, use o endereço IP da rede local do computador servidor, por exemplo:

```text
http://192.168.1.20:3000/api/v1
```

## Rotas da API

### Saúde

| Método | Rota | Autenticação | Descrição |
|---|---|---|---|
| GET | `/health` | Não | Verificação de disponibilidade do servidor |

### Autenticação

| Método | Rota | Autenticação | Descrição |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Não | Criar usuário e organização |
| POST | `/api/v1/auth/login` | Não | Entrar e receber tokens de acesso e atualização |
| POST | `/api/v1/auth/refresh` | Token de atualização no corpo da requisição | Renovar o par de tokens |
| POST | `/api/v1/auth/logout` | Não | Revogar um token de atualização |
| GET | `/api/v1/auth/me` | Token Bearer | Retornar o perfil do usuário atual |

### Convites para organizações

Somente um membro com o perfil `OWNER` pode criar convites. Os convites expiram após sete dias, podem ser aceitos uma única vez e armazenam apenas um hash do token do convite.

| Método | Rota | Autenticação | Descrição |
|---|---|---|---|
| POST | `/api/v1/organizations/invitations` | Token Bearer; somente `OWNER` | Enviar convite com o perfil `ADMIN`, `INSPECTOR` ou `VIEWER` |
| POST | `/api/v1/organizations/invitations/accept` | Token Bearer | Aceitar um convite para a conta autenticada; o e-mail da conta deve corresponder |
| POST | `/api/v1/auth/invitations/register` | Não | Criar uma conta e associação a partir de um convite |

As configurações SMTP e `INVITATION_ACCEPT_URL` devem estar disponíveis para o contêiner do backend. A URL padrão de convite usa o esquema do aplicativo `fieldpulse://`; não é uma página web hospedada e não exibirá a tela de aceitação do aplicativo móvel em um navegador de computador.

### Inspeções

| Método | Rota | Autenticação | Descrição |
|---|---|---|---|
| GET | `/api/v1/inspections` | Token Bearer | Listar as inspeções da organização atual |
| GET | `/api/v1/inspections/:id` | Token Bearer | Obter uma inspeção pertencente à organização |
| POST | `/api/v1/inspections` | Token Bearer | Criar uma inspeção |
| PATCH | `/api/v1/inspections/:id` | Token Bearer | Atualizar uma inspeção pertencente à organização |
| DELETE | `/api/v1/inspections/:id` | Token Bearer | Excluir uma inspeção e sua foto |
| POST | `/api/v1/inspections/:id/photo` | Token Bearer | Enviar uma foto JPEG, PNG ou WebP |
| GET | `/api/v1/files/inspections/:filename` | Token Bearer | Baixar uma foto protegida da organização |

As rotas protegidas exigem:

```text
Authorization: Bearer <access-token>
```

## Segurança das organizações

Cada JWT autenticado contém um ID de usuário e um ID de organização. As consultas de inspeção usam o ID da organização no filtro do banco de dados; assim, um usuário só pode ler, modificar ou excluir registros pertencentes à organização à qual está associado.

O fluxo atual de cadastro e login cria uma organização para cada conta cadastrada e, no login, seleciona a associação mais antiga do usuário. A API atual não oferece convites para organizações, administração de membros nem alternância entre várias organizações.

Os nomes dos arquivos de fotos de inspeção começam com o ID da organização. A rota de arquivos verifica se:

- O nome do arquivo não contém separadores de caminho.
- O arquivo pertence à organização atual.
- O arquivo resolvido existe em `uploads/inspections`.

Isso impede o acesso entre organizações e a navegação por diretórios usando parâmetros de nome de arquivo.

## Armazenamento de fotos

As fotos são transmitidas a partir de envios multipart para:

```text
uploads/inspections/
```

Os nomes de arquivo gerados seguem o formato:

```text
<organization-id>-<random-id>.<jpg|png|webp>
```

O banco de dados armazena uma URL relativa, como:

```text
/files/inspections/<filename>
```

Os clientes devem acrescentar `/api/v1` ao montar a URL protegida de download e enviar o token Bearer na requisição.

## Estrutura de desenvolvimento local

A estrutura padrão de diretórios é:

```text
src/
  app.ts                         Configuração da aplicação Fastify
  server.ts                      Servidor HTTP
  config/env.ts                  Validação do ambiente
  database/prisma.ts             Cliente Prisma
  modules/auth/                  Rotas e serviços de cadastro e tokens
  modules/inspections/           Rotas e serviços de inspeções e fotos
  plugins/authenticate.ts        Decorador de verificação JWT

prisma/
  schema.prisma                  Modelos do PostgreSQL
  migrations/                    Migrações do banco de dados

uploads/
  inspections/                   Arquivos de fotos de inspeção

test/
  testes unitários e de integração
```

## Testes

Execute a suíte de testes:

```bash
npm test
```

Compile o TypeScript antes da implantação:

```bash
npm run build
```

## Escopo atual e limitações

- O backend oferece rotas para criar, ler, atualizar e excluir inspeções; atualmente, o aplicativo móvel usa principalmente as operações de criação, listagem e exclusão.
- Somente um `OWNER` pode criar convites. A API ainda não permite listar membros, alterar seus perfis, removê-los ou transferir a propriedade.
- As permissões de inspeção por perfil ainda não foram implementadas: os membros autenticados usam atualmente as mesmas rotas, independentemente de terem o perfil `ADMIN`, `INSPECTOR` ou `VIEWER`. Em particular, `VIEWER` ainda não tem acesso somente para leitura.
- O perfil do aplicativo móvel oferece os mesmos três perfis para convite e exibe o formulário de convite apenas para `OWNER`; o backend também verifica essa permissão.
- As fotos enviadas são armazenadas localmente de forma persistente em `uploads/inspections`; uma implantação com várias instâncias precisa de armazenamento compartilhado de objetos ou arquivos para disponibilizar a mesma foto em todas elas.
- Não há uma tarefa automatizada em segundo plano para tentar novamente operações móveis que ficaram pendentes devido à falta de conexão ou a falhas de rede.
- O APK Android instalado apresentou uma falha de política de rede para HTTP sem criptografia ao chamar a API de desenvolvimento local. A configuração do projeto permite tráfego HTTP sem criptografia no Android, mas o manifesto nativo do APK instalado e a conectividade com a API ainda estão sendo investigados. Implantações de produção devem usar HTTPS.

## Observações para produção

- Use HTTPS em vez de expor HTTP sem criptografia publicamente.
- Armazene chaves secretas e credenciais do banco de dados fora do controle de versão, em `.env.docker` ou em um gerenciador de segredos.
- Mantenha `.env`, `.env.docker`, uploads e artefatos de cobertura fora do controle de versão do Git.
- Substitua as credenciais de desenvolvimento por credenciais exclusivas de produção.
- Altere imediatamente as credenciais se forem expostas fora do ambiente local protegido; o `.gitignore` não revoga nem protege segredos que já foram compartilhados.
- Faça backup do PostgreSQL e do diretório `uploads/inspections` em conjunto.
- Em implantações com contêineres ou vários hosts, mantenha o diretório de fotos persistente usando um volume nomeado ou uma montagem de diretório do host.
- Não disponibilize arquivos enviados por rotas estáticas públicas; continue usando a rota autenticada e restrita à organização.
- Reconstrua a imagem do backend após alterações no código-fonte ou no Dockerfile e reinicie o serviço do Compose.
- Se tokens de acesso JWT, tokens de atualização, senhas do banco de dados ou senhas de usuários forem expostos acidentalmente, revogue-os ou altere-os imediatamente.
