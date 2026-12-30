import {
  getAvailableCreditCents,
  type Customer,
  type DeliveryOption,
  type Installment,
  type PaymentTerm,
  type Quote,
  type RuleIssue,
} from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'

export interface OrderTerms {
  subtotalCents: number
  customer: Customer
  paymentTerm: PaymentTerm
  delivery: DeliveryOption
  discountPercent: number
  maxDiscountPercent: number
  minimumOrderCents: number
  minimumInstallmentCents: number
}

type Totals = Omit<Quote, 'issues'>
type Rule = (terms: OrderTerms, totals: Totals) => RuleIssue | null

const isOnCredit = ({ dueInDays }: PaymentTerm) => dueInDays.some((days) => days > 0)

const rejectBlockedCustomer: Rule = ({ customer }) =>
  customer.isBlocked ? { code: 'customerBlocked', message: 'Cadastro bloqueado. Fale com a loja para liberar.' } : null

const requireMinimumOrder: Rule = ({ minimumOrderCents }, { subtotalCents }) =>
  subtotalCents < minimumOrderCents
    ? {
        code: 'minimumOrder',
        message: `Faltam ${formatCents(minimumOrderCents - subtotalCents)} para o pedido mínimo de ${formatCents(minimumOrderCents)}.`,
      }
    : null

const limitDiscount: Rule = ({ discountPercent, maxDiscountPercent }) =>
  discountPercent > maxDiscountPercent
    ? { code: 'discountAboveLimit', message: `Seu limite de desconto é ${maxDiscountPercent}%.` }
    : null

const requirePaidInvoices: Rule = ({ customer, paymentTerm }) =>
  isOnCredit(paymentTerm) && customer.overdueInvoiceCount > 0
    ? { code: 'overdueInvoices', message: 'Há boleto vencido. Compre à vista ou regularize com a loja.' }
    : null

const limitCredit: Rule = ({ customer, paymentTerm }, { totalCents }) => {
  const availableCents = getAvailableCreditCents(customer)
  if (!isOnCredit(paymentTerm) || availableCents === null || totalCents <= availableCents) return null
  return {
    code: 'creditExceeded',
    message: `O crédito disponível é ${formatCents(availableCents)}. Reduza o pedido ou pague à vista.`,
  }
}

const requireMinimumInstallment: Rule = ({ minimumInstallmentCents }, { installments }) =>
  installments.length > 1 && installments.some(({ amountCents }) => amountCents < minimumInstallmentCents)
    ? {
        code: 'minimumInstallment',
        message: `Cada parcela precisa ter pelo menos ${formatCents(minimumInstallmentCents)}. Escolha menos parcelas.`,
      }
    : null

const rules: Rule[] = [
  rejectBlockedCustomer,
  requireMinimumOrder,
  limitDiscount,
  requirePaidInvoices,
  limitCredit,
  requireMinimumInstallment,
]

/** Os centavos que sobram da divisão ficam na primeira parcela. */
function splitInstallments(totalCents: number, dueInDays: number[]): Installment[] {
  const amountCents = Math.floor(totalCents / dueInDays.length)
  const remainderCents = totalCents - amountCents * dueInDays.length
  return dueInDays.map((days, index) => ({
    dueInDays: days,
    amountCents: index === 0 ? amountCents + remainderCents : amountCents,
  }))
}

function calculateTotals({ subtotalCents, discountPercent, paymentTerm, delivery }: OrderTerms): Totals {
  const discountCents = Math.round((subtotalCents * (discountPercent + paymentTerm.discountPercent)) / 100)
  const goodsCents = subtotalCents - discountCents
  const missingCents = delivery.freeFromCents === null ? 0 : Math.max(0, delivery.freeFromCents - goodsCents)
  const isFree = delivery.freeFromCents !== null && missingCents === 0
  const deliveryFeeCents = isFree ? 0 : delivery.feeCents
  const totalCents = goodsCents + deliveryFeeCents
  return {
    subtotalCents,
    discountCents,
    deliveryFeeCents,
    totalCents,
    installments: splitInstallments(totalCents, paymentTerm.dueInDays),
    missingForFreeDeliveryCents: missingCents,
  }
}

export function evaluateOrder(terms: OrderTerms): Quote {
  const totals = calculateTotals(terms)
  const issues = rules.map((rule) => rule(terms, totals)).filter((issue) => issue !== null)
  return { ...totals, issues }
}
