import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Product } from '../src/shared/contracts.ts'
import { loadConfig } from '../src/server/config.ts'
import type { ErpOrder } from '../src/server/erp/erpOrderGateway.ts'
import { SimulatedOrderGateway } from '../src/server/erp/simulatedOrderGateway.ts'
import { createPublicServer, createSignedInServer, type SignedInServer } from './testServer.ts'

const createTestServer = (priceTableCode = 'varejo', orderGateway = new SimulatedOrderGateway()) =>
  createSignedInServer('seller', { priceTableCode, orderGateway })

function createOrderPayload(overrides: Record<string, unknown> = {}) {
  return {
    requestKey: 'a'.repeat(32),
    expectedTotalCents: 17980,
    items: [{ productCode: '1001', quantity: 2 }],
    paymentTermCode: 'boleto28',
    deliveryCode: 'retirada',
    discountPercent: 0,
    purchaseNumber: '',
    notes: '',
    ...overrides,
  }
}

async function postOrder(payload: object, server?: SignedInServer) {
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
  const lastPage = (await server.inject('/api/products?page=2')).json()
  const codes = [...firstPage.products, ...lastPage.products].map((product: Product) => product.code)
  assert.equal(firstPage.hasNextPage, true)
  assert.equal(lastPage.hasNextPage, false)
  assert.equal(new Set(codes).size, firstPage.totalProducts)
})

test('servidor aplica a tabela de preço configurada', async () => {
  const server = await createTestServer('atacado')
  const [product] = (await server.inject('/api/products/by-code?codes=1001&priceTableCode=varejo')).json()
  assert.equal(product.priceCents, 7990)
  assert.equal('pricesByTable' in product, false)
})

test('lança, confirma e monta a mensagem do WhatsApp', async () => {
  const response = await postOrder(createOrderPayload())
  const { orderNumber, erpOrderNumber, status, totalCents, whatsappUrl } = response.json()
  const message = new URL(whatsappUrl).searchParams.get('text') ?? ''
  assert.equal(response.statusCode, 201)
  assert.equal(status, 'confirmed')
  assert.equal(totalCents, 17980)
  assert.ok(message.includes(String(erpOrderNumber)))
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
  createOrderPayload({ discountPercent: -1 }),
  createOrderPayload({ notes: 'linha\noutra' }),
  createOrderPayload({ customerCode: '102' }),
]

test('recusa entradas inválidas sem expor detalhes', async () => {
  const server = await createTestServer()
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
  const response = await (await createPublicServer()).inject('/api/store')
  const contentPolicy = String(response.headers['content-security-policy'])
  assert.ok(contentPolicy.includes("script-src 'self'"))
  assert.equal(contentPolicy.includes('unsafe-inline'), false)
})

test('configuração recusa número de WhatsApp inválido', () => {
  assert.throws(() => loadConfig({ STORE_WHATSAPP_NUMBER: '+55 (62) 9' }))
})

class UnstableOrderGateway extends SimulatedOrderGateway {
  launchCount = 0
  remainingLaunchFailures: number
  remainingConfirmationFailures: number

  constructor(launchFailures: number, confirmationFailures: number) {
    super()
    this.remainingLaunchFailures = launchFailures
    this.remainingConfirmationFailures = confirmationFailures
  }

  override async launchOrder(order: ErpOrder): Promise<number> {
    if (this.remainingLaunchFailures-- > 0) throw new Error('falha interna do ERP')
    this.launchCount += 1
    return super.launchOrder(order)
  }

  override async confirmOrder(erpOrderNumber: number): Promise<void> {
    if (this.remainingConfirmationFailures-- > 0) throw new Error('falha interna do ERP')
    return super.confirmOrder(erpOrderNumber)
  }
}

test('falha no lançamento não expõe detalhes e permite tentar de novo', async () => {
  const server = await createTestServer('varejo', new UnstableOrderGateway(1, 0))
  const failedResponse = await postOrder(createOrderPayload(), server)
  const retriedResponse = await postOrder(createOrderPayload(), server)
  assert.equal(failedResponse.statusCode, 503)
  assert.equal(failedResponse.body.includes('falha interna'), false)
  assert.equal(retriedResponse.json().status, 'confirmed')
})

test('falha na confirmação mantém o pedido e não lança outro', async () => {
  const orderGateway = new UnstableOrderGateway(0, 1)
  const server = await createTestServer('varejo', orderGateway)
  const pendingOrder = (await postOrder(createOrderPayload(), server)).json()
  const confirmedOrder = (await postOrder(createOrderPayload(), server)).json()
  assert.equal(pendingOrder.status, 'awaitingConfirmation')
  assert.equal(confirmedOrder.status, 'confirmed')
  assert.equal(confirmedOrder.erpOrderNumber, pendingOrder.erpOrderNumber)
  assert.equal(orderGateway.launchCount, 1)
})

test('consulta usa só tabelas liberadas e não muda o preço do pedido', async () => {
  const server = await createTestServer()
  const wholesale = await server.inject('/api/products?search=1001&priceTable=atacado')
  const unknown = await server.inject('/api/products?priceTable=custo')
  const unknownCategories = await server.inject('/api/categories?priceTable=custo')
  const order = await postOrder(createOrderPayload({ expectedTotalCents: 15980 }), server)
  assert.equal(wholesale.json().products[0].priceCents, 7990)
  assert.equal(unknown.statusCode, 400)
  assert.equal(unknownCategories.statusCode, 400)
  assert.equal(order.json().code, 'priceChanged')
})

test('configuração lê as tabelas de preço visíveis', () => {
  const visibleTables = '0:Venda balcão,3:Boleto 3x'
  const { priceTables } = loadConfig({ PRICE_TABLE_CODE: '0', VISIBLE_PRICE_TABLES: visibleTables })
  assert.deepEqual(priceTables, [
    { code: '0', name: 'Venda balcão' },
    { code: '3', name: 'Boleto 3x' },
  ])
  assert.throws(() => loadConfig({ VISIBLE_PRICE_TABLES: 'sem nome' }))
  assert.throws(() => loadConfig({ PRICE_TABLE_CODE: '1', VISIBLE_PRICE_TABLES: visibleTables }))
})

test('esconde produtos sem estoque quando pedido', async () => {
  const server = await createTestServer()
  const all = await server.inject('/api/products?search=1003')
  const inStock = await server.inject('/api/products?search=1003&onlyInStock=true')
  assert.equal(all.json().totalProducts, 1)
  assert.equal(inStock.json().totalProducts, 0)
})

test('pedido fora das regras não chega ao ERP', async () => {
  const orderGateway = new UnstableOrderGateway(0, 0)
  const server = await createTestServer('varejo', orderGateway)
  const refused = [
    createOrderPayload({ expectedTotalCents: 8990, items: [{ productCode: '1001', quantity: 1 }] }),
    createOrderPayload({ discountPercent: 6 }),
    createOrderPayload({ paymentTermCode: 'inexistente' }),
  ]
  for (const payload of refused) {
    const response = await postOrder(payload, server)
    assert.equal(response.statusCode, 409)
    assert.equal(response.json().code, 'businessRule')
  }
  assert.equal(orderGateway.launchCount, 0)
})

test('cotação e pedido chegam ao mesmo total, com desconto, frete e resumo', async () => {
  const server = await createTestServer()
  const { requestKey, expectedTotalCents: _total, purchaseNumber: _number, notes: _notes, ...choices } = createOrderPayload({
    paymentTermCode: 'pix',
    deliveryCode: 'entrega',
    discountPercent: 5,
  }) as ReturnType<typeof createOrderPayload>
  const quote = (await server.inject({ method: 'POST', url: '/api/orders/quote', payload: choices })).json()
  assert.equal(quote.totalCents, 17980 - 1259 + 4500)
  const payload = { ...choices, requestKey, expectedTotalCents: quote.totalCents, purchaseNumber: 'PC-7', notes: 'Portão 2' }
  const order = (await postOrder(payload, server)).json()
  assert.equal(order.totalCents, quote.totalCents)
  assert.ok(order.summary.includes('PC-7') && order.summary.includes('Portão 2') && order.summary.includes('Desconto'))
})

test('vende só em múltiplos da embalagem', async () => {
  const items = [{ productCode: '6004', quantity: 55 }]
  const response = await postOrder(createOrderPayload({ expectedTotalCents: 70950, items }))
  assert.equal(response.json().code, 'invalidQuantity')
})

test('cliente com boleto vencido compra à vista, mas não a prazo', async () => {
  const server = await createTestServer()
  await server.inject({ method: 'PUT', url: '/api/session/customer', payload: { customerCode: '102' } })
  const onCredit = await postOrder(createOrderPayload({ expectedTotalCents: 15980 }), server)
  const cash = await postOrder(createOrderPayload({ expectedTotalCents: 15660, paymentTermCode: 'pix' }), server)
  assert.equal(onCredit.json().code, 'businessRule')
  assert.equal(cash.statusCode, 201)
})
