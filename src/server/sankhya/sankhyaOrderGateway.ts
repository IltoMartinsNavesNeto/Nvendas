import { z } from 'zod'
import type { ErpOrder, ErpOrderGateway } from '../erp/erpOrderGateway.ts'
import type { SankhyaClient } from './sankhyaClient.ts'

const confirmedStatus = 'L'
const customerCodeSchema = z.coerce.number().int().positive()
const orderNumberSchema = z.string().regex(/^N-[A-Z0-9]{6}$/)
const launchedOrderSchema = z.object({ pk: z.object({ NUNOTA: z.object({ $: z.coerce.number().int().positive() }) }) })

export interface SankhyaOrderOptions {
  companyCode: number
  stockLocationCode: number
  operationCode: number
  negotiationCode: number
  natureCode: number
  costCenterCode: number
  sellerCode: number
}

const toField = (value: string | number) => ({ $: String(value) })

function formatToday(): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' }).format(new Date())
}

export class SankhyaOrderGateway implements ErpOrderGateway {
  private readonly client: SankhyaClient
  private readonly options: SankhyaOrderOptions

  constructor(client: SankhyaClient, options: SankhyaOrderOptions) {
    this.client = client
    this.options = options
  }

  async launchOrder(order: ErpOrder): Promise<number> {
    // Sem este bloqueio, o Sankhya gravaria um total diferente do que o cliente aceitou.
    if (order.discountCents !== 0 || order.deliveryFeeCents !== 0) {
      throw new Error('O lançamento no Sankhya ainda não grava desconto nem frete')
    }
    const note = `Nvendas ${orderNumberSchema.parse(order.orderNumber)}`
    try {
      const responseBody = await this.client.callService('CACSP.incluirNota', this.buildLaunchRequest(order, note), 'mgecom')
      return launchedOrderSchema.parse(responseBody).pk.NUNOTA.$
    } catch (error) {
      // A resposta pode se perder depois da gravação; procurar evita lançar o pedido em dobro.
      const launchedOrder = await this.findOrderByNote(note, customerCodeSchema.parse(order.customerCode))
      if (launchedOrder === null) throw error
      return launchedOrder
    }
  }

  async confirmOrder(erpOrderNumber: number): Promise<void> {
    if (await this.isConfirmed(erpOrderNumber)) return
    await this.client.callService(
      'CACSP.confirmarNota',
      {
        nota: {
          confirmacaoCentralNota: 'true',
          ehPedidoWeb: 'false',
          atualizaPrecoItemPedCompra: 'false',
          ownerServiceCall: 'CentralNotas',
          NUNOTA: toField(erpOrderNumber),
        },
      },
      'mgecom',
    )
    if (!(await this.isConfirmed(erpOrderNumber))) throw new Error(`Pedido ${erpOrderNumber} ficou sem confirmação`)
  }

  private buildLaunchRequest(order: ErpOrder, note: string): object {
    const { options } = this
    const purchaseNote = order.purchaseNumber && `Pedido de compra: ${order.purchaseNumber}`
    return {
      nota: {
        cabecalho: {
          NUNOTA: {},
          TIPMOV: toField('P'),
          DTNEG: toField(formatToday()),
          CODEMP: toField(options.companyCode),
          CODPARC: toField(customerCodeSchema.parse(order.customerCode)),
          CODTIPOPER: toField(options.operationCode),
          CODTIPVENDA: toField(options.negotiationCode),
          CODNAT: toField(options.natureCode),
          CODCENCUS: toField(options.costCenterCode),
          CODVEND: toField(options.sellerCode),
          // O número do Nvendas fica por último, porque é por ele que a busca encontra o pedido.
          OBSERVACAO: toField([purchaseNote, order.notes, note].filter(Boolean).join(' | ')),
        },
        itens: {
          INFORMARPRECO: 'True',
          item: order.lines.map((line) => ({
            NUNOTA: {},
            CODPROD: toField(line.code),
            QTDNEG: toField(line.quantity),
            CODVOL: toField(line.unit.toLocaleUpperCase('pt-BR')),
            CODLOCALORIG: toField(options.stockLocationCode),
            VLRUNIT: toField((line.unitPriceCents / 100).toFixed(2)),
            PERCDESC: toField(0),
          })),
        },
      },
    }
  }

  // Regras do ERP podem acrescentar texto antes da observação, então a busca olha só o final.
  private async findOrderByNote(note: string, customerCode: number): Promise<number | null> {
    const { companyCode } = this.options
    const [row] = await this.client.query(
      `SELECT NUNOTA FROM TGFCAB
       WHERE CODEMP = ${companyCode} AND CODPARC = ${customerCode} AND CAST(OBSERVACAO AS VARCHAR(4000)) LIKE '%${note}'`,
    )
    return row ? z.coerce.number().int().positive().parse(row[0]) : null
  }

  private async isConfirmed(erpOrderNumber: number): Promise<boolean> {
    const orderNumber = z.number().int().positive().parse(erpOrderNumber)
    const [row] = await this.client.query(`SELECT STATUSNOTA FROM TGFCAB WHERE NUNOTA = ${orderNumber}`)
    return row?.[0] === confirmedStatus
  }
}
