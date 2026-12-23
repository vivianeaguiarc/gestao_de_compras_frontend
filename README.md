# Gestão de Compras — Frontend

Interface web do Gestão de Compras, uma aplicação para registrar compras de supermercado, acompanhar gastos por período e comparar preços entre estabelecimentos.

A API fica no repositório [gestao_de_compras_api](https://github.com/vivianeaguiarc/gestao_de_compras_api), que também guarda os requisitos e a documentação de arquitetura.

## Situação do projeto

Em desenvolvimento. Já existem o layout responsivo com navegação, o login, a troca obrigatória de senha no primeiro acesso, a proteção das telas, o logout, a gestão de usuários pelo Admin (cadastrar, desativar, reativar e redefinir senha) e os cadastros de produtos e de supermercados (buscar, cadastrar, editar, desativar, reativar e excluir). A tela de compras já lista por período (semana, mês ou datas escolhidas) e registra uma compra só com data, supermercado e total. Quem registrou a compra, e o Admin, pode editar data, supermercado e total da compra ativa, cancelar, reativar e excluir de vez a compra já cancelada; itens e pagamentos vêm a seguir. Os relatórios ainda serão implementados.

## Tecnologias

| Em uso                      | Planejadas         |
| --------------------------- | ------------------ |
| Next.js, React e TypeScript | Recharts           |
| Tailwind CSS e shadcn/ui    | Leitura de QR Code |
| Vitest e Testing Library    |                    |
| ESLint e Prettier           |                    |
| Husky, lint-staged e CI     |                    |

## Como executar

Pré-requisitos: [Node.js](https://nodejs.org/) 26 ou superior, Git e a [API](https://github.com/vivianeaguiarc/gestao_de_compras_api) rodando localmente.

```bash
git clone https://github.com/vivianeaguiarc/gestao_de_compras_frontend.git
cd gestao_de_compras_frontend
npm ci
cp .env.example .env.local   # no PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Acesse <http://localhost:3001>. A porta 3001 evita conflito com a API, que usa a 3000.

### Configuração

| Variável              | Função                              | Exemplo                 |
| --------------------- | ----------------------------------- | ----------------------- |
| `NEXT_PUBLIC_API_URL` | Endereço da API, sem barra no final | `http://localhost:3000` |

Variáveis com o prefixo `NEXT_PUBLIC_` vão para o navegador: nunca coloque segredos nelas.

Para o navegador conseguir chamar a API, o `.env` da API precisa liberar esta origem: `CORS_ORIGINS=http://localhost:3001`.

## Como funciona a autenticação

- A sessão é um cookie `HttpOnly` criado pela API. O frontend não lê nem guarda o token: as chamadas usam `credentials: 'include'` e o navegador envia o cookie.
- Ao abrir uma tela do sistema, o frontend consulta `GET /auth/me`. Sem sessão, vai para `/login`; com troca de senha pendente, para `/trocar-senha`.
- Se a sessão expirar durante o uso, qualquer chamada que receber esse erro leva de volta ao login.
- Esconder telas é só conveniência: quem protege os dados é a API.

## Scripts

| Comando                | Função                                     |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Inicia em modo de desenvolvimento          |
| `npm run build`        | Gera a versão de produção                  |
| `npm start`            | Inicia a versão de produção                |
| `npm test`             | Executa os testes                          |
| `npm run test:watch`   | Executa os testes a cada alteração         |
| `npm run lint`         | Analisa o código com ESLint                |
| `npm run format`       | Formata o código com Prettier              |
| `npm run format:check` | Verifica a formatação sem alterar arquivos |
| `npm run typecheck`    | Verifica os tipos do TypeScript            |

## Estrutura

```text
├── .github/workflows/      # CI
├── .husky/                 # Hooks do Git
├── src/
│   ├── app/                # Rotas (App Router do Next.js)
│   │   ├── (app)/          # Telas do sistema: exigem sessão, com menu
│   │   └── (auth)/         # Login e troca de senha, sem menu
│   ├── components/
│   │   ├── auth/           # Formulários, sessão e logout
│   │   ├── layout/         # Cabeçalho, navegação e estrutura das telas
│   │   ├── products/       # Catálogo de produtos
│   │   ├── purchases/      # Lista e registro de compras
│   │   ├── supermarkets/   # Cadastro de supermercados
│   │   ├── users/          # Gestão de usuários (Admin)
│   │   └── ui/             # Componentes do shadcn/ui
│   ├── lib/                # Utilitários
│   └── services/           # Chamadas à API (fetch)
├── components.json         # Configuração do shadcn/ui
├── vitest.config.mts       # Configuração dos testes
└── next.config.ts          # Configuração do Next.js
```

Pastas entre parênteses são _route groups_: organizam as rotas e os layouts sem entrar na URL.

## Contribuição

O desenvolvimento usa branches curtas, Pull Requests e [Conventional Commits](https://www.conventionalcommits.org/pt-br/). Os hooks verificam o código e a mensagem a cada commit, e o CI repete as verificações em cada Pull Request.
