import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Product } from '../src/shared/contracts.ts'
import { buildServer } from '../src/server/buildServer.ts'
import { SampleCatalogRepository } from '../src/server/catalog/sampleCatalogRepository.ts'
import { loadConfig } from '../src/server/config.ts'

function createTestServer(priceTableCode = 'varejo') {
  return buildServer({
    catalogRepository: new SampleCatalogRepository(),
    priceTableCode,
    storeWhatsappNumber: '5500000000000',
  })
}

function createOrderPayload(overrides: Record<string, unknown> = {}) {
  return {
    requestKey: 'a'.repeat(32),
    expectedTotalCents: 17980,
    items: [{ productCode: '1001', quantity: 2 }],
    ...overrides,
  }
}

async function postOrder(payload: object, server?: Awaited<ReturnType<typeof createTestServer>>) {
  const targetServer = server ?? (await createTestServer())
  return targetServer.inject({ method: 'POST', url: '/api/orders', payload })
}

test('busca ignora acentos e aceita o código', async () => {
  const server = await createTestServer()
  const byName = await server.inject('/api/products?search=oleo%20hidraulico')
  const byCode = await server.inject('/api/products?search=1001')
  assert.deepEqual(byName.json().products.map((product: Product) => product.code), ['2002'])
  assert.equal(byCode.json().totalProducts, 1)
})

test('pagina o catálogo sem repetir produtos', async () => {
  const server = await createTestServer()
  const firstPage = (await server.inject('/api/products')).json()
  const secondPage = (await server.inject('/api/products?page=2')).json()
  const codes = [...firstPage.products, ...secondPage.products].map((product: Product) => product.code)
  assert.equal(firstPage.hasNextPage, true)
  assert.equal(secondPage.hasNextPage, false)
  assert.equal(new Set(codes).size, firstPage.totalProducts)
})

test('servidor aplica a tabela de preço configurada', async () => {
  const server = await createTestServer('atacado')
  const [product] = (await server.inject('/api/products/by-code?codes=1001&priceTableCode=varejo')).json()
  assert.equal(product.priceCents, 7990)
  assert.equal('pricesByTable' in product, false)
})

test('fecha o pedido e monta a mensagem do WhatsApp', async () => {
  const response = await postOrder(createOrderPayload())
  const { orderNumber, totalCents, whatsappUrl } = response.json()
  const message = new URL(whatsappUrl).searchParams.get('text') ?? ''
  assert.equal(response.statusCode, 201)
  assert.equal(totalCents, 17980)
  assert.ok(whatsappUrl.startsWith('https://wa.me/5500000000000?'))
  assert.ok(message.includes(orderNumber) && message.includes('Filtro de óleo do motor'))
})

test('repetir o envio devolve o mesmo pedido, mesmo ao mesmo tempo', async () => {
  const server = await createTestServer()
  const responses = await Promise.all([
    postOrder(createOrderPayload(), server),
    postOrder(createOrderPayload(), server),
  ])
  const [firstNumber, secondNumber] = responses.map((response) => response.json().orderNumber)
  assert.equal(firstNumber, secondNumber)
})

const refusedOrders = [
  { code: 'priceChanged', payload: createOrderPayload({ expectedTotalCents: 2 }) },
  { code: 'insufficientStock', payload: createOrderPayload({ items: [{ productCode: '1001', quantity: 49 }] }) },
  { code: 'productUnavailable', payload: createOrderPayload({ items: [{ productCode: '9999', quantity: 1 }] }) },
]

for (const { code, payload } of refusedOrders) {
  test(`recusa pedido com ${code}`, async () => {
    const response = await postOrder(payload)
    assert.equal(response.statusCode, 409)
    assert.equal(response.json().code, code)
  })
}

test('recusa a mesma chave com outro conteúdo', async () => {
  const server = await createTestServer()
  await postOrder(createOrderPayload(), server)
  const response = await postOrder(
    createOrderPayload({ expectedTotalCents: 8990, items: [{ productCode: '1001', quantity: 1 }] }),
    server,
  )
  assert.equal(response.json().code, 'requestKeyReused')
})

const repeatedItem = { productCode: '1001', quantity: 1 }
const invalidPayloads = [
  createOrderPayload({ items: [] }),
  createOrderPayload({ items: [{ productCode: '1001', quantity: -1 }] }),
  createOrderPayload({ items: [{ productCode: '1001', quantity: 1.5 }] }),
  createOrderPayload({ items: [{ productCode: "1' OR '1'='1", quantity: 1 }] }),
  createOrderPayload({ items: [{ ...repeatedItem, priceCents: 1 }] }),
  createOrderPayload({ items: [repeatedItem, repeatedItem] }),
  createOrderPayload({ requestKey: 'curta' }),
]

test('recusa entradas inválidas sem expor detalhes', async () => {
  const server = await buildServer({
    catalogRepository: new SampleCatalogRepository(),
    priceTableCode: 'varejo',
    storeWhatsappNumber: '',
  })
  for (const payload of invalidPayloads) {
    const response = await postOrder(payload, server)
    assert.equal(response.statusCode, 400)
    assert.deepEqual(Object.keys(response.json()), ['code', 'message'])
  }
})

test('limita a quantidade de pedidos por minuto', async () => {
  const server = await createTestServer()
  const statusCodes: number[] = []
  for (let attempt = 0; attempt < 11; attempt += 1) {
    statusCodes.push((await postOrder(createOrderPayload(), server)).statusCode)
  }
  assert.equal(statusCodes.at(-1), 429)
  assert.equal(statusCodes.filter((statusCode) => statusCode === 201).length, 10)
})

test('envia política de conteúdo sem código embutido', async () => {
  const response = await (await createTestServer()).inject('/api/categories')
  const contentPolicy = String(response.headers['content-security-policy'])
  assert.ok(contentPolicy.includes("script-src 'self'"))
  assert.equal(contentPolicy.includes('unsafe-inline'), false)
})

test('configuração recusa número de WhatsApp inválido', () => {
  assert.throws(() => loadConfig({ STORE_WHATSAPP_NUMBER: '+55 (62) 9' }))
})
