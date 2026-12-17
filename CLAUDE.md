# CLAUDE.md — Frontend do Gestão de Compras

Este repositório é a interface web do Gestão de Compras. O contexto principal do projeto (produto, regras de negócio, arquitetura, decisões e forma de trabalho) fica no repositório da API e vale também aqui:

@../gestao_de_compras_api/CLAUDE.md

A importação acima depende de as duas pastas estarem lado a lado, como em `C:\worspaces`. Se o arquivo não for encontrado, leia `CLAUDE.md` e `docs/` no repositório `gestao_de_compras_api` antes de propor mudanças. Em caso de divergência, vale a ordem de precedência descrita lá: os documentos de `docs/` da API vêm antes deste arquivo.

## Regras próprias do frontend

- Next.js com App Router, React, TypeScript e Tailwind CSS; componentes com shadcn/ui.
- Roda na porta **3001**; a API roda na 3000.
- Chamadas HTTP com `fetch` nativo, centralizadas em `src/services/`. Não adotar Axios.
- A sessão é um cookie `HttpOnly` definido pela API: o frontend não lê nem guarda o token. As requisições usam `credentials: 'include'`.
- A autorização vale no backend. Esconder um botão na tela não substitui a verificação da API.
- Testes de componentes com Vitest e Testing Library (`jsdom`). Buscar elementos como o usuário os vê (papel, rótulo, texto), não por classe CSS.
- Para o navegador chamar a API, o `.env` da API precisa de `CORS_ORIGINS=http://localhost:3001`.
- Variáveis de ambiente só em `.env` local, nunca versionado; manter `.env.example` sem segredos. Variáveis com prefixo `NEXT_PUBLIC_` vão para o navegador: nunca colocar segredos nelas.

## Forma de trabalho

- Responder em português do Brasil, de forma didática: uma etapa por vez, explicando o conceito e o porquê, com uma frase para entrevista e uma pergunta curta ao final.
- No PowerShell, a pessoa desenvolvedora executa os scripts como `npm.cmd run ...`.
- Desenvolver em branches curtas, integradas por Pull Request, com Conventional Commits e commits assinados.
- Pedir aprovação antes de cada commit, mostrando a lista exata de arquivos, e antes de cada envio ao GitHub.
- Em todo PR, entregar o link, o título e a descrição prontos para colar, em português e detalhados.
- A `main` não tem regra de proteção no GitHub, por decisão da pessoa desenvolvedora; não sugerir criá-la. Conferir o CI antes do merge.
- Não aprovar scripts de instalação de dependências automaticamente; revisar cada um em `allowScripts`.
- Antes de concluir uma etapa, rodar lint, verificação de formatação, verificação de tipos, testes e build.

## Estado do projeto

Retrato de 17/12/2026: projeto Next.js 16.5 criado, com ESLint, Prettier, Husky, lint-staged, validação de commits, Vitest e CI. Ainda não há telas nem integração com a API.

Plano da Fase 4 (fundação do frontend):

1. Base do projeto e CI — concluída.
2. shadcn/ui e layout responsivo com navegação — próxima.
3. Camada `src/services/`, login, troca obrigatória de senha e logout.
4. Telas de gestão de usuários do Admin.
