import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadConfig } from '../src/server/config.ts'
import { SankhyaCatalogRepository } from '../src/server/sankhya/sankhyaCatalogRepository.ts'
import { SankhyaClient } from '../src/server/sankhya/sankhyaClient.ts'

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
    queries.push(requestBody.sql)
    return Response.json(answerQuery(requestBody.sql, queries.length))
  }
  const client = new SankhyaClient(credentials, sendRequest as typeof fetch)
  const repository = new SankhyaCatalogRepository(client, { companyCode: 1, stockLocationCode: 10 })
  return { repository, queries, getLoginCount: () => loginCount }
}

const answerRows = (rows: unknown[][]) => ({ status: '1', responseBody: { rows } })

test('converte o produto do Sankhya e carrega todas as páginas', async () => {
  const { repository, queries } = createFakeErp((_sql, count) => answerRows(count === 1 ? [productRow] : []))
  const search = { searchText: 'oleo', category: '', page: 1, pageSize: 12, priceTableCode: '0' }
  const { products } = await repository.searchProducts(search)
  await repository.searchProducts(search)
  assert.deepEqual(products, [
    { code: '1001', name: 'Filtro de óleo', category: 'Peças geral', unit: 'un', priceCents: 8990, stockQuantity: 4 },
  ])
  assert.equal(queries.length, 2)
  assert.ok(queries[1]?.includes('P.CODPROD > 1001'))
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
  }
  assert.throws(() => loadConfig({ ...environment, SANKHYA_BASE_URL: 'http://erp-prod.example.test' }))
  assert.ok(loadConfig({ ...environment, SANKHYA_BASE_URL: 'http://erp-teste.example.test' }).sankhya)
})
