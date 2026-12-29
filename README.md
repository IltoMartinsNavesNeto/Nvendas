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

- `src/web`: site do cliente
- `src/server`: API, regras do pedido e fonte de produtos
- `src/shared`: contratos usados pelos dois lados
- `docs/politicas`: segurança e privacidade

## Situação

Os produtos ainda são fictícios (`SampleCatalogRepository`) e o pedido não é gravado no Sankhya. A próxima etapa é criar um `CatalogRepository` ligado à base de testes.
