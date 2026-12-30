import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evaluateOrder, type OrderTerms } from '../src/server/sales/orderRules.ts'

const cash = { code: 'pix', name: 'Pix', dueInDays: [0], discountPercent: 0 }
const threeInstallments = { code: '3x', name: '3x', dueInDays: [30, 60, 90], discountPercent: 0 }
const customer = {
  code: '1',
  name: 'Cliente',
  isBlocked: false,
  overdueInvoiceCount: 0,
  creditLimitCents: 100_000,
  openBalanceCents: 20_000,
}

function evaluate(changes: Partial<OrderTerms> = {}) {
  return evaluateOrder({
    subtotalCents: 50_000,
    customer,
    paymentTerm: cash,
    delivery: { code: 'entrega', name: 'Entrega', feeCents: 4_500, freeFromCents: 60_000, businessDays: 3 },
    discountPercent: 0,
    maxDiscountPercent: 5,
    minimumOrderCents: 15_000,
    minimumInstallmentCents: 10_000,
    ...changes,
  })
}

const getCodes = (changes: Partial<OrderTerms>) => evaluate(changes).issues.map(({ code }) => code)

test('soma frete e desconto, e a soma das parcelas fecha com o total', () => {
  const quote = evaluate({ discountPercent: 5, paymentTerm: { ...threeInstallments, discountPercent: 1 } })
  assert.equal(quote.discountCents, 3_000)
  assert.equal(quote.totalCents, 51_500)
  assert.deepEqual(quote.installments.map(({ amountCents }) => amountCents), [17_168, 17_166, 17_166])
  assert.deepEqual(quote.issues, [])
})

test('entrega fica grátis no valor exato e considera o desconto', () => {
  assert.equal(evaluate({ subtotalCents: 60_000 }).deliveryFeeCents, 0)
  const discounted = evaluate({ subtotalCents: 60_000, discountPercent: 1 })
  assert.equal(discounted.deliveryFeeCents, 4_500)
  assert.equal(discounted.missingForFreeDeliveryCents, 600)
})

test('exige o pedido mínimo', () => {
  assert.deepEqual(getCodes({ subtotalCents: 14_999 }), ['minimumOrder'])
  assert.deepEqual(getCodes({ subtotalCents: 15_000 }), [])
})

test('limita o desconto de quem vende', () => {
  assert.deepEqual(getCodes({ discountPercent: 5 }), [])
  assert.deepEqual(getCodes({ discountPercent: 5.1 }), ['discountAboveLimit'])
})

test('boleto vencido impede compra a prazo, mas não à vista', () => {
  const overdueCustomer = { ...customer, overdueInvoiceCount: 1 }
  assert.deepEqual(getCodes({ customer: overdueCustomer, paymentTerm: threeInstallments }), ['overdueInvoices'])
  assert.deepEqual(getCodes({ customer: overdueCustomer }), [])
})

test('compra a prazo respeita o crédito disponível', () => {
  const delivery = { code: 'retirada', name: 'Retirada', feeCents: 0, freeFromCents: null, businessDays: 1 }
  const onCredit = { paymentTerm: threeInstallments, delivery }
  assert.deepEqual(getCodes({ ...onCredit, subtotalCents: 80_000 }), [])
  assert.deepEqual(getCodes({ ...onCredit, subtotalCents: 80_001 }), ['creditExceeded'])
  assert.deepEqual(getCodes({ delivery, subtotalCents: 80_001 }), [])
  const unlimited = { ...customer, creditLimitCents: null }
  assert.deepEqual(getCodes({ ...onCredit, customer: unlimited, subtotalCents: 900_000 }), [])
})

test('exige parcela mínima só quando há mais de uma parcela', () => {
  assert.deepEqual(getCodes({ subtotalCents: 20_000, paymentTerm: threeInstallments }), ['minimumInstallment'])
  assert.deepEqual(getCodes({ subtotalCents: 20_000 }), [])
})

test('cliente bloqueado não compra', () => {
  assert.deepEqual(getCodes({ customer: { ...customer, isBlocked: true } }), ['customerBlocked'])
})
