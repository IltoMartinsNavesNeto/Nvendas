# Nvendas

Um lugar para fazer N vendas: o cliente monta o pedido pelo celular e fecha pelo WhatsApp.

## Rodar

Requer Node.js 24 ou superior.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Abra `http://localhost:3000`. Para configurar porta, tabela de preço e WhatsApp da loja, copie `.env.example` para `.env`.

Para desenvolver, deixe `npm run dev:api` e `npm run dev:web` abertos em dois terminais.

## Verificar

```sh
npm run typecheck
npm test
npm run build
```

## Organização

- `src/web`: site do cliente, com uma tela por arquivo em `screens`
- `src/server`: API, regras do pedido e fonte de produtos
- `src/shared`: contratos usados pelos dois lados
- `docs/politicas`: segurança e privacidade

## Publicar na Vercel

O `vercel.json` publica o site e a API (`api/index.ts`). Configure `PRICE_TABLE_CODE` e `STORE_WHATSAPP_NUMBER` nas variáveis do projeto.

## Situação

- **Catálogo:** de exemplo por padrão. Com as variáveis `SANKHYA_*` no `.env`, vem da base de testes.
- **Pedido:** o lançamento e a confirmação no Sankhya são simulados por padrão. Com as variáveis `SANKHYA_*`, o pedido é gravado de verdade na base de testes.
