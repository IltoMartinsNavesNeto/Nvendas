# Nvendas

Site mobile para o cliente fazer N vendas de forma simples e rápida, com produtos, estoque e preços do Sankhya.

## Como trabalhar aqui

- Faça um commit por alteração, com mensagem curta em português no padrão Conventional Commits: `feat(carrinho): repetir último pedido`.
- Variáveis e funções em camelCase, componentes e tipos em PascalCase. Nomes de código em inglês, textos de tela em português.
- Clean code: funções pequenas, um motivo para mudar por arquivo, comentário só quando o porquê não é óbvio.
- Valores em dinheiro são inteiros em centavos.
- Antes de mudar segurança, dados, dependências ou interface, use a skill `guia-seguro` e leia `docs/politicas/`.
- Rode `npm run typecheck`, `npm test` e `npm run build` antes do commit.

## Regras que não mudam

- Nunca grave senha, token ou `.env` no repositório.
- O navegador nunca fala com o Sankhya. Preço, estoque e total são sempre conferidos no servidor.
- Use apenas a base de testes do Sankhya. A conexão MCP de produção não faz parte deste projeto.
- Toda fonte de produtos implementa `CatalogRepository`.
- Regra de venda fica em `src/server/sales`, com teste do valor limite e registro em `docs/regras-de-negocio.md`.
