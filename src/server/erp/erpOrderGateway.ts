import type { OrderLine } from '../orders/orderSummary.ts'

export interface ErpOrder {
  orderNumber: string
  customerCode: string
  lines: OrderLine[]
  discountCents: number
  deliveryFeeCents: number
  purchaseNumber: string
  notes: string
}

export interface ErpOrderGateway {
  /** Lança o pedido e devolve o número único gerado pelo ERP. */
  launchOrder(order: ErpOrder): Promise<number>
  confirmOrder(erpOrderNumber: number): Promise<void>
}
