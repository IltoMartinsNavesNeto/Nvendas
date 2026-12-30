import { randomInt } from 'node:crypto'
import type { ErpOrder, ErpOrderGateway } from './erpOrderGateway.ts'

const firstOrderNumber = 900_000
const lastOrderNumber = 999_999
const maxPendingOrders = 1000

export class SimulatedOrderGateway implements ErpOrderGateway {
  readonly isSimulation = true
  private readonly pendingOrders = new Map<number, ErpOrder>()

  async launchOrder(order: ErpOrder): Promise<number> {
    if (this.pendingOrders.size >= maxPendingOrders) throw new Error('Simulador sem espaço para pedidos')
    let erpOrderNumber: number
    do erpOrderNumber = randomInt(firstOrderNumber, lastOrderNumber + 1)
    while (this.pendingOrders.has(erpOrderNumber))
    this.pendingOrders.set(erpOrderNumber, order)
    return erpOrderNumber
  }

  async confirmOrder(erpOrderNumber: number): Promise<void> {
    if (!this.pendingOrders.delete(erpOrderNumber)) throw new Error('Pedido não encontrado no simulador')
  }
}
