import type { OrderLine } from '../orders/whatsappMessage.ts'

export interface ErpOrder {
  orderNumber: string
  lines: OrderLine[]
}

export interface ErpOrderGateway {
  readonly isSimulation: boolean
  /** Lança o pedido e devolve o número único gerado pelo ERP. */
  launchOrder(order: ErpOrder): Promise<number>
  confirmOrder(erpOrderNumber: number): Promise<void>
}
