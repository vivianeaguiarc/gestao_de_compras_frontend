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
- Criar os PRs direto no GitHub com o `gh`, com título e descrição detalhados em português; no chat, informar só o link e o resultado do CI.
- A `main` não tem regra de proteção no GitHub, por decisão da pessoa desenvolvedora; não sugerir criá-la. Conferir o CI antes do merge.
- Não aprovar scripts de instalação de dependências automaticamente; revisar cada um em `allowScripts`.
- Antes de concluir uma etapa, rodar lint, verificação de formatação, verificação de tipos, testes e build.

## Estado do projeto

Retrato de 18/12/2026: projeto Next.js 16.5 criado, com ESLint, Prettier, Husky, lint-staged, validação de commits, Vitest e CI. shadcn/ui (Radix, preset Nova) e layout responsivo com navegação prontos. A camada `src/services/` existe (`apiRequest`, `ApiError` e `onAuthError` em `api-client.ts`; login, sessão, troca de senha e logout em `auth.service.ts`). Telas `/login` e `/trocar-senha` no route group `(auth)`; as telas do sistema ficam em `(app)`, protegidas pelo `SessionProvider`, com o nome do usuário e "Sair" no cabeçalho. Tela `/usuarios`, só para o Admin, com listagem, cadastro, desativação, reativação e redefinição de senha (`src/services/users.service.ts` e `src/components/users/`). A Fase 4 está concluída. Tela `/produtos`, para todos os usuários, com busca, cadastro, edição, desativação, reativação e exclusão (`src/services/products.service.ts` e `src/components/products/`). Tela `/supermercados`, com as mesmas operações e permissões (`src/services/supermarkets.service.ts` e `src/components/supermarkets/`). Tela `/compras`, com a lista por período e situação, cancelamento, reativação e exclusão da compra cancelada, `/compras/[id]/editar` (data, supermercado e total), e `/compras/nova`, com o registro (data, supermercado e total; itens, desconto e acréscimo opcionais) (`src/services/purchases.service.ts` e `src/components/purchases/`).

Decisões:

- As chamadas à API acontecem no navegador (Client Components), com `credentials: 'include'`. A proteção das telas consulta `GET /auth/me`; o servidor do Next não lê nem repassa o cookie de sessão.
- `SessionProvider` (`src/components/auth/`) só mostra as telas de `(app)` depois de confirmar a sessão; sem sessão vai para `/login`, com troca pendente para `/trocar-senha`. As telas leem o usuário com `useSession()`.
- Toda página do grupo `(app)` exporta `export const instant = false`: ela depende da sessão confirmada no navegador, e sem isso o `next dev` (Cache Components) acusa "Could not validate that a segment in your UI has instant navigation". Um `<Suspense>` em volta do `SessionProvider` não resolve, porque ele não suspende.
- O `apiRequest` avisa os inscritos em `onAuthError` quando recebe `UNAUTHENTICATED` ou `PASSWORD_CHANGE_REQUIRED`; o `SessionProvider` redireciona. As telas não tratam a sessão expirada uma a uma.
- O logout só sai da tela se a API confirmar; se ela não responder, avisa, porque a sessão continuaria válida no servidor.
- Erros da API aparecem embaixo do campo certo pelo `details`, com o componente `FormField` (`src/components/form-field.tsx`), que liga dica e erro ao campo por `aria-describedby`.
- Identidade visual: cor primária verde (`oklch(0.46 0.11 155)`, contraste de 6,5:1 com o texto do botão) e, nas telas de autenticação, um painel em forma de cupom fiscal. Evitar o visual padrão de modelo pronto (card cinza centralizado, botões pretos).
- `AGENTS.md` é gerado pelo `next dev` e fica fora do Git.
- Os itens do menu ficam em `src/components/layout/nav-items.ts` e só entram quando a rota existir. O campo opcional `roles` restringe o item a papéis (por exemplo, "Usuários" só para o Admin); a página também confere o papel e não chama a API sem permissão.
- Painéis com ação na API (cadastro, confirmação, redefinição de senha) só fecham depois da resposta: o erro aparece dentro do painel. Por isso a confirmação usa um `Button` comum, e não o `AlertDialogAction`, que fecha no clique.
- Depois de uma ação, a tela troca só a linha alterada com o usuário que a API devolve, sem buscar a lista de novo.
- `fieldErrorsFrom` (`src/lib/form-errors.ts`) separa os `details` da API por campo; `formatDate` (`src/lib/format.ts`) mostra datas no fuso `America/Sao_Paulo`.
- Ao adicionar componentes que já dependem do `button`, a CLI do shadcn pede para sobrescrevê-lo: usar `-o` e restaurar o arquivo com `git restore src/components/ui/button.tsx`.
- Todo usuário cadastra produtos; as ações de alterar só aparecem para quem cadastrou (`createdById`) ou para o Admin. Desativar (dá para reativar) e Excluir (sem volta) são opções separadas, a pedido da pessoa desenvolvedora.
- O cadastro de produto avisa quando já existe outro com o mesmo nome e marca, mas não bloqueia: cada apresentação é um produto. A repetição exata é recusada pela API.
- O CNPJ vem da API sem pontuação e é mostrado com `formatCnpj` (`src/lib/cnpj.ts`). Os dígitos verificadores são conferidos só pela API, que aponta o campo com erro. O cadastro avisa sobre nome repetido, sem bloquear, porque pode ser outra filial.
- `ConfirmDialog` (`src/components/confirm-dialog.tsx`) é a confirmação usada por usuários, produtos e supermercados; `matchesSearch` (`src/lib/search.ts`) busca sem diferenciar acentos nem a ordem das palavras.
- Formulários de página com senha usam `method="post"`: antes da hidratação o navegador envia o formulário sozinho, e o GET padrão colocaria a senha no endereço.
- Em desenvolvimento, abrir por `http://localhost:3001`. Por `127.0.0.1` o Next bloqueia recursos do `next dev`, a página não hidrata e os botões não respondem.
- Dinheiro trafega como texto com ponto (`"14.38"`), sem passar por `Number`. A tela aceita vírgula e converte com `parseMoneyInput`; mostra com `formatMoney` (`src/lib/money.ts`). A API valida de novo.
- Datas de negócio (`"AAAA-MM-DD"`, como a data da compra) usam `src/lib/dates.ts`: `formatIsoDate`, `todayIso` (hoje em Brasília) e os períodos `weekOf` (segunda a domingo), `monthOf` e `previousMonthOf`. `formatDate` é só para data e hora: com uma data pura, mostraria o dia anterior.
- O item do menu fica marcado também nas sub-rotas (`isNavItemActive`), menos "Início".
- O registro de compra fica em página própria, e não num painel, porque com itens o formulário fica grande. A tela de compras foi dividida em três entregas: lista e registro rápido; itens e pagamentos; detalhe com edição. Cancelar e reativar entraram já na primeira, no menu de cada linha, a pedido da pessoa desenvolvedora.
- Menu da compra: ativa tem "Editar compra" e "Cancelar compra"; cancelada tem "Reativar compra" e "Excluir compra" (sem volta, RN-016). A cancelada não se edita, decisão da pessoa desenvolvedora: reativa antes, e a API também recusa.
- A edição usa `PUT`, que substitui itens e pagamentos. A tela busca a compra completa e reenvia o que não mudou com `toUpdateInput` (`purchases.service.ts`); mandar só os campos do formulário apagaria os itens. Os campos de data, supermercado e total ficam em `purchase-fields.tsx`, usados pelo registro e pela edição.
- Rotas com parâmetro leem o `id` no navegador com `useParams` (`purchase-edit-route.tsx`); a página continua componente de servidor por causa do `metadata`. Na confirmação, o botão de sair se chama "Voltar" (`dismissLabel` do `ConfirmDialog`), para não haver dois botões "Cancelar".
- Itens da compra: o painel (`purchase-item-dialog.tsx`) busca no catálogo, cadastra o produto que falta ou deixa o item pendente. Ele sugere o total por quantidade × preço até a pessoa corrigir o valor. Fica fora do `<form>` da compra, porque no React o envio de um formulário dentro do painel chegaria também ao de fora.
- Contas com dinheiro usam centavos inteiros (`sumMoney`, `subtractMoney` e `multiplyMoney`, em `src/lib/money.ts`); quantidades usam `src/lib/quantity.ts`. A conferência na tela (`checkPurchase`) é só uma prévia: a API refaz a conta e devolve os avisos, mostrados por `PurchaseWarnings`.
- `useSessionKeepAlive` (`src/components/auth/`) chama `GET /auth/me` no máximo a cada 2 minutos enquanto há digitação, para uma nota longa não se perder nos 7 minutos de inatividade. Sem temporizador: quem se afasta é desconectado.
- A pasta `docs/` é uma cópia local dos documentos da API, só para consulta, e é ignorada pelo Git.
- O endereço da API vem de `NEXT_PUBLIC_API_URL` (ver `.env.example`; copiar para `.env.local`).

Plano da Fase 4 (fundação do frontend):

1. Base do projeto e CI — concluída.
2. shadcn/ui e layout responsivo com navegação — concluída.
3. Camada `src/services/`, login, troca obrigatória de senha e logout — concluída e validada ponta a ponta com a API.
4. Telas de gestão de usuários do Admin — concluída e validada ponta a ponta com a API.

Fase 5 (cadastros básicos): produtos e supermercados concluídos na API e no frontend. Fase 6 (compras manuais): API pronta para o registro manual; no frontend, a lista e o registro com itens, desconto e acréscimo estão prontos. Próximos passos: pagamentos no registro; depois, itens, ajustes e pagamentos na edição. Na API, falta a chave fiscal com a verificação de duplicidade (RN-011).
