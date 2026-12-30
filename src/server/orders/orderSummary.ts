import type { Quote } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'

export interface OrderLine {
  name: string
  code: string
  quantity: number
  unit: string
  unitPriceCents: number
  totalCents: number
}

export interface OrderSummary {
  orderNumber: string
  erpOrderNumber: number
  customerName: string
  lines: OrderLine[]
  quote: Quote
  paymentTermName: string
  deliveryName: string
  purchaseNumber: string
  notes: string
}

const formatDueDate = (days: number) => (days === 0 ? 'à vista' : `em ${days} dias`)

export function buildOrderSummary(summary: OrderSummary): string {
  const { orderNumber, erpOrderNumber, customerName, lines, quote, purchaseNumber, notes } = summary
  const itemLines = lines.map(
    (line) => `• ${line.quantity} ${line.unit} · ${line.name} (${line.code}): ${formatCents(line.totalCents)}`,
  )
  const installments = quote.installments.map(
    ({ amountCents, dueInDays }) => `${formatCents(amountCents)} ${formatDueDate(dueInDays)}`,
  )
  return [
    `Olá! Este é o meu pedido *${orderNumber}* (Sankhya ${erpOrderNumber}):`,
    `Cliente: ${customerName}`,
    ...(purchaseNumber ? [`Pedido de compra: ${purchaseNumber}`] : []),
    '',
    ...itemLines,
    '',
    `Produtos: ${formatCents(quote.subtotalCents)}`,
    ...(quote.discountCents > 0 ? [`Desconto: -${formatCents(quote.discountCents)}`] : []),
    `${summary.deliveryName}: ${quote.deliveryFeeCents > 0 ? formatCents(quote.deliveryFeeCents) : 'sem custo'}`,
    `*Total: ${formatCents(quote.totalCents)}*`,
    `Pagamento: ${summary.paymentTermName} (${installments.join(', ')})`,
    ...(notes ? [`Observação: ${notes}`] : []),
    'Impostos por substituição, quando houver, são somados na nota fiscal.',
  ].join('\n')
}

export function buildWhatsappUrl(storeWhatsappNumber: string, message: string): string {
  return `https://wa.me/${storeWhatsappNumber}?text=${encodeURIComponent(message)}`
}
