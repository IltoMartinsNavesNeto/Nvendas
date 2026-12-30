# Nvendas

Um lugar para fazer N vendas: compradores e vendedores entram, montam o pedido com o preço e o crédito do cliente e confirmam no Sankhya.

## Rodar

Requer Node.js 24 ou superior.

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Abra `http://localhost:3000`. Para configurar porta, tabela de preço e WhatsApp da loja, copie `.env.example` para `.env`.

Para desenvolver, deixe `npm run dev:api` e `npm run dev:web` abertos em dois terminais.

## Usuários

Sem o Sankhya configurado, o site abre em modo de demonstração e deixa entrar sem senha, como comprador ou vendedor.

Com a base de testes, cada pessoa precisa de um usuário. O comando pergunta os dados e guarda só o hash da senha em `data/users.json`, fora do Git:

```sh
npm run user:create
```

Repetir o comando com o mesmo usuário troca a senha e encerra as sessões abertas.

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
- `docs/regras-de-negocio.md`: o que o pedido precisa cumprir e por quê
- `docs/politicas`: segurança e privacidade

## Publicar na Vercel

O `vercel.json` publica o site e a API (`api/index.ts`). Configure `PRICE_TABLE_CODE` e `STORE_WHATSAPP_NUMBER` nas variáveis do projeto.

## Situação

- **Catálogo:** de exemplo por padrão. Com as variáveis `SANKHYA_*` no `.env`, vem da base de testes.
- **Pedido:** o lançamento e a confirmação no Sankhya são simulados por padrão. Com as variáveis `SANKHYA_*`, o pedido é gravado de verdade na base de testes.
