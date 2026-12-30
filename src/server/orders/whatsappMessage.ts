import { formatCents } from '../../shared/money.ts'

export interface OrderLine {
  name: string
  code: string
  quantity: number
  unit: string
  unitPriceCents: number
  totalCents: number
}

export function buildOrderMessage(
  orderNumber: string,
  erpOrderNumber: number,
  lines: OrderLine[],
  totalCents: number,
): string {
  const itemLines = lines.map(
    (line) => `• ${line.quantity} ${line.unit} · ${line.name} (${line.code}): ${formatCents(line.totalCents)}`,
  )
  return [`Olá! Este é o meu pedido *${orderNumber}* (Sankhya ${erpOrderNumber}):`, '', ...itemLines, '', `*Total: ${formatCents(totalCents)}*`].join('\n')
}

export function buildWhatsappUrl(storeWhatsappNumber: string, message: string): string {
  return `https://wa.me/${storeWhatsappNumber}?text=${encodeURIComponent(message)}`
}
