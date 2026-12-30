import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadConfig } from '../src/server/config.ts'
import { SankhyaCatalogRepository } from '../src/server/sankhya/sankhyaCatalogRepository.ts'
import { SankhyaCustomerRepository } from '../src/server/sankhya/sankhyaCustomerRepository.ts'
import { SankhyaClient } from '../src/server/sankhya/sankhyaClient.ts'
import { SankhyaOrderGateway } from '../src/server/sankhya/sankhyaOrderGateway.ts'

const credentials = { baseUrl: 'http://erp-teste.example.test', user: 'usuario', password: 'senha-ficticia' }
const productRow = [1001, 'FILTRO DE ÓLEO  ', 'PEÇAS GERAL   ', 'UN', 89.9, 4.7]

function createFakeErp(answerQuery: (sql: string, queryCount: number) => object) {
  const queries: string[] = []
  let loginCount = 0
  const sendRequest = async (_url: unknown, options?: RequestInit) => {
    const { serviceName, requestBody } = JSON.parse(String(options?.body))
    if (serviceName === 'MobileLoginSP.login') {
      loginCount += 1
      return Response.json({ status: '1', responseBody: { jsessionid: { $: `sessao${loginCount}` } } })
    }
    if (requestBody.sql.includes('CODTABORIG')) {
      const isDerivedTable = requestBody.sql.includes('CODTAB = 3 ')
      return Response.json(answerRows([isDerivedTable ? [0, 4] : [0, null]]))
    }
    queries.push(requestBody.sql)
    return Response.json(answerQuery(requestBody.sql, queries.length))
  }
  const client = new SankhyaClient(credentials, sendRequest as typeof fetch)
  const repository = new SankhyaCatalogRepository(client, { companyCode: 1, stockLocationCode: 10 })
  return { client, repository, queries, getLoginCount: () => loginCount }
}

const answerRows = (rows: unknown[][]) => ({ status: '1', responseBody: { rows } })

test('converte o produto do Sankhya e carrega todas as páginas', async () => {
  const { repository, queries } = createFakeErp((_sql, count) => answerRows(count === 1 ? [productRow] : []))
  const search = { searchText: 'oleo', category: '', page: 1, pageSize: 12, onlyInStock: false, priceTableCode: '0' }
  const { products } = await repository.searchProducts(search)
  await repository.searchProducts(search)
  assert.deepEqual(products, [
    { code: '1001', name: 'Filtro de óleo', category: 'Peças geral', unit: 'un', priceCents: 8990, stockQuantity: 4, quantityStep: 1 },
  ])
  assert.equal(queries.length, 2)
  assert.ok(queries[1]?.includes('P.CODPROD > 1001'))
})

test('tabela percentual usa o preço da origem sem carregar o catálogo de novo', async () => {
  const { repository, queries } = createFakeErp((_sql, count) => answerRows(count % 2 === 1 ? [productRow] : []))
  const search = { searchText: '', category: '', page: 1, pageSize: 12, onlyInStock: false }
  await repository.searchProducts({ ...search, priceTableCode: '0' })
  const { products } = await repository.searchProducts({ ...search, priceTableCode: '3' })
  assert.equal(products[0]?.priceCents, 9350)
  assert.equal(queries.length, 2)
  assert.equal((await repository.findProductsByCodes(['1001'], '3'))[0]?.priceCents, 9350)
})

test('renova a sessão expirada uma vez', async () => {
  const { repository, getLoginCount } = createFakeErp((_sql, count) =>
    count === 1 ? { status: '3', statusMessage: 'Não autorizado.' } : answerRows([productRow]),
  )
  assert.equal((await repository.findProductsByCodes(['1001'], '0')).length, 1)
  assert.equal(getLoginCount(), 2)
})

test('só números entram no SQL', async () => {
  const { repository, queries } = createFakeErp(() => answerRows([]))
  await repository.findProductsByCodes(['1001', '1) OR (1=1', 'abc'], '0')
  assert.ok(queries[0]?.includes('IN (1001)'))
  await assert.rejects(repository.findProductsByCodes(['1001'], '0 OR 1=1'))
  assert.equal(queries.length, 1)
})

test('configuração aceita só a base de testes', () => {
  const environment = {
    SANKHYA_USER: 'usuario',
    SANKHYA_PASSWORD: 'senha-ficticia',
    SANKHYA_COMPANY_CODE: '1',
    SANKHYA_STOCK_LOCATION_CODE: '10',
    SANKHYA_OPERATION_CODE: '1',
    SANKHYA_NEGOTIATION_CODE: '1',
    SANKHYA_NATURE_CODE: '1',
    SANKHYA_COST_CENTER_CODE: '1',
    SANKHYA_SELLER_CODE: '1',
  }
  assert.throws(() => loadConfig({ ...environment, SANKHYA_BASE_URL: 'http://erp-prod.example.test' }))
  assert.ok(loadConfig({ ...environment, SANKHYA_BASE_URL: 'http://erp-teste.example.test' }).sankhya)
})

const orderOptions = {
  companyCode: 1,
  stockLocationCode: 10,
  operationCode: 3,
  negotiationCode: 4,
  natureCode: 5,
  costCenterCode: 6,
  sellerCode: 0,
}
const erpOrder = {
  orderNumber: 'N-ABC234',
  customerCode: '2',
  discountCents: 0,
  deliveryFeeCents: 0,
  purchaseNumber: '',
  notes: '',
  lines: [{ code: '1001', name: 'Filtro', quantity: 2, unit: 'un', unitPriceCents: 8990, totalCents: 17980 }],
}

function createFakeOrderGateway(answerService: (serviceName: string, requestBody: any) => object) {
  const sendRequest = async (_url: unknown, options?: RequestInit) => {
    const { serviceName, requestBody } = JSON.parse(String(options?.body))
    if (serviceName === 'MobileLoginSP.login') {
      return Response.json({ status: '1', responseBody: { jsessionid: { $: 'sessao' } } })
    }
    return Response.json(answerService(serviceName, requestBody))
  }
  return new SankhyaOrderGateway(new SankhyaClient(credentials, sendRequest as typeof fetch), orderOptions)
}

test('lança o pedido com preço do servidor e número do Nvendas', async () => {
  const gateway = createFakeOrderGateway((_serviceName, { nota }) => {
    assert.equal(nota.itens.item[0].VLRUNIT.$, '89.90')
    assert.equal(nota.cabecalho.CODPARC.$, '2')
    assert.equal(nota.cabecalho.OBSERVACAO.$, 'Pedido de compra: PC-7 | Portão 2 | Nvendas N-ABC234')
    return { status: '1', responseBody: { pk: { NUNOTA: { $: '555' } } } }
  })
  assert.equal(await gateway.launchOrder({ ...erpOrder, purchaseNumber: 'PC-7', notes: 'Portão 2' }), 555)
})

test('não lança desconto nem frete que o Sankhya não gravaria', async () => {
  const gateway = createFakeOrderGateway(() => assert.fail('não deveria chamar o ERP'))
  await assert.rejects(gateway.launchOrder({ ...erpOrder, discountCents: 1 }))
  await assert.rejects(gateway.launchOrder({ ...erpOrder, deliveryFeeCents: 1 }))
})

test('recupera o pedido gravado quando a resposta do lançamento falha', async () => {
  const gateway = createFakeOrderGateway((serviceName, { sql }) => {
    if (serviceName === 'CACSP.incluirNota') return { status: '0', statusMessage: 'falha' }
    assert.ok(sql.includes("LIKE '%Nvendas N-ABC234'"))
    return answerRows([[555]])
  })
  assert.equal(await gateway.launchOrder(erpOrder), 555)
})

test('só considera confirmado o que o Sankhya liberou', async () => {
  const gateway = createFakeOrderGateway((serviceName) =>
    serviceName === 'CACSP.confirmarNota' ? { status: '1' } : answerRows([['A']]),
  )
  await assert.rejects(gateway.confirmOrder(555))
})

test('lê crédito, bloqueio e vencidos do cliente, e só números entram no SQL', async () => {
  const rows = [
    [2, 'CLIENTE A ', 'S', 'N', 1500.5, null, 200, 1],
    [3, 'CLIENTE B', 'S', 'S', null, 4, 0, 0],
  ]
  const { client, queries } = createFakeErp(() => answerRows(rows))
  const [first, second] = await new SankhyaCustomerRepository(client).findCustomers(['2', '3', '4) OR (1=1'])
  assert.deepEqual(first, {
    code: '2',
    name: 'CLIENTE A',
    isBlocked: false,
    overdueInvoiceCount: 1,
    creditLimitCents: 150050,
    openBalanceCents: 20000,
    priceTableCode: null,
  })
  assert.equal(second?.isBlocked, true)
  assert.equal(second?.creditLimitCents, null)
  assert.equal(second?.priceTableCode, '4')
  assert.ok(queries[0]?.includes('IN (2, 3)'))
})
