# Gestão de Compras — Frontend

Interface web do Gestão de Compras, uma aplicação para registrar compras de supermercado, acompanhar gastos por período e comparar preços entre estabelecimentos.

A API fica no repositório [gestao_de_compras_api](https://github.com/vivianeaguiarc/gestao_de_compras_api), que também guarda os requisitos e a documentação de arquitetura.

## Situação do projeto

Em desenvolvimento. A base técnica está pronta; as telas ainda serão implementadas.

## Tecnologias

| Em uso                      | Planejadas         |
| --------------------------- | ------------------ |
| Next.js, React e TypeScript | shadcn/ui          |
| Tailwind CSS                | Recharts           |
| Vitest e Testing Library    | Leitura de QR Code |
| ESLint e Prettier           |                    |
| Husky, lint-staged e CI     |                    |

## Como executar

Pré-requisitos: [Node.js](https://nodejs.org/) 26 ou superior e Git.

```bash
git clone https://github.com/vivianeaguiarc/gestao_de_compras_frontend.git
cd gestao_de_compras_frontend
npm ci
npm run dev
```

Acesse <http://localhost:3001>. A porta 3001 evita conflito com a API, que usa a 3000.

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
├── .github/workflows/   # CI
├── .husky/              # Hooks do Git
├── src/
│   └── app/             # Páginas (App Router do Next.js)
├── vitest.config.mts    # Configuração dos testes
└── next.config.ts       # Configuração do Next.js
```

## Contribuição

O desenvolvimento usa branches curtas, Pull Requests e [Conventional Commits](https://www.conventionalcommits.org/pt-br/). Os hooks verificam o código e a mensagem a cada commit, e o CI repete as verificações em cada Pull Request.
